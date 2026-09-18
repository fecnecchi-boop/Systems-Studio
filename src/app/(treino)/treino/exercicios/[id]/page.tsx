"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useTreino } from "@/treino/store";
import { GROUP_LABEL, MEASURE_LABEL, isLoaded, isTimed } from "@/treino/library";
import {
  buildHistory,
  detectPlateau,
  formatDateShort,
  formatKg,
  formatNumber,
  formatSeconds,
  mondayOf,
  parseISO,
  personalRecords,
  suggestNext,
  toISO,
} from "@/treino/progression";
import { LoadChart, VolumeChart, type Point } from "@/components/treino/ProgressChart";
import { ExerciseForm } from "@/components/treino/ExerciseForm";

/*
 * Progressão de um exercício.
 *
 * Dois gráficos, um eixo cada. Carga e volume têm escalas diferentes e
 * NÃO dividem eixo — juntar os dois num eixo duplo faria qualquer par de
 * curvas parecer correlacionado. Abaixo dos gráficos vem o histórico
 * completo em texto: é o que torna o dado auditável para quem não
 * consegue ler o gráfico, e é onde a checagem de "esse número está
 * certo?" acontece.
 */
export default function ExercicioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, dispatch, hydrated } = useTreino();
  const [editing, setEditing] = useState(false);

  const exercise = data.exercises.find((e) => e.id === id);

  const history = useMemo(
    () => (exercise ? buildHistory(data.sessions, exercise) : []),
    [data.sessions, exercise],
  );

  const analysis = useMemo(() => {
    if (!exercise) return null;
    return {
      suggestion: suggestNext(history, exercise),
      plateau: detectPlateau(history, exercise),
      records: personalRecords(history, exercise),
    };
  }, [exercise, history]);

  /*
   * Pontos do gráfico de carga. Em exercício sem peso externo o eixo Y
   * passa a ser a métrica que de fato progride (segundos ou reps) — um
   * gráfico de carga zerada não informaria nada.
   */
  const loadPoints = useMemo<Point[]>(() => {
    if (!exercise) return [];
    const timed = isTimed(exercise.measure);
    const loaded = isLoaded(exercise.measure);
    const pick = (m: (typeof history)[number]["metrics"]) =>
      loaded ? (m.topWeightKg ?? 0) : timed ? m.bestSeconds : m.bestReps;

    let running = 0;
    return history.map((point) => {
      const y = pick(point.metrics);
      // recorde = primeira vez que este número foi atingido
      const isRecord = y > running;
      if (isRecord) running = y;
      return {
        x: parseISO(point.date).getTime(),
        y,
        label: formatDateShort(point.date),
        caption: `${point.metrics.sets} séries${
          point.metrics.hitTarget ? " · alvo batido" : ""
        }${isRecord ? " · recorde" : ""}`,
        highlight: isRecord,
      };
    });
  }, [exercise, history]);

  /*
   * Volume por semana. Semanas sem treino entram com zero em vez de
   * sumirem: uma semana em branco é informação, e omiti-la faria duas
   * semanas distantes parecerem consecutivas.
   */
  const volumePoints = useMemo<Point[]>(() => {
    if (!exercise || !history.length) return [];
    const timed = isTimed(exercise.measure);
    const weighted = exercise.measure === "weight_reps";

    const byWeek = new Map<string, number>();
    for (const point of history) {
      const week = mondayOf(point.date);
      const value = weighted
        ? point.metrics.volumeKg
        : timed
          ? point.metrics.totalSeconds
          : point.metrics.totalReps;
      byWeek.set(week, (byWeek.get(week) ?? 0) + value);
    }

    const first = mondayOf(history[0].date);
    const last = mondayOf(history[history.length - 1].date);
    const weeks: string[] = [];
    const cursor = parseISO(first);
    while (toISO(cursor) <= last && weeks.length < 26) {
      weeks.push(toISO(cursor));
      cursor.setDate(cursor.getDate() + 7);
    }

    /*
     * Oito semanas, não doze. Com doze barras num celular cada rótulo
     * cabia só o dia — e uma sequência "24, 31, 7, 14" sem o mês faz o
     * eixo parecer fora de ordem. Oito semanas ainda são dois meses de
     * leitura, e o rótulo cabe inteiro.
     */
    return weeks.slice(-8).map((week) => ({
      x: parseISO(week).getTime(),
      y: Math.round((byWeek.get(week) ?? 0) * 100) / 100,
      label: formatDateShort(week),
      caption: `Semana de ${formatDateShort(week)}`,
    }));
  }, [exercise, history]);

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  if (!exercise || !analysis) {
    return (
      <div className="py-6">
        <Link
          href="/treino/exercicios"
          className="type-label text-ash underline underline-offset-4"
        >
          ← Exercícios
        </Link>
        <p className="mt-6 text-sm text-bone-3">Exercício não encontrado.</p>
      </div>
    );
  }

  const timed = isTimed(exercise.measure);
  const loaded = isLoaded(exercise.measure);
  const usedInSessions = history.length > 0;

  const loadTitle = loaded
    ? "Carga por sessão (kg)"
    : timed
      ? "Melhor tempo por sessão (s)"
      : "Melhor série por sessão (reps)";
  const volumeTitle =
    exercise.measure === "weight_reps"
      ? "Volume por semana (séries × reps × peso, kg)"
      : timed
        ? "Tempo total por semana (s)"
        : "Reps totais por semana";

  const formatLoad = loaded
    ? (n: number) => formatKg(n)
    : timed
      ? (n: number) => formatSeconds(n)
      : (n: number) => `${formatNumber(n)}`;
  const formatVolume =
    exercise.measure === "weight_reps"
      ? (n: number) => formatKg(n)
      : timed
        ? (n: number) => formatSeconds(n)
        : (n: number) => `${formatNumber(n)} reps`;

  return (
    <div className="py-6">
      <Link
        href="/treino/exercicios"
        className="type-label text-ash underline underline-offset-4"
      >
        ← Exercícios
      </Link>

      <header className="mt-4">
        <h1 className="type-lg stretch-tight">{exercise.name}</h1>
        <p className="type-meta mt-1 text-ash">
          {GROUP_LABEL[exercise.group]} · {MEASURE_LABEL[exercise.measure]} ·
          alvo {exercise.target.sets}×{exercise.target.value}
          {timed ? "s" : " reps"}
          {loaded && ` · sobe de ${formatNumber(exercise.incrementKg)} em ${formatNumber(exercise.incrementKg)} kg`}
        </p>
        {exercise.note && (
          <p className="mt-2 text-sm text-bone-3">{exercise.note}</p>
        )}
      </header>

      {/* ---------------- próxima sessão ---------------- */}
      <section className="mt-6 rounded-2xl border border-ink-4 p-4">
        <p className="type-label text-ash">Próxima sessão</p>
        <p className="nums mt-1 text-xl">
          {analysis.suggestion.weightKg !== null &&
            `${formatKg(analysis.suggestion.weightKg)} · `}
          {analysis.suggestion.sets}×{analysis.suggestion.value}
          {timed ? "s" : ""}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-bone-3">
          {analysis.suggestion.reason}
        </p>
      </section>

      {analysis.plateau.stuck && (
        <p className="mt-3 rounded-2xl border border-ash/40 px-4 py-3 text-sm leading-relaxed text-bone-3">
          <span className="type-label text-bone">Platô · </span>
          {analysis.plateau.reason}
        </p>
      )}

      {/* ---------------- recordes ---------------- */}
      {analysis.records.length > 0 && (
        <section className="mt-6">
          <h2 className="type-label text-ash">Recordes pessoais</h2>
          <ul className="mt-2 space-y-1">
            {analysis.records.map((record) => (
              <li
                key={record.label}
                className="flex items-baseline gap-2 rounded-xl border border-ink-4 px-3 py-2"
              >
                <span className="type-label flex-1 text-ash">
                  {record.label}
                </span>
                <span className="nums text-sm">{record.value}</span>
                <span className="type-meta text-ash">
                  {formatDateShort(record.date)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------- gráficos ---------------- */}
      <section className="mt-8">
        <h2 className="type-label text-ash">Progressão</h2>
        <LoadChart
          title={loadTitle}
          points={loadPoints}
          format={formatLoad}
          empty="Duas sessões registradas e o gráfico aparece. Com uma só não existe evolução para desenhar."
        />
        <p className="type-meta mt-1 text-ash">
          Ponto preenchido com anel = recorde. A marcação é por forma, não por
          cor, para funcionar em qualquer tipo de visão.
        </p>
        <VolumeChart
          title={volumeTitle}
          points={volumePoints}
          format={formatVolume}
          empty="Sem sessões registradas neste exercício."
        />
      </section>

      {/* ---------------- histórico completo ---------------- */}
      <section className="mt-8">
        <h2 className="type-label text-ash">
          Histórico completo ({history.length})
        </h2>
        {history.length ? (
          <ul className="mt-2 space-y-1">
            {[...history].reverse().map((point) => (
              <li key={point.sessionId}>
                <Link
                  href={`/treino/historico/${point.sessionId}`}
                  className="flex items-baseline gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-ink-2"
                >
                  {/*
                    Data curta e volume numa segunda linha. Tudo numa
                    linha só não cabe em 320px: quebrava no meio do
                    número e empurrava o selo de alvo, o que parecia
                    defeito. Duas linhas por decisão lê melhor do que uma
                    linha que quebra sozinha.
                  */}
                  <span className="type-meta w-14 shrink-0 text-ash">
                    {formatDateShort(point.date)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="nums block text-sm">
                      {loaded &&
                        point.metrics.topWeightKg !== null &&
                        `${formatKg(point.metrics.topWeightKg)} · `}
                      {/*
                        Nível SUSTENTADO, não a melhor série. Com séries
                        de 8, 8 e 6 a linha dizia "3×8" e ficava sem o
                        selo de alvo ao lado — duas informações que se
                        contradizem na mesma linha. "3×6" é o que o
                        usuário de fato manteve nas três séries.
                      */}
                      {point.metrics.sets}×
                      {timed
                        ? formatSeconds(point.metrics.completedValue)
                        : point.metrics.completedValue}
                    </span>
                    {exercise.measure === "weight_reps" &&
                      point.metrics.volumeKg > 0 && (
                        <span className="nums block text-xs text-ash">
                          volume {formatKg(point.metrics.volumeKg)}
                        </span>
                      )}
                  </span>
                  {point.metrics.hitTarget && (
                    <span className="type-label shrink-0 text-bone-3">alvo</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-meta mt-2 text-ash">
            Nenhuma sessão com este exercício ainda.
          </p>
        )}
      </section>

      {/* ---------------- edição ---------------- */}
      <section className="mt-10 border-t border-ink-4 pt-6">
        {editing ? (
          <ExerciseForm
            exercise={exercise}
            onSave={(next) => {
              dispatch({ type: "save_exercise", exercise: next });
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="tap flex-1 rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-bone-3 transition-colors hover:border-ash hover:text-bone"
            >
              Editar exercício
            </button>
            <button
              type="button"
              onClick={() => {
                const message = usedInSessions
                  ? `${exercise.name} tem ${history.length} sessões registradas, então ele será arquivado em vez de apagado — assim o histórico continua íntegro. Arquivar?`
                  : `Apagar ${exercise.name} da biblioteca?`;
                if (window.confirm(message)) {
                  dispatch({
                    type: "delete_exercise",
                    exerciseId: exercise.id,
                  });
                }
              }}
              className="tap flex-1 rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-ash transition-colors hover:border-ash hover:text-bone"
            >
              {usedInSessions ? "Arquivar" : "Excluir"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
