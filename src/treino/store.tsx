"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import type { AppData, Exercise, Session, SetEntry } from "./types";
import { emptyData, loadData, newId, saveData } from "./storage";
import { todayISO } from "./progression";

/* ------------------------------------------------------------------ *
 *  Estado do app
 *
 *  Um reducer só, com o AppData inteiro. O dado de um adolescente que
 *  treina 3x por semana durante anos cabe em poucas centenas de KB —
 *  não há o que ganhar fatiando o estado, e há muito a perder em
 *  consistência (sessão, exercício e série se referenciam).
 * ------------------------------------------------------------------ */

type Action =
  | { type: "hydrate"; data: AppData }
  | { type: "start_session"; date: string }
  | { type: "end_session"; sessionId: string }
  | { type: "delete_session"; sessionId: string }
  | { type: "patch_session"; sessionId: string; patch: Partial<Session> }
  | { type: "add_entry"; sessionId: string; exerciseId: string }
  | { type: "remove_entry"; sessionId: string; entryId: string }
  | { type: "patch_entry"; sessionId: string; entryId: string; note: string }
  | { type: "add_set"; sessionId: string; entryId: string; set: Omit<SetEntry, "id"> }
  | {
      type: "patch_set";
      sessionId: string;
      entryId: string;
      setId: string;
      patch: Partial<Omit<SetEntry, "id">>;
    }
  | { type: "delete_set"; sessionId: string; entryId: string; setId: string }
  | { type: "save_exercise"; exercise: Exercise }
  | { type: "archive_exercise"; exerciseId: string; archived: boolean }
  | { type: "delete_exercise"; exerciseId: string }
  | { type: "patch_settings"; patch: Partial<AppData["settings"]> }
  | { type: "replace"; data: AppData };

function mapSession(
  data: AppData,
  sessionId: string,
  fn: (session: Session) => Session,
): AppData {
  return {
    ...data,
    sessions: data.sessions.map((s) => (s.id === sessionId ? fn(s) : s)),
  };
}

function mapEntry(
  data: AppData,
  sessionId: string,
  entryId: string,
  fn: (entry: Session["entries"][number]) => Session["entries"][number],
): AppData {
  return mapSession(data, sessionId, (session) => ({
    ...session,
    entries: session.entries.map((e) => (e.id === entryId ? fn(e) : e)),
  }));
}

function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case "hydrate":
    case "replace":
      return action.data;

    case "start_session": {
      // Duas sessões no mesmo dia bagunçariam frequência e resumo
      // semanal; continuar a existente é o que o usuário quer dizer com
      // "iniciar treino" às 19h de um dia em que já treinou às 7h.
      const existing = data.sessions.find((s) => s.date === action.date);
      if (existing) return data;
      const session: Session = {
        id: newId("ses"),
        date: action.date,
        startedAt: Date.now(),
        entries: [],
      };
      return { ...data, sessions: [...data.sessions, session] };
    }

    case "end_session":
      return mapSession(data, action.sessionId, (s) => ({
        ...s,
        endedAt: Date.now(),
      }));

    case "delete_session":
      return {
        ...data,
        sessions: data.sessions.filter((s) => s.id !== action.sessionId),
      };

    case "patch_session":
      return mapSession(data, action.sessionId, (s) => ({
        ...s,
        ...action.patch,
      }));

    case "add_entry": {
      const session = data.sessions.find((s) => s.id === action.sessionId);
      if (!session) return data;
      if (session.entries.some((e) => e.exerciseId === action.exerciseId)) {
        return data;
      }
      return mapSession(data, action.sessionId, (s) => ({
        ...s,
        entries: [
          ...s.entries,
          { id: newId("ent"), exerciseId: action.exerciseId, sets: [] },
        ],
      }));
    }

    case "remove_entry":
      return mapSession(data, action.sessionId, (s) => ({
        ...s,
        entries: s.entries.filter((e) => e.id !== action.entryId),
      }));

    case "patch_entry":
      return mapEntry(data, action.sessionId, action.entryId, (e) => ({
        ...e,
        note: action.note,
      }));

    case "add_set":
      return mapEntry(data, action.sessionId, action.entryId, (e) => ({
        ...e,
        sets: [...e.sets, { ...action.set, id: newId("set") }],
      }));

    case "patch_set":
      return mapEntry(data, action.sessionId, action.entryId, (e) => ({
        ...e,
        sets: e.sets.map((s) =>
          s.id === action.setId ? { ...s, ...action.patch } : s,
        ),
      }));

    case "delete_set":
      return mapEntry(data, action.sessionId, action.entryId, (e) => ({
        ...e,
        sets: e.sets.filter((s) => s.id !== action.setId),
      }));

    case "save_exercise": {
      const exists = data.exercises.some((e) => e.id === action.exercise.id);
      return {
        ...data,
        exercises: exists
          ? data.exercises.map((e) =>
              e.id === action.exercise.id ? action.exercise : e,
            )
          : [...data.exercises, action.exercise],
      };
    }

    case "archive_exercise":
      return {
        ...data,
        exercises: data.exercises.map((e) =>
          e.id === action.exerciseId ? { ...e, archived: action.archived } : e,
        ),
      };

    case "delete_exercise": {
      // Apagar de verdade só quando não há histórico. Com histórico, o
      // registro passado ficaria órfão e o gráfico mentiria — arquiva.
      const used = data.sessions.some((s) =>
        s.entries.some((e) => e.exerciseId === action.exerciseId),
      );
      if (used) {
        return {
          ...data,
          exercises: data.exercises.map((e) =>
            e.id === action.exerciseId ? { ...e, archived: true } : e,
          ),
        };
      }
      return {
        ...data,
        exercises: data.exercises.filter((e) => e.id !== action.exerciseId),
      };
    }

    case "patch_settings":
      return { ...data, settings: { ...data.settings, ...action.patch } };
  }
}

interface StoreValue {
  data: AppData;
  dispatch: (action: Action) => void;
  /** false até o localStorage ser lido — evita render com dado vazio */
  hydrated: boolean;
  exerciseById: (id: string) => Exercise | undefined;
  todaySession: Session | undefined;
  sessionsDesc: Session[];
}

const StoreContext = createContext<StoreValue | null>(null);

export function TreinoProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, null, emptyData);
  /*
   * `hydrated` precisa ser ESTADO, não ref.
   *
   * Com um ref marcado dentro do efeito de hidratação, o efeito de
   * gravação — que roda logo depois, no MESMO commit — via o ref já em
   * `true` enquanto `data` ainda era o estado inicial vazio, e gravava
   * vazio por cima do histórico salvo. Em StrictMode o efeito monta duas
   * vezes: a segunda leitura pegava o vazio recém-gravado e o histórico
   * sumia de verdade. Fora do StrictMode a janela é curta (o commit
   * seguinte regravava o dado certo), mas ainda assim é uma janela em
   * que fechar a aba custa meses de registro.
   *
   * Como estado, os dois updates entram no mesmo commit: o efeito de
   * gravação só vê `hydrated === true` num render em que `data` já é o
   * dado carregado.
   */
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    dispatch({ type: "hydrate", data: loadData() });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveData(data);
  }, [data, hydrated]);

  const value = useMemo<StoreValue>(() => {
    const today = todayISO();
    return {
      data,
      dispatch,
      hydrated,
      exerciseById: (id) => data.exercises.find((e) => e.id === id),
      todaySession: data.sessions.find((s) => s.date === today),
      sessionsDesc: [...data.sessions].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    };
  }, [data, hydrated]);

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useTreino(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useTreino precisa estar dentro de <TreinoProvider>");
  return ctx;
}
