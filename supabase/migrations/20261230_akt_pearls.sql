-- ==============================================================================
-- Personal AKT Pearls & Mistake Log
-- Strictly private per authenticated user via Row-Level Security (RLS)
-- Run in: Supabase Dashboard -> SQL Editor
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.akt_pearls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid(),
  note TEXT NOT NULL CHECK (char_length(trim(note)) > 0 AND char_length(note) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_akt_pearls_user_doc
  ON public.akt_pearls (user_id, document_id, created_at DESC);

ALTER TABLE public.akt_pearls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own AKT pearls" ON public.akt_pearls;
CREATE POLICY "Users can read own AKT pearls"
  ON public.akt_pearls
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own AKT pearls" ON public.akt_pearls;
CREATE POLICY "Users can insert own AKT pearls"
  ON public.akt_pearls
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own AKT pearls" ON public.akt_pearls;
CREATE POLICY "Users can delete own AKT pearls"
  ON public.akt_pearls
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
