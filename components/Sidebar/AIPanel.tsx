"use client";

import { useState } from "react";
import { fabric } from "fabric";
import type { FabricObjectWithMeta } from "@/lib/fabric-types";

interface Props {
  canvasRef: React.MutableRefObject<fabric.Canvas | null>;
  onClose: () => void;
}

const STYLE_PRESETS = [
  { label: "ストリート", value: "streetwear style, urban graphic, bold" },
  { label: "ヴィンテージ", value: "vintage retro style, distressed, worn look" },
  { label: "ミニマル", value: "minimalist style, simple clean lines" },
  { label: "イラスト", value: "cute illustration, sticker style, colorful" },
  { label: "和風", value: "Japanese traditional style, ukiyo-e inspired" },
  { label: "ロゴ風", value: "logo design, emblem style, symmetric" },
];

const PROMPT_EXAMPLES = [
  "炎に包まれたドクロ",
  "富士山と桜",
  "タイガーの顔",
  "バラの花束",
  "宇宙飛行士",
  "ドラゴン",
];

export default function AIPanel({ canvasRef, onClose }: Props) {
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState("");

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    const fullPrompt = selectedStyle ? `${prompt}、${selectedStyle}` : prompt;
    setLoading(true);
    setError("");
    setGeneratedUrl("");
    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: fullPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成に失敗しました");
      setGeneratedUrl(data.url);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "生成に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCanvas = () => {
    if (!generatedUrl || !canvasRef.current) return;
    fabric.Image.fromURL(
      generatedUrl,
      (img) => {
        if (img.width! > 250) img.scaleToWidth(250);
        img.set({ left: 175, top: 200 });
        (img as FabricObjectWithMeta).id = `ai-${Date.now()}`;
        (img as FabricObjectWithMeta)._label = `AI: ${prompt.slice(0, 15)}`;
        canvasRef.current!.add(img);
        canvasRef.current!.setActiveObject(img);
        canvasRef.current!.renderAll();
        onClose();
      },
      { crossOrigin: "anonymous" }
    );
  };

  const handleRemoveBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canvasRef.current) return;
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/remove-bg", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "切り抜きに失敗しました");
      fabric.Image.fromURL(
        data.url,
        (img) => {
          if (img.width! > 250) img.scaleToWidth(250);
          img.set({ left: 175, top: 200 });
          (img as FabricObjectWithMeta).id = `bg-${Date.now()}`;
          (img as FabricObjectWithMeta)._label = "切り抜き画像";
          canvasRef.current!.add(img);
          canvasRef.current!.setActiveObject(img);
          canvasRef.current!.renderAll();
          onClose();
        },
        { crossOrigin: "anonymous" }
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "切り抜きに失敗しました");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-96 p-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg text-purple-700">✨ AI アシスト</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {/* AI画像生成 */}
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-gray-600">プリント素材を生成（FLUX）</h3>

          <div className="flex flex-wrap gap-1">
            {PROMPT_EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setPrompt(ex)}
                className="text-xs px-2 py-1 rounded-full bg-purple-50 text-purple-600 border border-purple-200 hover:bg-purple-100 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="プリントしたい柄やイラストを入力（例：炎のドクロ）"
            rows={2}
            className="w-full border rounded-lg p-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-300"
          />

          <p className="text-xs text-gray-500 font-medium">スタイルを選ぶ（任意）</p>
          <div className="grid grid-cols-3 gap-1">
            {STYLE_PRESETS.map((s) => (
              <button
                key={s.label}
                onClick={() => setSelectedStyle(selectedStyle === s.value ? "" : s.value)}
                className={`text-xs py-1.5 rounded border transition-colors ${
                  selectedStyle === s.value
                    ? "bg-purple-600 text-white border-purple-600"
                    : "bg-white text-gray-600 border-gray-300 hover:bg-purple-50"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full py-2 rounded-lg bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {loading ? "生成中..." : "✨ プリント素材を生成"}
          </button>

          {generatedUrl && (
            <div className="flex flex-col gap-2 items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={generatedUrl} alt="生成画像" className="w-full rounded-lg border" />
              <button
                onClick={handleAddToCanvas}
                className="w-full py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors"
              >
                キャンバスに追加
              </button>
            </div>
          )}
        </section>

        {/* 背景切り抜き */}
        <section className="flex flex-col gap-2 border-t pt-4">
          <h3 className="text-sm font-semibold text-gray-600">背景切り抜き（Remove.bg）</h3>
          <p className="text-xs text-gray-400">
            写真をアップロードすると被写体だけ自動で切り抜きます
          </p>
          <label className="block w-full text-center text-sm py-2 rounded-lg border border-dashed border-purple-300 text-purple-500 cursor-pointer hover:bg-purple-50 transition-colors">
            {loading ? "処理中..." : "画像を選択して切り抜く"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleRemoveBg}
              disabled={loading}
            />
          </label>
        </section>

        {error && (
          <p className="text-xs text-red-500 bg-red-50 p-2 rounded">⚠️ {error}</p>
        )}

        <p className="text-xs text-gray-400 text-center">
          ※ AI機能を使うには .env.local にAPIキーの設定が必要です
        </p>
      </div>
    </div>
  );
}
