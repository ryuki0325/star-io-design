import { NextRequest, NextResponse } from "next/server";
import Replicate from "replicate";

const MAX_PROMPT_LENGTH = 1000;

async function translateToEnglish(text: string): Promise<string> {
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ja|en`
    );
    const data = await res.json();
    return data?.responseData?.translatedText || text;
  } catch {
    return text;
  }
}

function extractUrl(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    // FileOutput の .url() メソッド（URL オブジェクトを返す）
    const maybeUrl = (value as Record<string, unknown>).url;
    if (typeof maybeUrl === "function") {
      const result = maybeUrl.call(value);
      if (typeof result === "string") return result;
      if (result instanceof URL) return result.href;
    }
  }
  // FileOutput の toString() にフォールバック
  return String(value);
}

// 生成画像をサーバー側で取得し data URL に変換して返す。
// Replicate の CDN URL をそのままキャンバスに載せると CORS で canvas が
// 汚染され、その後の PNG 書き出し・保存（toDataURL）が例外で失敗するため。
async function toDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("生成画像の取得に失敗しました");
  const arrayBuffer = await res.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const contentType = res.headers.get("content-type") || "image/png";
  return `data:${contentType};base64,${base64}`;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.REPLICATE_API_TOKEN;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Replicate APIトークンが設定されていません。" },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "リクエストの形式が不正です" }, { status: 400 });
  }

  const prompt = (body as { prompt?: unknown })?.prompt;
  if (typeof prompt !== "string" || !prompt.trim()) {
    return NextResponse.json({ error: "プロンプトが必要です" }, { status: 400 });
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `プロンプトが長すぎます（最大 ${MAX_PROMPT_LENGTH} 文字）` },
      { status: 400 }
    );
  }

  const englishPrompt = await translateToEnglish(prompt);
  console.log(`翻訳: "${prompt}" → "${englishPrompt}"`);

  const replicate = new Replicate({ auth: apiKey });

  try {
    const output = await replicate.run(
      "black-forest-labs/flux-schnell",
      {
        input: {
          prompt: `T-shirt print graphic design: ${englishPrompt}. Style: bold graphic illustration for apparel printing. Pure white background, clean edges, high contrast, suitable for screen printing or DTG printing on clothing. No text, no letters, no words, no characters, no watermark.`,
          num_outputs: 1,
          aspect_ratio: "1:1",
          output_format: "png",
          output_quality: 90,
        },
      }
    );

    const outputs = output as unknown[];
    if (!Array.isArray(outputs) || outputs.length === 0) {
      throw new Error("画像生成に失敗しました（出力が空です）");
    }
    const url = extractUrl(outputs[0]);
    const dataUrl = await toDataUrl(url);
    return NextResponse.json({ url: dataUrl });
  } catch (error: unknown) {
    console.error("Replicate Error:", error);
    const message = error instanceof Error ? error.message : "画像生成に失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
