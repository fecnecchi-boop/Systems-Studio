"use client";

import { useEffect, useState } from "react";

/*
 * Timer de descanso.
 *
 * Conta a partir de um timestamp alvo, não decrementando um contador a
 * cada tick. A diferença importa: no meio do treino a tela apaga, o
 * usuário troca de app, o navegador congela o timer da aba. Um contador
 * decrementado perderia segundos silenciosamente; o timestamp não erra
 * porque não depende de o tick ter rodado.
 */

interface Props {
  endsAt: number | null;
  totalSeconds: number;
  onExtend: (deltaSeconds: number) => void;
  onDismiss: () => void;
}

function tick(endsAt: number | null): number {
  if (endsAt === null) return 0;
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

export function RestTimer({ endsAt, totalSeconds, onExtend, onDismiss }: Props) {
  const [remaining, setRemaining] = useState(() => tick(endsAt));
  const [buzzed, setBuzzed] = useState(false);

  useEffect(() => {
    setRemaining(tick(endsAt));
    setBuzzed(false);
    if (endsAt === null) return;
    const id = window.setInterval(() => setRemaining(tick(endsAt)), 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  useEffect(() => {
    if (endsAt === null || remaining > 0 || buzzed) return;
    setBuzzed(true);
    // Vibrar é o único aviso que funciona numa academia barulhenta e com
    // fone. Sem suporte, degrada para nada — não vale pedir permissão.
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.([120, 80, 120]);
    }
  }, [remaining, endsAt, buzzed]);

  if (endsAt === null) return null;

  const done = remaining === 0;
  const pct = totalSeconds > 0 ? 1 - remaining / totalSeconds : 1;
  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;

  return (
    <div className="fixed inset-x-0 bottom-[4.5rem] z-30 px-4">
      <div className="mx-auto w-full max-w-lg overflow-hidden rounded-xl border border-ink-4 bg-ink-2">
        <div
          className="h-0.5 bg-bone transition-[width] duration-200 ease-linear"
          style={{ width: `${Math.min(100, pct * 100)}%` }}
          aria-hidden="true"
        />
        <div className="flex items-center gap-2 p-2 pl-4">
          <div className="flex-1">
            <p className="type-label text-ash">
              {done ? "Descanso completo" : "Descanso"}
            </p>
            <p
              className="nums text-2xl leading-tight"
              // leitores de tela não devem anunciar cada segundo
              aria-live={done ? "polite" : "off"}
            >
              {done
                ? "pronto"
                : `${mm}:${String(ss).padStart(2, "0")}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExtend(-15)}
            className="tap rounded-lg border border-ink-4 px-3 nums text-sm text-bone-3"
            aria-label="Tirar 15 segundos do descanso"
          >
            −15
          </button>
          <button
            type="button"
            onClick={() => onExtend(15)}
            className="tap rounded-lg border border-ink-4 px-3 nums text-sm text-bone-3"
            aria-label="Somar 15 segundos ao descanso"
          >
            +15
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="tap rounded-lg bg-bone px-4 text-sm font-medium text-ink"
          >
            {done ? "Ok" : "Pular"}
          </button>
        </div>
      </div>
    </div>
  );
}
