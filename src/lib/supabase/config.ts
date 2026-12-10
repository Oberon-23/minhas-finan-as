// A URL e a chave publicável do Supabase são públicas por natureza (ficam no navegador).
// A segurança vem das regras de acesso (RLS) do banco, não do sigilo dessas duas.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://oldfjnlmklzuoubmurhk.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_qyrnC_Yhi5lfhilPvP5uSA_YXvGEwW5";
