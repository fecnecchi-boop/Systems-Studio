import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { fontVars } from "../../fonts";
import { buildMetadata } from "@/lib/metadata";
import "../../globals.css";

export const metadata = buildMetadata("en");

export const viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark" as const,
};

export default function EnLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <head>
        {/* Sem JS, as animações de entrada nunca disparam e o conteúdo
            ficaria com opacity:0. Isto devolve tudo ao estado final. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
