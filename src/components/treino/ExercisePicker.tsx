"use client";

import { useMemo, useState } from "react";
import type { Exercise } from "@/treino/types";
import { GROUP_LABEL, MEASURE_LABEL } from "@/treino/library";

/*
 * Escolha de exercício. Ordena por uso recente porque um adolescente com
 * treino ABC repete os mesmos 6 a 8 exercícios — busca alfabética faria
 * ele rolar a lista toda toda vez.
 */

interface Props {
  exercises: Exercise[];
  /** ids já presentes na sessão, para não oferecer duplicado */
  usedIds: string[];
  /** ids em ordem de uso recente */
  recentIds: string[];
  onPick: (exerciseId: string) => void;
  onClose: () => void;
}

export function ExercisePicker({
  exercises,
  usedIds,
  recentIds,
  onPick,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");

  const options = useMemo(() => {
    const used = new Set(usedIds);
    const rank = new Map(recentIds.map((id, i) => [id, i]));
    return exercises
      .filter((e) => !e.archived && !used.has(e.id))
      .filter((e) =>
        query.trim()
          ? e.name.toLowerCase().includes(query.trim().toLowerCase())
          : true,
      )
      .sort((a, b) => {
        const ra = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const rb = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        if (ra !== rb) return ra - rb;
        return a.name.localeCompare(b.name, "pt-BR");
      });
  }, [exercises, usedIds, recentIds, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Escolher exercício"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-ink/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mx-auto flex max-h-[80dvh] w-full max-w-lg flex-col rounded-t-2xl border-t border-ink-4 bg-ink-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-ink-4 p-3">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar exercício"
            aria-label="Buscar exercício"
            className="w-full rounded-xl border border-ink-4 bg-ink px-3 py-2.5 outline-none placeholder:text-ash focus:border-ash"
          />
          <button
            type="button"
            onClick={onClose}
            className="tap shrink-0 px-2 text-sm text-ash"
          >
            Fechar
          </button>
        </div>

        <ul className="overflow-y-auto p-2 pad-safe-bottom">
          {options.map((exercise) => (
            <li key={exercise.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(exercise.id);
                  onClose();
                }}
                className="tap w-full rounded-xl px-3 py-3 text-left transition-colors hover:bg-ink-3"
              >
                <span className="block">{exercise.name}</span>
                <span className="type-meta text-ash">
                  {GROUP_LABEL[exercise.group]} ·{" "}
                  {MEASURE_LABEL[exercise.measure]} · alvo{" "}
                  {exercise.target.sets}×{exercise.target.value}
                </span>
              </button>
            </li>
          ))}
          {!options.length && (
            <li className="px-3 py-8 text-center type-meta text-ash">
              Nenhum exercício encontrado. Você pode criar um na aba
              Exercícios.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
