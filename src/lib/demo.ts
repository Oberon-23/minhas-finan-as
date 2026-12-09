/** Sem as chaves do Supabase o app roda em modo demonstração (dados de exemplo em memória). */
export const IS_DEMO = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
