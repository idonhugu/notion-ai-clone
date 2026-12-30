export const TRUST_GUIDELINE_BUCKET = 'trust-guidelines';
export const TRUST_GUIDELINE_MAX_BYTES = 50 * 1024 * 1024; // 50 MB
export const TRUST_GUIDELINE_SIGNED_URL_SECONDS = 120; // 2 minutes

export const TRUST_DEPARTMENTS = [
  'Acute Admissions Unit',
  'Acute Medicine',
  'Anaesthetics',
  'Breast Surgery',
  'Cancer Services / Oncology',
  'Cardiology',
  'Care of the Elderly / Geriatrics',
  'Colorectal',
  'Critical Care / ITU',
  'Dermatology',
  'Deteriorating Patients',
  'Diabetes & Endocrinology',
  'Dietetics',
  'Emergency Department',
  'Endoscopy',
  'ENT (Ear, Nose & Throat)',
  'Gastroenterology',
  'General Surgery',
  'GU Medicine / Sexual Health',
  'Gynaecology',
  'Haematology',
  'Hepatology',
  'Infectious Diseases & Microbiology',
  'Maternity / Obstetrics',
  'Maxillofacial & Oral Surgery',
  'Neonatology',
  'Neurology',
  'Neurosurgery',
  'Ophthalmology',
  'Orthopaedics & Trauma',
  'Paediatrics',
  'Palliative Care',
  'Pathology / Biochemistry',
  'Pharmacy & Antimicrobials',
  'Physiotherapy & Rehab',
  'Plastic Surgery',
  'Psychiatry / Mental Health',
  'Radiology / Imaging',
  'Renal / Nephrology',
  'Respiratory Medicine',
  'Rheumatology',
  'Stroke Medicine',
  'Urology',
  'Vascular Surgery',
  'Other',
] as const;

export type TrustDepartment = (typeof TRUST_DEPARTMENTS)[number];

export interface TrustGuideline {
  id: string;
  title: string;
  department: string;
  ref_code: string | null;
  review_date: string | null;
  file_path: string;
  uploaded_at: string;
}

export function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'other';
}

export function sanitizePdfFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  const clean = base.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);
  return `${clean || 'guideline'}.pdf`;
}

export function titleFromFilename(filename: string): string {
  return filename
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function formatReviewDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // Format ISO YYYY-MM-DD nicely if valid
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const dt = new Date(trimmed);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return trimmed;
}

export function isReviewOverdue(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return false;
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return false;
  return dt.getTime() < Date.now();
}
