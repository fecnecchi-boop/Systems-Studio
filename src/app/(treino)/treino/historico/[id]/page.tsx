"use client";

import { use } from "react";
import Link from "next/link";
import { useTreino } from "@/treino/store";
import { formatDateLong } from "@/treino/progression";
import { SessionEditor } from "@/components/treino/SessionEditor";

/*
 * Uma sessão passada. Usa o mesmo editor da tela Hoje, sem o timer — o
 * descanso já passou. Editar uma sessão de duas semanas atrás recalcula
 * sugestões, platôs e recordes automaticamente, porque nada disso é
 * gravado: tudo é derivado do registro na hora de exibir.
 */
export default function SessaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, dispatch, hydrated } = useTreino();
  const session = data.sessions.find((s) => s.id === id);

  if (!hydrated) {
    return <div className="py-16 type-meta text-ash">Carregando…</div>;
  }

  if (!session) {
    return (
      <div className="py-6">
        <Link
          href="/treino/historico"
          className="type-label text-ash underline underline-offset-4"
        >
          ← Histórico
        </Link>
        <p className="mt-6 text-sm text-bone-3">
          Essa sessão não existe mais. Talvez você tenha excluído.
        </p>
      </div>
    );
  }

  return (
    <div className="py-6">
      <Link
        href="/treino/historico"
        className="type-label text-ash underline underline-offset-4"
      >
        ← Histórico
      </Link>

      <header className="mt-4">
        <h1 className="type-lg stretch-tight">
          {formatDateLong(session.date)}
        </h1>
        <label htmlFor="session-date" className="type-label mt-3 block text-ash">
          Data da sessão
        </label>
        <input
          id="session-date"
          type="date"
          value={session.date}
          onChange={(e) =>
            e.target.value &&
            dispatch({
              type: "patch_session",
              sessionId: session.id,
              patch: { date: e.target.value },
            })
          }
          className="nums mt-1 rounded-xl border border-ink-4 bg-ink-2 px-3 py-2 outline-none focus:border-ash"
        />
      </header>

      <div className="mt-6">
        <SessionEditor sessionId={session.id} />
      </div>
    </div>
  );
}
