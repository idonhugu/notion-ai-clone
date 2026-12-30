export interface SummaryAssessmentCard {
  label: string;
  points: string[];
}

export interface SummaryFlowchartStep {
  step: number;
  condition: string;
  threshold?: string;
  action: string;
  doses?: string[];
  outcome?: string;
  tone?: 'sage' | 'blue' | 'butter' | 'blush' | 'lavender';
}

export interface SummarySheetData {
  guideline_tag: string;
  title?: string;
  assessment_cards: SummaryAssessmentCard[];
  examine_for: string[];
  flowchart_steps: SummaryFlowchartStep[];
  special_groups: string[];
  red_flags: string[];
  safety_netting_and_pearls: string[];
  sources: string[];
  generated_at?: string;
  model?: string;
}

export const SUMMARY_SHEET_MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export const SUMMARY_SHEET_ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
];

function asStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => (typeof item === 'string' ? item : String(item ?? '')))
    .map((s) => s.replace(/\[Previous\s*·[^\]]+\]\s*/gi, '').trim())
    .filter(Boolean);
}

/**
 * Safely validates and normalizes raw LLM JSON into a typed SummarySheetData object.
 */
export function normalizeSummarySheet(raw: any): SummarySheetData {
  const assessment_cards: SummaryAssessmentCard[] = Array.isArray(raw?.assessment_cards)
    ? raw.assessment_cards
        .map((c: any) => ({
          label: String(c?.label || 'Assessment').trim(),
          points: asStringArray(c?.points),
        }))
        .filter((c: SummaryAssessmentCard) => c.points.length > 0)
    : [];

  const validTones = new Set(['sage', 'blue', 'butter', 'blush', 'lavender']);
  const flowchart_steps: SummaryFlowchartStep[] = Array.isArray(raw?.flowchart_steps)
    ? raw.flowchart_steps
        .map((s: any, idx: number) => ({
          step: typeof s?.step === 'number' && Number.isFinite(s.step) ? s.step : idx + 1,
          condition: String(s?.condition || `Step ${idx + 1}`).trim(),
          threshold: s?.threshold ? String(s.threshold).trim() : undefined,
          action: String(s?.action || '').replace(/\[Previous\s*·[^\]]+\]\s*/gi, '').trim(),
          doses: asStringArray(s?.doses),
          outcome: s?.outcome ? String(s.outcome).trim() : undefined,
          tone: validTones.has(s?.tone) ? s.tone : 'sage',
        }))
        .filter((s: SummaryFlowchartStep) => s.action.length > 0)
    : [];

  const examine_for = Array.isArray(raw?.examine_for)
    ? asStringArray(raw.examine_for)
    : typeof raw?.examine_for === 'string' && raw.examine_for.trim()
    ? raw.examine_for
        .split(/\n|•|;/)
        .map((x: string) => x.trim())
        .filter(Boolean)
    : [];

  const sources = asStringArray(raw?.sources).map((s) =>
    s.replace(/https?:\/\/\S+/gi, '').trim()
  ).filter(Boolean);

  return {
    guideline_tag: String(raw?.guideline_tag || 'NICE CKS · BNF').trim(),
    title: raw?.title ? String(raw.title).trim() : undefined,
    assessment_cards,
    examine_for,
    flowchart_steps,
    special_groups: asStringArray(raw?.special_groups),
    red_flags: asStringArray(raw?.red_flags),
    safety_netting_and_pearls: asStringArray(raw?.safety_netting_and_pearls),
    sources,
    generated_at: new Date().toISOString(),
    model: 'claude-sonnet-5-5',
  };
}
