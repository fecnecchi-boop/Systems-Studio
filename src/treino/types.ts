/* ------------------------------------------------------------------ *
 *  Treino — modelo de dados
 *
 *  Regra de produto que atravessa o arquivo inteiro: este app registra
 *  treino. Não existe campo de caloria, peso corporal alvo, % de gordura
 *  nem qualquer métrica de restrição. Se um campo desses aparecer aqui
 *  no futuro, ele está fora do escopo do produto.
 * ------------------------------------------------------------------ */

/**
 * Como o exercício é medido. Define o que é "progresso" para ele —
 * usar a régua errada é o jeito mais rápido de o app mentir: prancha
 * não progride em kg e barra fixa não progride em segundos.
 */
export type MeasureType =
  | "weight_reps"
  | "reps"
  | "time"
  /**
   * Carga × duração. O quarto tipo — ver a nota em library.ts. Existe
   * porque prancha com peso e farmer's walk não cabem nos outros três
   * sem esconder justamente a carga que o app deveria acompanhar.
   */
  | "weight_time";

export type ExerciseGroup = "core_isolado" | "composto";

/**
 * O alvo prescrito do exercício. Sem ele não existe "completou a
 * sessão", e sem "completou" não existe sugestão de carga — é o alvo
 * que transforma o histórico em decisão.
 *
 * `value` são repetições por série (weight_reps, reps) ou segundos por
 * série (time). Um campo só, porque `measure` já diz qual é a unidade.
 */
export interface Target {
  sets: number;
  value: number;
}

export interface Exercise {
  id: string;
  name: string;
  group: ExerciseGroup;
  measure: MeasureType;
  /**
   * Menor incremento de carga disponível para este exercício. Não é
   * constante por grupo: barra olímpica sobe de 2,5 kg (duas anilhas de
   * 1,25), stack de cabo costuma ter 2,5 ou 5, e anilha na mão sobe de
   * 1 em 1. Editável porque depende da academia, não do exercício.
   */
  incrementKg: number;
  target: Target;
  /** exercício criado pelo usuário, não veio da biblioteca inicial */
  custom?: boolean;
  /** some da lista de escolha sem apagar o histórico já registrado */
  archived?: boolean;
  note?: string;
}

export interface SetEntry {
  id: string;
  /** null em reps e time */
  weightKg: number | null;
  /** null em time */
  reps: number | null;
  /** null em weight_reps e reps */
  seconds: number | null;
  /** escala de esforço percebido, 1–10. Opcional por design. */
  rpe: number | null;
}

export interface SessionExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
  note?: string;
}

export interface Session {
  id: string;
  /** YYYY-MM-DD no fuso local — é por data que o usuário pensa */
  date: string;
  startedAt: number;
  endedAt?: number;
  entries: SessionExercise[];
  note?: string;
}

export interface Settings {
  /** descanso padrão entre séries, em segundos */
  restSeconds: number;
  onboardedAt: number | null;
}

export interface AppData {
  version: number;
  exercises: Exercise[];
  sessions: Session[];
  settings: Settings;
}

/** Números agregados de um exercício dentro de uma sessão. */
export interface EntryMetrics {
  /** maior carga usada na sessão (kg). null quando não se aplica. */
  topWeightKg: number | null;
  /** maior número de repetições em uma única série */
  bestReps: number;
  /** soma de repetições de todas as séries */
  totalReps: number;
  /** maior tempo de uma única série (s) */
  bestSeconds: number;
  /** soma dos tempos de todas as séries (s) */
  totalSeconds: number;
  /**
   * Σ (peso × reps). Só faz sentido em weight_reps — em peso corporal
   * a carga real não é conhecida, e somar 0 kg seria mentir. Volume de
   * reps e de segundos vivem em campos próprios justamente para nunca
   * serem somados junto: são unidades diferentes.
   */
  volumeKg: number;
  /** melhor série pelo critério do tipo de medida, para exibir o PR */
  bestSet: SetEntry | null;
  /**
   * Nível efetivamente sustentado: o valor (reps ou segundos) que o
   * usuário alcançou em TODAS as séries do alvo, não o da melhor série.
   * Fez 12, 10 e 10 com alvo de 3 séries → 10. É a base da progressão em
   * exercício sem carga externa: somar ao alvo armazenado faria a
   * sugestão congelar, porque o alvo armazenado não se move sozinho.
   */
  completedValue: number;
  sets: number;
  /** o alvo prescrito foi batido nesta sessão? */
  hitTarget: boolean;
}

export interface HistoryPoint {
  sessionId: string;
  date: string;
  metrics: EntryMetrics;
}

export type SuggestionKind = "first" | "increase" | "hold" | "deload_check";

export interface Suggestion {
  kind: SuggestionKind;
  /** carga sugerida (kg) — null em reps e time */
  weightKg: number | null;
  /** reps ou segundos sugeridos por série */
  value: number;
  sets: number;
  /** o porquê, em texto pronto para a tela. Nunca vazio. */
  reason: string;
}

export interface Plateau {
  stuck: boolean;
  /** quantas sessões seguidas sem mudar nada */
  sessions: number;
  reason: string;
}

export interface PersonalRecord {
  label: string;
  value: string;
  date: string;
}

export interface WeekSummary {
  /** segunda-feira da semana, YYYY-MM-DD */
  weekStart: string;
  sessions: number;
  volumeKg: number;
  totalReps: number;
  totalSeconds: number;
  /** exercícios cuja carga/tempo/reps subiu em relação à semana anterior */
  improved: { exerciseId: string; name: string; detail: string }[];
}
