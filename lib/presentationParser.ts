import { ACCURX_SNIPPETS, AccurxSnippet } from './accurxSnippets';
import { stripEmojis } from './clinicalTaxonomy';

export interface CustomSection {
  heading: string;
  items: string[];
}

export interface ManagementStep {
  step: number;
  label: string;
  text: string;
  doses: string[];
}

export interface KeyCutOff {
  value: string;
  context: string;
}

export interface FlashcardItem {
  id: string;
  tag: string;
  front: string;
  back: string;
}

export interface McqItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rationale: string;
}

export interface ParsedPresentation {
  title: string;
  redFlags: string[];
  quickGlance: {
    firstLineTest: string;
    firstLineRx: string;
    firstLineDose: string | null;
    followUp: string;
    referThreshold: string;
  };
  history: string[];
  examination: string[];
  investigations: string[];
  differentials: string[];
  rare: string[];
  plan: string[];
  managementSteps: ManagementStep[];
  prescribing: string[];
  safetyNetting: string[];
  followUp: string[];
  referral: string[];
  customSections: CustomSection[];
  conferencePearls: string[];
  aktPearls: string[];
  keyCutOffs: KeyCutOff[];
  traps: string[];
  flashcards: FlashcardItem[];
  mcqs: McqItem[];
  matchingAccurx: AccurxSnippet[];
  sources: string | null;
  rawBlockCount: number;
}

const DOSE_REGEX =
  /\b(?:\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*(?:mg\/kg|mg\/mL|mg\/g|mg|mcg|µg|g\/L|g|mL|L|units?|sachets?|puffs?|drops?|%|inch)(?:\s+(?:OD|BD|TDS|QDS|PRN|NOCTE|STAT|once daily|twice daily|three times daily|four times daily|daily|every\s+\d+\s*(?:hours?|hrs?|days?|weeks?)|weekly|monthly|at night|for\s+\d+(?:\s*[–-]\s*\d+)?\s*(?:days?|weeks?|months?)))?)\b/gi;

const CUTOFF_REGEX =
  /(?:(?:≥|<=|>=|≤|>|<)\s*\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*(?:µg\/g|µg Hb\/g|micrograms\/g|micrograms Hb\/g|mg\/mmol|mU\/L|ml\/min|g\/L|mmHg|%|kg\/m2|h|hrs?|hours?|days?|weeks?|months?|years?|yrs?|sachets?|mm|cm|in|bpm)?|\b\d+(?:\.\d+)?\/\d+\s*(?:mmHg)?\b|\b\d+\s*[–-]\s*\d+\s*(?:days?|weeks?|months?|years?|hrs?|hours?|sachets?)\b|\b2WW\b|\b\d+\s*week\s*wait\b)/gi;

export function extractDosePills(text: string): string[] {
  if (!text) return [];
  const matches = text.match(DOSE_REGEX) || [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of matches) {
    const clean = raw.replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase();
    // Filter out tiny meaningless hits like "1%" inside odd tokens or bare numbers
    if (clean.length < 3 || seen.has(key)) continue;
    // Skip non-medication percentages unless topical/clinical context
    if (/^\d+%$/.test(clean) && parseInt(clean, 10) > 30) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= 6) break;
  }
  return result;
}

function getBlockText(block: any): string {
  if (!block) return '';
  if (typeof block.content === 'string') return block.content.trim();
  if (!Array.isArray(block.content)) return '';
  return block.content
    .map((c: any) => {
      if (typeof c === 'string') return c;
      if (c?.type === 'link' && Array.isArray(c.content)) {
        return c.content.map((inner: any) => inner.text || '').join('');
      }
      return c?.text || '';
    })
    .join('')
    .trim();
}

function shorten(text: string, maxLen = 115): string {
  const clean = stripEmojis(text).replace(/^\[[^\]]+\]\s*/, '').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]+$/, '') + '…';
}

function dedupe(arr: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    const cleaned = stripEmojis(item).trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase().slice(0, 90);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function classifyStandardSection(heading: string): string | null {
  const h = stripEmojis(heading).toLowerCase();
  if (!h) return null;
  if (h.includes('history') || h === 'hx') return 'history';
  if (h.includes('examination') || h === 'exam' || h.includes('o/e')) return 'examination';
  if (h.includes('investigation') || h.includes('bloods') || h.includes('tests')) return 'investigations';
  if (h.includes('differential')) return 'differentials';
  if (h.includes('rare') || h.includes('not to miss') || h.includes('red flag')) return 'rare';
  if (h.includes('plan') || h.includes('management') || h.includes('treatment')) return 'plan';
  if (h.includes('safety-net') || h.includes('safety net')) return 'safetynetting';
  if (h.includes('follow-up') || h.includes('follow up')) return 'followup';
  if (h.includes('when to refer') || h.includes('referral')) return 'referral';
  return null;
}

function matchAccurxSnippets(title: string): AccurxSnippet[] {
  const cleanTitle = stripEmojis(title).toLowerCase();
  const words = cleanTitle
    .replace(/[()\/,&\-–—]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['and', 'the', 'for', 'with', 'non', 'acute', 'chronic', 'child', 'adult', 'pain', 'management', 'discussion', 'review', 'skin'].includes(w));

  const scored = ACCURX_SNIPPETS.map((snippet) => {
    const hay = `${snippet.title} ${snippet.category} ${snippet.tags.join(' ')}`.toLowerCase();
    let score = 0;
    if (hay.includes(cleanTitle)) score += 10;
    for (const w of words) {
      if (snippet.title.toLowerCase().includes(w)) score += 4;
      else if (snippet.tags.some((t) => t.toLowerCase().includes(w))) score += 3;
      else if (hay.includes(w)) score += 1;
    }
    // Special aliases
    if (cleanTitle.includes('eczema') && hay.includes('eczema')) score += 6;
    if (cleanTitle.includes('rosacea') && hay.includes('rosacea')) score += 6;
    if (cleanTitle.includes('acne') && hay.includes('acne')) score += 6;
    if (cleanTitle.includes('uti') && hay.includes('uti')) score += 6;
    if (cleanTitle.includes('rectal bleeding') && hay.includes('fit')) score += 5;
    if (cleanTitle.includes('constipation') && hay.includes('constipation')) score += 6;
    if (cleanTitle.includes('gord') && hay.includes('reflux')) score += 6;
    if (cleanTitle.includes('hypertension') && hay.includes('blood pressure')) score += 6;
    return { snippet, score };
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.snippet);

  return scored;
}

function deriveStepLabel(text: string, idx: number): string {
  const lower = text.toLowerCase();
  if (lower.includes('reassur') || lower.includes('expectant') || lower.includes('conservative') || lower.includes('lifestyle') || lower.includes('non-pharmacological')) {
    return idx === 0 ? 'Conservative / First-Line Advice' : 'Supportive Measures';
  }
  if (lower.includes('first-line') || lower.includes('first line') || lower.includes('disimpaction') || lower.includes('immediate')) {
    return 'First-Line Management';
  }
  if (lower.includes('second-line') || lower.includes('second line') || lower.includes('alternative') || lower.includes('step up') || lower.includes('maintenance')) {
    return 'Second-Line / Escalation';
  }
  if (lower.includes('systemic') || lower.includes('oral') || lower.includes('severe') || lower.includes('moderate')) {
    return 'Moderate / Systemic Therapy';
  }
  if (lower.includes('cryotherapy') || lower.includes('procedural') || lower.includes('injection')) {
    return 'Procedural Option';
  }
  if (lower.includes('ocular') || lower.includes('infection control') || lower.includes('hygiene')) {
    return 'Targeted / Hygiene Advice';
  }
  if (lower.includes('explain') || lower.includes('patient') || lower.includes('signpost')) {
    return 'Patient Explanation & Resources';
  }
  if (idx === 0) return 'Initial Assessment & First-Line';
  if (idx === 1) return 'Active Treatment';
  if (idx === 2) return 'Escalation & Adjuncts';
  return `Step ${idx + 1}`;
}

export function parsePresentation(title: string, content: any[]): ParsedPresentation {
  const cleanTitle = stripEmojis(title || 'Presentation');
  const blocks = Array.isArray(content) ? content : [];

  const buckets: Record<string, string[]> = {
    history: [],
    examination: [],
    investigations: [],
    differentials: [],
    rare: [],
    plan: [],
    safetynetting: [],
    followup: [],
    referral: [],
  };

  const customSections: CustomSection[] = [];
  const conferencePearls: string[] = [];
  let sources: string | null = null;

  let currentStdKey: string | null = null;
  let currentCustom: CustomSection | null = null;

  for (const block of blocks) {
    if (!block || block.type === 'divider') continue;
    if (block.type === 'quote') {
      const qt = getBlockText(block);
      if (/^Sources:/i.test(qt)) {
        sources = qt.trim();
      }
      continue;
    }
    const text = getBlockText(block);
    if (!text) continue;

    if (block.type === 'heading') {
      const stdKey = classifyStandardSection(text);
      if (stdKey) {
        currentStdKey = stdKey;
        currentCustom = null;
      } else {
        currentCustom = { heading: stripEmojis(text), items: [] };
        customSections.push(currentCustom);
        currentStdKey = null;
      }
      continue;
    }

    const cleanedText = stripEmojis(text);
    if (/^\[[^\]]+\]/.test(cleanedText)) {
      conferencePearls.push(cleanedText);
    }

    if (currentCustom) {
      currentCustom.items.push(cleanedText);
    } else if (currentStdKey) {
      buckets[currentStdKey].push(cleanedText);
    }
  }

  // Extract red flags / 2WW alert bullets
  const redFlagCandidates = [
    ...buckets.rare,
    ...buckets.referral.filter((r) =>
      /\b(2ww|two[- ]week|urgent|emergency|999|same[- ]day|immediate|a&e|admission|cancer|malignan|red flag|cauda|sepsis|anaphylax|shock|stroke)\b/i.test(
        r
      )
    ),
    ...buckets.history.filter((h) =>
      /\b(red flag|unexplained weight loss|night sweats|haemoptysis|melaena|bilious|delayed meconium|suicidal)\b/i.test(
        h
      )
    ),
    ...buckets.safetynetting.filter((s) =>
      /\b(999|a&e|same[- ]day|emergency|urgent|immediately)\b/i.test(s)
    ),
  ];
  const redFlags = dedupe(redFlagCandidates).slice(0, 6);

  // Extract management stepper
  const planClean = dedupe(buckets.plan);
  const managementSteps: ManagementStep[] = planClean.map((item, idx) => ({
    step: idx + 1,
    label: deriveStepLabel(item, idx),
    text: item,
    doses: extractDosePills(item),
  }));

  // Extract prescribing bullets across Plan + Custom Sections + Safety-netting
  const allClinicalBullets = [
    ...planClean,
    ...customSections.flatMap((cs) => cs.items),
    ...buckets.safetynetting,
  ];
  const prescribing = dedupe(
    allClinicalBullets.filter(
      (line) =>
        extractDosePills(line).length > 0 ||
        /\b(prescribe|bnf|bnfc|first-line|topical|oral|cream|gel|ointment|tablet|capsule|sachet|inhaler|steroid|antibiotic|statin|ace-?i|arb|nsaid|ppi|ssri|doac|warfarin|metformin|levothyroxine|macrogol|salicylic|metronidazole|doxycycline|lymecycline|azelaic|ivermectin|contraindicat|caution|avoid|max\s+\d)\b/i.test(
          line
        )
    )
  ).slice(0, 12);

  // Quick-glance strip
  const firstLineTest =
    buckets.investigations[0]
      ? shorten(buckets.investigations[0], 95)
      : 'Clinical diagnosis — no routine tests';
  const rxCandidate =
    prescribing.find((p) => extractDosePills(p).length > 0) ||
    planClean[0] ||
    'Conservative management & lifestyle advice';
  const firstLineDose = extractDosePills(rxCandidate)[0] || null;
  const followUpText =
    buckets.followup[0]
      ? shorten(buckets.followup[0], 95)
      : 'Review 2–4 weeks or sooner if worsening';
  const referText =
    buckets.referral[0]
      ? shorten(buckets.referral[0], 95)
      : 'Refer if red flags or refractory to primary care treatment';

  // Extract key cut-offs / numbers for AKT Mode
  const cutOffSources = [
    ...buckets.history,
    ...buckets.investigations,
    ...buckets.plan,
    ...buckets.followup,
    ...buckets.referral,
    ...customSections.flatMap((c) => c.items),
  ];
  const keyCutOffs: KeyCutOff[] = [];
  const seenCutOff = new Set<string>();
  for (const sentence of cutOffSources) {
    const hits = sentence.match(CUTOFF_REGEX) || [];
    for (const h of hits) {
      const val = h.trim();
      const key = val.toLowerCase();
      if (val.length < 3 || seenCutOff.has(key)) continue;
      if (/^(?:1|2|3)\s*[-–]?\s*$/i.test(val)) continue;
      seenCutOff.add(key);
      keyCutOffs.push({
        value: val,
        context: shorten(sentence, 105),
      });
      if (keyCutOffs.length >= 10) break;
    }
    if (keyCutOffs.length >= 10) break;
  }

  // Extract contraindications & monitoring traps (Amber alert box)
  const trapCandidates = allClinicalBullets
    .concat(buckets.history, buckets.examination, buckets.investigations)
    .filter((line) =>
      /\b(contraindicat|do not|never |avoid |caution|pregnancy|breastfeed|under\s+12|teratogen|toxic|lethal|rebound|monitoring|check\s+u&e|check\s+lft|warn |trap|does not exclude|must not|off-label)\b/i.test(
        line
      )
    );
  const traps = dedupe(trapCandidates).slice(0, 8);

  // AKT High-Yield Pearls
  const aktPearls = dedupe([
    ...customSections
      .filter((cs) => /pearl|guideline|update/i.test(cs.heading))
      .flatMap((cs) => cs.items),
    ...conferencePearls,
    ...buckets.differentials.filter((d) => d.length > 45).slice(0, 2),
    ...buckets.investigations.filter((i) => /\b(nice|ng\d+|cg\d+|dg\d+|bsg|rosco|first-line|do not)\b/i.test(i)),
  ]).slice(0, 10);

  // Build Active Recall Flashcards from real content
  const flashcards: FlashcardItem[] = [];
  if (redFlags.length > 0) {
    flashcards.push({
      id: 'fc-redflags',
      tag: 'Red Flags / 2WW',
      front: `What are the key red flags and "not to miss" diagnoses in ${cleanTitle}?`,
      back: redFlags.slice(0, 3).join('\n• ').replace(/^/, '• '),
    });
  }
  if (buckets.investigations.length > 0) {
    flashcards.push({
      id: 'fc-inv',
      tag: 'Investigations',
      front: `What is the first-line primary care investigation strategy for ${cleanTitle}?`,
      back: buckets.investigations.slice(0, 2).join('\n\n'),
    });
  }
  if (planClean.length > 0) {
    flashcards.push({
      id: 'fc-rx',
      tag: 'First-Line Rx',
      front: `Outline first-line UK GP management (with BNF doses if applicable) for ${cleanTitle}.`,
      back: planClean.slice(0, 2).join('\n\n'),
    });
  }
  if (buckets.differentials.length > 0) {
    flashcards.push({
      id: 'fc-ddx',
      tag: 'Differentials',
      front: `List the main differential diagnoses to consider in ${cleanTitle}.`,
      back: buckets.differentials.slice(0, 4).join('\n• ').replace(/^/, '• '),
    });
  }
  if (buckets.referral.length > 0) {
    flashcards.push({
      id: 'fc-ref',
      tag: 'Referral Threshold',
      front: `When should you refer a patient with ${cleanTitle} (urgent vs routine)?`,
      back: buckets.referral.slice(0, 2).join('\n\n'),
    });
  }

  // Build concise Mini-MCQ from real bullets when possible
  const mcqs: McqItem[] = [];
  if (buckets.rare.length > 0 && buckets.differentials.length >= 2) {
    const correct = shorten(buckets.rare[0], 110);
    const distractors = [
      'Uncomplicated self-limiting viral illness requiring no safety-netting',
      'Routine reassurance with annual screening only',
      'Immediate empirical dual-antibiotic therapy without examination',
    ];
    mcqs.push({
      id: 'mcq-1',
      question: `In a patient presenting with ${cleanTitle}, which of the following represents a critical "not to miss" concern?`,
      options: [correct, ...distractors],
      correctIndex: 0,
      rationale: buckets.rare[0],
    });
  }
  if (buckets.investigations.length > 0) {
    const correct = shorten(buckets.investigations[0], 110);
    mcqs.push({
      id: 'mcq-2',
      question: `Which investigation approach best reflects UK primary care guidance for ${cleanTitle}?`,
      options: [
        'Immediate tertiary CT/MRI for every uncomplicated presentation',
        correct,
        'No history or examination needed before ordering specialist biopsy',
        'Prescribe lifelong oral steroids before checking baseline status',
      ],
      correctIndex: 1,
      rationale: buckets.investigations[0],
    });
  }
  if (buckets.followup.length > 0) {
    const correct = shorten(buckets.followup[0], 110);
    mcqs.push({
      id: 'mcq-3',
      question: `Which follow-up plan is most appropriate for ${cleanTitle}?`,
      options: [
        'Discharge permanently with no worsening advice',
        'Recall in 5 years only',
        correct,
        'Repeat bloods daily in secondary care outpatient clinic',
      ],
      correctIndex: 2,
      rationale: buckets.followup[0],
    });
  }

  return {
    title: cleanTitle,
    redFlags,
    quickGlance: {
      firstLineTest,
      firstLineRx: shorten(rxCandidate, 95),
      firstLineDose,
      followUp: followUpText,
      referThreshold: referText,
    },
    history: dedupe(buckets.history),
    examination: dedupe(buckets.examination),
    investigations: dedupe(buckets.investigations),
    differentials: dedupe(buckets.differentials),
    rare: dedupe(buckets.rare),
    plan: planClean,
    managementSteps,
    prescribing,
    safetyNetting: dedupe(buckets.safetynetting),
    followUp: dedupe(buckets.followup),
    referral: dedupe(buckets.referral),
    customSections: customSections.filter((cs) => cs.items.length > 0),
    conferencePearls: dedupe(conferencePearls),
    aktPearls,
    keyCutOffs,
    traps,
    flashcards,
    mcqs,
    matchingAccurx: matchAccurxSnippets(cleanTitle),
    sources,
    rawBlockCount: blocks.length,
  };
}
