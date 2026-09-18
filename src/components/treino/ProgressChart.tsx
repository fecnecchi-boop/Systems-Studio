"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/* ------------------------------------------------------------------ *
 *  Gráficos de progressão
 *
 *  Duas medidas de escalas diferentes (carga em kg e volume semanal em
 *  kg) NÃO dividem um eixo. São dois gráficos — um eixo Y por gráfico,
 *  sempre. Eixo duplo é a forma mais comum de fazer dois números
 *  parecerem correlacionados sem que estejam.
 *
 *  Série única em cada um: não há legenda (o título já nomeia a série) e
 *  não há paleta categórica. A marca de dado usa o primeiro plano da
 *  interface e a grade recua para o cinza escuro — a separação é por
 *  peso visual, não por matiz, o que mantém o gráfico legível para quem
 *  não distingue cores e em impressão preto e branco.
 *
 *  Recorde é marcado por FORMA (ponto preenchido com anel), nunca só por
 *  cor, pela mesma razão.
 * ------------------------------------------------------------------ */

/** Mede o container para o SVG ter unidades reais — traço de 2px é 2px. */
function useWidth(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

/** Passos "redondos" para a grade: 1, 2, 2.5 ou 5 vezes uma potência de 10. */
function niceMax(max: number, steps = 4): { max: number; step: number } {
  if (max <= 0) return { max: 1, step: 1 };
  const raw = max / steps;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = nice * mag;
  return { max: Math.ceil(max / step) * step, step };
}

export interface Point {
  /** posição no eixo X — timestamp para linha, índice para barra */
  x: number;
  y: number;
  label: string;
  caption: string;
  highlight?: boolean;
}

interface ChartProps {
  title: string;
  points: Point[];
  format: (n: number) => string;
  /** texto exibido quando ainda não há dado suficiente */
  empty: string;
}

const AXIS = "var(--color-ink-4)";
const MUTED = "var(--color-ash)";

/* --------------------------- linha -------------------------------- */

export function LoadChart({ title, points, format, empty }: ChartProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);

  const H = 184;
  const PAD = { top: 18, right: 14, bottom: 26, left: 44 };
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;

  const values = points.map((p) => p.y);
  const { max, step } = niceMax(values.length ? Math.max(...values) : 0);
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);

  const xMin = points.length ? points[0].x : 0;
  const xMax = points.length ? points[points.length - 1].x : 1;
  const span = xMax - xMin || 1;

  const px = useCallback(
    (x: number) =>
      points.length === 1
        ? PAD.left + plotW / 2
        : PAD.left + ((x - xMin) / span) * plotW,
    [PAD.left, plotW, points.length, span, xMin],
  );
  const py = (y: number) => PAD.top + plotH - (y / max) * plotH;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!points.length || !plotW) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    let nearest = 0;
    let best = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(px(p.x) - x);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setActive(nearest);
  };

  if (points.length < 2) {
    return <EmptyChart title={title} message={empty} />;
  }

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`)
    .join(" ");

  // rótulos diretos só no máximo e no último ponto — número em cima de
  // todo ponto vira ruído e esconde a forma da curva
  const peak = Math.max(...values);
  // lastIndexOf: se o recorde foi igualado, o anel fica no mais recente
  const maxIndex = values.lastIndexOf(peak);
  const labelled = new Set([maxIndex, points.length - 1]);
  const current = active !== null ? points[active] : null;

  return (
    <figure ref={ref} className="relative mt-2">
      <figcaption className="type-label mb-2 text-ash">{title}</figcaption>
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`${title}. ${points.length} sessões, de ${format(points[0].y)} a ${format(points[points.length - 1].y)}.`}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          className="touch-pan-y"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={py(t)}
                y2={py(t)}
                stroke={AXIS}
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={py(t)}
                textAnchor="end"
                dominantBaseline="middle"
                fill={MUTED}
                className="nums"
                fontSize={10}
              >
                {t}
              </text>
            </g>
          ))}

          {current && (
            <line
              x1={px(current.x)}
              x2={px(current.x)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke={MUTED}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          <path
            d={path}
            fill="none"
            stroke="var(--color-bone)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {points.map((p, i) => (
            <g key={`${p.x}-${i}`}>
              {/*
                Três estados, todos por forma — nunca por cor:
                  vazado        = sessão sem recorde
                  preenchido    = novo recorde naquele dia
                  com anel      = o melhor de todos, o recorde atual
                O anel ficava em TODO novo recorde. Num exercício que sobe
                a cada duas sessões isso marca metade do gráfico, e uma
                marca que aparece em metade dos pontos não marca nada.
              */}
              <circle
                cx={px(p.x)}
                cy={py(p.y)}
                r={p.highlight ? 5 : 4}
                fill={p.highlight ? "var(--color-bone)" : "var(--color-ink)"}
                stroke="var(--color-bone)"
                strokeWidth={2}
              />
              {i === maxIndex && (
                <circle
                  cx={px(p.x)}
                  cy={py(p.y)}
                  r={9}
                  fill="none"
                  stroke="var(--color-bone)"
                  strokeWidth={1}
                  opacity={0.5}
                />
              )}
              {labelled.has(i) && active === null && (
                <text
                  x={px(p.x)}
                  y={py(p.y) - 12}
                  textAnchor={i === points.length - 1 ? "end" : "middle"}
                  fill="var(--color-bone)"
                  className="nums"
                  fontSize={11}
                >
                  {format(p.y)}
                </text>
              )}
              <text
                x={px(p.x)}
                y={H - 8}
                textAnchor="middle"
                fill={MUTED}
                className="nums"
                fontSize={9}
                opacity={i === 0 || i === points.length - 1 ? 1 : 0}
              >
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      )}

      {current && (
        <Tooltip
          x={px(current.x)}
          width={width}
          title={current.label}
          value={format(current.y)}
          caption={current.caption}
        />
      )}
    </figure>
  );
}

/* --------------------------- barras ------------------------------- */

export function VolumeChart({ title, points, format, empty }: ChartProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);

  const H = 150;
  const PAD = { top: 16, right: 14, bottom: 24, left: 44 };
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;

  if (!points.length) return <EmptyChart title={title} message={empty} />;

  const { max, step } = niceMax(Math.max(...points.map((p) => p.y)));
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);

  const slot = plotW / points.length;
  // 2px de folga entre barras: a superfície aparece e os blocos não colam
  const barW = Math.max(6, Math.min(34, slot - 2));
  const cx = (i: number) => PAD.left + slot * i + slot / 2;
  const py = (y: number) => PAD.top + plotH - (y / max) * plotH;
  const current = active !== null ? points[active] : null;

  return (
    <figure ref={ref} className="relative mt-2">
      <figcaption className="type-label mb-2 text-ash">{title}</figcaption>
      {width > 0 && (
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`${title}. ${points.length} semanas.`}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={py(t)}
                y2={py(t)}
                stroke={AXIS}
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={py(t)}
                textAnchor="end"
                dominantBaseline="middle"
                fill={MUTED}
                className="nums"
                fontSize={10}
              >
                {t}
              </text>
            </g>
          ))}

          {points.map((p, i) => {
            const h = p.y > 0 ? Math.max(2, plotH - (py(p.y) - PAD.top)) : 0;
            return (
              <g
                key={`${p.label}-${i}`}
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              >
                {/* alvo de toque maior que a barra */}
                <rect
                  x={cx(i) - slot / 2}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                />
                {h > 0 && (
                  <rect
                    x={cx(i) - barW / 2}
                    y={py(p.y)}
                    width={barW}
                    height={h}
                    rx={4}
                    fill={
                      active === i ? "var(--color-bone)" : "var(--color-bone-3)"
                    }
                  />
                )}
                <text
                  x={cx(i)}
                  y={H - 7}
                  textAnchor="middle"
                  fill={MUTED}
                  className="nums"
                  fontSize={9}
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}

      {current && (
        <Tooltip
          x={cx(active!)}
          width={width}
          title={current.caption}
          value={format(current.y)}
          caption=""
        />
      )}
    </figure>
  );
}

/* --------------------------- auxiliares --------------------------- */

function Tooltip({
  x,
  width,
  title,
  value,
  caption,
}: {
  x: number;
  width: number;
  title: string;
  value: string;
  caption: string;
}) {
  // mantém o balão dentro do gráfico em vez de vazar pela borda
  const left = Math.min(Math.max(x, 70), Math.max(70, width - 70));
  return (
    <div
      className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-ink-4 bg-ink-2 px-3 py-2"
      style={{ left }}
      role="status"
    >
      <p className="type-label text-ash">{title}</p>
      <p className="nums text-sm text-bone">{value}</p>
      {caption && <p className="type-meta text-ash">{caption}</p>}
    </div>
  );
}

function EmptyChart({ title, message }: { title: string; message: string }) {
  return (
    <figure className="mt-2">
      <figcaption className="type-label mb-2 text-ash">{title}</figcaption>
      <div className="rounded-xl border border-dashed border-ink-4 px-4 py-8 text-center">
        <p className="type-meta text-ash">{message}</p>
      </div>
    </figure>
  );
}
