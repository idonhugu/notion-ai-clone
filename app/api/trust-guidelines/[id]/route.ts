import { NextRequest, NextResponse } from 'next/server';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';
import {
  TRUST_GUIDELINE_BUCKET,
  TRUST_GUIDELINE_SIGNED_URL_SECONDS,
} from '@/lib/trustGuidelines';

const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

/**
 * Generates a short-lived signed URL (default 120 seconds) for an authenticated user
 * to view a private PDF in a new tab.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Missing guideline ID.' }, { status: 400 });
  }

  const { data: row, error: fetchError } = await auth.userClient
    .from('trust_guidelines')
    .select('id, title, file_path')
    .eq('id', id)
    .single();

  if (fetchError || !row) {
    return NextResponse.json(
      { error: 'Guideline not found or access denied.' },
      { status: 404, headers: NO_CACHE }
    );
  }

  const { data: signedData, error: signError } = await auth.userClient.storage
    .from(TRUST_GUIDELINE_BUCKET)
    .createSignedUrl(row.file_path, TRUST_GUIDELINE_SIGNED_URL_SECONDS);

  if (signError || !signedData?.signedUrl) {
    console.error('trust-guidelines signed URL error:', signError);
    return NextResponse.json(
      { error: signError?.message || 'Could not generate signed URL.' },
      { status: 500, headers: NO_CACHE }
    );
  }

  return NextResponse.json(
    {
      signedUrl: signedData.signedUrl,
      expiresIn: TRUST_GUIDELINE_SIGNED_URL_SECONDS,
      title: row.title,
    },
    { headers: NO_CACHE }
  );
}

/**
 * Deletes both the private PDF object and its metadata row (RLS enforced).
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Missing guideline ID.' }, { status: 400 });
  }

  const { data: row, error: fetchError } = await auth.userClient
    .from('trust_guidelines')
    .select('id, file_path')
    .eq('id', id)
    .single();

  if (fetchError || !row) {
    return NextResponse.json(
      { error: 'Guideline not found or access denied.' },
      { status: 404, headers: NO_CACHE }
    );
  }

  // Delete database record first (respects RLS)
  const { error: deleteDbError } = await auth.userClient
    .from('trust_guidelines')
    .delete()
    .eq('id', id);

  if (deleteDbError) {
    console.error('trust_guidelines delete error:', deleteDbError);
    return NextResponse.json(
      { error: deleteDbError.message || 'Failed to delete guideline record.' },
      { status: 500, headers: NO_CACHE }
    );
  }

  // Clean up Storage object (non-fatal if already gone)
  await auth.userClient.storage
    .from(TRUST_GUIDELINE_BUCKET)
    .remove([row.file_path]);

  return NextResponse.json({ deleted: true, id }, { headers: NO_CACHE });
}
