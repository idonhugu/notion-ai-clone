import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BUCKET = 'explainer-diagrams';
const MAX_BYTES = 4.2 * 1024 * 1024;
const SIGNED_URL_TTL = 3600; // 1 hour short-lived private link

function getServerSupabase() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) {
    throw new Error('Supabase server storage credentials are not configured.');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function sanitizeTopicId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
}

async function ensurePrivateBucket(supabase: ReturnType<typeof getServerSupabase>) {
  const { data: existing } = await supabase.storage.getBucket(BUCKET);
  if (existing) return;
  await supabase.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  });
}

export async function GET(req: NextRequest) {
  try {
    const rawId = req.nextUrl.searchParams.get('topicId') || '';
    const topicId = sanitizeTopicId(rawId);
    if (!topicId) {
      return NextResponse.json({ error: 'Missing topicId' }, { status: 400 });
    }

    const supabase = getServerSupabase();
    const { data: files, error } = await supabase.storage
      .from(BUCKET)
      .list(topicId, { limit: 10, sortBy: { column: 'created_at', order: 'desc' } });

    if (error) {
      // Bucket may not exist yet on a fresh project
      return NextResponse.json({ signedUrl: null, path: null });
    }

    const latest = (files || []).find(
      (f) => f.name && !f.name.startsWith('.') && /\.(png|jpe?g|webp)$/i.test(f.name)
    );
    if (!latest) {
      return NextResponse.json({ signedUrl: null, path: null });
    }

    const objectPath = `${topicId}/${latest.name}`;
    const { data: signed, error: signErr } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(objectPath, SIGNED_URL_TTL);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        { error: signErr?.message || 'Could not create signed URL' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      signedUrl: signed.signedUrl,
      path: objectPath,
      fileName: latest.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load diagram' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const topicId = sanitizeTopicId(String(formData.get('topicId') || ''));
    const file = formData.get('file');

    if (!topicId) {
      return NextResponse.json({ error: 'Missing topicId' }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image must be non-empty and under 4.2 MB.' },
        { status: 413 }
      );
    }

    const lower = file.name.toLowerCase();
    let contentType: 'image/png' | 'image/jpeg' | 'image/webp' | null = null;
    let ext = 'jpg';
    if (file.type === 'image/png' || lower.endsWith('.png')) {
      contentType = 'image/png';
      ext = 'png';
    } else if (
      file.type === 'image/jpeg' ||
      file.type === 'image/jpg' ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg')
    ) {
      contentType = 'image/jpeg';
      ext = 'jpg';
    } else if (file.type === 'image/webp' || lower.endsWith('.webp')) {
      contentType = 'image/webp';
      ext = 'webp';
    }

    if (!contentType) {
      return NextResponse.json(
        { error: 'Only PNG, JPG, or WEBP images are accepted.' },
        { status: 400 }
      );
    }

    const supabase = getServerSupabase();
    await ensurePrivateBucket(supabase);

    // Clear previous image for this topic so only the latest crisp diagram is kept
    const { data: oldFiles } = await supabase.storage.from(BUCKET).list(topicId);
    if (oldFiles && oldFiles.length > 0) {
      const toRemove = oldFiles
        .filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => `${topicId}/${f.name}`);
      if (toRemove.length > 0) {
        await supabase.storage.from(BUCKET).remove(toRemove);
      }
    }

    const objectPath = `${topicId}/diagram-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(objectPath, buffer, { contentType, upsert: true });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(objectPath, SIGNED_URL_TTL);

    if (signErr || !signed?.signedUrl) {
      return NextResponse.json(
        { error: signErr?.message || 'Uploaded, but could not generate signed URL' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      signedUrl: signed.signedUrl,
      path: objectPath,
      fileName: objectPath.split('/').pop(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Upload failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const topicId = sanitizeTopicId(req.nextUrl.searchParams.get('topicId') || '');
    if (!topicId) {
      return NextResponse.json({ error: 'Missing topicId' }, { status: 400 });
    }

    const supabase = getServerSupabase();
    const { data: files } = await supabase.storage.from(BUCKET).list(topicId);
    if (files && files.length > 0) {
      const paths = files
        .filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => `${topicId}/${f.name}`);
      if (paths.length > 0) {
        await supabase.storage.from(BUCKET).remove(paths);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Delete failed' },
      { status: 500 }
    );
  }
}
