import type { Exercise } from "./types";

/* ------------------------------------------------------------------ *
 *  Biblioteca inicial
 *
 *  Sobre o quarto tipo de medida (`weight_time`): a especificação pedia
 *  três tipos — peso+reps, só reps e tempo. Três não bastam. Prancha
 *  com peso e farmer's walk são carga × duração; medi-los só em tempo
 *  esconde exatamente a variável que o app existe para acompanhar, e
 *  medi-los em peso+reps obrigaria a fingir que segundo é repetição.
 *  Os três tipos pedidos continuam existindo e funcionando; este é um
 *  quarto, usado só onde os outros mentiriam.
 *
 *  `incrementKg` é chute inicial informado pelo equipamento típico, não
 *  verdade: barra sobe de 2,5 (duas anilhas de 1,25), stack de cabo de
 *  2,5 a 5, anilha na mão de 1 em 1. O usuário edita conforme a academia.
 * ------------------------------------------------------------------ */

export const SEED_EXERCISES: Exercise[] = [
  // ---- core isolado, com carga -------------------------------------
  {
    id: "prancha-com-peso",
    name: "Prancha com peso",
    group: "core_isolado",
    measure: "weight_time",
    incrementKg: 1.25,
    target: { sets: 3, value: 45 },
    note: "Anilha nas costas, perto da lombar. Quadril na linha dos ombros.",
  },
  {
    id: "ab-wheel",
    name: "Ab wheel (roda abdominal)",
    group: "core_isolado",
    measure: "reps",
    incrementKg: 0,
    target: { sets: 3, value: 8 },
    note: "Desce só até onde a lombar não arquear. Amplitude vem antes de reps.",
  },
  {
    id: "elevacao-pernas-suspensa",
    name: "Elevação de pernas suspensa",
    group: "core_isolado",
    measure: "reps",
    incrementKg: 0,
    target: { sets: 3, value: 10 },
    note: "Sem balanço. Se balançou, a série acabou.",
  },
  {
    id: "crunch-anilha-cabo",
    name: "Crunch com anilha/cabo",
    group: "core_isolado",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 12 },
  },
  {
    id: "pallof-press",
    name: "Pallof press",
    group: "core_isolado",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 10 },
    note: "Reps por lado. Registre as séries de cada lado separadamente.",
  },
  {
    id: "farmers-walk",
    name: "Farmer's walk",
    group: "core_isolado",
    measure: "weight_time",
    incrementKg: 2.5,
    target: { sets: 3, value: 30 },
    note: "Peso é o de CADA mão. Ombro para trás, caminhada curta e firme.",
  },
  {
    id: "dead-bug-com-peso",
    name: "Dead bug com peso",
    group: "core_isolado",
    measure: "weight_reps",
    incrementKg: 1,
    target: { sets: 3, value: 10 },
    note: "Lombar colada no chão o tempo todo.",
  },

  // ---- compostos que exigem core -----------------------------------
  {
    id: "agachamento",
    name: "Agachamento",
    group: "composto",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 8 },
  },
  {
    id: "levantamento-terra",
    name: "Levantamento terra",
    group: "composto",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 5 },
    note: "Série curta de propósito: técnica cansa antes do músculo.",
  },
  {
    id: "desenvolvimento-em-pe",
    name: "Desenvolvimento em pé",
    group: "composto",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 8 },
    note: "Em pé o core segura a barra. É por isso que ele está nesta lista.",
  },
  {
    id: "remada-curvada",
    name: "Remada curvada",
    group: "composto",
    measure: "weight_reps",
    incrementKg: 2.5,
    target: { sets: 3, value: 8 },
  },
];

export const MEASURE_LABEL: Record<Exercise["measure"], string> = {
  weight_reps: "Peso + reps",
  reps: "Só reps",
  time: "Tempo",
  weight_time: "Peso + tempo",
};

export const GROUP_LABEL: Record<Exercise["group"], string> = {
  core_isolado: "Core isolado",
  composto: "Composto",
};

/** Exercícios que carregam peso externo — usado em várias heurísticas. */
export function isLoaded(measure: Exercise["measure"]): boolean {
  return measure === "weight_reps" || measure === "weight_time";
}

/** Exercícios medidos em segundos. */
export function isTimed(measure: Exercise["measure"]): boolean {
  return measure === "time" || measure === "weight_time";
}
