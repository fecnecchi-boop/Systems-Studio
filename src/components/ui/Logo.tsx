/* ---------------------------------------------------------------------
 *  Monograma "SS" — dois S quadrados desenhados como grafo de nós.
 *
 *  Reconstruído em vetor a partir da marca oficial do Instagram, para
 *  escalar sem perda e servir header, rodapé, favicon, apple-icon e Open
 *  Graph a partir de uma definição só. Trocar a geometria aqui atualiza
 *  todos os usos no site.
 *
 *  Grade: cada glifo ocupa 100 × 104 e visita os seis vértices de um
 *  retângulo 2 × 3. O segundo S é espelhado — é isso que dá a simetria
 *  da marca em vez de dois S repetidos.
 * ------------------------------------------------------------------- */

/** Vértices do glifo, em coordenadas de centro de nó. */
const NODES = [
  [0, 0],
  [100, 0],
  [0, 52],
  [100, 52],
  [0, 104],
  [100, 104],
] as const;

/** S: começa no topo-direita e desce alternando os lados. */
const S_PATH = "M100 0 H0 V52 H100 V104 H0";
/** S espelhado: mesmo traçado, lados invertidos. */
const S_MIRROR = "M0 0 H100 V52 H0 V104 H100";

/** Distância entre os dois glifos, medida entre centros de nó. */
const GAP = 46;
const GLYPH_W = 100;
const GLYPH_H = 104;

const STROKE = 14;
const NODE_R = 12;

/** Folga para o raio do nó não ser cortado pela borda do viewBox. */
const PAD = NODE_R;

type MarkProps = {
  className?: string;
  /** `double` = SS (uso geral) · `single` = S (tamanhos muito pequenos) */
  variant?: "double" | "single";
};

function Glyph({ path, dx = 0 }: { path: string; dx?: number }) {
  return (
    <g transform={dx ? `translate(${dx} 0)` : undefined}>
      <path d={path} />
      {NODES.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={NODE_R} fill="currentColor" />
      ))}
    </g>
  );
}

/**
 * A marca. Só define `height` no CSS e deixe a largura em `auto`: o glifo
 * duplo é bem mais largo que alto, e fixar os dois lados encolhe a marca
 * dentro da caixa em vez de preenchê-la.
 */
export function LogoMark({ className, variant = "double" }: MarkProps) {
  const single = variant === "single";
  const spanW = single ? GLYPH_W : GLYPH_W * 2 + GAP;

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${spanW + PAD * 2} ${GLYPH_H + PAD * 2}`}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <Glyph path={S_PATH} />
      {!single && <Glyph path={S_MIRROR} dx={GLYPH_W + GAP} />}
    </svg>
  );
}

/**
 * Lockup completo: marca + nome. O svg é decorativo (`aria-hidden`) e o
 * nome é texto real, então leitor de tela lê "Systems Studio" e não o alt
 * de uma imagem.
 */
export function LogoLockup({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <LogoMark className="h-[13px] w-auto shrink-0 sm:h-[15px]" />
      <span className="type-label pt-px">Systems Studio</span>
    </span>
  );
}
