export type PastelTone = 'sage' | 'butter' | 'blush' | 'blue' | 'lavender';

export interface AssessmentGridPanel {
  type: 'assessment_grid';
  title?: string;
  cards: Array<{
    label: string;
    points: string[];
    tone?: PastelTone;
  }>;
  examine_for?: string[];
  action_pill?: string;
}

export interface BranchingNode {
  id?: string;
  title: string;
  subtitle?: string;
  threshold?: string;
  tone?: PastelTone;
  branches?: Array<{
    label: string; // e.g. "If yes", "If normal", "Age ≥12"
    detail: string;
    tone?: PastelTone;
  }>;
  outcome_bar?: {
    label: string; // e.g. "Confirmed", "Refer 2WW"
    tone?: PastelTone;
  };
}

export interface BranchingFlowchartPanel {
  type: 'branching_flowchart';
  title?: string;
  nodes: BranchingNode[];
}

export interface StaircaseStep {
  step: number;
  label: string;
  action: string;
  doses?: string[];
  badge?: string;
  tone?: PastelTone;
}

export interface StepwiseStaircasePanel {
  type: 'stepwise_staircase';
  title?: string;
  steps: StaircaseStep[];
  fork?: {
    title: string;
    paths: Array<{
      label: string;
      items: string[];
      tone?: PastelTone;
    }>;
  };
}

export interface SeverityColumn {
  tier: 'mild' | 'severe' | 'urgent';
  label: string;
  criteria: string[];
  observations?: string[];
  management: string[];
}

export interface SeverityMatrixPanel {
  type: 'severity_matrix';
  title?: string;
  columns: SeverityColumn[];
}

export interface PearlsStripPanel {
  type: 'pearls_strip';
  title?: string;
  special_groups?: string[];
  red_flags?: string[];
  pearls?: string[];
}

export type SummaryPanel =
  | AssessmentGridPanel
  | BranchingFlowchartPanel
  | StepwiseStaircasePanel
  | SeverityMatrixPanel
  | PearlsStripPanel;

export interface SummarySheetData {
  version?: 2;
  guideline_tag: string;
  title?: string;
  subtitle?: string;
  panels: SummaryPanel[];
  sources: string[];
  generated_at?: string;
  model?: string;
  // Optional legacy fields retained for backward compatibility when reading older rows
  assessment_cards?: Array<{ label: string; points: string[] }>;
  examine_for?: string[];
  flowchart_steps?: Array<{
    step: number;
    condition: string;
    threshold?: string;
    action: string;
    doses?: string[];
    outcome?: string;
    tone?: PastelTone;
  }>;
  special_groups?: string[];
  red_flags?: string[];
  safety_netting_and_pearls?: string[];
}

export const SUMMARY_SHEET_MAX_BYTES = 20 * 1024 * 1024;

function cleanStr(input: unknown): string {
  return String(input ?? '')
    .replace(/\[Previous\s*·[^\]]+\]\s*/gi, '')
    .trim();
}

function asStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) {
    if (typeof input === 'string' && input.trim()) {
      return input
        .split(/\n|•|;/)
        .map((s) => cleanStr(s))
        .filter(Boolean);
    }
    return [];
  }
  return input.map(cleanStr).filter(Boolean);
}

const VALID_TONES = new Set<PastelTone>(['sage', 'butter', 'blush', 'blue', 'lavender']);
function asTone(input: unknown, fallback: PastelTone = 'sage'): PastelTone {
  return typeof input === 'string' && VALID_TONES.has(input as PastelTone)
    ? (input as PastelTone)
    : fallback;
}

function normalizePanel(raw: any): SummaryPanel | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = String(raw.type || '').trim();

  if (type === 'assessment_grid') {
    const cards = Array.isArray(raw.cards)
      ? raw.cards
          .map((c: any) => ({
            label: cleanStr(c?.label) || 'Key Points',
            points: asStringArray(c?.points),
            tone: c?.tone ? asTone(c.tone) : undefined,
          }))
          .filter((c: any) => c.points.length > 0)
      : [];
    const examine_for = asStringArray(raw.examine_for);
    if (cards.length === 0 && examine_for.length === 0) return null;
    return {
      type: 'assessment_grid',
      title: raw.title ? cleanStr(raw.title) : undefined,
      cards,
      examine_for: examine_for.length > 0 ? examine_for : undefined,
      action_pill: raw.action_pill ? cleanStr(raw.action_pill) : undefined,
    };
  }

  if (type === 'branching_flowchart') {
    const nodes: BranchingNode[] = Array.isArray(raw.nodes)
      ? raw.nodes
          .map((n: any, idx: number) => ({
            id: n?.id ? cleanStr(n.id) : `n${idx + 1}`,
            title: cleanStr(n?.title || n?.condition || `Step ${idx + 1}`),
            subtitle: n?.subtitle ? cleanStr(n.subtitle) : undefined,
            threshold: n?.threshold ? cleanStr(n.threshold) : undefined,
            tone: asTone(n?.tone, 'sage'),
            branches: Array.isArray(n?.branches)
              ? n.branches
                  .map((b: any) => ({
                    label: cleanStr(b?.label) || 'Branch',
                    detail: cleanStr(b?.detail || b?.action),
                    tone: asTone(b?.tone, 'blue'),
                  }))
                  .filter((b: any) => b.detail.length > 0)
              : undefined,
            outcome_bar: n?.outcome_bar?.label
              ? {
                  label: cleanStr(n.outcome_bar.label),
                  tone: asTone(n.outcome_bar.tone, 'sage'),
                }
              : undefined,
          }))
          .filter((n: BranchingNode) => n.title.length > 0)
      : [];
    if (nodes.length === 0) return null;
    return {
      type: 'branching_flowchart',
      title: raw.title ? cleanStr(raw.title) : undefined,
      nodes,
    };
  }

  if (type === 'stepwise_staircase') {
    const steps: StaircaseStep[] = Array.isArray(raw.steps)
      ? raw.steps
          .map((s: any, idx: number) => ({
            step: typeof s?.step === 'number' && Number.isFinite(s.step) ? s.step : idx + 1,
            label: cleanStr(s?.label || s?.condition || `Step ${idx + 1}`),
            action: cleanStr(s?.action),
            doses: asStringArray(s?.doses),
            badge: s?.badge ? cleanStr(s.badge) : undefined,
            tone: asTone(s?.tone, idx === 0 ? 'sage' : idx === 1 ? 'blue' : 'butter'),
          }))
          .filter((s: StaircaseStep) => s.action.length > 0)
      : [];
    const fork =
      raw?.fork && Array.isArray(raw.fork.paths) && raw.fork.paths.length > 0
        ? {
            title: cleanStr(raw.fork.title) || 'Alternative Pathways',
            paths: raw.fork.paths
              .map((p: any, pi: number) => ({
                label: cleanStr(p?.label) || `Path ${pi + 1}`,
                items: asStringArray(p?.items),
                tone: asTone(p?.tone, pi === 0 ? 'sage' : 'lavender'),
              }))
              .filter((p: any) => p.items.length > 0),
          }
        : undefined;
    if (steps.length === 0 && (!fork || fork.paths.length === 0)) return null;
    return {
      type: 'stepwise_staircase',
      title: raw.title ? cleanStr(raw.title) : undefined,
      steps,
      fork: fork && fork.paths.length > 0 ? fork : undefined,
    };
  }

  if (type === 'severity_matrix') {
    const validTiers = new Set(['mild', 'severe', 'urgent']);
    const columns: SeverityColumn[] = Array.isArray(raw.columns)
      ? raw.columns
          .map((c: any, idx: number) => {
            const fallbackTier = idx === 0 ? 'mild' : idx === 1 ? 'severe' : 'urgent';
            const tier = validTiers.has(c?.tier) ? c.tier : fallbackTier;
            return {
              tier: tier as SeverityColumn['tier'],
              label:
                cleanStr(c?.label) ||
                (tier === 'mild'
                  ? 'Mild / Moderate'
                  : tier === 'severe'
                  ? 'Severe'
                  : 'Life-threatening / Urgent'),
              criteria: asStringArray(c?.criteria),
              observations: asStringArray(c?.observations),
              management: asStringArray(c?.management),
            };
          })
          .filter((c: SeverityColumn) => c.criteria.length > 0 || c.management.length > 0)
      : [];
    if (columns.length === 0) return null;
    return {
      type: 'severity_matrix',
      title: raw.title ? cleanStr(raw.title) : undefined,
      columns: columns.slice(0, 3),
    };
  }

  if (type === 'pearls_strip') {
    const special_groups = asStringArray(raw.special_groups);
    const red_flags = asStringArray(raw.red_flags);
    const pearls = asStringArray(raw.pearls || raw.safety_netting_and_pearls);
    if (special_groups.length === 0 && red_flags.length === 0 && pearls.length === 0) return null;
    return {
      type: 'pearls_strip',
      title: raw.title ? cleanStr(raw.title) : undefined,
      special_groups,
      red_flags,
      pearls,
    };
  }

  return null;
}

/**
 * Converts legacy flat SummarySheet JSON into dynamic v2 panels so older saved rows still render seamlessly.
 */
function upgradeLegacyToPanels(raw: any): SummaryPanel[] {
  const panels: SummaryPanel[] = [];

  if (
    (Array.isArray(raw?.assessment_cards) && raw.assessment_cards.length > 0) ||
    (Array.isArray(raw?.examine_for) && raw.examine_for.length > 0)
  ) {
    panels.push({
      type: 'assessment_grid',
      cards: (raw.assessment_cards || []).map((c: any) => ({
        label: cleanStr(c?.label) || 'Assessment',
        points: asStringArray(c?.points),
      })),
      examine_for: asStringArray(raw?.examine_for),
    });
  }

  if (Array.isArray(raw?.flowchart_steps) && raw.flowchart_steps.length > 0) {
    panels.push({
      type: 'stepwise_staircase',
      title: 'Decision Pathway & Escalation',
      steps: raw.flowchart_steps.map((s: any, idx: number) => ({
        step: typeof s?.step === 'number' ? s.step : idx + 1,
        label: cleanStr(s?.condition) || `Step ${idx + 1}`,
        action: cleanStr(s?.action),
        doses: asStringArray(s?.doses),
        badge: s?.threshold || s?.outcome ? cleanStr(s?.threshold || s?.outcome) : undefined,
        tone: asTone(s?.tone, 'sage'),
      })),
    });
  }

  const sg = asStringArray(raw?.special_groups);
  const rf = asStringArray(raw?.red_flags);
  const sp = asStringArray(raw?.safety_netting_and_pearls);
  if (sg.length > 0 || rf.length > 0 || sp.length > 0) {
    panels.push({
      type: 'pearls_strip',
      special_groups: sg,
      red_flags: rf,
      pearls: sp,
    });
  }

  return panels;
}

export function normalizeSummarySheet(raw: any): SummarySheetData {
  let panels: SummaryPanel[] = [];
  if (Array.isArray(raw?.panels) && raw.panels.length > 0) {
    panels = raw.panels.map(normalizePanel).filter(Boolean) as SummaryPanel[];
  } else {
    panels = upgradeLegacyToPanels(raw);
  }

  const sources = asStringArray(raw?.sources)
    .map((s) => s.replace(/https?:\/\/\S+/gi, '').trim())
    .filter(Boolean);

  return {
    version: 2,
    guideline_tag: cleanStr(raw?.guideline_tag) || 'NICE CKS · BNF',
    title: raw?.title ? cleanStr(raw.title) : undefined,
    subtitle: raw?.subtitle ? cleanStr(raw.subtitle) : undefined,
    panels,
    sources,
    generated_at: raw?.generated_at || new Date().toISOString(),
    model: raw?.model || 'claude-sonnet-5-5',
  };
}
