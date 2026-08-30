import { ImageResponse } from "next/og";
import { ogNode, OG_SIZE } from "@/lib/og";
import { getDict } from "@/content";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = getDict("en").meta.ogAlt;

export default function OgEn() {
  return new ImageResponse(ogNode("en"), { ...OG_SIZE });
}
