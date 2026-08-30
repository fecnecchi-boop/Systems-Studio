import { ImageResponse } from "next/og";
import { ogNode, OG_SIZE } from "@/lib/og";
import { getDict } from "@/content";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = getDict("pt").meta.ogAlt;

export default function OgPt() {
  return new ImageResponse(ogNode("pt"), { ...OG_SIZE });
}
