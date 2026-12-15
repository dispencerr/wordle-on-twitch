import { ImageResponse } from "next/og";
import { BACKGROUND_COLOR, SITE_NAME } from "@/app/lib/site";

// The preview image shown when a link is shared (Discord, X, Slack, etc.), generated at build time
export const alt = `${SITE_NAME}: a Wordle-style game played by Twitch chat`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TILES = [
  { letter: "T", color: "forestgreen" },
  { letter: "W", color: "#3a3a3c" },
  { letter: "I", color: "goldenrod" },
  { letter: "T", color: "forestgreen" },
  { letter: "C", color: "#3a3a3c" },
  { letter: "H", color: "goldenrod" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 48,
          background: BACKGROUND_COLOR,
          color: "white",
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          {TILES.map(({ letter, color }, index) => (
            <div
              key={index}
              style={{
                width: 120,
                height: 120,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: color,
                color: color === "goldenrod" ? "black" : "white",
                fontSize: 72,
                fontWeight: 700,
                borderRadius: 8,
              }}
            >
              {letter}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 72, fontWeight: 700 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 36, color: "#adadb8" }}>
          Guess words together with Twitch chat
        </div>
      </div>
    ),
    size
  );
}
