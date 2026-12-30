import { Document } from './types';

export const GP_HUB_ID = '74ae5917-c661-4e8e-b993-d9aa5052185f';

export type SpecialtyId =
  | 'all'
  | 'cardiology'
  | 'respiratory'
  | 'gi'
  | 'dermatology'
  | 'msk'
  | 'paediatrics'
  | 'womens_health'
  | 'mental_health'
  | 'ent'
  | 'prescribing'
  | 'general';

export interface SpecialtyMeta {
  id: SpecialtyId;
  label: string;
  shortLabel: string;
  iconName:
    | 'LayoutGrid'
    | 'HeartPulse'
    | 'Wind'
    | 'Activity'
    | 'ScanFace'
    | 'Bone'
    | 'Baby'
    | 'Flower2'
    | 'Brain'
    | 'Ear'
    | 'Pill'
    | 'Stethoscope';
  badgeClass: string;
  iconBgClass: string;
  activeTileClass: string;
  barColorClass: string;
  textColorClass: string;
  activeTabClass: string;
  dotColorClass: string;
}

export const SPECIALTIES: SpecialtyMeta[] = [
  {
    id: 'cardiology',
    label: 'Cardiology',
    shortLabel: 'Cardio',
    iconName: 'HeartPulse',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
    iconBgClass:
      'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    activeTileClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500',
    barColorClass: 'bg-rose-500',
    textColorClass: 'text-rose-600 dark:text-rose-400',
    activeTabClass: 'border-rose-600 dark:border-rose-400 text-rose-700 dark:text-rose-300 font-semibold',
    dotColorClass: 'bg-rose-500 dark:bg-rose-400',
  },
  {
    id: 'respiratory',
    label: 'Respiratory',
    shortLabel: 'Resp',
    iconName: 'Wind',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
    iconBgClass:
      'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    activeTileClass:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500',
    barColorClass: 'bg-sky-500',
    textColorClass: 'text-sky-600 dark:text-sky-400',
    activeTabClass: 'border-sky-600 dark:border-sky-400 text-sky-700 dark:text-sky-300 font-semibold',
    dotColorClass: 'bg-sky-500 dark:bg-sky-400',
  },
  {
    id: 'gi',
    label: 'GI',
    shortLabel: 'GI',
    iconName: 'Activity',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    iconBgClass:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400',
    activeTileClass:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500',
    barColorClass: 'bg-amber-500',
    textColorClass: 'text-amber-600 dark:text-amber-400',
    activeTabClass: 'border-amber-600 dark:border-amber-400 text-amber-700 dark:text-amber-300 font-semibold',
    dotColorClass: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    id: 'dermatology',
    label: 'Dermatology',
    shortLabel: 'Derm',
    iconName: 'ScanFace',
    badgeClass:
      'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800/60',
    iconBgClass:
      'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
    activeTileClass:
      'bg-pink-600 text-white border-pink-600 dark:bg-pink-500 dark:border-pink-500',
    barColorClass: 'bg-pink-500',
    textColorClass: 'text-pink-600 dark:text-pink-400',
    activeTabClass: 'border-pink-600 dark:border-pink-400 text-pink-700 dark:text-pink-300 font-semibold',
    dotColorClass: 'bg-pink-500 dark:bg-pink-400',
  },
  {
    id: 'msk',
    label: 'MSK',
    shortLabel: 'MSK',
    iconName: 'Bone',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
    iconBgClass:
      'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    activeTileClass:
      'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500',
    barColorClass: 'bg-indigo-500',
    textColorClass: 'text-indigo-600 dark:text-indigo-400',
    activeTabClass: 'border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-300 font-semibold',
    dotColorClass: 'bg-indigo-500 dark:bg-indigo-400',
  },
  {
    id: 'paediatrics',
    label: 'Paediatrics',
    shortLabel: 'Paeds',
    iconName: 'Baby',
    badgeClass:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60',
    iconBgClass:
      'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400',
    activeTileClass:
      'bg-teal-700 text-white border-teal-700 dark:bg-teal-500 dark:border-teal-500',
    barColorClass: 'bg-teal-600',
    textColorClass: 'text-teal-600 dark:text-teal-400',
    activeTabClass: 'border-teal-600 dark:border-teal-400 text-teal-700 dark:text-teal-300 font-semibold',
    dotColorClass: 'bg-teal-500 dark:bg-teal-400',
  },
  {
    id: 'womens_health',
    label: "Women's Health",
    shortLabel: 'Women',
    iconName: 'Flower2',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
    iconBgClass:
      'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    activeTileClass:
      'bg-orange-600 text-white border-orange-600 dark:bg-orange-500 dark:border-orange-500',
    barColorClass: 'bg-orange-500',
    textColorClass: 'text-orange-600 dark:text-orange-400',
    activeTabClass: 'border-orange-600 dark:border-orange-400 text-orange-700 dark:text-orange-300 font-semibold',
    dotColorClass: 'bg-orange-500 dark:bg-orange-400',
  },
  {
    id: 'mental_health',
    label: 'Mental Health',
    shortLabel: 'Mental',
    iconName: 'Brain',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60',
    iconBgClass:
      'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    activeTileClass:
      'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:border-violet-500',
    barColorClass: 'bg-violet-500',
    textColorClass: 'text-violet-600 dark:text-violet-400',
    activeTabClass: 'border-violet-600 dark:border-violet-400 text-violet-700 dark:text-violet-300 font-semibold',
    dotColorClass: 'bg-violet-500 dark:bg-violet-400',
  },
  {
    id: 'ent',
    label: 'ENT',
    shortLabel: 'ENT',
    iconName: 'Ear',
    badgeClass:
      'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60',
    iconBgClass:
      'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-400',
    activeTileClass:
      'bg-cyan-600 text-white border-cyan-600 dark:bg-cyan-500 dark:border-cyan-500',
    barColorClass: 'bg-cyan-500',
    textColorClass: 'text-cyan-600 dark:text-cyan-400',
    activeTabClass: 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300 font-semibold',
    dotColorClass: 'bg-cyan-500 dark:bg-cyan-400',
  },
  {
    id: 'prescribing',
    label: 'Prescribing',
    shortLabel: 'Rx',
    iconName: 'Pill',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    iconBgClass:
      'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    activeTileClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500',
    barColorClass: 'bg-emerald-500',
    textColorClass: 'text-emerald-600 dark:text-emerald-400',
    activeTabClass: 'border-emerald-600 dark:border-emerald-400 text-emerald-700 dark:text-emerald-300 font-semibold',
    dotColorClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
];

export const GENERAL_SPECIALTY: SpecialtyMeta = {
  id: 'general',
  label: 'General GP',
  shortLabel: 'General',
  iconName: 'Stethoscope',
  badgeClass:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  iconBgClass:
    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  activeTileClass:
    'bg-teal-700 text-white border-teal-700 dark:bg-teal-500 dark:border-teal-500',
  barColorClass: 'bg-slate-500',
  textColorClass: 'text-slate-500 dark:text-slate-400',
  activeTabClass: 'border-[#0F766E] dark:border-teal-400 text-[#0F766E] dark:text-teal-300 font-semibold',
  dotColorClass: 'bg-slate-400 dark:bg-slate-500',
};

export function getSpecialtyMeta(id: SpecialtyId): SpecialtyMeta {
  if (id === 'general' || id === 'all') return GENERAL_SPECIALTY;
  return SPECIALTIES.find((s) => s.id === id) || GENERAL_SPECIALTY;
}

/**
 * Strip raw Unicode emojis and extra leading whitespace cleanly.
 */
export function stripEmojis(input: string): string {
  if (!input) return '';
  return input
    .replace(
      /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0E}\u{FE0F}\u{200D}]/gu,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Classify a presentation title into one of the core GP specialties.
 */
export function classifySpecialty(rawTitle: string): SpecialtyId {
  const t = stripEmojis(rawTitle || '').toLowerCase();

  // Paediatrics first for explicit child/infant/neonatal presentations
  if (
    /\b(child|children|paediatric|infant|infantile|neonatal|baby|crying baby|faltering growth|febrile child|cow'?s milk|squint|threadworms|reflux in children)\b/.test(
      t
    )
  ) {
    return 'paediatrics';
  }

  // Women's Health
  if (
    /\b(menstrual|post-?coital|intermenstrual|vaginal|pelvic pain|endometriosis|fibroid|pcos|menopausal|hrt|cervical screening|breast|postpartum|pregnancy|infertility|subfertility|bloating in female|urinary incontinence)\b/.test(
      t
    )
  ) {
    return 'womens_health';
  }

  // Mental Health
  if (
    /\b(depression|anxiety|panic|insomnia|sleep problems|eating disorder|alcohol misuse|drug misuse|dementia|tics|tourette|smoking cessation|assault)\b/.test(
      t
    )
  ) {
    return 'mental_health';
  }

  // Dermatology
  if (
    /\b(acne|rosacea|actinic|alopecia|hair loss|athletes foot|burns|cellulitis|dermatitis|eczema|erythrasma|fungal|onychomycosis|tinea|head lice|pediculosis|hidradenitis|hypopigmentation|impetigo|itchy scalp|keloid|perioral|periorbital|pityriasis|pruritus|psoriasis|scabies|shingles|skin rash|urticaria|vitiligo|warts|verrucae|wound|infected wound)\b/.test(
      t
    )
  ) {
    return 'dermatology';
  }

  // Cardiology
  if (
    /\b(atrial fibrillation|chest pain|heart failure|heart murmur|hypertension|hyperlipidaemia|familial hypercholesterolaemia|palpitations|stroke|tia|syncope|collapse|calf pain|dvt|varicose veins|oedema|ankle oedema|swollen feet|leg swelling)\b/.test(
      t
    )
  ) {
    return 'cardiology';
  }

  // Respiratory
  if (
    /\b(asthma|copd|cough|breathlessness|dyspnoea|haemoptysis|wheeze|respiratory tract|allergic rhinitis)\b/.test(
      t
    )
  ) {
    return 'respiratory';
  }

  // ENT (and eyes/mouth closely grouped under primary care sensory/ENT)
  if (
    /\b(ear pain|otalgia|otitis|hearing loss|tinnitus|bppv|vertigo|ménière|meniere|epistaxis|nosebleed|hoarseness|rhinitis|nasal congestion|sinusitis|sore throat|tonsillitis|aphthous|mouth ulcers|jaw pain|lymphadenopathy|neck lump)\b/.test(
      t
    )
  ) {
    return 'ent';
  }

  // GI
  if (
    /\b(abdominal pain|bloating|coeliac|constipation|diarrhoea|dyspepsia|heartburn|gord|reflux|dysphagia|irritable bowel|ibs|jaundice|mafld|nafld|nausea|vomiting|pruritis ani|pruritus ani|rectal bleeding|pr bleeding|weight loss|groin pain|hernia)\b/.test(
      t
    )
  ) {
    return 'gi';
  }

  // MSK
  if (
    /\b(ankle pain|sprain|back pain|low back|carpal tunnel|chronic pain|foot pain|plantar fasciitis|ganglion|gout|hand|wrist pain|hip pain|knee pain|musculoskeletal|msk|osteoarthritis|polymyalgia|pmr|rheumatoid arthritis|rib pain|chest wall|shoulder pain|thigh lump|falls)\b/.test(
      t
    )
  ) {
    return 'msk';
  }

  // Prescribing / Metabolic / Endocrine / Renal / Haematology / Urology
  if (
    /\b(diabetes|hypoglycaemia|hypothyroidism|hyperthyroidism|goitre|thyroid|raised prolactin|gynaecomastia|anaemia|b12|folate|iron deficiency|easy bruising|ckd|chronic kidney|uti|dysuria|haematuria|bph|luts|renal colic|kidney stones|testicular|anaphylaxis|sti|sexual health|obesity|weight management|fatigue|tiredness|fever|puo)\b/.test(
      t
    )
  ) {
    return 'prescribing';
  }

  return 'general';
}

/**
 * Common UK GP abbreviation map for instant search expansion.
 */
export const CLINICAL_ABBREVIATIONS: Record<string, string[]> = {
  htn: ['hypertension', 'blood pressure', 'pregnancy'],
  gord: ['reflux', 'dyspepsia', 'heartburn'],
  gerd: ['reflux', 'dyspepsia', 'heartburn'],
  pmr: ['polymyalgia rheumatica', 'gca'],
  gca: ['polymyalgia rheumatica', 'headache', 'giant cell'],
  uti: ['urinary tract infection', 'cystitis', 'dysuria', 'recurrent uti'],
  '2ww': [
    'rectal bleeding',
    'haematuria',
    'dysphagia',
    'haemoptysis',
    'weight loss',
    'breast lump',
    'lymphadenopathy',
    'hoarseness',
    'actinic keratosis',
    'post-coital',
    'vaginal bleeding',
    'testicular',
    'iron deficiency',
    'anaemia',
  ],
  af: ['atrial fibrillation', 'palpitations', 'stroke'],
  copd: ['copd', 'cough', 'breathlessness', 'wheeze'],
  ckd: ['chronic kidney disease', 'haematuria', 'hypertension'],
  dvt: ['calf pain', 'suspected dvt', 'leg swelling', 'oedema'],
  pe: ['breathlessness', 'chest pain', 'haemoptysis'],
  ibd: ['rectal bleeding', 'diarrhoea', 'abdominal pain', 'weight loss'],
  ibs: ['irritable bowel', 'bloating', 'abdominal pain', 'diarrhoea', 'constipation'],
  pcos: ['pcos', 'infertility', 'menstrual'],
  sti: ['sti screening', 'sexual health', 'vaginal discharge', 'dysuria'],
  bppv: ['bppv', 'vertigo', 'dizziness'],
  bph: ['bph', 'luts', 'lower urinary tract'],
  luts: ['luts', 'bph', 'dysuria', 'urinary incontinence'],
  osa: ['fatigue', 'insomnia', 'sleep', 'tiredness'],
  t2dm: ['diabetes type 2', 'hypoglycaemia', 'obesity'],
  t1dm: ['diabetes type 1', 'hypoglycaemia'],
  dm: ['diabetes', 'hypoglycaemia'],
  tia: ['stroke', 'tia', 'syncope'],
  acs: ['chest pain', 'breathlessness', 'palpitations'],
  mi: ['chest pain', 'acs'],
  hf: ['heart failure', 'oedema', 'breathlessness', 'ankle oedema'],
  ra: ['rheumatoid arthritis', 'hand', 'wrist'],
  oa: ['osteoarthritis', 'knee pain', 'hip pain'],
  cmpa: ["cow's milk protein allergy", 'reflux in children', 'crying baby', 'eczema'],
  ak: ['actinic keratosis'],
  bcc: ['actinic keratosis', 'skin'],
  scc: ['actinic keratosis', 'warts'],
  hmb: ['heavy menstrual bleeding', 'vaginal bleeding'],
  pcb: ['post-coital', 'intermenstrual'],
  imb: ['intermenstrual', 'post-coital'],
  hrt: ['hrt discussion', 'menopausal'],
  mafld: ['mafld', 'obesity', 'jaundice'],
  nafld: ['mafld', 'obesity', 'jaundice'],
  pr: ['rectal bleeding', 'pr bleeding', 'pruritis ani'],
  puo: ['fever', 'puo', 'febrile'],
  ida: ['iron deficiency', 'anaemia'],
  aom: ['otitis media', 'ear pain'],
  oe: ['otitis externa', 'ear pain'],
  urti: ['respiratory tract infection', 'cough', 'sore throat', 'sinusitis'],
  lrti: ['respiratory tract infection', 'cough', 'breathlessness'],
  msk: ['musculoskeletal', 'back pain', 'knee pain', 'shoulder pain', 'hip pain'],
  ent: ['ear pain', 'sore throat', 'sinusitis', 'rhinitis', 'tinnitus', 'hearing loss', 'hoarseness'],
  gi: ['abdominal pain', 'dyspepsia', 'reflux', 'diarrhoea', 'constipation', 'rectal bleeding'],
  fit: ['rectal bleeding', 'iron deficiency', 'weight loss', 'diarrhoea', 'abdominal pain'],
  bp: ['hypertension', 'syncope', 'dizziness'],
  rls: ['restless legs'],
  gad: ['anxiety', 'panic'],
  mdd: ['depression'],
  cts: ['carpal tunnel', 'paraesthesia hand'],
  hs: ['hidradenitis suppurativa'],
  pv: ['pityriasis versicolor'],
  tsh: ['hypothyroidism', 'hyperthyroidism', 'goitre', 'fatigue'],
};

/**
 * Matches a presentation title against a search query, expanding GP abbreviations.
 */
export function matchesPresentationSearch(
  title: string,
  specialtyLabel: string,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const cleanTitle = stripEmojis(title).toLowerCase();
  const cleanSpec = specialtyLabel.toLowerCase();

  if (cleanTitle.includes(q) || cleanSpec.includes(q)) return true;

  // Check exact abbreviation expansion
  const expanded = CLINICAL_ABBREVIATIONS[q];
  if (expanded && expanded.some((term) => cleanTitle.includes(term))) {
    return true;
  }

  // Check multi-token queries (every token matches title, specialty, or abbreviation)
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    return tokens.every((tok) => {
      if (cleanTitle.includes(tok) || cleanSpec.includes(tok)) return true;
      const exp = CLINICAL_ABBREVIATIONS[tok];
      return Boolean(exp && exp.some((term) => cleanTitle.includes(term)));
    });
  }

  return false;
}

/**
 * Deduplicates presentation documents that share the same normalized title.
 * Prefers known canonical enriched IDs (with conference pearls) and otherwise
 * keeps the most recently updated record — without mutating Supabase data.
 */
const PREFERRED_CANONICAL_IDS = new Set([
  '613479f0-3ad5-42e0-8687-c3b183c39095', // Actinic Keratosis (with 21 conference pearls)
  '14d4f3fe-eff2-4ed9-88f8-0bd1ed4e4ea7', // Perioral Dermatitis (with 21 conference pearls)
  '63721fef-548a-4563-9f34-005bbd2cf96d', // Polymyalgia Rheumatica (Claude-updated)
]);

export function deduplicatePresentations(docs: Document[]): Document[] {
  const bestByTitle = new Map<string, Document>();
  for (const doc of docs) {
    const key = stripEmojis(doc.title || '').toLowerCase();
    if (!key) continue;
    const existing = bestByTitle.get(key);
    if (!existing) {
      bestByTitle.set(key, doc);
      continue;
    }
    if (PREFERRED_CANONICAL_IDS.has(doc.id)) {
      bestByTitle.set(key, doc);
      continue;
    }
    if (PREFERRED_CANONICAL_IDS.has(existing.id)) {
      continue;
    }
    const existingTs = new Date(existing.updated_at || existing.created_at || 0).getTime();
    const docTs = new Date(doc.updated_at || doc.created_at || 0).getTime();
    if (docTs > existingTs) {
      bestByTitle.set(key, doc);
    }
  }
  return Array.from(bestByTitle.values());
}

/**
 * Check if a document belongs to the GP Common Presentations hub.
 */
export function isPresentationDoc(doc: Partial<Document>): boolean {
  if (!doc) return false;
  if (doc.parent_id === GP_HUB_ID) return true;
  // Fallback: detect standard NICE CKS headings in content
  if (Array.isArray(doc.content) && doc.content.length >= 10) {
    let matches = 0;
    for (const b of doc.content) {
      if (b?.type === 'heading') {
        const text = (b.content || []).map((c: any) => c.text || '').join('').toLowerCase();
        if (
          text.includes('history') ||
          text.includes('examination') ||
          text.includes('investigations') ||
          text.includes('rare / not to miss') ||
          text.includes('safety-netting') ||
          text.includes('when to refer')
        ) {
          matches++;
        }
      }
    }
    return matches >= 4;
  }
  return false;
}

// ==========================================
// AKT MASTERY STATUS PERSISTENCE
// ==========================================
export type MasteryStatus = 'not_started' | 'reviewing' | 'confident';

const MASTERY_STORAGE_KEY = 'gp_akt_mastery_v1';

export function getAllMasteryMap(): Record<string, MasteryStatus> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function getMasteryStatus(docId: string): MasteryStatus {
  const map = getAllMasteryMap();
  return map[docId] || 'not_started';
}

export function setMasteryStatus(docId: string, status: MasteryStatus): void {
  if (typeof window === 'undefined') return;
  try {
    const map = getAllMasteryMap();
    if (status === 'not_started') {
      delete map[docId];
    } else {
      map[docId] = status;
    }
    localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(
      new CustomEvent('gp:mastery_updated', { detail: { docId, status } })
    );
  } catch {}
}

export function getMasteryDotClass(status: MasteryStatus): string {
  switch (status) {
    case 'confident':
      return 'bg-emerald-500 ring-emerald-500/20';
    case 'reviewing':
      return 'bg-amber-400 ring-amber-400/25';
    default:
      return 'bg-slate-300 dark:bg-slate-600 ring-slate-200 dark:ring-slate-700';
  }
}

export function getMasteryLabel(status: MasteryStatus): string {
  switch (status) {
    case 'confident':
      return 'Confident';
    case 'reviewing':
      return 'Reviewing';
    default:
      return 'Not started';
  }
}
