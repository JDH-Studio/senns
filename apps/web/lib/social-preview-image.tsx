import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { previewText } from "./social-preview";

let logo: Promise<string> | undefined;
export async function socialPreviewImage(question?: { topic: string; prompt: string }, cache = "public, max-age=3600, s-maxage=86400") {
  logo ??= readFile(path.join(process.cwd(), "public/brand/semms-logo-full.svg"), "utf8")
    .then(svg => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
  const prompt = question ? previewText(question.prompt) : "";
  const isQuestion = Boolean(prompt);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: "56px 68px", background: "#f7faff", color: "#102744", fontFamily: "sans-serif", borderTop: "10px solid #0866e8" }}>
      <div style={{ display: "flex", justifyContent: isQuestion ? "flex-start" : "center", marginTop: isQuestion ? 0 : 54 }}>
        {/* ImageResponse renders an embedded official SVG without a network request. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={await logo} alt="" width={isQuestion ? 205 : 600} height={isQuestion ? 66 : 193} />
      </div>
      {isQuestion ? <div style={{ display: "flex", flexDirection: "column", marginTop: 30 }}>
        <div style={{ display: "flex", color: "#0866e8", fontSize: 23, marginBottom: 18 }}>{previewText(question!.topic, 64) || "Study challenge"}</div>
        <div style={{ display: "flex", fontSize: /\S{30}/.test(prompt) ? 32 : prompt.length > 160 ? 38 : prompt.length > 100 ? 44 : 54, fontWeight: 700, lineHeight: 1.22, wordBreak: "break-word" }}>{prompt}</div>
      </div> : <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 56 }}>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 700, letterSpacing: -1 }}>Study. Compete. Rise.</div>
      </div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: 22, borderTop: "1px solid #dbe5f2", fontSize: 24 }}>
        <span style={{ color: "#0866e8", fontWeight: 700 }}>{isQuestion ? "Can you solve this?" : "Learn something. Go further."}</span>
        <span style={{ color: "#53677e" }}>senns.app</span>
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": cache } },
  );
}
