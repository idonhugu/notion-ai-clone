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
      'bg-[#F8E1E7] text-[#2A3330] border-[#EAC6D0] dark:bg-[#3A252B] dark:text-[#F4CFD9] dark:border-[#57353F]',
    iconBgClass:
      'bg-[#F8E1E7] text-[#8F4358] dark:bg-[#3A252B] dark:text-[#EFAFC0]',
    activeTileClass:
      'bg-[#F8E1E7] text-[#2A3330] border-[#D7A2B1] dark:bg-[#4B2F37] dark:text-[#F8E1E7] dark:border-[#7A4B59]',
    barColorClass: 'bg-[#D792A6]',
    textColorClass: 'text-[#8F4358] dark:text-[#E8A5B8]',
    activeTabClass: 'border-[#C97B92] dark:border-[#E8A5B8] text-[#2A3330] dark:text-[#F4CFD9] font-semibold',
    dotColorClass: 'bg-[#D792A6] dark:bg-[#E8A5B8]',
  },
  {
    id: 'respiratory',
    label: 'Respiratory',
    shortLabel: 'Resp',
    iconName: 'Wind',
    badgeClass:
      'bg-[#E0F0FA] text-[#2A3330] border-[#C1DDF0] dark:bg-[#1F2E39] dark:text-[#CFE6F7] dark:border-[#32495A]',
    iconBgClass:
      'bg-[#E0F0FA] text-[#356480] dark:bg-[#1F2E39] dark:text-[#9FCBE8]',
    activeTileClass:
      'bg-[#E0F0FA] text-[#2A3330] border-[#96C2DF] dark:bg-[#273B4A] dark:text-[#E0F0FA] dark:border-[#496F8A]',
    barColorClass: 'bg-[#86B6D6]',
    textColorClass: 'text-[#356480] dark:text-[#9CC8E6]',
    activeTabClass: 'border-[#6EA4C9] dark:border-[#9CC8E6] text-[#2A3330] dark:text-[#CFE6F7] font-semibold',
    dotColorClass: 'bg-[#86B6D6] dark:bg-[#9CC8E6]',
  },
  {
    id: 'gi',
    label: 'GI',
    shortLabel: 'GI',
    iconName: 'Activity',
    badgeClass:
      'bg-[#FDF3D7] text-[#2A3330] border-[#EBDBAD] dark:bg-[#362F1E] dark:text-[#F5E5B8] dark:border-[#52462B]',
    iconBgClass:
      'bg-[#FDF3D7] text-[#7A5E22] dark:bg-[#362F1E] dark:text-[#E8CE82]',
    activeTileClass:
      'bg-[#FDF3D7] text-[#2A3330] border-[#DCC17B] dark:bg-[#463C25] dark:text-[#FDF3D7] dark:border-[#78653A]',
    barColorClass: 'bg-[#D6B869]',
    textColorClass: 'text-[#7A5E22] dark:text-[#E5CA7E]',
    activeTabClass: 'border-[#C7A54F] dark:border-[#E5CA7E] text-[#2A3330] dark:text-[#F5E5B8] font-semibold',
    dotColorClass: 'bg-[#D6B869] dark:bg-[#E5CA7E]',
  },
  {
    id: 'dermatology',
    label: 'Dermatology',
    shortLabel: 'Derm',
    iconName: 'ScanFace',
    badgeClass:
      'bg-[#F8E1E7] text-[#2A3330] border-[#ECC8D2] dark:bg-[#38232C] dark:text-[#F2CBD8] dark:border-[#553442]',
    iconBgClass:
      'bg-[#F8E1E7] text-[#8E4761] dark:bg-[#38232C] dark:text-[#E8A7BF]',
    activeTileClass:
      'bg-[#F8E1E7] text-[#2A3330] border-[#D9A2B6] dark:bg-[#4A2E3B] dark:text-[#F8E1E7] dark:border-[#78495E]',
    barColorClass: 'bg-[#D491AB]',
    textColorClass: 'text-[#8E4761] dark:text-[#E6A3BC]',
    activeTabClass: 'border-[#C47C98] dark:border-[#E6A3BC] text-[#2A3330] dark:text-[#F2CBD8] font-semibold',
    dotColorClass: 'bg-[#D491AB] dark:bg-[#E6A3BC]',
  },
  {
    id: 'msk',
    label: 'MSK',
    shortLabel: 'MSK',
    iconName: 'Bone',
    badgeClass:
      'bg-[#EDE8F8] text-[#2A3330] border-[#D6CCEE] dark:bg-[#2C263B] dark:text-[#DFD7F5] dark:border-[#463C5E]',
    iconBgClass:
      'bg-[#EDE8F8] text-[#5B4B85] dark:bg-[#2C263B] dark:text-[#BFB1E6]',
    activeTileClass:
      'bg-[#EDE8F8] text-[#2A3330] border-[#B6A5DE] dark:bg-[#39304E] dark:text-[#EDE8F8] dark:border-[#635587]',
    barColorClass: 'bg-[#A695CE]',
    textColorClass: 'text-[#5B4B85] dark:text-[#C1B3E8]',
    activeTabClass: 'border-[#8D7BC0] dark:border-[#C1B3E8] text-[#2A3330] dark:text-[#DFD7F5] font-semibold',
    dotColorClass: 'bg-[#A695CE] dark:bg-[#C1B3E8]',
  },
  {
    id: 'paediatrics',
    label: 'Paediatrics',
    shortLabel: 'Paeds',
    iconName: 'Baby',
    badgeClass:
      'bg-[#E6F3EE] text-[#2A3330] border-[#C4DDD3] dark:bg-[#22332C] dark:text-[#CFE6DC] dark:border-[#355246]',
    iconBgClass:
      'bg-[#E6F3EE] text-[#3D6A58] dark:bg-[#22332C] dark:text-[#98C7B4]',
    activeTileClass:
      'bg-[#E6F3EE] text-[#2A3330] border-[#7FAF9B] dark:bg-[#2D453B] dark:text-[#E6F3EE] dark:border-[#7FAF9B]',
    barColorClass: 'bg-[#7FAF9B]',
    textColorClass: 'text-[#3D6A58] dark:text-[#94C4B0]',
    activeTabClass: 'border-[#7FAF9B] dark:border-[#8EC0AC] text-[#2A3330] dark:text-[#CFE6DC] font-semibold',
    dotColorClass: 'bg-[#7FAF9B] dark:bg-[#8EC0AC]',
  },
  {
    id: 'womens_health',
    label: "Women's Health",
    shortLabel: 'Women',
    iconName: 'Flower2',
    badgeClass:
      'bg-[#FBEAE4] text-[#2A3330] border-[#EED0C4] dark:bg-[#3A2823] dark:text-[#F5D6CA] dark:border-[#583C34]',
    iconBgClass:
      'bg-[#FBEAE4] text-[#8E5340] dark:bg-[#3A2823] dark:text-[#E6B19D]',
    activeTileClass:
      'bg-[#FBEAE4] text-[#2A3330] border-[#DCAFA0] dark:bg-[#4B342D] dark:text-[#FBEAE4] dark:border-[#7A5448]',
    barColorClass: 'bg-[#D6A08E]',
    textColorClass: 'text-[#8E5340] dark:text-[#E3AF9B]',
    activeTabClass: 'border-[#C68976] dark:border-[#E3AF9B] text-[#2A3330] dark:text-[#F5D6CA] font-semibold',
    dotColorClass: 'bg-[#D6A08E] dark:bg-[#E3AF9B]',
  },
  {
    id: 'mental_health',
    label: 'Mental Health',
    shortLabel: 'Mental',
    iconName: 'Brain',
    badgeClass:
      'bg-[#EDE8F8] text-[#2A3330] border-[#D5CBEB] dark:bg-[#2A2438] dark:text-[#DDD4F3] dark:border-[#443B5C]',
    iconBgClass:
      'bg-[#EDE8F8] text-[#5D4C8A] dark:bg-[#2A2438] dark:text-[#C1B2E8]',
    activeTileClass:
      'bg-[#EDE8F8] text-[#2A3330] border-[#B4A3DB] dark:bg-[#38304B] dark:text-[#EDE8F8] dark:border-[#605283]',
    barColorClass: 'bg-[#A190CE]',
    textColorClass: 'text-[#5D4C8A] dark:text-[#C3B5E8]',
    activeTabClass: 'border-[#8A77BC] dark:border-[#C3B5E8] text-[#2A3330] dark:text-[#DDD4F3] font-semibold',
    dotColorClass: 'bg-[#A190CE] dark:bg-[#C3B5E8]',
  },
  {
    id: 'ent',
    label: 'ENT',
    shortLabel: 'ENT',
    iconName: 'Ear',
    badgeClass:
      'bg-[#E0F0FA] text-[#2A3330] border-[#BFDCED] dark:bg-[#1E2E37] dark:text-[#CBE5F4] dark:border-[#314A58]',
    iconBgClass:
      'bg-[#E0F0FA] text-[#2F647B] dark:bg-[#1E2E37] dark:text-[#97C7DF]',
    activeTileClass:
      'bg-[#E0F0FA] text-[#2A3330] border-[#93C0D9] dark:bg-[#273B47] dark:text-[#E0F0FA] dark:border-[#476C80]',
    barColorClass: 'bg-[#7FB4CF]',
    textColorClass: 'text-[#2F647B] dark:text-[#94C4DC]',
    activeTabClass: 'border-[#659DBB] dark:border-[#94C4DC] text-[#2A3330] dark:text-[#CBE5F4] font-semibold',
    dotColorClass: 'bg-[#7FB4CF] dark:bg-[#94C4DC]',
  },
  {
    id: 'prescribing',
    label: 'Prescribing',
    shortLabel: 'Rx',
    iconName: 'Pill',
    badgeClass:
      'bg-[#E6F3EE] text-[#2A3330] border-[#C5DDD3] dark:bg-[#21332C] dark:text-[#CEE6DC] dark:border-[#345045]',
    iconBgClass:
      'bg-[#E6F3EE] text-[#3B6955] dark:bg-[#21332C] dark:text-[#96C7B1]',
    activeTileClass:
      'bg-[#E6F3EE] text-[#2A3330] border-[#7FAF9B] dark:bg-[#2B433A] dark:text-[#E6F3EE] dark:border-[#7FAF9B]',
    barColorClass: 'bg-[#7FAF9B]',
    textColorClass: 'text-[#3B6955] dark:text-[#93C4AE]',
    activeTabClass: 'border-[#6A9B87] dark:border-[#93C4AE] text-[#2A3330] dark:text-[#CEE6DC] font-semibold',
    dotColorClass: 'bg-[#7FAF9B] dark:bg-[#93C4AE]',
  },
];

export const GENERAL_SPECIALTY: SpecialtyMeta = {
  id: 'general',
  label: 'General GP',
  shortLabel: 'General',
  iconName: 'Stethoscope',
  badgeClass:
    'bg-[#F1F6F3] text-[#2A3330] border-[#DCE7E2] dark:bg-[#222C28] dark:text-[#CFE0D9] dark:border-[#33423C]',
  iconBgClass:
    'bg-[#F1F6F3] text-[#424D49] dark:bg-[#222C28] dark:text-[#A3B3AC]',
  activeTileClass:
    'bg-[#E6F3EE] text-[#2A3330] border-[#7FAF9B] dark:bg-[#2B433A] dark:text-[#E6F3EE] dark:border-[#7FAF9B]',
  barColorClass: 'bg-[#8FA39B]',
  textColorClass: 'text-[#4F615B] dark:text-[#9CB0A8]',
  activeTabClass: 'border-[#7FAF9B] dark:border-[#8EC0AC] text-[#2A3330] dark:text-[#E8EFEC] font-semibold',
  dotColorClass: 'bg-[#9CB0A8] dark:bg-[#7D9189]',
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
      return 'bg-[#7FAF9B] ring-[#7FAF9B]/25';
    case 'reviewing':
      return 'bg-[#E2B857] ring-[#FDF3D7] dark:ring-[#E2B857]/25';
    default:
      return 'bg-[#CBD6D1] dark:bg-[#3A4843] ring-[#E6ECE9] dark:ring-[#26312D]';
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

// ==========================================
// RECENTLY VIEWED PERSISTENCE
// ==========================================
export interface RecentlyViewedItem {
  id: string;
  title: string;
  specialtyId: SpecialtyId;
  viewedAt: number;
}

const RECENT_STORAGE_KEY = 'gp_recently_viewed_v1';
const MAX_RECENT_ITEMS = 4;

export function getRecentlyViewed(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.title === 'string')
      .slice(0, MAX_RECENT_ITEMS);
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(item: {
  id: string;
  title: string;
  specialtyId: SpecialtyId;
}): void {
  if (typeof window === 'undefined' || !item.id || item.id === GP_HUB_ID) return;
  try {
    const cleanTitle = stripEmojis(item.title || 'Untitled');
    const existing = getRecentlyViewed().filter((x) => x.id !== item.id);
    const next: RecentlyViewedItem[] = [
      { id: item.id, title: cleanTitle, specialtyId: item.specialtyId, viewedAt: Date.now() },
      ...existing,
    ].slice(0, MAX_RECENT_ITEMS);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('gp:recent_updated'));
  } catch {}
}
