import { getDict } from "@/content";
import type { Lang } from "@/content/site.config";

export const OG_SIZE = { width: 1200, height: 630 };

const INK = "#0a0a0a";
const BONE = "#f3f1ec";
const ASH = "#9c9a93";

/**
 * Monograma do card de compartilhamento, com a mesma geometria de
 * src/components/ui/Logo.tsx.
 *
 * Montado com caixas e não com SVG: o renderizador do next/og (satori)
 * desenha `<path>`, mas descarta `<circle>` e subpaths de comprimento
 * zero — ou seja, some justamente com os nós, que são o que distingue a
 * marca de um "52". Com divs arredondadas sai idêntico ao site.
 */
export const MONOGRAM = {
  /** vértices de um glifo, em unidades de grade */
  nodes: [
    [0, 0],
    [100, 0],
    [0, 52],
    [100, 52],
    [0, 104],
    [100, 104],
  ] as Array<[number, number]>,
  /** segmentos do S: [x1, y1, x2, y2] */
  s: [
    [0, 0, 100, 0],
    [0, 0, 0, 52],
    [0, 52, 100, 52],
    [100, 52, 100, 104],
    [0, 104, 100, 104],
  ] as Array<[number, number, number, number]>,
  /** segmentos do S espelhado */
  mirror: [
    [0, 0, 100, 0],
    [100, 0, 100, 52],
    [0, 52, 100, 52],
    [0, 52, 0, 104],
    [0, 104, 100, 104],
  ] as Array<[number, number, number, number]>,
  gapX: 146,
};

/** stroke e raio saem da escala: assim a proporção nunca desalinha. */
export function monogramBoxes({
  scale,
  color,
  double,
}: {
  scale: number;
  color: string;
  double: boolean;
}) {
  const stroke = 14 * scale;
  const nodeR = 12 * scale;
  const pad = nodeR;
  const at = (u: number) => u * scale + pad;
  const boxes: React.ReactElement[] = [];

  const glyphs: Array<[Array<[number, number, number, number]>, number]> = double
    ? [
        [MONOGRAM.s, 0],
        [MONOGRAM.mirror, MONOGRAM.gapX],
      ]
    : [[MONOGRAM.s, 0]];

  glyphs.forEach(([segments, dx], gi) => {
    segments.forEach(([x1, y1, x2, y2], si) => {
      const horizontal = y1 === y2;
      boxes.push(
        <div
          key={`s${gi}-${si}`}
          style={{
            position: "absolute",
            background: color,
            borderRadius: stroke / 2,
            // o segmento é desenhado a partir do centro do nó, por isso
            // recua meio stroke e ganha um stroke inteiro de comprimento
            left: at(x1 + dx) - stroke / 2,
            top: at(y1) - stroke / 2,
            width: horizontal ? (x2 - x1) * scale + stroke : stroke,
            height: horizontal ? stroke : (y2 - y1) * scale + stroke,
          }}
        />,
      );
    });
    MONOGRAM.nodes.forEach(([x, y], ni) => {
      boxes.push(
        <div
          key={`n${gi}-${ni}`}
          style={{
            position: "absolute",
            background: color,
            borderRadius: "50%",
            left: at(x + dx) - nodeR,
            top: at(y) - nodeR,
            width: nodeR * 2,
            height: nodeR * 2,
          }}
        />,
      );
    });
  });

  const spanW = (double ? 100 + MONOGRAM.gapX : 100) * scale;
  return {
    boxes,
    width: spanW + pad * 2,
    height: 104 * scale + pad * 2,
  };
}

function Monogram() {
  const { boxes, width, height } = monogramBoxes({
    scale: 1,
    color: BONE,
    double: true,
  });
  return (
    <div style={{ position: "relative", width, height, display: "flex" }}>
      {boxes}
    </div>
  );
}

export function ogNode(lang: Lang) {
  const d = getDict(lang);
  const headline = d.hero.headline.join(" ");

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: INK,
        padding: 72,
        fontFamily: "sans-serif",
      }}
    >
      {/* topo: marca + rótulo */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <Monogram />
        <div
          style={{
            display: "flex",
            fontSize: 20,
            letterSpacing: 6,
            color: ASH,
            textTransform: "uppercase",
          }}
        >
          Systems Studio
        </div>
      </div>

      {/* frase-chave */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: 92,
            lineHeight: 1,
            letterSpacing: -3,
            color: BONE,
            fontWeight: 700,
            maxWidth: 880,
          }}
        >
          {headline}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 28,
            lineHeight: 1.35,
            color: ASH,
            maxWidth: 820,
          }}
        >
          {d.hero.lead}
        </div>
      </div>

      {/* rodapé: régua + fatos comerciais */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", height: 1, background: "#2a2a2a" }} />
        <div
          style={{
            display: "flex",
            marginTop: 22,
            gap: 44,
            fontSize: 20,
            color: ASH,
            letterSpacing: 1,
          }}
        >
          {d.hero.facts.map((f) => (
            <div key={f.k} style={{ display: "flex" }}>
              {f.k}: {f.v}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
