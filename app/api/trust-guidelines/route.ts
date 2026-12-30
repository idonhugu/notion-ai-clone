import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireTrustGuidelineUser } from '@/lib/supabase/authGuard';
import {
  TRUST_GUIDELINE_BUCKET,
  TRUST_GUIDELINE_MAX_BYTES,
  TRUST_DEPARTMENTS,
  sanitizePdfFilename,
  slugifySegment,
  titleFromFilename,
} from '@/lib/trustGuidelines';

const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Authentication required to access Trust Guidelines.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  const { searchParams } = new URL(req.url);
  const department = searchParams.get('department')?.trim();
  const q = searchParams.get('q')?.trim().toLowerCase();

  let query = auth.userClient
    .from('trust_guidelines')
    .select('id, title, department, ref_code, review_date, file_path, uploaded_at')
    .order('uploaded_at', { ascending: false });

  if (department && department !== 'All') {
    query = query.eq('department', department);
  }

  const { data, error } = await query;

  if (error) {
    console.error('trust_guidelines GET error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load Trust Guidelines.' },
      { status: 500, headers: NO_CACHE }
    );
  }

  let rows = data || [];
  if (q) {
    rows = rows.filter((r: any) =>
      `${r.title || ''} ${r.department || ''} ${r.ref_code || ''}`
        .toLowerCase()
        .includes(q)
    );
  }

  return NextResponse.json({ guidelines: rows }, { headers: NO_CACHE });
}

export async function POST(req: NextRequest) {
  const auth = await requireTrustGuidelineUser(req);
  if (!auth) {
    return NextResponse.json(
      { error: 'Authentication required to upload Trust Guidelines.' },
      { status: 401, headers: NO_CACHE }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawTitle = (formData.get('title') as string | null)?.trim() || '';
    const rawDept = (formData.get('department') as string | null)?.trim() || 'Other';
    const rawRef = (formData.get('ref_code') as string | null)?.trim() || null;
    const rawReviewDate = (formData.get('review_date') as string | null)?.trim() || null;

    if (!file) {
      return NextResponse.json({ error: 'Please select a PDF file.' }, { status: 400 });
    }

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return NextResponse.json(
        { error: 'Only PDF files are accepted in Trust Guidelines.' },
        { status: 400 }
      );
    }

    if (file.size > TRUST_GUIDELINE_MAX_BYTES) {
      return NextResponse.json(
        { error: 'PDF exceeds the 50 MB size limit.' },
        { status: 400 }
      );
    }

    const validDepartment = (TRUST_DEPARTMENTS as readonly string[]).includes(rawDept)
      ? rawDept
      : 'Other';
    const title = rawTitle || titleFromFilename(file.name) || 'Untitled Guideline';
    const filePath = `${slugifySegment(validDepartment)}/${Date.now()}_${crypto.randomUUID().slice(0, 8)}_${sanitizePdfFilename(file.name)}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload into private bucket using authenticated user's JWT (RLS enforced)
    const { error: uploadError } = await auth.userClient.storage
      .from(TRUST_GUIDELINE_BUCKET)
      .upload(filePath, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      console.error('trust-guidelines upload error:', uploadError);
      return NextResponse.json(
        { error: uploadError.message || 'Failed to upload PDF to private storage.' },
        { status: 500 }
      );
    }

    // Save metadata row (RLS enforced)
    const { data: inserted, error: dbError } = await auth.userClient
      .from('trust_guidelines')
      .insert({
        title,
        department: validDepartment,
        ref_code: rawRef || null,
        review_date: rawReviewDate || null,
        file_path: filePath,
      })
      .select('id, title, department, ref_code, review_date, file_path, uploaded_at')
      .single();

    if (dbError) {
      // Roll back Storage object to avoid orphan files
      await auth.userClient.storage.from(TRUST_GUIDELINE_BUCKET).remove([filePath]);
      console.error('trust_guidelines insert error:', dbError);
      return NextResponse.json(
        { error: dbError.message || 'Failed to save guideline metadata.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ guideline: inserted }, { status: 201, headers: NO_CACHE });
  } catch (err: any) {
    console.error('trust-guidelines POST error:', err);
    return NextResponse.json(
      { error: err?.message || 'Unexpected error uploading guideline.' },
      { status: 500 }
    );
  }
}
