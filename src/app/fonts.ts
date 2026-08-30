import { Archivo, JetBrains_Mono, Instrument_Serif } from "next/font/google";

/**
 * Archivo carrega o eixo `wdth` — é ele que permite comprimir só os
 * títulos grandes (`.stretch-tight`) sem trocar de família.
 */
export const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  axes: ["wdth"],
  display: "swap",
});

export const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-jb",
  display: "swap",
});

/**
 * Serifa usada exclusivamente dentro do mockup conceito. O projeto
 * fictício precisa parecer outro projeto — se ele usasse a tipografia
 * do studio, a promessa de "sem padrão entre clientes" cairia por terra.
 */
export const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
});

export const fontVars = `${archivo.variable} ${jetbrains.variable} ${instrument.variable}`;
