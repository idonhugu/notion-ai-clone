import { NextRequest, NextResponse } from 'next/server';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';

const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Sign in required to view your AKT pearls.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const { searchParams } = new URL(req.url);
  const documentId = searchParams.get('document_id')?.trim();
  if (!documentId) {
    return NextResponse.json(
      { error: 'Missing document_id parameter.' },
      { status: 400, headers: NO_CACHE }
    );
  }

  const { data, error } = await auth.userClient
    .from('akt_pearls')
    .select('id, document_id, note, created_at')
    .eq('document_id', documentId)
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('akt_pearls GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Could not load AKT pearls.' },
      { status: 500, headers: NO_CACHE }
    );
  }

  return NextResponse.json({ pearls: data || [] }, { headers: NO_CACHE });
}

export async function POST(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Sign in required to save AKT pearls.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  try {
    const body = await req.json();
    const documentId = String(body?.document_id || '').trim();
    const note = String(body?.note || '').trim().slice(0, 500);

    if (!documentId || !note) {
      return NextResponse.json(
        { error: 'Both document_id and a non-empty note are required.' },
        { status: 400, headers: NO_CACHE }
      );
    }

    const { data, error } = await auth.userClient
      .from('akt_pearls')
      .insert({
        document_id: documentId,
        user_id: auth.user.id,
        note,
      })
      .select('id, document_id, note, created_at')
      .single();

    if (error) {
      console.error('akt_pearls POST error:', error);
      return NextResponse.json(
        { error: error.message || 'Could not save AKT pearl.' },
        { status: 500, headers: NO_CACHE }
      );
    }

    return NextResponse.json({ pearl: data }, { status: 201, headers: NO_CACHE });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Invalid request.' },
      { status: 400, headers: NO_CACHE }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json(
      { error: 'Missing id parameter.' },
      { status: 400, headers: NO_CACHE }
    );
  }

  const { error } = await auth.userClient
    .from('akt_pearls')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id);

  if (error) {
    console.error('akt_pearls DELETE error:', error);
    return NextResponse.json(
      { error: error.message || 'Could not delete AKT pearl.' },
      { status: 500, headers: NO_CACHE }
    );
  }

  return NextResponse.json({ deleted: true, id }, { headers: NO_CACHE });
}
