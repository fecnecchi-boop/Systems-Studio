"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Exercise } from "@/treino/types";
import { useTreino } from "@/treino/store";
import { MEASURE_LABEL, isTimed } from "@/treino/library";
import { STORAGE_KEY, parseData } from "@/treino/storage";
import { todayISO } from "@/treino/progression";
import { ExerciseForm } from "@/components/treino/ExerciseForm";

/*
 * Biblioteca + ajustes. Os ajustes moram aqui em vez de numa quinta aba
 * porque são raros: descanso padrão se configura uma vez, backup se faz
 * de vez em quando. Uma aba permanente para isso roubaria espaço do
 * polegar sem ganhar nada.
 */
export default function ExerciciosPage() {
  const { data, dispatch, hydrated } = useTreino();
  const [creating, setCreating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const session of data.sessions) {
      for (const entry of session.entries) {
        map.set(entry.exerciseId, (map.get(entry.exerciseId) ?? 0) + 1);
      }
    }
    return map;
  }, [data.sessions]);

  const groups = useMemo(() => {
    const active = data.exercises.filter((e) => !e.archived);
    return {
      core_isolado: active.filter((e) => e.group === "core_isolado"),
      composto: active.filter((e) => e.group === "composto"),
      archived: data.exercises.filter((e) => e.archived),
    };
  }, [data.exercises]);

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `treino-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = async (file: File) => {
    const parsed = parseData(await file.text());
    if (!parsed) {
      setImportMsg("Arquivo inválido. Nada foi alterado.");
      return;
    }
    if (
      !window.confirm(
        `Importar substitui TODO o histórico atual (${data.sessions.length} sessões) pelo do arquivo (${parsed.sessions.length} sessões). Não dá para desfazer. Continuar?`,
      )
    ) {
      return;
    }
    dispatch({ type: "replace", data: parsed });
    setImportMsg(`Importado: ${parsed.sessions.length} sessões.`);
  };

  return (
    <div className="py-6">
      <h1 className="type-lg stretch-tight">Exercícios</h1>

      {creating ? (
        <div className="mt-4">
          <ExerciseForm
            onSave={(exercise) => {
              dispatch({ type: "save_exercise", exercise });
              setCreating(false);
            }}
            onCancel={() => setCreating(false)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="tap mt-4 w-full rounded-xl border border-dashed border-ink-4 px-4 py-3 text-bone-3 transition-colors hover:border-ash hover:text-bone"
        >
          + Criar exercício
        </button>
      )}

      <Group
        title="Core isolado"
        exercises={groups.core_isolado}
        counts={counts}
      />
      <Group
        title="Compostos que exigem core"
        exercises={groups.composto}
        counts={counts}
      />

      {groups.archived.length > 0 && (
        <section className="mt-8">
          <h2 className="type-label text-ash">Arquivados</h2>
          <ul className="mt-2 space-y-1">
            {groups.archived.map((exercise) => (
              <li
                key={exercise.id}
                className="flex items-center gap-2 rounded-xl border border-ink-4 px-3 py-2"
              >
                <span className="flex-1 text-sm text-ash">{exercise.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: "archive_exercise",
                      exerciseId: exercise.id,
                      archived: false,
                    })
                  }
                  className="type-label text-bone-3 underline underline-offset-4"
                >
                  restaurar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ------------------------- ajustes ------------------------- */}
      <section className="mt-10 border-t border-ink-4 pt-6">
        <h2 className="type-label text-ash">Ajustes</h2>

        <div className="mt-3">
          <label htmlFor="rest" className="text-sm">
            Descanso padrão entre séries
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="rest"
              type="number"
              inputMode="numeric"
              min={15}
              step={15}
              value={data.settings.restSeconds}
              onChange={(e) =>
                dispatch({
                  type: "patch_settings",
                  patch: { restSeconds: Math.max(15, Number(e.target.value)) },
                })
              }
              className="bare-number nums w-24 rounded-xl border border-ink-4 bg-ink-2 px-3 py-2.5 text-center outline-none focus:border-ash"
            />
            <span className="type-meta text-ash">
              segundos · core e isolados costumam pedir 60–90; agachamento e
              terra, 2 a 3 minutos
            </span>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm">Backup dos dados</p>
          <p className="type-meta mt-1 text-ash">
            O histórico existe só neste navegador. Trocar de celular, limpar
            os dados do site ou usar aba anônima apaga tudo. Exportar de vez
            em quando é o que evita perder meses de registro.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={exportData}
              className="tap flex-1 rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-bone-3 transition-colors hover:border-ash hover:text-bone"
            >
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="tap flex-1 rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-bone-3 transition-colors hover:border-ash hover:text-bone"
            >
              Importar JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importData(file);
                e.target.value = "";
              }}
            />
          </div>
          {importMsg && (
            <p className="type-meta mt-2 text-bone-3">{importMsg}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "Apagar TODO o histórico e voltar à biblioteca inicial? Não dá para desfazer. Exporte antes se quiser guardar.",
              )
            ) {
              window.localStorage.removeItem(STORAGE_KEY);
              window.location.reload();
            }
          }}
          className="tap mt-6 w-full rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-ash transition-colors hover:border-ash hover:text-bone"
        >
          Apagar todos os dados
        </button>
      </section>
    </div>
  );
}

function Group({
  title,
  exercises,
  counts,
}: {
  title: string;
  exercises: Exercise[];
  counts: Map<string, number>;
}) {
  if (!exercises.length) return null;
  return (
    <section className="mt-8">
      <h2 className="type-label text-ash">{title}</h2>
      <ul className="mt-2 space-y-2">
        {exercises.map((exercise) => {
          const n = counts.get(exercise.id) ?? 0;
          return (
            <li key={exercise.id}>
              <Link
                href={`/treino/exercicios/${exercise.id}`}
                className="block rounded-xl border border-ink-4 p-3 transition-colors hover:border-ash"
              >
                <p className="font-medium">{exercise.name}</p>
                <p className="type-meta mt-1 text-ash">
                  {MEASURE_LABEL[exercise.measure]} · alvo{" "}
                  {exercise.target.sets}×{exercise.target.value}
                  {isTimed(exercise.measure) ? "s" : " reps"} ·{" "}
                  {n > 0 ? `${n} sessõe${n === 1 ? "" : "s"}` : "sem registro"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
