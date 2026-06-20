import { NextRequest, NextResponse } from "next/server";

// Remove.bg の上限は 12MB（無料枠の無駄遣いと巨大アップロードを防ぐ）
const MAX_FILE_SIZE = 12 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Remove.bg APIキーが設定されていません。.env.local に REMOVE_BG_API_KEY を追加してください。" },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "リクエストの形式が不正です" }, { status: 400 });
  }

  const imageFile = formData.get("image") as File | null;
  if (!imageFile) {
    return NextResponse.json({ error: "画像ファイルが必要です" }, { status: 400 });
  }
  if (!imageFile.type.startsWith("image/")) {
    return NextResponse.json({ error: "画像ファイルを指定してください" }, { status: 400 });
  }
  if (imageFile.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "画像サイズが大きすぎます（最大 12MB）" },
      { status: 400 }
    );
  }

  try {
    // Remove.bg API に画像を送信
    const rbFormData = new FormData();
    rbFormData.append("image_file", imageFile);
    rbFormData.append("size", "auto");

    const response = await fetch("https://api.remove.bg/v1.0/removebg", {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: rbFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Remove.bg error:", errorText);
      return NextResponse.json({ error: "背景切り抜きに失敗しました" }, { status: 500 });
    }

    // PNGバイナリをBase64に変換してフロントに返す
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const dataUrl = `data:image/png;base64,${base64}`;

    return NextResponse.json({ url: dataUrl });
  } catch (error: unknown) {
    console.error("Remove.bg Error:", error);
    const message = error instanceof Error ? error.message : "背景切り抜きに失敗しました";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
