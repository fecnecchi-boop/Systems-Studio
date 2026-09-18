"use client";

import { useEffect, useRef, useState } from "react";
import { useTreino } from "@/treino/store";
import { Markdown } from "@/components/treino/Markdown";

/*
 * Assistente.
 *
 * O chat manda o histórico real junto de cada pergunta — é isso que faz
 * a resposta falar de 42,5 kg em vez de generalidade de revista. O
 * servidor decide quem responde: a guarda (assunto de restrição
 * alimentar, respondido em código), o modelo, ou a análise local quando
 * não há chave de API. A tela diz qual dos três foi, sempre: um usuário
 * que não sabe se está lendo um modelo ou uma regra não consegue
 * calibrar quanta confiança depositar na resposta.
 */

type Mode = "ai" | "offline" | "guard:diet" | "guard:risk" | "error";

interface Message {
  role: "user" | "assistant";
  content: string;
  mode?: Mode;
}

const STARTERS = [
  "Estou progredindo?",
  "Por que travei no agachamento?",
  "O que mudar essa semana?",
  "Quantas vezes por semana posso treinar core?",
];

export default function AssistentePage() {
  const { data, hydrated } = useTreino();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;

    const history: Message[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/treino/coach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          data,
        }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("sem corpo na resposta");
      const decoder = new TextDecoder();

      /*
       * A primeira linha do corpo é um JSON com o modo; o resto é o
       * texto. Ela pode chegar partida entre dois chunks, então o buffer
       * segura até achar a quebra de linha — ler só o primeiro chunk
       * funcionaria quase sempre, e falharia exatamente sob rede ruim,
       * que é quando o modo importa mais.
       */
      let buffer = "";
      let mode: Mode = "ai";
      let header = false;
      let acc = "";

      // Stream: o texto aparece enquanto é escrito. Num celular, no meio
      // do treino, esperar 8 segundos por um bloco pronto parece travamento.
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        if (!header) {
          const nl = buffer.indexOf("\n");
          if (nl === -1) continue;
          try {
            mode = (JSON.parse(buffer.slice(0, nl)).mode ?? "ai") as Mode;
          } catch {
            mode = "ai";
          }
          header = true;
          buffer = buffer.slice(nl + 1);
        }

        acc += buffer;
        buffer = "";
        setMessages([...history, { role: "assistant", content: acc, mode }]);
      }
      setMessages([...history, { role: "assistant", content: acc, mode }]);
    } catch {
      setMessages([
        ...history,
        {
          role: "assistant",
          content:
            "Não consegui responder agora — a conexão falhou. Seus dados estão salvos; tente de novo em alguns segundos.",
          mode: "error",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  const n = data.sessions.length;

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col py-6">
      <header>
        <h1 className="type-lg stretch-tight">Assistente</h1>
        <p className="type-meta mt-1 text-ash">
          Ele lê o que você registrou — {n === 1 ? "1 sessão" : `${n} sessões`}{" "}
          até agora — e responde com base nos seus números. Não substitui
          educador físico, nutricionista nem médico.
        </p>
      </header>

      {/*
        pb-28: o campo de pergunta é sticky e flutua sobre o conteúdo. Sem
        essa folga, o fim da última resposta fica embaixo dele e não há
        como rolar para ver — o texto simplesmente some.
      */}
      <div className="flex-1 space-y-4 pt-6 pb-28">
        {!messages.length && (
          <div>
            <p className="type-label text-ash">Comece por</p>
            <div className="mt-2 flex flex-col gap-2">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => void ask(starter)}
                  className="tap rounded-xl border border-ink-4 px-4 py-3 text-left text-sm text-bone-3 transition-colors hover:border-ash hover:text-bone"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, i) =>
          message.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-ink-3 px-4 py-2.5 text-sm">
                {message.content}
              </p>
            </div>
          ) : (
            <div key={i} className="max-w-[95%]">
              {message.mode && <ModeTag mode={message.mode} />}
              {message.content ? (
                <Markdown text={message.content} />
              ) : (
                <p className="type-meta text-ash">pensando…</p>
              )}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
        className="sticky bottom-20 flex gap-2 bg-ink py-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pergunte sobre o seu treino"
          aria-label="Sua pergunta"
          disabled={busy}
          className="w-full rounded-xl border border-ink-4 bg-ink-2 px-4 py-3 outline-none placeholder:text-ash focus:border-ash disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="tap shrink-0 rounded-xl bg-bone px-5 font-medium text-ink disabled:opacity-40"
        >
          {busy ? "…" : "Enviar"}
        </button>
      </form>
    </div>
  );
}

function ModeTag({ mode }: { mode: Mode }) {
  if (mode === "ai") return null;
  const text =
    mode === "offline"
      ? "Análise local — sem IA configurada, resposta calculada no próprio app"
      : mode === "guard:diet"
        ? "Resposta fixa do app — assunto de alimentação não vai para a IA"
        : mode === "guard:risk"
          ? "Resposta fixa do app"
          : "Falha de conexão";
  return <p className="type-label mb-1 text-ash">{text}</p>;
}
