import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-950 to-gray-900 flex flex-col items-center justify-center text-white">
      {/* ロゴ */}
      <div className="mb-8 text-center">
        <h1 className="text-6xl font-black tracking-tight mb-2">
          ⭐ star.io
        </h1>
        <p className="text-purple-300 text-lg">
          次世代ファッションデザインプラットフォーム
        </p>
      </div>

      {/* キャッチコピー */}
      <div className="text-center max-w-xl mb-12 px-4">
        <p className="text-2xl font-bold mb-3">
          あなたのアイデアを、着られる作品に。
        </p>
        <p className="text-gray-400 text-sm leading-relaxed">
          直感的なデザインキャンバスで服を作り、AIが素材生成をサポート。
          完成したデザインはそのまま出品できます。
        </p>
      </div>

      {/* CTA ボタン */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          href="/design"
          className="px-8 py-4 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold text-lg transition-all hover:scale-105 hover:shadow-lg hover:shadow-purple-500/30 text-center"
        >
          ✏️ デザインを始める
        </Link>
        <button className="px-8 py-4 border border-purple-500/50 hover:border-purple-400 rounded-xl font-bold text-lg text-purple-300 hover:text-purple-200 transition-all">
          🛍 作品を見る（準備中）
        </button>
      </div>

      {/* 機能紹介 */}
      <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl px-6">
        {[
          {
            icon: "🎨",
            title: "高機能キャンバス",
            desc: "ドラッグ&ドロップ、レイヤー、ペンツール、テキスト加工",
          },
          {
            icon: "✨",
            title: "AIアシスト",
            desc: "テキストから素材画像を生成、背景を自動切り抜き",
          },
          {
            icon: "📦",
            title: "そのまま出品",
            desc: "デザインが完成したら高解像度データを自動生成して出品",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="bg-white/5 border border-white/10 rounded-xl p-5 text-center backdrop-blur"
          >
            <div className="text-3xl mb-2">{f.icon}</div>
            <h3 className="font-bold mb-1">{f.title}</h3>
            <p className="text-gray-400 text-sm">{f.desc}</p>
          </div>
        ))}
      </div>

      <p className="mt-16 text-gray-600 text-xs">
        © {new Date().getFullYear()} star.io — Fashion Design Platform
      </p>
    </main>
  );
}
