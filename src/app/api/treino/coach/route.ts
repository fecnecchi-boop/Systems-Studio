import Anthropic from "@anthropic-ai/sdk";
import type { AppData } from "@/treino/types";
import {
  SYSTEM_PROMPT,
  buildDigest,
  localAnswer,
  screenMessage,
} from "@/treino/coach";

/* ------------------------------------------------------------------ *
 *  /api/treino/coach
 *
 *  Três caminhos possíveis, nesta ordem:
 *   1. guard   — a mensagem caiu no filtro de restrição alimentar ou de
 *                risco. Responde do código, sem chamar modelo nenhum.
 *   2. ai      — chave configurada: Claude com o histórico real no prompt.
 *   3. offline — sem chave (ou a chamada falhou): análise determinística
 *                calculada pelo mesmo motor de progressão.
 *
 *  A tela mostra qual dos três respondeu. O usuário nunca precisa
 *  adivinhar se está falando com um modelo ou com uma regra.
 * ------------------------------------------------------------------ */

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-opus-5";
/**
 * Com raciocínio adaptativo, o pensamento consome do mesmo teto que o
 * texto. Um limite apertado aqui produziria resposta vazia: o modelo
 * pensa, estoura e não sobra token para escrever. A brevidade que a tela
 * precisa é pedida no prompt, não imposta pelo teto.
 */
const MAX_TOKENS = 8000;
const MAX_HISTORY = 20;
const MAX_CHARS = 4000;

/* ------------------------- limite de uso -------------------------- */

/**
 * Janela deslizante em memória. Precisa ser dito com todas as letras:
 * em serverless cada instância tem a própria memória, então isto NÃO é
 * um rate limit distribuído — segura abuso casual de uma aba aberta, não
 * um atacante. Endpoint público que gasta crédito de API pede limite com
 * estado compartilhado (KV/Redis) antes de ir para produção aberta.
 */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 500) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > WINDOW_MS) hits.delete(k);
    }
  }
  return recent.length > MAX_PER_WINDOW;
}

/* --------------------------- validação ---------------------------- */

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

function parseTurns(value: unknown): ChatTurn[] | null {
  if (!Array.isArray(value) || !value.length) return null;
  const turns: ChatTurn[] = [];
  for (const item of value.slice(-MAX_HISTORY)) {
    if (typeof item !== "object" || item === null) return null;
    const { role, content } = item as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || !content.trim()) return null;
    turns.push({ role, content: content.slice(0, MAX_CHARS) });
  }
  // A API exige que a conversa comece em `user`.
  while (turns.length && turns[0].role !== "user") turns.shift();
  return turns.length ? turns : null;
}

function isAppData(value: unknown): value is AppData {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.exercises) && Array.isArray(v.sessions);
}

/*
 * Protocolo da resposta: a PRIMEIRA linha é um JSON com o modo, o resto
 * é o texto.
 *
 * O modo vivia num cabeçalho, e cabeçalho vai embora antes do corpo
 * começar. Quando a chamada ao modelo falhava no meio e a análise local
 * assumia, o cabeçalho já tinha saído dizendo "ai" — a tela então
 * escondia o aviso e o usuário lia uma análise local achando que era o
 * modelo. Numa tela cuja premissa é "sempre diga quem respondeu", isso
 * é o pior defeito possível. Dentro do fluxo, o modo é escrito no
 * instante em que se sabe qual é.
 */
function frame(mode: string): string {
  return `${JSON.stringify({ mode })}\n`;
}

function textResponse(body: string, mode: string, status = 200): Response {
  return new Response(frame(mode) + body, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      // mantido para inspeção por fora (curl, logs); a tela usa o frame
      "x-treino-mode": mode,
    },
  });
}

/* ----------------------------- rota ------------------------------- */

export async function POST(request: Request): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return textResponse("Corpo da requisição inválido.", "error", 400);
  }

  const body = payload as Record<string, unknown>;
  const turns = parseTurns(body?.messages);
  if (!turns) {
    return textResponse("Nenhuma mensagem para responder.", "error", 400);
  }
  if (!isAppData(body?.data)) {
    return textResponse("Dados de treino ausentes ou inválidos.", "error", 400);
  }
  const data = body.data as AppData;

  const lastUser = [...turns].reverse().find((t) => t.role === "user");
  if (!lastUser) {
    return textResponse("Nenhuma pergunta encontrada.", "error", 400);
  }

  // 1. Guarda — antes de qualquer rede. Uma pergunta sobre restrição
  //    alimentar nunca chega a sair deste servidor.
  const screened = screenMessage(lastUser.content);
  if (screened) {
    return textResponse(screened.answer, `guard:${screened.kind}`);
  }

  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  if (rateLimited(key)) {
    return textResponse(
      "Muitas perguntas em pouco tempo. Espere um minuto e tente de novo.",
      "error",
      429,
    );
  }

  // 3. Sem chave configurada: a análise local responde. Não é degradação
  //    silenciosa — o cabeçalho e a tela dizem que veio daqui.
  if (!process.env.ANTHROPIC_API_KEY) {
    return textResponse(localAnswer(data, lastUser.content), "offline");
  }

  const client = new Anthropic();
  const digest = buildDigest(data);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let wrote = false;
      // o frame do modo sai junto do primeiro texto, quando já se sabe
      // qual caminho realmente respondeu
      const write = (mode: string, text: string) => {
        if (!wrote) {
          controller.enqueue(encoder.encode(frame(mode)));
          wrote = true;
        }
        controller.enqueue(encoder.encode(text));
      };
      try {
        const run = client.beta.messages.stream({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          // Raciocínio adaptativo com esforço médio: a análise pesada já
          // foi feita em código antes da chamada: o modelo lê conclusões
          // prontas e escreve. Esforço alto aqui custaria latência num
          // chat sem melhorar a resposta.
          thinking: { type: "adaptive" },
          output_config: { effort: "medium" },
          // Fallback do servidor: se uma recusa por política interromper
          // a resposta, a mesma requisição roda no modelo de retaguarda
          // dentro da mesma chamada, em vez de a tela travar em branco.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [
            {
              type: "text",
              text: SYSTEM_PROMPT,
              // Bloco estável e sem nenhum dado volátil — o breakpoint
              // fica aqui de propósito. O digest vem depois.
              cache_control: { type: "ephemeral" },
            },
            { type: "text", text: digest },
          ],
          messages: turns.map((t) => ({ role: t.role, content: t.content })),
        });

        for await (const event of run) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            write("ai", event.delta.text);
          }
        }

        const final = await run.finalMessage();
        if (!wrote) {
          // Recusa ou resposta vazia: a análise local cobre em vez de
          // devolver silêncio.
          const note =
            final.stop_reason === "refusal"
              ? "Não consegui responder essa. Segue o que os seus números mostram:\n\n"
              : "";
          write("offline", note + localAnswer(data, lastUser.content));
        }
      } catch (error) {
        console.error("[treino/coach]", error);
        if (!wrote) {
          write(
            "offline",
            "A conexão com o assistente falhou. Esta é a análise calculada no próprio app:\n\n" +
              localAnswer(data, lastUser.content),
          );
        }
        // Se já havia texto na tela, a resposta fica truncada mas honesta:
        // sobrescrevê-la com a análise local apagaria o que o usuário já
        // estava lendo.
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-treino-mode": "ai",
    },
  });
}
