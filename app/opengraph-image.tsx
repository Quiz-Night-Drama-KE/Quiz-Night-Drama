import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { AVATARS } from "@/components/brand/avatar-characters";
import { PRODUCT_NAME } from "@/lib/site/contact";

export const alt = `${PRODUCT_NAME}: run quiz nights from one app, with teams answering on their phones`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INDIGO = "#1f20aa";
/** butter-100: a soft, warm page so the pink wordmark and its ink outline carry the colour. */
const BACKGROUND = "#fff2c2";
const INK = "#1c1a2b";
const PINK = "#ff7ef6";
/** Five of the real team colours and characters, as teams see them on the venue screen. */
const TEAMS = [
  { avatar: 0, fill: PINK },
  { avatar: 1, fill: "#6fd3a6" },
  { avatar: 2, fill: "#f7c948" },
  { avatar: 3, fill: "#00a4dd" },
  { avatar: 4, fill: "#a80080" },
];

/** The brand fonts as TTF (ImageResponse can't read woff2), kept in the repo so building the image needs no network. */
function brandFont(file: string): Promise<Buffer> {
  return readFile(join(process.cwd(), "lib/og", file));
}

/** Expands the avatar's helper components into plain SVG elements, the only kind ImageResponse draws inside <svg>. */
function plainSvg(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (!isValidElement(child)) {
      return child;
    }
    const element = child as ReactElement<{ children?: ReactNode }>;
    if (typeof element.type === "function") {
      return plainSvg((element.type as (props: object) => ReactNode)(element.props));
    }
    return element.props.children === undefined ? element : cloneElement(element, undefined, plainSvg(element.props.children));
  });
}

const TAGLINE = "Run quiz nights from one app.";
const SUBLINE = "Teams join with a PIN and answer on their phones.";

/** The share preview for links on WhatsApp, LinkedIn and Slack: the wordmark as the app draws it, and real team avatars. */
export default async function OpenGraphImage() {
  const [bagel, atkinson] = await Promise.all([
    brandFont("BagelFatOne-Regular.ttf"),
    brandFont("AtkinsonHyperlegible-Bold.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background: BACKGROUND,
          color: INK,
          fontFamily: "Atkinson",
        }}
      >
        <div
          style={{
            fontFamily: "Bagel",
            fontSize: 112,
            lineHeight: 1.05,
            color: PINK,
            WebkitTextStroke: `6px ${INK}`,
            textShadow: `8px 8px 0 ${INK}`,
          }}
        >
          {PRODUCT_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 36, fontSize: 44, lineHeight: 1.3 }}>
          <span>{TAGLINE}</span>
          <span style={{ fontSize: 32, color: INDIGO }}>{SUBLINE}</span>
        </div>
        <div style={{ display: "flex", gap: 20, marginTop: 56 }}>
          {TEAMS.map((team) => (
            <svg
              key={team.avatar}
              viewBox="0 0 64 64"
              width={96}
              height={96}
              style={{ background: team.fill, borderRadius: 48, border: `4px solid ${INK}`, color: "#17187f" }}
            >
              {plainSvg(AVATARS[team.avatar].draw)}
            </svg>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bagel", data: bagel, weight: 400 },
        { name: "Atkinson", data: atkinson, weight: 700 },
      ],
    },
  );
}
