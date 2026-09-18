"use client";

import { useEffect, useState } from "react";
import type { Exercise, SetEntry, Suggestion } from "@/treino/types";
import { isLoaded, isTimed } from "@/treino/library";
import { formatNumber } from "@/treino/progression";

/*
 * Registro de uma série.
 *
 * O requisito é "poucos toques durante o treino", e a forma de cumprir
 * isso não é esconder campos — é já vir preenchido. Os valores nascem da
 * sugestão de progressão e permanecem entre séries, então a série
 * seguinte também sai em um toque. Os +/- existem para o caso normal
 * (mudou 2,5 kg); o teclado existe para o caso excepcional.
 */

interface StepperProps {
  label: string;
  value: number;
  step: number;
  min: number;
  suffix: string;
  onChange: (value: number) => void;
}

function Stepper({ label, value, step, min, suffix, onChange }: StepperProps) {
  const id = `${label}-${suffix}`.replace(/\s/g, "-");
  const clamp = (n: number) => Math.max(min, Math.round(n * 100) / 100);

  return (
    <div className="flex-1">
      <label htmlFor={id} className="type-label mb-1 block text-ash">
        {label}
      </label>
      <div className="flex items-stretch overflow-hidden rounded-xl border border-ink-4">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          className="tap w-11 shrink-0 text-lg text-bone-3 transition-colors hover:bg-ink-3"
          aria-label={`Diminuir ${label}`}
        >
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ""}
          step={step}
          min={min}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          onFocus={(e) => e.currentTarget.select()}
          className="bare-number nums w-full min-w-0 bg-transparent py-2 text-center text-lg outline-none"
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          className="tap w-11 shrink-0 text-lg text-bone-3 transition-colors hover:bg-ink-3"
          aria-label={`Aumentar ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

interface Props {
  exercise: Exercise;
  suggestion: Suggestion;
  /** última série registrada nesta sessão, para continuar de onde parou */
  lastSet: SetEntry | null;
  onLog: (set: Omit<SetEntry, "id">) => void;
}

export function SetLogger({ exercise, suggestion, lastSet, onLog }: Props) {
  const loaded = isLoaded(exercise.measure);
  const timed = isTimed(exercise.measure);

  const [weight, setWeight] = useState(0);
  const [value, setValue] = useState(0);
  const [rpe, setRpe] = useState<number | null>(null);
  const [showRpe, setShowRpe] = useState(false);

  /*
   * Enquanto a sessão não tem série registrada, os campos seguem a
   * sugestão. Depois da primeira, seguem a última série feita — é ela
   * que reflete o que está realmente acontecendo hoje, e não a previsão
   * feita antes do treino começar.
   */
  useEffect(() => {
    if (lastSet) {
      setWeight(lastSet.weightKg ?? 0);
      setValue((timed ? lastSet.seconds : lastSet.reps) ?? suggestion.value);
      setRpe(lastSet.rpe);
      return;
    }
    setWeight(suggestion.weightKg ?? 0);
    setValue(suggestion.value);
  }, [lastSet, suggestion.weightKg, suggestion.value, timed]);

  const submit = () => {
    onLog({
      weightKg: loaded ? weight : null,
      reps: timed ? null : value,
      seconds: timed ? value : null,
      rpe,
    });
  };

  const weightStep = exercise.incrementKg > 0 ? exercise.incrementKg : 1.25;

  return (
    <div className="mt-3 rounded-xl bg-ink-2 p-3">
      <div className="flex gap-2">
        {loaded && (
          <Stepper
            label="Peso"
            value={weight}
            step={weightStep}
            min={0}
            suffix="kg"
            onChange={setWeight}
          />
        )}
        <Stepper
          label={timed ? "Segundos" : "Reps"}
          value={value}
          step={timed ? 5 : 1}
          min={timed ? 5 : 1}
          suffix={timed ? "s" : "reps"}
          onChange={setValue}
        />
      </div>

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowRpe((v) => !v)}
          aria-expanded={showRpe}
          className="type-label shrink-0 rounded-lg border border-ink-4 px-3 py-2 text-ash transition-colors hover:text-bone-3"
        >
          RPE{rpe !== null ? ` ${rpe}` : ""}
        </button>
        <button
          type="button"
          onClick={submit}
          className="tap flex-1 rounded-xl bg-bone px-4 py-3 font-medium text-ink transition-opacity hover:opacity-90"
        >
          Registrar {loaded ? `${formatNumber(weight)} kg × ` : ""}
          {value}
          {timed ? "s" : ""}
        </button>
      </div>

      {showRpe && (
        <div className="mt-2">
          <p className="type-meta mb-2 text-ash">
            Quanto custou a série? 6 = sobrariam 4 reps · 10 = falhou.
            Opcional — só entra na conta quando você registra.
          </p>
          <div className="no-bar flex gap-1 overflow-x-auto">
            {[6, 7, 8, 9, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRpe(rpe === n ? null : n)}
                aria-pressed={rpe === n}
                className={`nums tap flex-1 rounded-lg border px-3 text-sm transition-colors ${
                  rpe === n
                    ? "border-bone bg-bone text-ink"
                    : "border-ink-4 text-bone-3"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
