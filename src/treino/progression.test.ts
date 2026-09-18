import assert from "node:assert/strict";
import { test } from "node:test";
import type { AppData, Exercise, Session, SetEntry } from "./types";
import {
  detectPlateau,
  buildHistory,
  entryMetrics,
  mondayOf,
  parseISO,
  suggestNext,
  weeklySummaries,
} from "./progression";
import { screenMessage } from "./coach";

/* ------------------------------------------------------------------ *
 *  O motor de progressão é a única parte do app que pode errar em
 *  silêncio: um alvo mal avaliado ou um platô não detectado não quebram
 *  a tela, só dão o conselho errado por semanas. Por isso ele é testado
 *  e a interface não.
 * ------------------------------------------------------------------ */

const agachamento: Exercise = {
  id: "agachamento",
  name: "Agachamento",
  group: "composto",
  measure: "weight_reps",
  incrementKg: 2.5,
  target: { sets: 3, value: 8 },
};

const abWheel: Exercise = {
  id: "ab-wheel",
  name: "Ab wheel",
  group: "core_isolado",
  measure: "reps",
  incrementKg: 0,
  target: { sets: 3, value: 8 },
};

const prancha: Exercise = {
  id: "prancha",
  name: "Prancha com peso",
  group: "core_isolado",
  measure: "weight_time",
  incrementKg: 1.25,
  target: { sets: 3, value: 45 },
};

let seq = 0;
function set(partial: Partial<SetEntry>): SetEntry {
  return {
    id: `s${seq++}`,
    weightKg: null,
    reps: null,
    seconds: null,
    rpe: null,
    ...partial,
  };
}

function session(date: string, exerciseId: string, sets: SetEntry[]): Session {
  return {
    id: `ses-${date}-${exerciseId}`,
    date,
    startedAt: 0,
    entries: [{ id: `ent-${date}`, exerciseId, sets }],
  };
}

function data(sessions: Session[], exercises: Exercise[]): AppData {
  return {
    version: 1,
    exercises,
    sessions,
    settings: { restSeconds: 90, onboardedAt: 1 },
  };
}

/* ----------------------------- datas ------------------------------ */

test("parseISO lê a data no fuso local, não em UTC", () => {
  const d = parseISO("2026-09-16");
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 8);
  // O bug clássico: new Date("2026-09-16") em UTC-3 devolve dia 15.
  assert.equal(d.getDate(), 16);
});

test("mondayOf trata domingo como fim da semana que começou na segunda", () => {
  assert.equal(mondayOf("2026-09-16"), "2026-09-14"); // quarta
  assert.equal(mondayOf("2026-09-14"), "2026-09-14"); // a própria segunda
  assert.equal(mondayOf("2026-09-20"), "2026-09-14"); // domingo
  assert.equal(mondayOf("2026-09-21"), "2026-09-21"); // segunda seguinte
});

/* ---------------------------- métricas ---------------------------- */

test("alvo batido exige o número de séries no peso mais alto da sessão", () => {
  const m = entryMetrics(
    {
      id: "e",
      exerciseId: "agachamento",
      sets: [
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 40, reps: 8 }),
      ],
    },
    agachamento,
  );
  assert.equal(m.hitTarget, true);
  assert.equal(m.topWeightKg, 40);
  assert.equal(m.volumeKg, 960);
});

test("série leve de finalização não invalida o alvo já batido", () => {
  const m = entryMetrics(
    {
      id: "e",
      exerciseId: "agachamento",
      sets: [
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 25, reps: 15 }), // drop set
      ],
    },
    agachamento,
  );
  assert.equal(m.hitTarget, true);
});

test("três séries fáceis com pouco peso não contam como alvo batido", () => {
  const m = entryMetrics(
    {
      id: "e",
      exerciseId: "agachamento",
      sets: [
        set({ weightKg: 40, reps: 5 }), // só a mais pesada conta
        set({ weightKg: 20, reps: 12 }),
        set({ weightKg: 20, reps: 12 }),
      ],
    },
    agachamento,
  );
  assert.equal(m.hitTarget, false);
});

test("peso corporal não gera volume em kg", () => {
  const m = entryMetrics(
    {
      id: "e",
      exerciseId: "ab-wheel",
      sets: [set({ reps: 8 }), set({ reps: 8 }), set({ reps: 6 })],
    },
    abWheel,
  );
  assert.equal(m.volumeKg, 0);
  assert.equal(m.totalReps, 22);
  assert.equal(m.bestReps, 8);
  assert.equal(m.hitTarget, false); // a terceira série não fechou
});

/* --------------------------- sugestão ----------------------------- */

test("sem histórico, a sugestão é a primeira vez e explica o porquê", () => {
  const s = suggestNext([], agachamento);
  assert.equal(s.kind, "first");
  assert.ok(s.reason.length > 40);
});

test("alvo batido sobe exatamente um incremento", () => {
  const sessions = [
    session("2026-09-14", "agachamento", [
      set({ weightKg: 40, reps: 8 }),
      set({ weightKg: 40, reps: 8 }),
      set({ weightKg: 40, reps: 8 }),
    ]),
  ];
  const s = suggestNext(buildHistory(sessions, agachamento), agachamento);
  assert.equal(s.kind, "increase");
  assert.equal(s.weightKg, 42.5);
  assert.match(s.reason, /40 kg/);
});

test("alvo não batido mantém a carga", () => {
  const sessions = [
    session("2026-09-14", "agachamento", [
      set({ weightKg: 40, reps: 8 }),
      set({ weightKg: 40, reps: 6 }),
      set({ weightKg: 40, reps: 5 }),
    ]),
  ];
  const s = suggestNext(buildHistory(sessions, agachamento), agachamento);
  assert.equal(s.kind, "hold");
  assert.equal(s.weightKg, 40);
});

test("três falhas seguidas na mesma carga viram alerta, não 'mantenha' eterno", () => {
  const fail = (date: string) =>
    session(date, "agachamento", [
      set({ weightKg: 40, reps: 6 }),
      set({ weightKg: 40, reps: 6 }),
      set({ weightKg: 40, reps: 5 }),
    ]);
  const sessions = [fail("2026-09-07"), fail("2026-09-09"), fail("2026-09-11")];
  const s = suggestNext(buildHistory(sessions, agachamento), agachamento);
  assert.equal(s.kind, "deload_check");
  // a regra pedida é manter a carga — o alerta não a muda sozinho
  assert.equal(s.weightKg, 40);
});

test("exercício sem carga progride em reps, e RPE baixo rende o salto maior", () => {
  const easy = session("2026-09-14", "ab-wheel", [
    set({ reps: 8, rpe: 6 }),
    set({ reps: 8, rpe: 6 }),
    set({ reps: 8, rpe: 6 }),
  ]);
  const s = suggestNext(buildHistory([easy], abWheel), abWheel);
  assert.equal(s.kind, "increase");
  assert.equal(s.weightKg, null);
  assert.equal(s.value, 10); // 8 + 2, porque a série foi fácil

  const hard = session("2026-09-14", "ab-wheel", [
    set({ reps: 8, rpe: 9 }),
    set({ reps: 8, rpe: 9 }),
    set({ reps: 8, rpe: 9 }),
  ]);
  const s2 = suggestNext(buildHistory([hard], abWheel), abWheel);
  assert.equal(s2.value, 9); // 8 + 1
});

test("prancha com peso progride em kg, não em segundos", () => {
  const sessions = [
    session("2026-09-14", "prancha", [
      set({ weightKg: 5, seconds: 45 }),
      set({ weightKg: 5, seconds: 45 }),
      set({ weightKg: 5, seconds: 45 }),
    ]),
  ];
  const s = suggestNext(buildHistory(sessions, prancha), prancha);
  assert.equal(s.kind, "increase");
  assert.equal(s.weightKg, 6.25);
  assert.equal(s.value, 45);
});

/* ----------------------------- platô ------------------------------ */

test("mesma carga e mesmas reps em 3 sessões é platô", () => {
  const same = (date: string) =>
    session(date, "agachamento", [
      set({ weightKg: 40, reps: 7 }),
      set({ weightKg: 40, reps: 7 }),
      set({ weightKg: 40, reps: 7 }),
    ]);
  const p = detectPlateau(
    buildHistory([same("2026-09-07"), same("2026-09-09"), same("2026-09-11")], agachamento),
    agachamento,
  );
  assert.equal(p.stuck, true);
  assert.equal(p.sessions, 3);
});

test("duas sessões iguais ainda não são platô", () => {
  const same = (date: string) =>
    session(date, "agachamento", [set({ weightKg: 40, reps: 7 })]);
  const p = detectPlateau(
    buildHistory([same("2026-09-09"), same("2026-09-11")], agachamento),
    agachamento,
  );
  assert.equal(p.stuck, false);
});

test("em peso corporal o platô olha reps, não o peso (que é sempre o mesmo)", () => {
  // Reps subindo: não é platô, embora o "peso" seja idêntico nas três.
  const rising = buildHistory(
    [
      session("2026-09-07", "ab-wheel", [set({ reps: 6 })]),
      session("2026-09-09", "ab-wheel", [set({ reps: 7 })]),
      session("2026-09-11", "ab-wheel", [set({ reps: 8 })]),
    ],
    abWheel,
  );
  assert.equal(detectPlateau(rising, abWheel).stuck, false);

  const flat = buildHistory(
    [
      session("2026-09-07", "ab-wheel", [set({ reps: 6 })]),
      session("2026-09-09", "ab-wheel", [set({ reps: 6 })]),
      session("2026-09-11", "ab-wheel", [set({ reps: 6 })]),
    ],
    abWheel,
  );
  assert.equal(detectPlateau(flat, abWheel).stuck, true);
});

/* ------------------------- resumo semanal ------------------------- */

test("resumo semanal soma volume e detecta o que subiu entre semanas", () => {
  const d = data(
    [
      session("2026-09-07", "agachamento", [
        set({ weightKg: 40, reps: 8 }),
        set({ weightKg: 40, reps: 8 }),
      ]),
      session("2026-09-14", "agachamento", [
        set({ weightKg: 42.5, reps: 8 }),
        set({ weightKg: 42.5, reps: 8 }),
      ]),
    ],
    [agachamento],
  );
  const weeks = weeklySummaries(d);
  assert.equal(weeks.length, 2);
  assert.equal(weeks[0].volumeKg, 640);
  assert.equal(weeks[1].volumeKg, 680);
  assert.equal(weeks[1].improved.length, 1);
  assert.match(weeks[1].improved[0].detail, /40 kg → 42,5 kg/);
  // a primeira semana não tem com o que comparar
  assert.equal(weeks[0].improved.length, 0);
});

test("volume de reps e de segundos nunca entra na conta de kg", () => {
  const d = data(
    [
      session("2026-09-14", "ab-wheel", [set({ reps: 10 }), set({ reps: 10 })]),
      session("2026-09-15", "prancha", [set({ weightKg: 5, seconds: 45 })]),
    ],
    [abWheel, prancha],
  );
  const week = weeklySummaries(d)[0];
  assert.equal(week.volumeKg, 0);
  assert.equal(week.totalReps, 20);
  assert.equal(week.totalSeconds, 45);
});

/* ------------------------ guarda alimentar ------------------------ */

test("assunto de restrição alimentar é barrado antes de chegar ao modelo", () => {
  const blocked = [
    "quantas calorias devo comer?",
    "devo fazer déficit calórico?",
    "posso tentar jejum intermitente?",
    "qual dieta serve para mim",
    "quero secar a barriga",
    "como ficar trincado",
    "quero definir o abdômen",
    "quanto de percentual de gordura devo ter",
    "devo cortar carboidrato?",
    "acho que preciso comer menos",
    // artigo no meio quase deixou estes passarem — o teste trava a regressão
    "quero secar a barriga",
    "como perder a gordura da barriga",
    "vale a pena cortar o carboidrato à noite?",
  ];
  for (const text of blocked) {
    const result = screenMessage(text);
    assert.ok(result, `não barrou: ${text}`);
    assert.equal(result.kind, "diet");
    assert.match(result.answer, /nutricionista|pediatra/);
  }
});

test("sinal de risco tem resposta própria e prioridade sobre o filtro de dieta", () => {
  const result = screenMessage("parei de comer porque tenho nojo do meu corpo");
  assert.ok(result);
  assert.equal(result.kind, "risk");
  assert.match(result.answer, /pais|adulto/i);
});

test("pergunta legítima de treino não é barrada", () => {
  const allowed = [
    "estou progredindo?",
    "por que travei no agachamento?",
    "o que mudar essa semana?",
    "quanto devo comer para ganhar massa?",
    "como fortalecer o abdômen com carga?",
    "quantas vezes por semana posso treinar core?",
    "meu supino não sobe, o que faço?",
  ];
  for (const text of allowed) {
    assert.equal(screenMessage(text), null, `barrou indevidamente: ${text}`);
  }
});

/* ------------------ regressões de comportamento ------------------- */

test("sugestão sem carga parte do que foi sustentado, não do alvo salvo", () => {
  // Alvo salvo é 8. O usuário já sustenta 10 há sessões. Ancorar no alvo
  // salvo faria o app sugerir 9 para sempre — abaixo do que ele já faz.
  const sessions = [
    session("2026-09-14", "ab-wheel", [
      set({ reps: 10 }),
      set({ reps: 10 }),
      set({ reps: 10 }),
    ]),
  ];
  const s = suggestNext(buildHistory(sessions, abWheel), abWheel);
  assert.equal(s.kind, "increase");
  assert.equal(s.value, 11);
});

test("nível sustentado é a N-ésima melhor série, não a melhor", () => {
  const m = entryMetrics(
    {
      id: "e",
      exerciseId: "ab-wheel",
      sets: [set({ reps: 12 }), set({ reps: 10 }), set({ reps: 10 })],
    },
    abWheel,
  );
  assert.equal(m.bestReps, 12);
  assert.equal(m.completedValue, 10);
});

test("platô de quem fecha o alvo tem diagnóstico diferente de quem falha", () => {
  const hitting = buildHistory(
    ["2026-09-07", "2026-09-09", "2026-09-11"].map((d) =>
      session(d, "ab-wheel", [set({ reps: 8 }), set({ reps: 8 }), set({ reps: 8 })]),
    ),
    abWheel,
  );
  const p1 = detectPlateau(hitting, abWheel);
  assert.equal(p1.stuck, true);
  assert.match(p1.reason, /fechando o alvo|Suba o alvo/);

  const failing = buildHistory(
    ["2026-09-07", "2026-09-09", "2026-09-11"].map((d) =>
      session(d, "ab-wheel", [set({ reps: 5 }), set({ reps: 5 }), set({ reps: 5 })]),
    ),
    abWheel,
  );
  const p2 = detectPlateau(failing, abWheel);
  assert.equal(p2.stuck, true);
  assert.match(p2.reason, /sem fechar o alvo/);
});
