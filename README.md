# ⭐ star.io

次世代ファッションデザインプラットフォーム。直感的なデザインキャンバスで服（Tシャツ・パーカー・キャップ）をデザインし、AI が素材生成と背景切り抜きをサポートします。

## 主な機能

- 🎨 **デザインキャンバス** — ドラッグ&ドロップ、レイヤー、ペン・テキスト・図形ツール（Fabric.js）
- 👕 **ベースアイテム / カラー** — Tシャツ・パーカー・キャップを 10 色で切り替え
- ✨ **AI 素材生成** — テキストから FLUX でプリント素材を生成
- 🪄 **背景切り抜き** — Remove.bg で写真の被写体を自動抽出
- 💾 **保存・出品** — Supabase に保存、高解像度 PNG で書き出し

## セットアップ

```bash
npm install
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## 環境変数

`.env.local` を作成して以下を設定します。**キャンバス・PNG 書き出しはキー無しでも動作します**。各機能を使うときだけ必要です。

| 変数 | 用途 | 取得先 |
|---|---|---|
| `REPLICATE_API_TOKEN` | AI 画像生成（FLUX） | https://replicate.com/account/api-tokens |
| `REMOVE_BG_API_KEY` | 背景切り抜き | https://www.remove.bg/dashboard#api-key |
| `NEXT_PUBLIC_SUPABASE_URL` | 保存・認証 | https://supabase.com → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 保存・認証 | 同上 |

## 技術スタック

Next.js 16 (App Router / Turbopack)・React 19・TypeScript・Tailwind CSS v4・Fabric.js・Supabase・Replicate

## スクリプト

```bash
npm run dev     # 開発サーバー
npm run build   # 本番ビルド
npm run start   # 本番サーバー
npm run lint    # ESLint
```
