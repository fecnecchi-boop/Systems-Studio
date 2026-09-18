import type { AppData, Exercise } from "./types";
import { SEED_EXERCISES } from "./library";

/* ------------------------------------------------------------------ *
 *  Persistência
 *
 *  localStorage, no navegador do usuário. Escolha deliberada: sem
 *  conta, sem servidor, sem dado de treino de menor de idade saindo do
 *  aparelho. O preço está documentado no onboarding — limpar os dados
 *  do site apaga o histórico, e ele não acompanha o usuário para outro
 *  celular. Por isso existe exportar/importar JSON.
 * ------------------------------------------------------------------ */

export const STORAGE_KEY = "systems-studio:treino:v1";
const SCHEMA_VERSION = 1;

export function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    exercises: SEED_EXERCISES.map((e) => ({ ...e })),
    sessions: [],
    settings: { restSeconds: 90, onboardedAt: null },
  };
}

/**
 * Exercícios da biblioteca lançados depois que o usuário já usava o app
 * não apareceriam nunca, porque o estado salvo ganha da semente. Isto
 * costura os que faltam. Exercício removido pelo usuário vira
 * `archived`, não sumiço — por isso a semente não o ressuscita.
 */
function mergeSeeds(saved: Exercise[]): Exercise[] {
  const known = new Set(saved.map((e) => e.id));
  const missing = SEED_EXERCISES.filter((e) => !known.has(e.id));
  return missing.length ? [...saved, ...missing.map((e) => ({ ...e }))] : saved;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Valida o formato antes de confiar. O conteúdo do localStorage pode ter
 * sido escrito por uma versão antiga, por outra aba, ou por um import de
 * arquivo — nenhum deles é confiável só por estar lá.
 */
export function parseData(raw: string): AppData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  if (!Array.isArray(parsed.exercises) || !Array.isArray(parsed.sessions)) {
    return null;
  }
  const settings = isRecord(parsed.settings) ? parsed.settings : {};
  return {
    version: SCHEMA_VERSION,
    exercises: mergeSeeds(parsed.exercises as Exercise[]),
    sessions: parsed.sessions as AppData["sessions"],
    settings: {
      restSeconds:
        typeof settings.restSeconds === "number" && settings.restSeconds > 0
          ? settings.restSeconds
          : 90,
      onboardedAt:
        typeof settings.onboardedAt === "number" ? settings.onboardedAt : null,
    },
  };
}

export function loadData(): AppData {
  if (typeof window === "undefined") return emptyData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return parseData(raw) ?? emptyData();
  } catch {
    // Safari em navegação privada lança ao ler storage. Perder o
    // histórico é ruim; quebrar a tela inteira é pior.
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // cota estourada ou storage bloqueado — a sessão em curso continua
    // na memória, só não sobrevive ao reload.
  }
}

/** ID curto e único o bastante para dados de um aparelho só. */
export function newId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
