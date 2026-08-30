import { ImageResponse } from "next/og";
import { monogramBoxes } from "@/lib/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const alt = "Systems Studio";

/**
 * Ícone iOS: um S só. No tamanho de home screen os dois glifos ficariam
 * pequenos demais para os nós se lerem como nós.
 */
export default function AppleIcon() {
  const { boxes, width, height } = monogramBoxes({
    scale: 1.15,
    color: "#f3f1ec",
    double: false,
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
        }}
      >
        <div style={{ position: "relative", width, height, display: "flex" }}>
          {boxes}
        </div>
      </div>
    ),
    { ...size },
  );
}
