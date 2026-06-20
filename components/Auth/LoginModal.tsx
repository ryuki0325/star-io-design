"use client";

import { useState } from "react";
import { signInWithEmail } from "@/lib/supabase";

interface Props {
  onClose: () => void;
}

export default function LoginModal({ onClose }: Props) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError("");
    try {
      const { error } = await signInWithEmail(email);
      if (error) throw error;
      setSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "送信に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-80 p-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-lg text-gray-800">ログイン</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {sent ? (
          <div className="text-center py-4">
            <p className="text-green-600 font-semibold mb-2">メールを送信しました</p>
            <p className="text-sm text-gray-500">
              {email} に届いたリンクをクリックしてログインしてください
            </p>
            <button
              onClick={onClose}
              className="mt-4 text-sm text-purple-600 hover:underline"
            >
              閉じる
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <p className="text-sm text-gray-500">
              メールアドレスを入力するとログインリンクを送ります
            </p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
              required
            />
            {error && <p className="text-xs text-red-500">{error}</p>}
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full py-2 rounded-lg bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-colors"
            >
              {loading ? "送信中..." : "ログインリンクを送る"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
