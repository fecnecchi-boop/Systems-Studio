"use client";

import { useState } from "react";
import type { Exercise, ExerciseGroup, MeasureType } from "@/treino/types";
import { GROUP_LABEL, MEASURE_LABEL, isLoaded, isTimed } from "@/treino/library";
import { newId } from "@/treino/storage";

/*
 * Criar ou editar um exercício.
 *
 * O campo que mais importa aqui é o incremento mínimo, e ele é o menos
 * óbvio: é ele que define de quanto em quanto a sugestão sobe. Uma barra
 * que só tem anilhas de 5 kg com incremento cadastrado de 1,25 faz o app
 * sugerir uma carga que o usuário não consegue montar. Por isso o campo
 * é editável e tem explicação embaixo, não é constante escondida no
 * código.
 */

const MEASURES: MeasureType[] = ["weight_reps", "reps", "time", "weight_time"];
const GROUPS: ExerciseGroup[] = ["core_isolado", "composto"];

interface Props {
  /** exercício existente, ou undefined para criar */
  exercise?: Exercise;
  onSave: (exercise: Exercise) => void;
  onCancel: () => void;
}

export function ExerciseForm({ exercise, onSave, onCancel }: Props) {
  const [name, setName] = useState(exercise?.name ?? "");
  const [group, setGroup] = useState<ExerciseGroup>(
    exercise?.group ?? "core_isolado",
  );
  const [measure, setMeasure] = useState<MeasureType>(
    exercise?.measure ?? "weight_reps",
  );
  const [sets, setSets] = useState(exercise?.target.sets ?? 3);
  const [value, setValue] = useState(exercise?.target.value ?? 10);
  const [increment, setIncrement] = useState(exercise?.incrementKg ?? 2.5);
  const [note, setNote] = useState(exercise?.note ?? "");

  const loaded = isLoaded(measure);
  const timed = isTimed(measure);

  const submit = () => {
    if (!name.trim()) return;
    onSave({
      id: exercise?.id ?? newId("exr"),
      name: name.trim(),
      group,
      measure,
      incrementKg: loaded ? Math.max(0.25, increment) : 0,
      target: { sets: Math.max(1, sets), value: Math.max(1, value) },
      custom: exercise?.custom ?? true,
      archived: exercise?.archived,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="rounded-2xl border border-ink-4 bg-ink-2/40 p-4">
      <Field label="Nome">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Prancha lateral com peso"
          className="w-full rounded-xl border border-ink-4 bg-ink px-3 py-2.5 outline-none placeholder:text-ash focus:border-ash"
        />
      </Field>

      <Field label="Grupo">
        <div className="flex gap-2">
          {GROUPS.map((g) => (
            <Choice
              key={g}
              active={group === g}
              onClick={() => setGroup(g)}
              label={GROUP_LABEL[g]}
            />
          ))}
        </div>
      </Field>

      <Field label="Tipo de medida">
        <div className="grid grid-cols-2 gap-2">
          {MEASURES.map((m) => (
            <Choice
              key={m}
              active={measure === m}
              onClick={() => setMeasure(m)}
              label={MEASURE_LABEL[m]}
            />
          ))}
        </div>
        <p className="type-meta mt-2 text-ash">
          O tipo define o que conta como progresso. Prancha com peso e
          farmer&apos;s walk usam <strong>peso + tempo</strong>: sem isso, a
          carga que você adiciona não aparece em lugar nenhum.
        </p>
      </Field>

      <Field label={`Alvo por sessão`}>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={sets}
            onChange={(e) => setSets(Number(e.target.value))}
            aria-label="Séries"
            className="bare-number nums w-20 rounded-xl border border-ink-4 bg-ink px-2 py-2.5 text-center outline-none"
          />
          <span className="text-ash">×</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            aria-label={timed ? "Segundos por série" : "Repetições por série"}
            className="bare-number nums w-24 rounded-xl border border-ink-4 bg-ink px-2 py-2.5 text-center outline-none"
          />
          <span className="type-meta text-ash">
            {timed ? "segundos" : "reps"}
          </span>
        </div>
        <p className="type-meta mt-2 text-ash">
          É o alvo que define quando subir. Fechou todas as séries no alvo →
          a próxima sessão sobe. Não fechou → mantém.
        </p>
      </Field>

      {loaded && (
        <Field label="Menor incremento de carga (kg)">
          <input
            type="number"
            inputMode="decimal"
            step={0.25}
            min={0.25}
            value={increment}
            onChange={(e) => setIncrement(Number(e.target.value))}
            className="bare-number nums w-28 rounded-xl border border-ink-4 bg-ink px-2 py-2.5 text-center outline-none"
          />
          <p className="type-meta mt-2 text-ash">
            De quanto em quanto dá para subir <em>na sua academia</em>. Barra
            olímpica sobe 2,5 kg (duas anilhas de 1,25). Stack de cabo costuma
            ser 2,5 ou 5. Halteres, às vezes 2 kg.
          </p>
        </Field>
      )}

      <Field label="Observação (opcional)">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Um lembrete de execução"
          className="w-full rounded-xl border border-ink-4 bg-ink px-3 py-2.5 outline-none placeholder:text-ash focus:border-ash"
        />
      </Field>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="tap flex-1 rounded-xl border border-ink-4 px-4 py-2.5 text-sm text-bone-3"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!name.trim()}
          className="tap flex-1 rounded-xl bg-bone px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-40"
        >
          Salvar
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 last:mb-0">
      <p className="type-label mb-2 text-ash">{label}</p>
      {children}
    </div>
  );
}

function Choice({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`tap flex-1 rounded-xl border px-3 py-2 text-sm transition-colors ${
        active ? "border-bone bg-bone text-ink" : "border-ink-4 text-bone-3"
      }`}
    >
      {label}
    </button>
  );
}
