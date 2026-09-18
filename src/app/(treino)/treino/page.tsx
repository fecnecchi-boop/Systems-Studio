"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useTreino } from "@/treino/store";
import {
  consecutiveCoreDays,
  currentWeek,
  daysSinceLastSession,
  formatDateLong,
  formatKg,
  formatSeconds,
  todayISO,
} from "@/treino/progression";
import { SessionEditor } from "@/components/treino/SessionEditor";

/*
 * Hoje — a tela do treino em andamento.
 *
 * Hierarquia: o que o usuário faz agora vem primeiro; o resumo da semana
 * vem depois. No meio de uma série ninguém quer ler estatística.
 */
export default function HojePage() {
  const { data, dispatch, hydrated, todaySession } = useTreino();

  const today = todayISO();
  const week = useMemo(() => currentWeek(data), [data]);
  const since = useMemo(() => daysSinceLastSession(data), [data]);
  const coreStreak = useMemo(() => consecutiveCoreDays(data), [data]);
  const lastSession = useMemo(
    () =>
      [...data.sessions]
        .filter((s) => s.date !== today)
        .sort((a, b) => b.date.localeCompare(a.date))[0],
    [data.sessions, today],
  );

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  return (
    <div className="py-6">
      <header>
        <p className="type-label text-ash">{formatDateLong(today)}</p>
        <h1 className="type-lg mt-1 stretch-tight">
          {todaySession ? "Treino de hoje" : "Hoje"}
        </h1>
      </header>

      {/*
        Aviso de recuperação. Aparece a partir de 2 dias seguidos porque
        a regra é 48h para o mesmo grupo — o abdômen não é exceção, e
        essa é a crença errada mais comum de quem quer core forte.
      */}
      {coreStreak >= 2 && (
        <p className="mt-4 rounded-xl border border-ash/40 px-4 py-3 text-sm leading-relaxed text-bone-3">
          <span className="type-label text-bone">
            {coreStreak} dias seguidos de core ·{" "}
          </span>
          Abdômen é músculo e recupera em 48h como qualquer outro. Treinar
          todo dia não acelera nada — atrapalha a carga subir.
        </p>
      )}

      {!todaySession ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => dispatch({ type: "start_session", date: today })}
            className="tap w-full rounded-2xl bg-bone px-4 py-4 text-lg font-medium text-ink transition-opacity hover:opacity-90"
          >
            Iniciar treino
          </button>

          {lastSession && (
            <div className="mt-6 rounded-2xl border border-ink-4 p-4">
              <p className="type-label text-ash">Último treino</p>
              <p className="mt-1">
                {formatDateLong(lastSession.date)}
                {since !== null && (
                  <span className="text-ash">
                    {" "}
                    · há {since} dia{since === 1 ? "" : "s"}
                  </span>
                )}
              </p>
              <p className="type-meta mt-1 text-ash">
                {lastSession.entries.length} exercício
                {lastSession.entries.length === 1 ? "" : "s"} ·{" "}
                {lastSession.entries.reduce((n, e) => n + e.sets.length, 0)}{" "}
                séries
              </p>
              <Link
                href={`/treino/historico/${lastSession.id}`}
                className="type-label mt-3 inline-block text-bone-3 underline underline-offset-4"
              >
                Ver e editar
              </Link>
            </div>
          )}

          {since !== null && since === 0 && !todaySession && (
            <p className="type-meta mt-4 text-ash">
              Você já treinou hoje e depois apagou a sessão. Iniciar de novo
              cria um registro limpo para esta data.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6">
          <SessionEditor sessionId={todaySession.id} live />
        </div>
      )}

      {/* ---------------- resumo da semana ---------------- */}
      <section className="mt-10 border-t border-ink-4 pt-6">
        <h2 className="type-label text-ash">Esta semana</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="Sessões" value={String(week.sessions)} />
          <Stat
            label="Volume"
            value={week.volumeKg > 0 ? formatKg(week.volumeKg) : "—"}
          />
          <Stat
            label="Isometria"
            value={
              week.totalSeconds > 0 ? formatSeconds(week.totalSeconds) : "—"
            }
          />
        </div>

        <div className="mt-4">
          <p className="type-label text-ash">Subiram nesta semana</p>
          {week.improved.length ? (
            <ul className="mt-2 space-y-1">
              {week.improved.map((item) => (
                <li key={item.exerciseId} className="text-sm">
                  <Link
                    href={`/treino/exercicios/${item.exerciseId}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <span className="nums text-ash"> · {item.detail}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="type-meta mt-2 text-ash">
              Nenhum exercício subiu em relação à semana passada. Isso não é
              fracasso — carga não sobe toda semana. Vira problema quando
              repete por três semanas.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-ink-4 px-3 py-3">
      <p className="type-label text-ash">{label}</p>
      <p className="nums mt-1 text-lg">{value}</p>
    </div>
  );
}
