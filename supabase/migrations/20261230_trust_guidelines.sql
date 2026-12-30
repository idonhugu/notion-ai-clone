-- ==============================================================================
-- Trust Guidelines (Private Hospital Department PDFs)
-- Strict Row-Level Security (RLS) for authenticated users only
-- Run in: Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Ensure private Storage bucket exists (public = false, PDFs only, 50 MB max)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'trust-guidelines',
  'trust-guidelines',
  false,
  52428800,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['application/pdf'];

-- 2. Create trust_guidelines metadata table
CREATE TABLE IF NOT EXISTS public.trust_guidelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  ref_code TEXT,
  review_date TEXT,
  file_path TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Indexes for fast search & department filtering
CREATE INDEX IF NOT EXISTS idx_trust_guidelines_department
  ON public.trust_guidelines (department);
CREATE INDEX IF NOT EXISTS idx_trust_guidelines_ref_code
  ON public.trust_guidelines (ref_code);
CREATE INDEX IF NOT EXISTS idx_trust_guidelines_uploaded_at
  ON public.trust_guidelines (uploaded_at DESC);

-- 4. Enable Row-Level Security on trust_guidelines
ALTER TABLE public.trust_guidelines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read trust guidelines" ON public.trust_guidelines;
CREATE POLICY "Authenticated users can read trust guidelines"
  ON public.trust_guidelines
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can insert trust guidelines" ON public.trust_guidelines;
CREATE POLICY "Authenticated users can insert trust guidelines"
  ON public.trust_guidelines
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can update trust guidelines" ON public.trust_guidelines;
CREATE POLICY "Authenticated users can update trust guidelines"
  ON public.trust_guidelines
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can delete trust guidelines" ON public.trust_guidelines;
CREATE POLICY "Authenticated users can delete trust guidelines"
  ON public.trust_guidelines
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- 5. Strict Storage RLS policies for the private 'trust-guidelines' bucket
DROP POLICY IF EXISTS "Authenticated read trust-guidelines objects" ON storage.objects;
CREATE POLICY "Authenticated read trust-guidelines objects"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'trust-guidelines' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated upload trust-guidelines objects" ON storage.objects;
CREATE POLICY "Authenticated upload trust-guidelines objects"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'trust-guidelines' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated update trust-guidelines objects" ON storage.objects;
CREATE POLICY "Authenticated update trust-guidelines objects"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'trust-guidelines' AND auth.uid() IS NOT NULL)
  WITH CHECK (bucket_id = 'trust-guidelines' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated delete trust-guidelines objects" ON storage.objects;
CREATE POLICY "Authenticated delete trust-guidelines objects"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'trust-guidelines' AND auth.uid() IS NOT NULL);
