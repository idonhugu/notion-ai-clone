import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isMissingMedicalNewsTable } from '@/lib/medicalNews';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getServerSupabase() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) {
    throw new Error('Supabase server credentials are not configured.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET(req: NextRequest) {
  try {
    const includeDismissed = req.nextUrl.searchParams.get('all') === 'true';
    const supabase = getServerSupabase();

    let query = supabase
      .from('medical_news')
      .select(
        'id, title, source, url, published_at, summary, matched_doc_ids, matched_doc_titles, status, created_at'
      )
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(20);

    if (!includeDismissed) {
      query = query.neq('status', 'dismissed');
    }

    const { data, error } = await query;
    if (error) {
      if (isMissingMedicalNewsTable(error)) {
        return NextResponse.json({
          items: [],
          migrationRequired: true,
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      items: data || [],
      migrationRequired: false,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load medical news.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    const status = String(body?.status || '').trim();

    if (!id || !['unread', 'dismissed', 'applied'].includes(status)) {
      return NextResponse.json(
        { error: 'Valid id and status (unread | dismissed | applied) required.' },
        { status: 400 }
      );
    }

    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from('medical_news')
      .update({ status })
      .eq('id', id)
      .select('id, status')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ updated: data });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update news item.' },
      { status: 500 }
    );
  }
}
