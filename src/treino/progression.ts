import type {
  AppData,
  Exercise,
  EntryMetrics,
  HistoryPoint,
  PersonalRecord,
  Plateau,
  Session,
  SessionExercise,
  SetEntry,
  Suggestion,
  WeekSummary,
} from "./types";
import { isLoaded, isTimed } from "./library";

/* ------------------------------------------------------------------ *
 *  Motor de progressão
 *
 *  Módulo puro: entra dado, sai número. Nenhuma chamada de rede, nenhum
 *  acesso a localStorage, nenhum React. É o mesmo arquivo que roda na
 *  tela e no servidor ao montar o contexto do assistente — se as duas
 *  pontas calculassem separado, o chat acabaria discordando do gráfico.
 * ------------------------------------------------------------------ */

/** Arredonda para 2 casas. Somar 1,25 kg trinta vezes acumula erro binário. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ---------------------------- datas ------------------------------- */

/**
 * `new Date("2026-09-16")` é lido como UTC — em UTC-3 isso vira dia 15
 * às 21h e a sessão aparece no dia errado. Parse manual resolve.
 */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

/** Segunda-feira da semana de `iso`. Semana começa na segunda. */
export function mondayOf(iso: string): string {
  const d = parseISO(iso);
  // getDay(): 0 = domingo. Domingo pertence à semana que começou na
  // segunda anterior, por isso o -6.
  const shift = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + shift);
  return toISO(d);
}

export function daysBetween(aISO: string, bISO: string): number {
  const ms = parseISO(bISO).getTime() - parseISO(aISO).getTime();
  return Math.round(ms / 86_400_000);
}

const MONTHS = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

export function formatDateShort(iso: string): string {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatDateLong(iso: string): string {
  const d = parseISO(iso);
  return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

/* --------------------------- formatação --------------------------- */

export function formatNumber(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

export function formatKg(n: number): string {
  return `${formatNumber(round2(n))} kg`;
}

export function formatSeconds(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const rest = Math.round(s % 60);
  return rest ? `${m}min ${rest}s` : `${m}min`;
}

/** Como uma série aparece em texto, respeitando o tipo de medida. */
export function formatSet(set: SetEntry, exercise: Exercise): string {
  const parts: string[] = [];
  if (isLoaded(exercise.measure) && set.weightKg !== null) {
    parts.push(formatKg(set.weightKg));
  }
  if (isTimed(exercise.measure)) {
    if (set.seconds !== null) parts.push(formatSeconds(set.seconds));
  } else if (set.reps !== null) {
    parts.push(`${set.reps} reps`);
  }
  if (!parts.length) parts.push("—");
  return parts.join(" · ");
}

/* --------------------------- métricas ----------------------------- */

const EMPTY_METRICS: EntryMetrics = {
  topWeightKg: null,
  bestReps: 0,
  totalReps: 0,
  bestSeconds: 0,
  totalSeconds: 0,
  volumeKg: 0,
  bestSet: null,
  completedValue: 0,
  sets: 0,
  hitTarget: false,
};

/**
 * Uma série "conta" para o alvo quando atinge o valor prescrito E está
 * na carga mais pesada da sessão. O segundo critério evita que uma série
 * leve de finalização (drop set) seja lida como falha, e evita o oposto:
 * três séries fáceis com pouco peso marcando alvo batido.
 */
function qualifies(
  set: SetEntry,
  exercise: Exercise,
  topWeight: number | null,
): boolean {
  const target = exercise.target.value;
  if (isLoaded(exercise.measure)) {
    if (topWeight === null) return false;
    if ((set.weightKg ?? -1) < topWeight) return false;
  }
  if (isTimed(exercise.measure)) return (set.seconds ?? 0) >= target;
  return (set.reps ?? 0) >= target;
}

export function entryMetrics(
  entry: SessionExercise,
  exercise: Exercise,
): EntryMetrics {
  if (!entry.sets.length) return { ...EMPTY_METRICS };

  const loaded = isLoaded(exercise.measure);
  const timed = isTimed(exercise.measure);

  const weights = entry.sets
    .map((s) => s.weightKg)
    .filter((w): w is number => w !== null);
  const topWeightKg = loaded && weights.length ? Math.max(...weights) : null;

  let bestReps = 0;
  let totalReps = 0;
  let bestSeconds = 0;
  let totalSeconds = 0;
  let volumeKg = 0;
  let bestSet: SetEntry | null = null;
  let bestScore = -1;

  for (const set of entry.sets) {
    const reps = set.reps ?? 0;
    const seconds = set.seconds ?? 0;
    const weight = set.weightKg ?? 0;

    totalReps += reps;
    totalSeconds += seconds;
    if (reps > bestReps) bestReps = reps;
    if (seconds > bestSeconds) bestSeconds = seconds;
    // volume em kg só onde peso × reps significa alguma coisa
    if (exercise.measure === "weight_reps") volumeKg += weight * reps;

    // "melhor série" usa a régua do próprio exercício
    const score = timed
      ? weight * 1000 + seconds // carga domina; tempo desempata
      : loaded
        ? weight * reps
        : reps;
    if (score > bestScore) {
      bestScore = score;
      bestSet = set;
    }
  }

  const hit =
    entry.sets.filter((s) => qualifies(s, exercise, topWeightKg)).length >=
    exercise.target.sets;

  /*
   * Nível sustentado: entre as séries feitas na carga mais alta, o valor
   * da N-ésima melhor, sendo N o número de séries do alvo. É o nível que
   * o usuário segurou do começo ao fim, e não o pico de uma série só.
   */
  const levels = entry.sets
    .filter((s) => !loaded || (s.weightKg ?? 0) >= (topWeightKg ?? 0))
    .map((s) => (timed ? (s.seconds ?? 0) : (s.reps ?? 0)))
    .sort((a, b) => b - a);
  const completedValue =
    levels.length >= exercise.target.sets
      ? levels[exercise.target.sets - 1]
      : (levels[levels.length - 1] ?? 0);

  return {
    topWeightKg,
    bestReps,
    totalReps,
    bestSeconds,
    totalSeconds: round2(totalSeconds),
    volumeKg: round2(volumeKg),
    bestSet,
    completedValue,
    sets: entry.sets.length,
    hitTarget: hit,
  };
}

/* --------------------------- histórico ---------------------------- */

/** Histórico de um exercício, mais antigo primeiro. */
export function buildHistory(
  sessions: Session[],
  exercise: Exercise,
): HistoryPoint[] {
  const points: HistoryPoint[] = [];
  for (const session of sessions) {
    for (const entry of session.entries) {
      if (entry.exerciseId !== exercise.id) continue;
      if (!entry.sets.length) continue;
      points.push({
        sessionId: session.id,
        date: session.date,
        metrics: entryMetrics(entry, exercise),
      });
    }
  }
  points.sort((a, b) => a.date.localeCompare(b.date));
  return points;
}

/* ----------------------------- PRs -------------------------------- */

function bestBy(
  history: HistoryPoint[],
  pick: (m: EntryMetrics) => number,
): HistoryPoint | null {
  let best: HistoryPoint | null = null;
  for (const p of history) {
    if (pick(p.metrics) <= 0) continue;
    if (!best || pick(p.metrics) > pick(best.metrics)) best = p;
  }
  return best;
}

export function personalRecords(
  history: HistoryPoint[],
  exercise: Exercise,
): PersonalRecord[] {
  const records: PersonalRecord[] = [];
  const push = (label: string, point: HistoryPoint | null, value: string) => {
    if (point) records.push({ label, value, date: point.date });
  };

  if (isLoaded(exercise.measure)) {
    push(
      "Carga máxima",
      bestBy(history, (m) => m.topWeightKg ?? 0),
      formatKg(bestBy(history, (m) => m.topWeightKg ?? 0)?.metrics.topWeightKg ?? 0),
    );
  }

  if (exercise.measure === "weight_reps") {
    const p = bestBy(
      history,
      (m) => (m.bestSet?.weightKg ?? 0) * (m.bestSet?.reps ?? 0),
    );
    if (p?.metrics.bestSet) {
      push(
        "Melhor série",
        p,
        `${formatKg(p.metrics.bestSet.weightKg ?? 0)} × ${p.metrics.bestSet.reps}`,
      );
    }
    const v = bestBy(history, (m) => m.volumeKg);
    push("Maior volume numa sessão", v, formatKg(v?.metrics.volumeKg ?? 0));
  }

  if (exercise.measure === "reps") {
    const p = bestBy(history, (m) => m.bestReps);
    push("Mais reps numa série", p, `${p?.metrics.bestReps ?? 0} reps`);
    const t = bestBy(history, (m) => m.totalReps);
    push("Mais reps na sessão", t, `${t?.metrics.totalReps ?? 0} reps`);
  }

  if (isTimed(exercise.measure)) {
    const p = bestBy(history, (m) => m.bestSeconds);
    push(
      "Maior tempo numa série",
      p,
      formatSeconds(p?.metrics.bestSeconds ?? 0),
    );
  }

  return records;
}

/** A sessão atual bateu algum recorde? Usado para destacar no registro. */
export function isRecordSession(
  history: HistoryPoint[],
  sessionId: string,
  exercise: Exercise,
): boolean {
  return personalRecords(history, exercise).some((r) => {
    const point = history.find((p) => p.date === r.date);
    return point?.sessionId === sessionId;
  });
}

/* ------------------------- sugestão de carga ---------------------- */

/**
 * Quanto subir em reps/tempo. O RPE só entra aqui — é o único lugar em
 * que um campo opcional muda a decisão, e é o que faz valer a pena
 * registrá-lo. Série fácil (RPE ≤ 7) rende o salto maior da faixa.
 */
function bump(point: HistoryPoint, exercise: Exercise): number {
  const base = isTimed(exercise.measure) ? 5 : 1;
  const rpes = (point.metrics.bestSet ? [point.metrics.bestSet] : [])
    .map((s) => s.rpe)
    .filter((r): r is number => r !== null);
  const easy = rpes.length > 0 && Math.max(...rpes) <= 7;
  return easy ? base * 2 : base;
}

export function suggestNext(
  history: HistoryPoint[],
  exercise: Exercise,
): Suggestion {
  const target = exercise.target;

  if (!history.length) {
    return {
      kind: "first",
      weightKg: isLoaded(exercise.measure) ? 0 : null,
      value: target.value,
      sets: target.sets,
      reason:
        "Primeira vez neste exercício. Comece com uma carga que você " +
        `fecha ${target.sets}×${target.value} com folga e técnica limpa — ` +
        "a referência para as próximas sessões nasce daqui.",
    };
  }

  // A regra olha as 3 últimas: a última decide, as anteriores dizem se
  // a última foi um ponto fora da curva ou parte de um padrão.
  const recent = history.slice(-3);
  const last = recent[recent.length - 1];
  const loaded = isLoaded(exercise.measure);
  const timed = isTimed(exercise.measure);
  const lastWeight = last.metrics.topWeightKg ?? 0;

  if (last.metrics.hitTarget) {
    if (loaded) {
      const next = round2(lastWeight + exercise.incrementKg);
      return {
        kind: "increase",
        weightKg: next,
        value: target.value,
        sets: target.sets,
        reason:
          `Na sessão de ${formatDateShort(last.date)} você fechou ` +
          `${target.sets}×${target.value}${timed ? "s" : ""} com ` +
          `${formatKg(lastWeight)}. Alvo batido significa subir — ` +
          `+${formatNumber(exercise.incrementKg)} kg é o menor degrau ` +
          "cadastrado para este exercício, e degrau pequeno é o que " +
          "deixa subir de novo na semana que vem.",
      };
    }
    const step = bump(last, exercise);
    // Parte do que foi sustentado na última sessão, não do alvo salvo:
    // o alvo salvo não se move sozinho, e ancorar nele faria o app
    // sugerir o mesmo número para sempre enquanto o usuário o repete.
    const base = Math.max(target.value, last.metrics.completedValue);
    const nextValue = base + step;
    return {
      kind: "increase",
      weightKg: null,
      value: nextValue,
      sets: target.sets,
      reason:
        `Você sustentou ${target.sets}×${base}${timed ? "s" : " reps"} ` +
        `em ${formatDateShort(last.date)}. Sem carga externa aqui, a ` +
        `progressão é ${timed ? `+${step}s` : `+${step} rep${step > 1 ? "s" : ""}`}` +
        " por série — o alvo tem que subir junto, senão o estímulo para " +
        "de crescer.",
    };
  }

  // Não fechou o alvo. Regra: manter a carga. Mas manter para sempre
  // também é não progredir — depois de 3 tentativas iguais sem fechar,
  // o app diz isso em voz alta em vez de repetir "mantenha" para sempre.
  const failedStreak = (() => {
    let n = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      const p = history[i];
      if (p.metrics.hitTarget) break;
      if ((p.metrics.topWeightKg ?? 0) !== lastWeight) break;
      n++;
    }
    return n;
  })();

  const shortfall = timed
    ? `${last.metrics.bestSeconds}s de ${target.value}s`
    : `${last.metrics.bestReps} de ${target.value} reps`;

  if (failedStreak >= 3) {
    return {
      kind: "deload_check",
      weightKg: loaded ? lastWeight : null,
      value: target.value,
      sets: target.sets,
      reason:
        `Três sessões seguidas sem fechar o alvo ${
          loaded ? `com ${formatKg(lastWeight)}` : ""
        } (melhor série: ${shortfall}). A carga fica onde está por padrão. ` +
        "Se a próxima também travar, tem duas saídas honestas: voltar " +
        `~10% ${loaded ? "de carga " : ""}e subir de novo com margem, ou ` +
        "olhar sono e descanso antes de mexer no treino.",
    };
  }

  return {
    kind: "hold",
    weightKg: loaded ? lastWeight : null,
    value: target.value,
    sets: target.sets,
    reason:
      `Em ${formatDateShort(last.date)} o alvo ${target.sets}×${target.value}` +
      `${timed ? "s" : ""} não fechou (melhor série: ${shortfall}). ` +
      `Mantenha ${loaded ? formatKg(lastWeight) : "o mesmo alvo"} até ` +
      "fechar todas as séries — subir antes disso só empurra a falha " +
      "para a semana seguinte.",
  };
}

/* ---------------------------- platô ------------------------------- */

/**
 * "Mesmo peso e mesmas reps por 3 sessões" não pode ser lido ao pé da
 * letra em exercício sem carga: ali o peso é sempre o mesmo e o alerta
 * dispararia toda semana. Cada tipo de medida compara o que de fato
 * deveria estar subindo.
 */
function signature(metrics: EntryMetrics, exercise: Exercise): string {
  switch (exercise.measure) {
    case "weight_reps":
      return `${metrics.topWeightKg}|${metrics.totalReps}`;
    case "weight_time":
      return `${metrics.topWeightKg}|${metrics.totalSeconds}`;
    case "reps":
      return `${metrics.totalReps}`;
    case "time":
      return `${metrics.totalSeconds}`;
  }
}

export function detectPlateau(
  history: HistoryPoint[],
  exercise: Exercise,
): Plateau {
  if (history.length < 3) {
    return { stuck: false, sessions: history.length, reason: "" };
  }

  const ref = signature(history[history.length - 1].metrics, exercise);
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (signature(history[i].metrics, exercise) !== ref) break;
    streak++;
  }

  if (streak < 3) return { stuck: false, sessions: streak, reason: "" };

  const last = history[history.length - 1].metrics;
  const what = isLoaded(exercise.measure)
    ? `${formatKg(last.topWeightKg ?? 0)} e ` +
      (isTimed(exercise.measure)
        ? `${formatSeconds(last.totalSeconds)} no total`
        : `${last.totalReps} reps no total`)
    : isTimed(exercise.measure)
      ? `${formatSeconds(last.totalSeconds)} no total`
      : `${last.totalReps} reps no total`;

  /*
   * Dois platôs bem diferentes recebiam a mesma frase. Quem falha o alvo
   * há três sessões tem um problema de carga ou de recuperação; quem
   * FECHA o alvo há três sessões e não sobe tem um problema de alvo — o
   * treino está confortável e o app só precisa dizer para subir. Dar o
   * mesmo diagnóstico aos dois é o jeito mais rápido de o alerta virar
   * ruído que se ignora.
   */
  if (last.hitTarget) {
    return {
      stuck: true,
      sessions: streak,
      reason:
        `${streak} sessões seguidas em ${what} — e fechando o alvo em ` +
        "todas. O treino não está difícil, está parado: você repetiu o " +
        "mesmo número em vez de subir depois de bater a meta. Suba o " +
        "alvo na próxima sessão.",
    };
  }

  return {
    stuck: true,
    sessions: streak,
    reason:
      `${streak} sessões seguidas em ${what}, sem fechar o alvo. Número ` +
      "idêntico três vezes não é estabilidade, é platô: nada mudou para " +
      "o corpo ter motivo de mudar.",
  };
}

/* ------------------------- resumo semanal ------------------------- */

export function weeklySummaries(data: AppData): WeekSummary[] {
  const byExercise = new Map(data.exercises.map((e) => [e.id, e]));
  const weeks = new Map<string, WeekSummary>();
  // melhor marca de cada exercício em cada semana, para comparar semanas
  const bests = new Map<string, Map<string, number>>();

  for (const session of data.sessions) {
    const week = mondayOf(session.date);
    let summary = weeks.get(week);
    if (!summary) {
      summary = {
        weekStart: week,
        sessions: 0,
        volumeKg: 0,
        totalReps: 0,
        totalSeconds: 0,
        improved: [],
      };
      weeks.set(week, summary);
      bests.set(week, new Map());
    }
    summary.sessions++;

    const weekBests = bests.get(week)!;
    for (const entry of session.entries) {
      const exercise = byExercise.get(entry.exerciseId);
      if (!exercise) continue;
      const m = entryMetrics(entry, exercise);
      summary.volumeKg += m.volumeKg;
      summary.totalReps += m.totalReps;
      summary.totalSeconds += m.totalSeconds;

      const mark = isLoaded(exercise.measure)
        ? (m.topWeightKg ?? 0)
        : isTimed(exercise.measure)
          ? m.bestSeconds
          : m.bestReps;
      const prev = weekBests.get(exercise.id) ?? 0;
      if (mark > prev) weekBests.set(exercise.id, mark);
    }
  }

  const ordered = [...weeks.values()].sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart),
  );

  ordered.forEach((summary, i) => {
    summary.volumeKg = round2(summary.volumeKg);
    summary.totalSeconds = round2(summary.totalSeconds);
    if (i === 0) return;
    const prevBests = bests.get(ordered[i - 1].weekStart)!;
    const thisBests = bests.get(summary.weekStart)!;
    for (const [exerciseId, mark] of thisBests) {
      const before = prevBests.get(exerciseId);
      if (before === undefined || mark <= before) continue;
      const exercise = byExercise.get(exerciseId);
      if (!exercise) continue;
      const fmt = isLoaded(exercise.measure)
        ? formatKg
        : isTimed(exercise.measure)
          ? formatSeconds
          : (n: number) => `${n} reps`;
      summary.improved.push({
        exerciseId,
        name: exercise.name,
        detail: `${fmt(before)} → ${fmt(mark)}`,
      });
    }
  });

  return ordered;
}

/** Sessões da semana corrente, do domingo-a-segunda do usuário. */
export function currentWeek(data: AppData): WeekSummary {
  const week = mondayOf(todayISO());
  return (
    weeklySummaries(data).find((w) => w.weekStart === week) ?? {
      weekStart: week,
      sessions: 0,
      volumeKg: 0,
      totalReps: 0,
      totalSeconds: 0,
      improved: [],
    }
  );
}

/** Dias desde o último treino registrado. null se nunca treinou. */
export function daysSinceLastSession(data: AppData): number | null {
  const dates = data.sessions.map((s) => s.date).sort();
  const last = dates[dates.length - 1];
  return last ? daysBetween(last, todayISO()) : null;
}

/**
 * Quantos dias seguidos com core registrado terminando hoje. A regra de
 * saúde do produto é não treinar core todo dia; quem avisa é isto.
 */
export function consecutiveCoreDays(data: AppData): number {
  const coreIds = new Set(
    data.exercises.filter((e) => e.group === "core_isolado").map((e) => e.id),
  );
  const coreDates = new Set(
    data.sessions
      .filter((s) => s.entries.some((e) => coreIds.has(e.exerciseId)))
      .map((s) => s.date),
  );
  let streak = 0;
  const cursor = new Date();
  while (coreDates.has(toISO(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
