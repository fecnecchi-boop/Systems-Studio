import { ImageResponse } from "next/og";
import { monogramBoxes, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Seu cardápio, em página — prévia da Systems Studio";

const PAPER = "#f4eee3";
const INK = "#1f1b16";
const MUTED = "#62594e";
const LINE = "#d8cfc0";
const ACCENT = "#8f3519";

/**
 * Card que aparece quando o link vai pelo WhatsApp. O cardápio em si não
 * aparece aqui (ele mora no fragmento da URL, que o WhatsApp não envia ao
 * servidor) — então o card mostra a ideia: texto vira página.
 *
 * As "linhas de cardápio" do celular são abstratas de propósito: nenhum
 * prato inventado aparece como se fosse de um restaurante real.
 */
function Row({ name, price, desc }: { name: number; price: number; desc?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", padding: "14px 0", borderBottom: `2px solid ${LINE}` }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ width: name, height: 14, borderRadius: 7, background: INK }} />
        <div style={{ flex: 1, margin: "0 10px", borderBottom: `3px dashed ${MUTED}`, opacity: 0.45 }} />
        <div style={{ width: price, height: 14, borderRadius: 7, background: INK }} />
      </div>
      {desc ? (
        <div style={{ marginTop: 9, width: desc, height: 9, borderRadius: 5, background: MUTED, opacity: 0.45 }} />
      ) : null}
    </div>
  );
}

export default function MenuPreviewOg() {
  const mark = monogramBoxes({ scale: 0.42, color: INK, double: true });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: PAPER,
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: MUTED, textTransform: "uppercase" }}>
            Prévia de cardápio
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 96, lineHeight: 0.98, letterSpacing: -3, color: INK }}>
              Seu cardápio,
            </div>
            <div style={{ display: "flex", fontSize: 96, lineHeight: 0.98, letterSpacing: -3, color: ACCENT }}>
              em página.
            </div>
            <div style={{ display: "flex", marginTop: 30, fontSize: 28, lineHeight: 1.35, color: MUTED, maxWidth: 560 }}>
              Abre na hora no celular, tem busca por prato e dispensa zoom.
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ position: "relative", width: mark.width, height: mark.height, display: "flex" }}>
              {mark.boxes}
            </div>
            <div style={{ display: "flex", fontSize: 20, letterSpacing: 5, color: INK, textTransform: "uppercase" }}>
              Systems Studio
            </div>
          </div>
        </div>

        {/* celular */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 330,
            height: 520,
            marginLeft: 48,
            marginTop: -4,
            borderRadius: 44,
            background: "#fbf8f2",
            border: `10px solid ${INK}`,
            padding: "30px 26px",
            boxShadow: "0 30px 60px -20px rgba(31,27,22,0.45)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
            <div style={{ width: 150, height: 26, borderRadius: 13, background: INK }} />
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <div style={{ width: 70, height: 26, borderRadius: 13, background: ACCENT }} />
            <div style={{ width: 62, height: 26, borderRadius: 13, background: LINE }} />
            <div style={{ width: 80, height: 26, borderRadius: 13, background: LINE }} />
          </div>
          <Row name={120} price={44} desc={190} />
          <Row name={150} price={44} />
          <Row name={100} price={50} desc={160} />
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 26, marginBottom: 4 }}>
            <div style={{ flex: 1, height: 2, background: LINE }} />
            <div style={{ width: 96, height: 16, borderRadius: 8, background: ACCENT }} />
            <div style={{ flex: 1, height: 2, background: LINE }} />
          </div>
          <Row name={135} price={44} desc={175} />
          <Row name={110} price={50} />
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
