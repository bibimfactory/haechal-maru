/**
 * Supabase 접속 정보. 둘 다 있어야 로그인·댓글·랭킹이 켜져요.
 * 공개 키는 브라우저에 노출돼도 되는 키예요 (실제 권한은 DB의 RLS 규칙이 막아요).
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseEnabled = Boolean(supabaseUrl && supabaseKey);
