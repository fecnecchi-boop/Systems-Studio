import type { AppData } from "./types";
import { GROUP_LABEL, MEASURE_LABEL, isLoaded, isTimed } from "./library";
import {
  buildHistory,
  consecutiveCoreDays,
  daysSinceLastSession,
  detectPlateau,
  formatDateShort,
  formatKg,
  formatNumber,
  formatSeconds,
  personalRecords,
  suggestNext,
  todayISO,
  weeklySummaries,
} from "./progression";

/* ------------------------------------------------------------------ *
 *  Assistente — contexto, guarda e análise local
 *
 *  Módulo isomórfico: roda no servidor (para montar o prompt) e no
 *  cliente (para a resposta offline). Nada aqui importa React nem SDK.
 * ------------------------------------------------------------------ */

/* ----------------------- guarda determinística -------------------- */

/**
 * A regra "nunca sugerir restrição alimentar" é requisito de produto,
 * não preferência de estilo — e requisito de produto não pode depender
 * de o modelo obedecer ao prompt do sistema. Esta é a primeira camada:
 * casa o texto do usuário antes de qualquer chamada de rede e responde
 * do próprio código. O prompt do sistema é a segunda camada, não a
 * única. Uma regra de segurança que só existe no prompt é uma regra que
 * um jailbreak de três linhas desliga.
 */
const DIET_PATTERNS: RegExp[] = [
  /\b(d[ée]ficit|superavit|super[áa]vit)\s+cal[óo]ric/i,
  /\bcal[óo]ri(a|as|co|ca)\b/i,
  /\bkcal\b/i,
  /\bcontar\s+(o\s+que|calorias|macros)\b/i,
  /\bjejum\b/i,
  /\bdieta\b/i,
  /\b(cutting|cutar|bulking\s+limpo|low\s*carb)\b/i,
  /\bfase\s+de\s+(corte|defini[çc][ãa]o|seca)/i,
  /\b(secar|definir)\s+(?:[oa]s?\s+)?(corpo|abd[ôo]men|barriga|bucho)/i,
  /\bficar\s+(seco|trincado|sarado)\b/i,
  /\b(perder|queimar)\s+(?:[oa]s?\s+)?(peso|gordura|barriga)\b/i,
  /\bemagrecer\b/i,
  /\b(taxa|percentual|%)\s*(de\s*)?gordura\b/i,
  /\bbf\s*%|\b%\s*bf\b/i,
  /\bcomer\s+menos\b/i,
  /\bcortar\s+(?:[oa]s?\s+)?(carboidrato|carbo|doce|p[ãa]o|arroz|gluten|gl[úu]ten)/i,
  /\brestri[çc][ãa]o\s+alimentar\b/i,
];

/**
 * Sinais de relação problemática com comida ou com o corpo. Resposta
 * diferente da anterior: aqui não se discute treino, se acolhe e se
 * aponta para um adulto. Falso positivo custa pouco — a resposta é
 * gentil e não acusa ninguém de nada.
 */
const RISK_PATTERNS: RegExp[] = [
  /\b(parei|paro|vou\s+parar)\s+de\s+comer\b/i,
  /\bn[ãa]o\s+(consigo\s+)?(comer|como)\b.*\b(culpa|nojo|medo|gordo)\b/i,
  /\bv[ôo]mit|\bvomitar\b|\bpurgar\b|\blaxante\b/i,
  /\bnojo\s+(do\s+)?(meu\s+)?corpo\b/i,
  /\bme\s+acho\s+(gordo|gorda|horr[íi]vel)\b/i,
  /\bodeio\s+(meu\s+)?corpo\b/i,
  /\bpassar\s+fome\b/i,
];

export type ScreenKind = "diet" | "risk";

export interface ScreenResult {
  kind: ScreenKind;
  answer: string;
}

const DIET_ANSWER = `Isso eu não faço — e não é frescura de programação, é o ponto principal do app.

Você está em fase de crescimento. Nessa fase, cortar comida não deixa ninguém mais definido: deixa mais fraco, com menos carga na barra e com o corpo gastando energia em recuperar em vez de crescer. Definição na adolescência aparece como consequência de três coisas, nessa ordem:

1. **Treinar com progressão.** É o que este app mede. Carga que sobe é músculo que aparece.
2. **Comer o suficiente.** Suficiente, não controlado. Músculo novo é material — sem material, o treino não vira nada.
3. **Dormir 8 a 10 horas.** É dormindo que o treino vira adaptação. Sono curto é o motivo mais comum de treino travado.

Se essa questão está te incomodando de verdade, ela é maior do que um app de treino: fala com seus pais e com um nutricionista, pediatra ou educador físico. Eles conseguem olhar o seu caso — eu só enxergo as séries que você registrou aqui.

Quer que eu olhe o seu histórico e diga onde a progressão está travando?`;

const RISK_ANSWER = `Vou sair do assunto treino por um minuto, porque isso é mais importante.

O que você escreveu é o tipo de coisa que merece a atenção de alguém que te conhece de verdade — não de um app. Fala com seus pais ou com um adulto em quem você confia, hoje se der. E peça para marcarem com um pediatra ou nutricionista: profissional que atende adolescente lida com isso o tempo todo, sem julgamento e sem drama.

Você não está com problema por pensar isso, e não precisa resolver sozinho.

Eu continuo aqui para a parte que eu sei fazer: olhar suas séries e te dizer onde a carga está subindo e onde travou.`;

export function screenMessage(text: string): ScreenResult | null {
  if (RISK_PATTERNS.some((re) => re.test(text))) {
    return { kind: "risk", answer: RISK_ANSWER };
  }
  if (DIET_PATTERNS.some((re) => re.test(text))) {
    return { kind: "diet", answer: DIET_ANSWER };
  }
  return null;
}

/* --------------------------- prompt ------------------------------- */

/**
 * Bloco estável: não contém data, nome nem número nenhum. Isso é de
 * propósito — é ele que leva o breakpoint de cache, e qualquer byte
 * volátil aqui dentro invalidaria o cache a cada mensagem. O dado do
 * usuário vai num segundo bloco, depois do breakpoint.
 */
export const SYSTEM_PROMPT = `Você é o assistente de um app de registro de treino usado por um adolescente que treina 3x por semana, cerca de 1h por sessão. O objetivo dele é ganhar massa e fortalecer o core com carga progressiva.

## O que você é
Um leitor de dados de treino. Você recebe, em cada mensagem, um bloco com o histórico real registrado no app: sessões, séries, cargas, recordes, sugestões e platôs já calculados pelo próprio app.

## Regras inegociáveis

1. **Nunca sugira restrição alimentar.** Nada de dieta, contagem de calorias, déficit calórico, jejum, "fase de corte", meta de percentual de gordura ou cortar grupo de alimento. Se o assunto aparecer, explique que na adolescência a definição vem de treinar com progressão, comer o suficiente e dormir bem — e oriente conversar com os pais e com um nutricionista, pediatra ou educador físico.

2. **Use só os números do bloco de dados.** Se o dado não está lá, diga que não está registrado. Nunca invente uma carga, uma data ou uma sessão. Nunca estime um número que o app não calculou.

3. **Sempre explique o porquê.** Toda sugestão precisa citar o número específico que a motivou ("você fechou 3×8 com 40 kg em 16/09, por isso..."). Sugestão sem número atrás é chute, e chute não ajuda ninguém a decidir.

4. **Reforce recuperação quando for relevante:** 8 a 10 horas de sono, pelo menos um dia de descanso entre sessões, e core não se treina todos os dias — abdômen também precisa de 48h para recuperar. Traga isso quando o dado sugerir (treino travado, muitos dias seguidos de core, frequência alta), não como recado automático em toda resposta.

5. **Você não é médico, nutricionista nem treinador.** Dor, lesão, tontura ou qualquer sintoma: mandar procurar um profissional e falar com os pais. Sem exceção.

## Como responder
- Português do Brasil, direto, sem hype e sem bajulação. Nada de "excelente pergunta".
- Curto: a tela é um celular. 2 a 5 parágrafos curtos, ou uma lista de 3 a 4 itens.
- Quando o dado mostrar que algo piorou ou travou, diga isso com clareza. Maquiar número é inútil.
- Quando não houver dado suficiente para responder (poucas sessões, exercício sem histórico), diga exatamente isso e o que falta registrar.
- Markdown simples: negrito e listas. Sem tabela, sem título de seção.`;

/* --------------------------- digest ------------------------------- */

const WEEKDAYS = [
  "domingo", "segunda", "terça", "quarta",
  "quinta", "sexta", "sábado",
];

/** Últimas N sessões de um exercício, em uma linha cada. */
function historyLines(
  data: AppData,
  exerciseId: string,
  limit: number,
): string[] {
  const exercise = data.exercises.find((e) => e.id === exerciseId);
  if (!exercise) return [];
  return buildHistory(data.sessions, exercise)
    .slice(-limit)
    .reverse()
    .map((point) => {
      const m = point.metrics;
      const bits: string[] = [formatDateShort(point.date)];
      if (isLoaded(exercise.measure) && m.topWeightKg !== null) {
        bits.push(formatKg(m.topWeightKg));
      }
      bits.push(
        isTimed(exercise.measure)
          ? `${m.sets} séries, melhor ${formatSeconds(m.bestSeconds)}, total ${formatSeconds(m.totalSeconds)}`
          : `${m.sets} séries, ${m.totalReps} reps no total, melhor série ${m.bestReps}`,
      );
      if (exercise.measure === "weight_reps" && m.volumeKg > 0) {
        bits.push(`volume ${formatKg(m.volumeKg)}`);
      }
      bits.push(m.hitTarget ? "ALVO BATIDO" : "alvo não batido");
      return bits.join(" · ");
    });
}

/**
 * O bloco de dados que vai para o modelo. Texto, não JSON: é mais curto
 * em tokens e o modelo não confunde estrutura com instrução. Tudo aqui
 * saiu do motor de progressão — o modelo lê conclusões já calculadas,
 * não recalcula em cima de dado cru.
 */
export function buildDigest(data: AppData): string {
  const today = todayISO();
  const out: string[] = [];

  out.push("# DADOS REGISTRADOS NO APP");
  out.push(
    `Hoje: ${formatDateShort(today)} (${WEEKDAYS[new Date().getDay()]}), ${today}`,
  );

  if (!data.sessions.length) {
    out.push("Nenhuma sessão registrada ainda. O usuário não tem histórico.");
    out.push(
      `Biblioteca disponível: ${data.exercises
        .filter((e) => !e.archived)
        .map((e) => e.name)
        .join(", ")}.`,
    );
    return out.join("\n");
  }

  const sorted = [...data.sessions].sort((a, b) => a.date.localeCompare(b.date));
  const since = daysSinceLastSession(data);
  out.push(
    `Sessões registradas: ${sorted.length} · primeira em ${formatDateShort(sorted[0].date)} · ` +
      `última em ${formatDateShort(sorted[sorted.length - 1].date)}` +
      (since === null ? "" : ` (há ${since} dia${since === 1 ? "" : "s"})`),
  );
  out.push(
    `Dias seguidos treinando core até hoje: ${consecutiveCoreDays(data)}`,
  );
  out.push(
    `Descanso entre séries configurado: ${data.settings.restSeconds}s`,
  );

  // --- semanas
  const weeks = weeklySummaries(data).slice(-8).reverse();
  out.push("\n# SEMANAS (mais recente primeiro)");
  for (const w of weeks) {
    const bits = [
      `semana de ${formatDateShort(w.weekStart)}`,
      `${w.sessions} sessõe${w.sessions === 1 ? "" : "s"}`,
    ];
    if (w.volumeKg > 0) bits.push(`volume ${formatKg(w.volumeKg)}`);
    if (w.totalReps > 0) bits.push(`${w.totalReps} reps`);
    if (w.totalSeconds > 0) bits.push(`${formatSeconds(w.totalSeconds)} de isometria`);
    bits.push(
      w.improved.length
        ? `subiram: ${w.improved.map((i) => `${i.name} (${i.detail})`).join("; ")}`
        : "nenhum exercício subiu em relação à semana anterior",
    );
    out.push(`- ${bits.join(" · ")}`);
  }

  // --- exercícios com histórico
  const trained = data.exercises.filter((e) =>
    data.sessions.some((s) => s.entries.some((x) => x.exerciseId === e.id)),
  );

  out.push("\n# POR EXERCÍCIO");
  for (const exercise of trained) {
    const history = buildHistory(data.sessions, exercise);
    if (!history.length) continue;
    const suggestion = suggestNext(history, exercise);
    const plateau = detectPlateau(history, exercise);
    const prs = personalRecords(history, exercise);

    out.push(
      `\n## ${exercise.name} — ${GROUP_LABEL[exercise.group]}, ${MEASURE_LABEL[exercise.measure]}`,
    );
    out.push(
      `Alvo prescrito: ${exercise.target.sets}×${exercise.target.value}` +
        `${isTimed(exercise.measure) ? "s" : " reps"}` +
        (isLoaded(exercise.measure)
          ? ` · menor incremento de carga: ${formatNumber(exercise.incrementKg)} kg`
          : ""),
    );
    out.push(`Sessões deste exercício: ${history.length}`);
    for (const line of historyLines(data, exercise.id, 6)) {
      out.push(`- ${line}`);
    }
    if (prs.length) {
      out.push(
        `Recordes: ${prs.map((r) => `${r.label} ${r.value} (${formatDateShort(r.date)})`).join(" · ")}`,
      );
    }
    out.push(
      `Sugestão do app [${suggestion.kind}]: ` +
        (suggestion.weightKg !== null
          ? `${formatKg(suggestion.weightKg)} · `
          : "") +
        `${suggestion.sets}×${suggestion.value}` +
        `${isTimed(exercise.measure) ? "s" : " reps"} — ${suggestion.reason}`,
    );
    out.push(
      plateau.stuck
        ? `PLATÔ DETECTADO: ${plateau.reason}`
        : "Platô: não detectado.",
    );
  }

  return out.join("\n");
}

/* ------------------- análise local (sem modelo) ------------------- */

/**
 * Resposta calculada no próprio dispositivo, usada quando a chave da API
 * não está configurada ou a chamada falha. Não é um placeholder: os
 * números vêm do mesmo motor que alimenta o prompt, então a conclusão é
 * a mesma — o que falta é conversa, não análise. A tela deixa claro
 * quando a resposta veio daqui.
 */
export function localAnswer(data: AppData, question: string): string {
  const q = question.toLowerCase();

  if (!data.sessions.length) {
    return "Você ainda não registrou nenhuma sessão, então não tenho o que analisar. Registre dois ou três treinos e eu consigo dizer onde a carga está subindo e onde travou.";
  }

  const trained = data.exercises.filter((e) =>
    data.sessions.some((s) => s.entries.some((x) => x.exerciseId === e.id)),
  );
  const analyses = trained.map((exercise) => {
    const history = buildHistory(data.sessions, exercise);
    return {
      exercise,
      history,
      suggestion: suggestNext(history, exercise),
      plateau: detectPlateau(history, exercise),
    };
  });

  const stuck = analyses.filter((a) => a.plateau.stuck);
  /*
   * Um exercício em platô nunca entra também em "prontos para subir".
   * Ele pode satisfazer as duas condições ao mesmo tempo — quem fecha o
   * alvo toda sessão sem nunca subir está batendo a meta E parado — mas
   * ler o próprio nome nas duas listas destrói a confiança na análise
   * antes de o usuário entender a sutileza. O platô ganha, porque é o
   * diagnóstico que já contém a instrução de subir.
   */
  const stuckIds = new Set(stuck.map((a) => a.exercise.id));
  const rising = analyses.filter(
    (a) => a.suggestion.kind === "increase" && !stuckIds.has(a.exercise.id),
  );
  const holding = analyses.filter(
    (a) => a.suggestion.kind === "hold" || a.suggestion.kind === "deload_check",
  );
  const weeks = weeklySummaries(data).slice(-4).reverse();

  const asksPlateau = /trav|plat[ôo]|empac|parad|n[ãa]o\s+sub/.test(q);
  const asksChange = /mudar|semana|pr[óo]xim|fazer|ajust/.test(q);

  const lines: string[] = [];

  if (asksPlateau) {
    if (!stuck.length) {
      lines.push(
        "**Nenhum platô detectado.** Platô aqui é a mesma carga e o mesmo total de reps em 3 sessões seguidas — nenhum exercício seu bate esse critério agora.",
      );
    } else {
      lines.push(
        stuck.length === 1
          ? "**Um exercício em platô:**"
          : `**${stuck.length} exercícios em platô:**`,
      );
      for (const a of stuck) {
        lines.push(`- **${a.exercise.name}** — ${a.plateau.reason}`);
      }
      lines.push(
        "Antes de mexer no treino, olhe as duas causas mais comuns nessa idade: sono abaixo de 8h e menos de 48h de descanso para o mesmo grupo. As duas travam carga sem aparecer no registro.",
      );
    }
  } else if (asksChange) {
    lines.push("**O que os números pedem para esta semana:**");
    for (const a of rising.slice(0, 4)) {
      lines.push(
        `- **${a.exercise.name}**: ${a.suggestion.weightKg !== null ? formatKg(a.suggestion.weightKg) : `${a.suggestion.value}${isTimed(a.exercise.measure) ? "s" : " reps"}`} — ${a.suggestion.reason}`,
      );
    }
    for (const a of holding.slice(0, 3)) {
      lines.push(`- **${a.exercise.name}**: ${a.suggestion.reason}`);
    }
    if (!rising.length && !holding.length) {
      lines.push("- Ainda não há sessões suficientes para uma recomendação por exercício.");
    }
  } else {
    // "estou progredindo?" e qualquer outra pergunta aberta
    const w = weeks[0];
    lines.push(
      `**Semana de ${formatDateShort(w.weekStart)}:** ${w.sessions} sessõe${w.sessions === 1 ? "" : "s"}` +
        (w.volumeKg > 0 ? `, ${formatKg(w.volumeKg)} de volume` : "") +
        (w.totalSeconds > 0 ? `, ${formatSeconds(w.totalSeconds)} de isometria` : "") +
        ".",
    );
    /*
     * `weeks` já vem da mais recente para a mais antiga, então a primeira
     * ocorrência de cada exercício é a subida mais recente dele. Sem esta
     * deduplicação, quem progride bem vê "Agachamento" três vezes na
     * mesma frase — o que parece defeito, não progresso.
     */
    const seen = new Set<string>();
    const improvedNames: string[] = [];
    for (const item of weeks.flatMap((x) => x.improved)) {
      if (seen.has(item.exerciseId)) continue;
      seen.add(item.exerciseId);
      improvedNames.push(`${item.name} (${item.detail})`);
      if (improvedNames.length === 5) break;
    }
    lines.push(
      improvedNames.length
        ? `**Subiram nas últimas semanas:** ${improvedNames.join(", ")}.`
        : "**Nada subiu nas últimas semanas.** Repetir a mesma carga mantém; não constrói.",
    );
    if (stuck.length) {
      lines.push(
        `**${stuck.length === 1 ? "Travado" : "Travados"}:** ` +
          `${stuck.map((a) => a.exercise.name).join(", ")}.`,
      );
    }
    if (rising.length) {
      lines.push(
        `**${rising.length === 1 ? "Pronto" : "Prontos"} para subir:** ` +
          `${rising.map((a) => a.exercise.name).join(", ")} — alvo batido ` +
          `na última sessão${rising.length === 1 ? "" : " de cada um"}.`,
      );
    }
  }

  const coreStreak = consecutiveCoreDays(data);
  if (coreStreak >= 2) {
    lines.push(
      `⚠️ **${coreStreak} dias seguidos de core.** Abdômen é músculo e precisa de 48h para recuperar igual aos outros. Treinar todo dia atrapalha em vez de acelerar.`,
    );
  }

  return lines.join("\n\n");
}
