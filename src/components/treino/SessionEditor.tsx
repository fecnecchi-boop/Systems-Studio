"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SetEntry } from "@/treino/types";
import { useTreino } from "@/treino/store";
import { isLoaded, isTimed } from "@/treino/library";
import {
  buildHistory,
  detectPlateau,
  entryMetrics,
  formatDateLong,
  formatKg,
  formatSet,
  suggestNext,
} from "@/treino/progression";
import { SetLogger } from "./SetLogger";
import { ExercisePicker } from "./ExercisePicker";
import { RestTimer } from "./RestTimer";

/*
 * Editor de uma sessão. O mesmo componente serve a tela Hoje e a tela de
 * uma sessão passada no Histórico — a única diferença é `live`, que liga
 * o timer de descanso. Registro e correção precisam ser a mesma coisa:
 * quem esquece de anotar a terceira série na hora vai anotar depois, e
 * se corrigir for uma tela diferente, ele não corrige.
 */

interface Props {
  sessionId: string;
  live?: boolean;
}

export function SessionEditor({ sessionId, live = false }: Props) {
  const { data, dispatch, exerciseById } = useTreino();
  const [picking, setPicking] = useState(false);
  const [editingSet, setEditingSet] = useState<string | null>(null);
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);

  const session = data.sessions.find((s) => s.id === sessionId);

  // ordem de uso recente, para o seletor de exercício
  const recentIds = useMemo(() => {
    const seen: string[] = [];
    for (const s of [...data.sessions].sort((a, b) =>
      b.date.localeCompare(a.date),
    )) {
      for (const e of s.entries) if (!seen.includes(e.exerciseId)) seen.push(e.exerciseId);
    }
    return seen;
  }, [data.sessions]);

  /*
   * Histórico SEM a sessão atual. Se a sessão de hoje entrasse na conta,
   * a sugestão se basearia nas séries que o usuário acabou de fazer e
   * mudaria de valor no meio do exercício.
   */
  const priorSessions = useMemo(
    () => data.sessions.filter((s) => s.id !== sessionId),
    [data.sessions, sessionId],
  );

  if (!session) {
    return (
      <p className="type-meta mt-8 text-ash">Sessão não encontrada.</p>
    );
  }

  const startRest = () => {
    if (!live) return;
    setRestEndsAt(Date.now() + data.settings.restSeconds * 1000);
  };

  return (
    <>
      <ul className="space-y-4">
        {session.entries.map((entry) => {
          const exercise = exerciseById(entry.exerciseId);
          if (!exercise) return null;

          const history = buildHistory(priorSessions, exercise);
          const suggestion = suggestNext(history, exercise);
          const plateau = detectPlateau(history, exercise);
          const metrics = entryMetrics(entry, exercise);
          const lastSet = entry.sets[entry.sets.length - 1] ?? null;
          const loaded = isLoaded(exercise.measure);
          const timed = isTimed(exercise.measure);

          return (
            <li
              key={entry.id}
              className="rounded-2xl border border-ink-4 bg-ink-2/40 p-3"
            >
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <Link
                    href={`/treino/exercicios/${exercise.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {exercise.name}
                  </Link>
                  <p className="type-meta text-ash">
                    alvo {exercise.target.sets}×{exercise.target.value}
                    {timed ? "s" : " reps"}
                    {metrics.sets > 0 && (
                      <>
                        {" · "}
                        {metrics.sets} série{metrics.sets === 1 ? "" : "s"} feita
                        {metrics.sets === 1 ? "" : "s"}
                        {metrics.hitTarget && " · alvo batido"}
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: "remove_entry",
                      sessionId,
                      entryId: entry.id,
                    })
                  }
                  className="tap shrink-0 px-2 text-ash transition-colors hover:text-bone"
                  aria-label={`Remover ${exercise.name} da sessão`}
                >
                  ✕
                </button>
              </div>

              {/* sugestão + o porquê, que é requisito e não enfeite */}
              <div className="mt-2 rounded-xl border border-ink-4 px-3 py-2">
                <div className="flex items-center gap-2">
                  <p className="nums flex-1 text-sm">
                    <span className="text-ash">
                      {suggestion.kind === "increase"
                        ? "Subir para "
                        : suggestion.kind === "first"
                          ? "Sugestão inicial "
                          : "Manter "}
                    </span>
                    {suggestion.weightKg !== null &&
                      `${formatKg(suggestion.weightKg)} · `}
                    {suggestion.sets}×{suggestion.value}
                    {timed ? "s" : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenWhy(openWhy === entry.id ? null : entry.id)
                    }
                    aria-expanded={openWhy === entry.id}
                    className="type-label shrink-0 text-ash underline underline-offset-4"
                  >
                    por quê?
                  </button>
                </div>
                {openWhy === entry.id && (
                  <p className="mt-2 text-sm leading-relaxed text-bone-3">
                    {suggestion.reason}
                  </p>
                )}
              </div>

              {plateau.stuck && (
                <p className="mt-2 rounded-xl border border-ash/40 px-3 py-2 text-sm leading-relaxed text-bone-3">
                  <span className="type-label text-bone">Platô · </span>
                  {plateau.reason}
                </p>
              )}

              {/* séries já registradas */}
              {entry.sets.length > 0 && (
                <ol className="mt-3 space-y-1">
                  {entry.sets.map((set, i) => (
                    <li key={set.id}>
                      {editingSet === set.id ? (
                        <SetEditRow
                          set={set}
                          loaded={loaded}
                          timed={timed}
                          step={exercise.incrementKg > 0 ? exercise.incrementKg : 1.25}
                          onSave={(patch) => {
                            dispatch({
                              type: "patch_set",
                              sessionId,
                              entryId: entry.id,
                              setId: set.id,
                              patch,
                            });
                            setEditingSet(null);
                          }}
                          onDelete={() => {
                            dispatch({
                              type: "delete_set",
                              sessionId,
                              entryId: entry.id,
                              setId: set.id,
                            });
                            setEditingSet(null);
                          }}
                          onCancel={() => setEditingSet(null)}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingSet(set.id)}
                          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-ink-3"
                        >
                          <span className="nums w-5 text-xs text-ash">
                            {i + 1}
                          </span>
                          <span className="nums flex-1 text-sm">
                            {formatSet(set, exercise)}
                          </span>
                          {set.rpe !== null && (
                            <span className="type-label text-ash">
                              RPE {set.rpe}
                            </span>
                          )}
                          <span className="type-label text-ash">editar</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              <SetLogger
                exercise={exercise}
                suggestion={suggestion}
                lastSet={lastSet}
                onLog={(set) => {
                  dispatch({
                    type: "add_set",
                    sessionId,
                    entryId: entry.id,
                    set,
                  });
                  startRest();
                }}
              />
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => setPicking(true)}
        className="tap mt-4 w-full rounded-xl border border-dashed border-ink-4 px-4 py-3 text-bone-3 transition-colors hover:border-ash hover:text-bone"
      >
        + Exercício
      </button>

      <div className="mt-6 border-t border-ink-4 pt-4">
        <label
          htmlFor="session-note"
          className="type-label mb-2 block text-ash"
        >
          Nota da sessão
        </label>
        <textarea
          id="session-note"
          rows={2}
          value={session.note ?? ""}
          onChange={(e) =>
            dispatch({
              type: "patch_session",
              sessionId,
              patch: { note: e.target.value },
            })
          }
          placeholder="Como foi? Dormiu bem? Alguma dor?"
          className="w-full resize-none rounded-xl border border-ink-4 bg-ink-2 px-3 py-2 text-sm outline-none placeholder:text-ash focus:border-ash"
        />

        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                `Excluir a sessão de ${formatDateLong(session.date)}? Isso apaga todas as séries registradas nela e não dá para desfazer.`,
              )
            ) {
              dispatch({ type: "delete_session", sessionId });
            }
          }}
          className="tap mt-3 w-full rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-ash transition-colors hover:border-ash hover:text-bone"
        >
          Excluir sessão
        </button>
      </div>

      {picking && (
        <ExercisePicker
          exercises={data.exercises}
          usedIds={session.entries.map((e) => e.exerciseId)}
          recentIds={recentIds}
          onPick={(exerciseId) =>
            dispatch({ type: "add_entry", sessionId, exerciseId })
          }
          onClose={() => setPicking(false)}
        />
      )}

      {live && (
        <RestTimer
          endsAt={restEndsAt}
          totalSeconds={data.settings.restSeconds}
          onExtend={(delta) =>
            setRestEndsAt((prev) =>
              prev === null ? null : prev + delta * 1000,
            )
          }
          onDismiss={() => setRestEndsAt(null)}
        />
      )}
    </>
  );
}

/* --------------------- edição de uma série ------------------------ */

function SetEditRow({
  set,
  loaded,
  timed,
  step,
  onSave,
  onDelete,
  onCancel,
}: {
  set: SetEntry;
  loaded: boolean;
  timed: boolean;
  step: number;
  onSave: (patch: Partial<Omit<SetEntry, "id">>) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [weight, setWeight] = useState(set.weightKg ?? 0);
  const [value, setValue] = useState((timed ? set.seconds : set.reps) ?? 0);
  const [rpe, setRpe] = useState(set.rpe);

  return (
    <div className="rounded-xl border border-ash/50 p-2">
      <div className="flex gap-2">
        {loaded && (
          <input
            type="number"
            inputMode="decimal"
            step={step}
            value={weight}
            onChange={(e) => setWeight(Number(e.target.value))}
            aria-label="Peso em kg"
            className="bare-number nums w-full min-w-0 rounded-lg border border-ink-4 bg-ink px-2 py-2 text-center outline-none"
          />
        )}
        <input
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          aria-label={timed ? "Segundos" : "Repetições"}
          className="bare-number nums w-full min-w-0 rounded-lg border border-ink-4 bg-ink px-2 py-2 text-center outline-none"
        />
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={10}
          value={rpe ?? ""}
          placeholder="RPE"
          onChange={(e) =>
            setRpe(e.target.value === "" ? null : Number(e.target.value))
          }
          aria-label="RPE, de 1 a 10"
          className="bare-number nums w-20 shrink-0 rounded-lg border border-ink-4 bg-ink px-2 py-2 text-center outline-none placeholder:text-ash"
        />
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={onDelete}
          className="tap flex-1 rounded-lg border border-ink-4 px-3 py-2 text-sm text-ash"
        >
          Excluir
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="tap flex-1 rounded-lg border border-ink-4 px-3 py-2 text-sm text-bone-3"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() =>
            onSave({
              weightKg: loaded ? weight : null,
              reps: timed ? null : value,
              seconds: timed ? value : null,
              rpe,
            })
          }
          className="tap flex-1 rounded-lg bg-bone px-3 py-2 text-sm font-medium text-ink"
        >
          Salvar
        </button>
      </div>
    </div>
  );
}
