/**
 * Grão fixo sobre a página inteira. Um ruído sutil tira o "achatado" de
 * fundo chapado que denuncia construtor visual — e custa zero requisição:
 * é um feTurbulence embutido como data URI.
 */
const NOISE = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='0.9'/></svg>`;

export function Grain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] opacity-[0.038] mix-blend-overlay motion-reduce:hidden"
      style={{
        backgroundImage: `url("data:image/svg+xml;utf8,${NOISE.replace(/#/g, "%23").replace(/"/g, "'")}")`,
        backgroundSize: "160px 160px",
      }}
    />
  );
}
