"use client";

import { fabric } from "fabric";
import type { FabricObjectWithMeta } from "@/lib/fabric-types";

interface Layer {
  id: string;
  name: string;
  type: string;
}

interface Props {
  layers: Layer[];
  canvasRef: React.MutableRefObject<fabric.Canvas | null>;
}

function typeIcon(type: string): string {
  switch (type) {
    case "i-text":
    case "textbox":
      return "T";
    case "image":
      return "🖼";
    case "path":
      return "✏️";
    case "rect":
      return "▭";
    case "circle":
      return "○";
    default:
      return "◆";
  }
}

export default function LayerPanel({ layers, canvasRef }: Props) {
  const handleSelect = (id: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obj = canvas.getObjects().find((o) => (o as FabricObjectWithMeta).id === id);
    if (!obj) return;
    canvas.setActiveObject(obj);
    canvas.renderAll();
  };

  // ベースSVG（服）を常に最背面へ固定し、デザイン要素が服の裏に隠れないようにする
  const pinBaseToBack = (canvas: fabric.Canvas) => {
    const base = canvas.getObjects().find((o) => (o as FabricObjectWithMeta)._isBase);
    if (base) canvas.sendToBack(base);
  };

  const handleBringForward = (id: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obj = canvas.getObjects().find((o) => (o as FabricObjectWithMeta).id === id);
    if (!obj) return;
    canvas.bringForward(obj);
    pinBaseToBack(canvas);
    canvas.renderAll();
  };

  const handleSendBackward = (id: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obj = canvas.getObjects().find((o) => (o as FabricObjectWithMeta).id === id);
    if (!obj) return;
    canvas.sendBackwards(obj);
    pinBaseToBack(canvas);
    canvas.renderAll();
  };

  return (
    <div className="w-56 bg-white shadow-lg p-4 flex flex-col gap-3 overflow-y-auto">
      <h2 className="font-bold text-sm text-gray-700 border-b pb-2">レイヤー</h2>

      {layers.length === 0 ? (
        <p className="text-xs text-gray-400 text-center mt-4">
          要素を追加すると<br />ここに表示されます
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {layers.map((layer) => (
            <li
              key={layer.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 cursor-pointer group text-xs"
              onClick={() => handleSelect(layer.id)}
            >
              <span className="w-5 text-center text-sm">{typeIcon(layer.type)}</span>
              <span className="flex-1 text-gray-700 truncate">{layer.name}</span>
              <div className="hidden group-hover:flex gap-0.5">
                <button
                  title="前面へ"
                  onClick={(e) => { e.stopPropagation(); handleBringForward(layer.id); }}
                  className="px-1 py-0.5 rounded bg-gray-100 hover:bg-blue-100 text-gray-500 hover:text-blue-600"
                >
                  ↑
                </button>
                <button
                  title="背面へ"
                  onClick={(e) => { e.stopPropagation(); handleSendBackward(layer.id); }}
                  className="px-1 py-0.5 rounded bg-gray-100 hover:bg-blue-100 text-gray-500 hover:text-blue-600"
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-3 border-t">
        <p className="text-xs text-gray-400 text-center">
          要素: {layers.length} 個
        </p>
      </div>
    </div>
  );
}
