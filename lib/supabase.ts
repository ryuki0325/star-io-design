import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient, User } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// 環境変数が正しく設定されているか（URL 形式 + キーの有無）を判定
export const isSupabaseConfigured =
  /^https?:\/\//.test(supabaseUrl) && supabaseAnonKey.length > 0;

let client: SupabaseClient | null = null;

// クライアントはモジュール読込時ではなく、実際に使うときに生成する。
// こうしないと環境変数が未設定/不正なときに createClient が例外を投げ、
// ビルドのプリレンダリングやページ読込ごとアプリ全体がクラッシュしてしまう。
function getClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase が設定されていません。.env.local に NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_ANON_KEY を設定してください。"
    );
  }
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}

export interface Design {
  id?: string;
  user_id?: string;
  title: string;
  canvas_json: object;
  thumbnail?: string;
  base_item: "tshirt" | "hoodie" | "cap";
  base_color: string;
  is_public: boolean;
  remixed_from?: string;
  created_at?: string;
}

export async function saveDesign(design: Design) {
  const { data, error } = await getClient()
    .from("designs")
    .insert([design])
    .select()
    .single();
  return { data, error };
}

export async function loadDesign(id: string) {
  const { data, error } = await getClient()
    .from("designs")
    .select("*")
    .eq("id", id)
    .single();
  return { data, error };
}

export async function getPublicDesigns(limit = 20) {
  const { data, error } = await getClient()
    .from("designs")
    .select("*")
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  return { data, error };
}

export async function signInWithEmail(email: string) {
  return getClient().auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
}

export async function signOut() {
  if (!isSupabaseConfigured) return;
  return getClient().auth.signOut();
}

export function onAuthStateChange(callback: (user: User | null) => void) {
  // 未設定時はログイン不可。何もしない購読オブジェクトを返し、
  // 呼び出し側の unsubscribe() がそのまま動くようにする。
  if (!isSupabaseConfigured) {
    callback(null);
    return { data: { subscription: { unsubscribe() {} } } };
  }
  return getClient().auth.onAuthStateChange((_, session) => {
    callback(session?.user ?? null);
  });
}
