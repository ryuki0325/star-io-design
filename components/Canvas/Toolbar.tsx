"use client";

import { fabric } from "fabric";
import type { User } from "@supabase/supabase-js";
import type { FabricObjectWithMeta } from "@/lib/fabric-types";
import { ToolType } from "./DesignCanvas";

interface Props {
  activeTool: ToolType;
  onToolChange: (tool: ToolType) => void;
  baseItem: "tshirt" | "hoodie" | "cap";
  baseColor: string;
  onBaseItemChange: (item: "tshirt" | "hoodie" | "cap") => void;
  onBaseColorChange: (color: string) => void;
  canvasRef: React.MutableRefObject<fabric.Canvas | null>;
  onOpenAI: () => void;
  user: User | null;
  onSave: () => void;
  saveStatus: "idle" | "saving" | "saved" | "error";
  onLoginClick: () => void;
  onLogout: () => void;
}

const COLORS = [
  { name: "ホワイト", value: "#FFFFFF" },
  { name: "ブラック", value: "#1a1a1a" },
  { name: "ネイビー", value: "#1e3a5f" },
  { name: "レッド", value: "#cc2200" },
  { name: "グリーン", value: "#2d6a2d" },
  { name: "イエロー", value: "#f5c518" },
  { name: "グレー", value: "#888888" },
  { name: "ピンク", value: "#e8a0b4" },
  { name: "パープル", value: "#6a0dad" },
  { name: "オレンジ", value: "#e07b30" },
];

const TOOLS: { id: ToolType; icon: string; label: string }[] = [
  { id: "select", icon: "↖", label: "選択" },
  { id: "pen", icon: "✏️", label: "ペン" },
  { id: "text", icon: "T", label: "テキスト" },
  { id: "rect", icon: "▭", label: "四角形" },
  { id: "circle", icon: "○", label: "円" },
];

const SAVE_LABEL: Record<string, string> = {
  idle:   "💾 保存",
  saving: "保存中...",
  saved:  "✅ 保存済み",
  error:  "❌ 保存失敗",
};

export default function Toolbar({
  activeTool,
  onToolChange,
  baseItem,
  baseColor,
  onBaseItemChange,
  onBaseColorChange,
  canvasRef,
  onOpenAI,
  user,
  onSave,
  saveStatus,
  onLoginClick,
  onLogout,
}: Props) {
  const handleDelete = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObjects();
    if (active.length === 0) return;
    active.forEach((obj) => {
      if ((obj as FabricObjectWithMeta)._isBase) return;
      canvas.remove(obj);
    });
    canvas.discardActiveObject();
    canvas.renderAll();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canvasRef.current) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      fabric.Image.fromURL(url, (img) => {
        if (img.width! > 200) img.scaleToWidth(200);
        img.set({ left: 200, top: 200 });
        (img as FabricObjectWithMeta).id = `img-${Date.now()}`;
        (img as FabricObjectWithMeta)._label = "画像";
        canvasRef.current!.add(img);
        canvasRef.current!.setActiveObject(img);
        canvasRef.current!.renderAll();
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL({ multiplier: 3, format: "png" });
    const link = document.createElement("a");
    link.download = `design-${Date.now()}.png`;
    link.href = url;
    link.click();
  };

  return (
    <div className="w-60 bg-white shadow-lg flex flex-col gap-3 p-4 overflow-y-auto">
      <h1 className="font-bold text-base text-gray-800 border-b pb-2">
        ⭐ star.io
      </h1>

      {/* ログイン状態 */}
      <section>
        {user ? (
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs text-gray-500 truncate">{user.email}</span>
            <button
              onClick={onLogout}
              className="text-xs text-gray-400 hover:text-gray-600 shrink-0"
            >
              ログアウト
            </button>
          </div>
        ) : (
          <button
            onClick={onLoginClick}
            className="w-full text-xs py-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
          >
            ログイン
          </button>
        )}
      </section>

      {/* ベースアイテム選択 */}
      <section>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">アイテム</h3>
        <div className="flex gap-1">
          {(["tshirt", "hoodie", "cap"] as const).map((item) => {
            const labels = { tshirt: "Tシャツ", hoodie: "パーカー", cap: "キャップ" };
            return (
              <button
                key={item}
                onClick={() => onBaseItemChange(item)}
                className={`flex-1 text-xs py-1 px-1 rounded border transition-colors ${
                  baseItem === item
                    ? "bg-blue-500 text-white border-blue-500"
                    : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                }`}
              >
                {labels[item]}
              </button>
            );
          })}
        </div>
      </section>

      {/* カラー選択 */}
      <section>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">カラー</h3>
        <div className="grid grid-cols-5 gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c.value}
              title={c.name}
              onClick={() => onBaseColorChange(c.value)}
              className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                baseColor === c.value ? "border-blue-500 scale-110" : "border-gray-300"
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </section>

      {/* 描画ツール */}
      <section>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">ツール</h3>
        <div className="grid grid-cols-3 gap-1">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              onClick={() => onToolChange(t.id)}
              className={`flex flex-col items-center py-2 rounded border text-xs transition-colors ${
                activeTool === t.id
                  ? "bg-blue-500 text-white border-blue-500"
                  : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
              }`}
            >
              <span className="text-base leading-none mb-0.5">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* 素材追加 */}
      <section>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">素材追加</h3>
        <label className="block w-full text-center text-xs py-2 rounded border border-dashed border-gray-400 text-gray-500 cursor-pointer hover:bg-gray-50 transition-colors">
          画像をアップロード
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </label>
      </section>

      {/* AI機能 */}
      <section>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">AI アシスト</h3>
        <button
          onClick={onOpenAI}
          className="w-full text-xs py-2 rounded bg-purple-600 text-white hover:bg-purple-700 transition-colors font-semibold"
        >
          ✨ AI で素材を生成
        </button>
      </section>

      {/* 操作 */}
      <section className="mt-auto flex flex-col gap-1">
        <button
          onClick={handleDelete}
          className="w-full text-xs py-2 rounded border border-red-300 text-red-500 hover:bg-red-50 transition-colors"
        >
          🗑 選択中の要素を削除
        </button>
        <button
          onClick={onSave}
          disabled={saveStatus === "saving"}
          className={`w-full text-xs py-2 rounded font-semibold transition-colors ${
            saveStatus === "saved"
              ? "bg-green-100 text-green-700 border border-green-300"
              : saveStatus === "error"
              ? "bg-red-100 text-red-700 border border-red-300"
              : "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          }`}
        >
          {SAVE_LABEL[saveStatus]}
        </button>
        <button
          onClick={handleExport}
          className="w-full text-xs py-2 rounded bg-green-600 text-white hover:bg-green-700 transition-colors font-semibold"
        >
          ⬇️ PNG で書き出し
        </button>
      </section>
    </div>
  );
}
