"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { fabric } from "fabric";
import type { User } from "@supabase/supabase-js";
import DesignCanvas, { ToolType } from "@/components/Canvas/DesignCanvas";
import Toolbar from "@/components/Canvas/Toolbar";
import LayerPanel from "@/components/Sidebar/LayerPanel";
import AIPanel from "@/components/Sidebar/AIPanel";
import LoginModal from "@/components/Auth/LoginModal";
import { onAuthStateChange, saveDesign, signOut } from "@/lib/supabase";

interface Layer {
  id: string;
  name: string;
  type: string;
}

export default function DesignPage() {
  const canvasRef = useRef<fabric.Canvas | null>(null);
  const [baseItem, setBaseItem] = useState<"tshirt" | "hoodie" | "cap">("tshirt");
  const [baseColor, setBaseColor] = useState("#FFFFFF");
  const [activeTool, setActiveTool] = useState<ToolType>("select");
  const [layers, setLayers] = useState<Layer[]>([]);
  const [showAI, setShowAI] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    const { data: { subscription } } = onAuthStateChange(setUser);
    return () => subscription.unsubscribe();
  }, []);

  const handleLayersChange = useCallback((newLayers: Layer[]) => {
    setLayers(newLayers);
  }, []);

  // テキスト等を1つ配置したら選択ツールへ戻す
  const handleToolComplete = useCallback(() => setActiveTool("select"), []);

  const handleSave = useCallback(async () => {
    if (!canvasRef.current) return;
    if (!user) {
      setShowLogin(true);
      return;
    }
    setSaveStatus("saving");
    try {
      const canvasJson = canvasRef.current.toJSON();
      const thumbnail = canvasRef.current.toDataURL({ multiplier: 0.3, format: "png" });
      const { error } = await saveDesign({
        title: `デザイン ${new Date().toLocaleDateString("ja-JP")}`,
        canvas_json: canvasJson,
        thumbnail,
        base_item: baseItem,
        base_color: baseColor,
        is_public: false,
        user_id: user.id,
      });
      if (error) throw error;
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, [user, baseItem, baseColor]);

  return (
    <div className="flex h-screen bg-gray-200 overflow-hidden">
      {/* 左：ツールバー */}
      <Toolbar
        activeTool={activeTool}
        onToolChange={setActiveTool}
        baseItem={baseItem}
        baseColor={baseColor}
        onBaseItemChange={setBaseItem}
        onBaseColorChange={setBaseColor}
        canvasRef={canvasRef}
        onOpenAI={() => setShowAI(true)}
        user={user}
        onSave={handleSave}
        saveStatus={saveStatus}
        onLoginClick={() => setShowLogin(true)}
        onLogout={signOut}
      />

      {/* 中央：メインキャンバス */}
      <div className="flex-1 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200">
          <DesignCanvas
            baseItem={baseItem}
            baseColor={baseColor}
            activeTool={activeTool}
            onLayersChange={handleLayersChange}
            canvasRef={canvasRef}
            onToolComplete={handleToolComplete}
          />
        </div>
      </div>

      {/* 右：レイヤーパネル */}
      <LayerPanel layers={layers} canvasRef={canvasRef} />

      {/* AIパネル（モーダル） */}
      {showAI && (
        <AIPanel canvasRef={canvasRef} onClose={() => setShowAI(false)} />
      )}

      {/* ログインモーダル */}
      {showLogin && (
        <LoginModal onClose={() => setShowLogin(false)} />
      )}
    </div>
  );
}
