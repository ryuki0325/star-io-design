"use client";

import { useEffect, useRef, useCallback } from "react";
import { fabric } from "fabric";
import type { FabricObjectWithMeta } from "@/lib/fabric-types";

export type ToolType = "select" | "pen" | "text" | "rect" | "circle";

interface Props {
  baseItem: "tshirt" | "hoodie" | "cap";
  baseColor: string;
  activeTool: ToolType;
  onLayersChange: (layers: { id: string; name: string; type: string }[]) => void;
  canvasRef: React.MutableRefObject<fabric.Canvas | null>;
  onToolComplete?: () => void;
}

const SVG_PATHS: Record<string, string> = {
  tshirt: "/clothing-templates/tshirt.svg",
  hoodie: "/clothing-templates/hoodie.svg",
  cap:    "/clothing-templates/cap.svg",
};

const ITEM_LABELS: Record<string, string> = {
  tshirt: "Tシャツ",
  hoodie: "パーカー",
  cap:    "キャップ",
};

// SVGテキストをキャッシュして再フェッチを防ぐ
const svgTextCache: Record<string, string> = {};

async function loadClothingSVG(item: string, color: string): Promise<fabric.Group> {
  if (!svgTextCache[item]) {
    const res = await fetch(SVG_PATHS[item]);
    svgTextCache[item] = await res.text();
  }
  let svgText = svgTextCache[item];

  // SVG内の白色fill（服の本体色）を選択中のカラーに置換（複数形式に対応）
  svgText = svgText.replace(/fill="white"/gi, `fill="${color}"`);
  svgText = svgText.replace(/fill:white;/gi, `fill:${color};`);
  svgText = svgText.replace(/fill="#[Ff]{6}"/g, `fill="${color}"`);
  svgText = svgText.replace(/fill:#[Ff]{6};/g, `fill:${color};`);
  svgText = svgText.replace(/fill="#[Ff]{3}"/g, `fill="${color}"`);
  svgText = svgText.replace(/fill:#[Ff]{3};/g, `fill:${color};`);
  svgText = svgText.replace(/fill="rgb\(255,\s*255,\s*255\)"/gi, `fill="${color}"`);

  return new Promise((resolve) => {
    fabric.loadSVGFromString(svgText, (objects, options) => {
      const group = fabric.util.groupSVGElements(objects, options) as fabric.Group;
      group.set({
        selectable: false,
        evented: false,
        hoverCursor: "default",
      });
      (group as FabricObjectWithMeta)._isBase = true;
      resolve(group);
    });
  });
}

export default function DesignCanvas({
  baseItem,
  baseColor,
  activeTool,
  onLayersChange,
  canvasRef,
  onToolComplete,
}: Props) {
  const htmlCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  const refreshLayers = useCallback(
    (canvas: fabric.Canvas) => {
      const layers = canvas
        .getObjects()
        .filter((o) => !(o as FabricObjectWithMeta)._isBase)
        .map((o, i) => ({
          id: (o as FabricObjectWithMeta).id || `obj-${i}`,
          name: (o as FabricObjectWithMeta)._label || getObjectLabel(o),
          type: o.type || "object",
        }))
        .reverse();
      onLayersChange(layers);
    },
    [onLayersChange]
  );

  function getObjectLabel(obj: fabric.Object): string {
    if (obj.type === "i-text" || obj.type === "textbox")
      return `テキスト: ${(obj as fabric.IText).text?.slice(0, 10) || ""}`;
    if (obj.type === "image") return "画像";
    if (obj.type === "path") return "ペン";
    if (obj.type === "rect") return "四角形";
    if (obj.type === "circle") return "円";
    return obj.type || "オブジェクト";
  }

  const reloadBase = useCallback(
    async (canvas: fabric.Canvas, item: string, color: string) => {
      const group = await loadClothingSVG(item, color);

      // 非同期ロード中にキャンバスが破棄・再生成された場合は中断する
      // （StrictMode の二重マウントや素材の素早い切替で破棄済みキャンバスを触らないため）
      if (canvasRef.current !== canvas) return;

      const toRemove = canvas.getObjects().filter((o) => (o as FabricObjectWithMeta)._isBase);
      toRemove.forEach((o) => canvas.remove(o));

      const canvasW = canvas.getWidth();
      const canvasH = canvas.getHeight();
      const maxW = canvasW * 0.65;
      const maxH = canvasH * 0.80;
      group.scaleToWidth(maxW);
      if (group.getScaledHeight() > maxH) {
        group.scaleToHeight(maxH);
      }
      group.set({
        left: (canvasW - group.getScaledWidth()) / 2,
        top:  (canvasH - group.getScaledHeight()) / 2,
      });

      canvas.insertAt(group, 0, false);
      canvas.renderAll();
    },
    [canvasRef]
  );

  // キャンバス初期化（マウント時のみ・一度だけ）
  useEffect(() => {
    if (!htmlCanvasRef.current) return;

    const canvas = new fabric.Canvas(htmlCanvasRef.current, {
      width: 600,
      height: 700,
      backgroundColor: "#f0f0f0",
      selection: true,
    });
    canvasRef.current = canvas;

    canvas.on("object:added",    () => refreshLayers(canvas));
    canvas.on("object:removed",  () => refreshLayers(canvas));
    canvas.on("object:modified", () => refreshLayers(canvas));

    const wrapper = htmlCanvasRef.current.parentElement!;
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        fabric.Image.fromURL(ev.target?.result as string, (img) => {
          if (img.width! > 200) img.scaleToWidth(200);
          img.set({ left: 200, top: 200 });
          (img as FabricObjectWithMeta).id = `img-${Date.now()}`;
          (img as FabricObjectWithMeta)._label = "画像";
          canvas.add(img);
          canvas.setActiveObject(img);
          canvas.renderAll();
        });
      };
      reader.readAsDataURL(file);
    };
    const handleDragOver = (e: DragEvent) => e.preventDefault();
    wrapper.addEventListener("drop", handleDrop);
    wrapper.addEventListener("dragover", handleDragOver);

    return () => {
      canvas.dispose();
      if (canvasRef.current === canvas) canvasRef.current = null;
      wrapper.removeEventListener("drop", handleDrop);
      wrapper.removeEventListener("dragover", handleDragOver);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ベースSVGをリロード（アイテム・カラー変更時、またはマウント直後）
  useEffect(() => {
    if (!canvasRef.current) return;
    reloadBase(canvasRef.current, baseItem, baseColor);
  }, [baseColor, baseItem, canvasRef, reloadBase]);

  // ツール切替（クリーンアップ付き）
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.isDrawingMode = false;
    canvas.selection = true;
    canvas.off("mouse:down");
    canvas.off("mouse:move");
    canvas.off("mouse:up");

    if (activeTool === "pen") {
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush.color = "#000000";
      canvas.freeDrawingBrush.width = 3;
    } else if (activeTool === "text") {
      canvas.selection = false;
      canvas.on("mouse:down", (opt) => {
        const p = canvas.getPointer(opt.e);
        const text = new fabric.IText("テキストを入力", {
          left: p.x, top: p.y,
          fontFamily: "Arial", fontSize: 24, fill: "#000000",
        });
        (text as FabricObjectWithMeta).id = `text-${Date.now()}`;
        canvas.add(text);
        canvas.setActiveObject(text);
        text.enterEditing();
        canvas.renderAll();
        canvas.selection = true;
        canvas.off("mouse:down");
        // 1つ配置したら選択ツールへ戻す（連続クリックで重複配置されるのを防ぐ）
        onToolComplete?.();
      });
    } else if (activeTool === "rect" || activeTool === "circle") {
      canvas.selection = false;
      let startX = 0, startY = 0;
      let shape: fabric.Object | null = null;

      canvas.on("mouse:down", (opt) => {
        isDrawingRef.current = true;
        const p = canvas.getPointer(opt.e);
        startX = p.x; startY = p.y;
        shape = activeTool === "rect"
          ? new fabric.Rect({ left: startX, top: startY, width: 0, height: 0,
              fill: "rgba(100,149,237,0.4)", stroke: "#6495ed", strokeWidth: 2 })
          : new fabric.Circle({ left: startX, top: startY, radius: 0,
              fill: "rgba(100,149,237,0.4)", stroke: "#6495ed", strokeWidth: 2 });
        (shape as FabricObjectWithMeta).id = `shape-${Date.now()}`;
        canvas.add(shape!);
      });

      canvas.on("mouse:move", (opt) => {
        if (!isDrawingRef.current || !shape) return;
        const p = canvas.getPointer(opt.e);
        if (activeTool === "rect") {
          (shape as fabric.Rect).set({
            width: Math.abs(p.x - startX), height: Math.abs(p.y - startY),
            left: Math.min(p.x, startX),   top:  Math.min(p.y, startY),
          });
        } else {
          (shape as fabric.Circle).set({
            radius: Math.sqrt(Math.pow(p.x - startX, 2) + Math.pow(p.y - startY, 2)) / 2,
          });
        }
        canvas.renderAll();
      });

      canvas.on("mouse:up", () => {
        isDrawingRef.current = false;
        shape = null;
        canvas.selection = true;
        canvas.renderAll();
      });
    }

    return () => {
      canvas.isDrawingMode = false;
      canvas.off("mouse:down");
      canvas.off("mouse:move");
      canvas.off("mouse:up");
    };
  }, [activeTool, canvasRef, onToolComplete]);

  return (
    <div className="relative">
      <div className="absolute top-2 left-2 text-xs text-gray-400 select-none pointer-events-none z-10">
        {ITEM_LABELS[baseItem]}
      </div>
      <canvas ref={htmlCanvasRef} />
    </div>
  );
}
