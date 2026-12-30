import { NextRequest, NextResponse } from 'next/server';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BUCKET = 'red-whale-private';
const SIGNED_URL_TTL = 3600; // 1 hour

const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
}

function isMissingSourceColumn(err: any): boolean {
  const msg = String(err?.message || err?.details || err || '').toLowerCase();
  return (
    msg.includes('source_file_path') &&
    (msg.includes('does not exist') ||
      msg.includes('could not find') ||
      msg.includes('schema cache'))
  );
}

export async function GET(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Sign in required to view your private source file.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const rawDocId = req.nextUrl.searchParams.get('docId') || '';
  const docId = sanitizeDocId(rawDocId);
  if (!docId || docId !== rawDocId.trim()) {
    return NextResponse.json(
      { error: 'Invalid or missing docId parameter.' },
      { status: 400, headers: NO_CACHE }
    );
  }

  try {
    const { data: doc, error: docErr } = await auth.userClient
      .from('documents')
      .select('id, title, source_file_path')
      .eq('id', docId)
      .single();

    if (docErr) {
      if (isMissingSourceColumn(docErr)) {
        return NextResponse.json(
          { error: 'Column `source_file_path` is missing. Run the SQL migration first.', migrationRequired: true },
          { status: 409, headers: NO_CACHE }
        );
      }
      return NextResponse.json(
        { error: docErr.message || 'Presentation not found.' },
        { status: docErr.code === 'PGRST116' ? 404 : 500, headers: NO_CACHE }
      );
    }

    const filePath = String(doc?.source_file_path || '').trim();
    if (!filePath) {
      return NextResponse.json(
        { error: 'No original source file saved for this presentation.' },
        { status: 404, headers: NO_CACHE }
      );
    }

    // Prevent path traversal outside this document's folder
    if (!filePath.startsWith(`${docId}/`) || filePath.includes('..')) {
      return NextResponse.json(
        { error: 'Invalid source file path.' },
        { status: 400, headers: NO_CACHE }
      );
    }

    const fileName = filePath.split('/').pop() || 'original';
    const isPdf = /\.pdf$/i.test(fileName);
    const safeDownloadBase = String(doc?.title || 'red-whale-reference')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'red-whale-reference';
    const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : (isPdf ? 'pdf' : 'png');
    const downloadName = `${safeDownloadBase}.${ext}`;

    const [viewSigned, dlSigned] = await Promise.all([
      auth.userClient.storage
        .from(BUCKET)
        .createSignedUrl(filePath, SIGNED_URL_TTL),
      auth.userClient.storage
        .from(BUCKET)
        .createSignedUrl(filePath, SIGNED_URL_TTL, { download: downloadName }),
    ]);

    if (viewSigned.error || !viewSigned.data?.signedUrl) {
      return NextResponse.json(
        { error: viewSigned.error?.message || 'Could not generate signed URL.' },
        { status: 500, headers: NO_CACHE }
      );
    }

    return NextResponse.json(
      {
        signedUrl: viewSigned.data.signedUrl,
        downloadUrl: dlSigned.data?.signedUrl || viewSigned.data.signedUrl,
        filePath,
        fileName: downloadName,
        isPdf,
        expiresIn: SIGNED_URL_TTL,
      },
      { headers: NO_CACHE }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to retrieve signed URL.' },
      { status: 500, headers: NO_CACHE }
    );
  }
}
