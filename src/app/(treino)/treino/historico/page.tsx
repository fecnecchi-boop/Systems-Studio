"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useTreino } from "@/treino/store";
import {
  entryMetrics,
  formatDateLong,
  formatDateShort,
  formatKg,
  formatSeconds,
  mondayOf,
  weeklySummaries,
} from "@/treino/progression";

/*
 * Histórico. Agrupado por semana porque é assim que a progressão é
 * avaliada — sessão isolada não diz nada, três sessões numa semana
 * dizem. O resumo semanal fica no topo de cada bloco, não numa tela
 * separada que ninguém abre.
 */
export default function HistoricoPage() {
  const { data, hydrated, sessionsDesc, exerciseById } = useTreino();

  const weeks = useMemo(
    () => weeklySummaries(data).slice().reverse(),
    [data],
  );

  // A mesma função que monta o resumo semanal decide o balde aqui — duas
  // definições de "semana" acabariam discordando numa virada de mês.
  const byWeek = useMemo(() => {
    const map = new Map<string, typeof sessionsDesc>();
    for (const session of sessionsDesc) {
      const key = mondayOf(session.date);
      map.set(key, [...(map.get(key) ?? []), session]);
    }
    return map;
  }, [sessionsDesc]);

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  return (
    <div className="py-6">
      <h1 className="type-lg stretch-tight">Histórico</h1>

      {!sessionsDesc.length && (
        <p className="type-meta mt-6 text-ash">
          Nenhuma sessão registrada ainda. Comece pela aba Hoje.
        </p>
      )}

      <div className="mt-6 space-y-8">
        {weeks.map((week) => {
          const sessions = byWeek.get(week.weekStart) ?? [];
          if (!sessions.length) return null;
          return (
            <section key={week.weekStart}>
              <header className="border-b border-ink-4 pb-2">
                <h2 className="type-label text-ash">
                  Semana de {formatDateShort(week.weekStart)}
                </h2>
                <p className="nums mt-1 text-sm text-bone-3">
                  {week.sessions} sessõe{week.sessions === 1 ? "" : "s"}
                  {week.volumeKg > 0 && ` · ${formatKg(week.volumeKg)}`}
                  {week.totalReps > 0 && ` · ${week.totalReps} reps`}
                  {week.totalSeconds > 0 &&
                    ` · ${formatSeconds(week.totalSeconds)}`}
                </p>
                {week.improved.length > 0 && (
                  <p className="type-meta mt-1 text-ash">
                    subiram:{" "}
                    {week.improved
                      .map((i) => `${i.name} (${i.detail})`)
                      .join(" · ")}
                  </p>
                )}
              </header>

              <ul className="mt-3 space-y-2">
                {sessions.map((session) => {
                  const sets = session.entries.reduce(
                    (n, e) => n + e.sets.length,
                    0,
                  );
                  const volume = session.entries.reduce((sum, entry) => {
                    const exercise = exerciseById(entry.exerciseId);
                    return exercise
                      ? sum + entryMetrics(entry, exercise).volumeKg
                      : sum;
                  }, 0);
                  return (
                    <li key={session.id}>
                      <Link
                        href={`/treino/historico/${session.id}`}
                        className="block rounded-xl border border-ink-4 p-3 transition-colors hover:border-ash"
                      >
                        <p className="font-medium">
                          {formatDateLong(session.date)}
                        </p>
                        <p className="type-meta mt-1 text-ash">
                          {session.entries.length} exercício
                          {session.entries.length === 1 ? "" : "s"} · {sets}{" "}
                          série{sets === 1 ? "" : "s"}
                          {volume > 0 && ` · ${formatKg(volume)}`}
                        </p>
                        <p className="type-meta mt-1 truncate text-ash">
                          {session.entries
                            .map((e) => exerciseById(e.exerciseId)?.name)
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
