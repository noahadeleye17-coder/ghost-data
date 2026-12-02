-- Supabase adds a public.rls_auto_enable() helper to new projects. It runs as
-- SECURITY DEFINER and the public API roles could call it. We don't use it,
-- so nobody outside the database should be able to execute it.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
