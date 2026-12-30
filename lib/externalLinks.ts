export interface ExternalGpLink {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  iconName:
    | 'Mic'
    | 'Sparkles'
    | 'Stethoscope'
    | 'Pill'
    | 'BookMarked'
    | 'FileCheck2'
    | 'Camera'
    | 'ScanFace'
    | 'Baby'
    | 'ShieldCheck'
    | 'HeartPulse'
    | 'BookOpen'
    | 'Library'
    | 'GraduationCap'
    | 'Award';
  tintClass: string;
}

export interface ExternalLinkGroup {
  id: string;
  title: string;
  links: ExternalGpLink[];
}

/**
 * Top core tools displayed in the compact homepage strip (keeps homepage uncluttered).
 */
export const EXTERNAL_GP_LINKS: ExternalGpLink[] = [
  {
    id: 'heidi',
    label: 'Heidi Pro',
    subtitle: 'AI clinical scribe',
    href: 'https://scribe.heidihealth.com/',
    iconName: 'Mic',
    tintClass: 'text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-950/60',
  },
  {
    id: 'red-whale',
    label: 'Red Whale',
    subtitle: 'GP Update handbooks & GEMS',
    href: 'https://www.redwhale.co.uk/handbooks',
    iconName: 'BookOpen',
    tintClass: 'text-[#7A3446] bg-[#F8E1E7] dark:text-[#F4CFD9] dark:bg-[#3A252B]',
  },
  {
    id: 'claude',
    label: 'Claude',
    subtitle: 'Clinical AI assistant',
    href: 'https://claude.ai/',
    iconName: 'Sparkles',
    tintClass: 'text-orange-700 bg-orange-50 dark:text-orange-300 dark:bg-orange-950/60',
  },
  {
    id: 'medwise',
    label: 'Medwise AI',
    subtitle: 'Point-of-care search',
    href: 'https://app.medwise.ai/',
    iconName: 'Stethoscope',
    tintClass: 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/60',
  },
  {
    id: 'bnf',
    label: 'BNF',
    subtitle: 'NICE drug formulary',
    href: 'https://bnf.nice.org.uk/',
    iconName: 'Pill',
    tintClass: 'text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60',
  },
  {
    id: 'nice-cks',
    label: 'NICE CKS',
    subtitle: 'Clinical knowledge summaries',
    href: 'https://cks.nice.org.uk/',
    iconName: 'BookMarked',
    tintClass: 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/60',
  },
  {
    id: 'nice-guidance',
    label: 'NICE Guidance',
    subtitle: 'Full NICE guidelines library',
    href: 'https://www.nice.org.uk/guidance',
    iconName: 'FileCheck2',
    tintClass: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
  },
  {
    id: 'west-herts-buzz',
    label: 'West Herts BUZZ',
    subtitle: 'Trust Guidelines portal',
    href: 'https://buzz.westhertshospitals.nhs.uk/',
    iconName: 'ShieldCheck',
    tintClass: 'text-cyan-700 bg-cyan-50 dark:text-cyan-300 dark:bg-cyan-950/60',
  },
];

/**
 * Grouped external reference, prescribing, and training links for the /tools page.
 */
export const EXTERNAL_TOOL_GROUPS: ExternalLinkGroup[] = [
  {
    id: 'reference-prescribing',
    title: 'Clinical Reference & Prescribing',
    links: [
      {
        id: 'pcds',
        label: 'PCDS',
        subtitle: 'Primary Care Dermatology Society',
        href: 'https://www.pcds.org.uk/',
        iconName: 'ScanFace',
        tintClass: 'text-orange-700 bg-orange-50 dark:text-orange-300 dark:bg-orange-950/60',
      },
      {
        id: 'dermnet',
        label: 'DermNet',
        subtitle: 'Dermatology image & clinical atlas',
        href: 'https://dermnetnz.org/',
        iconName: 'Library',
        tintClass: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60',
      },
      {
        id: 'bumps',
        label: 'BUMPS',
        subtitle: 'Best Use of Medicines in Pregnancy',
        href: 'https://www.medicinesinpregnancy.org/',
        iconName: 'Baby',
        tintClass: 'text-pink-700 bg-pink-50 dark:text-pink-300 dark:bg-pink-950/60',
      },
      {
        id: 'sps',
        label: 'SPS',
        subtitle: 'Specialist Pharmacy Service',
        href: 'https://sps.nhs.uk/',
        iconName: 'ShieldCheck',
        tintClass: 'text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-950/60',
      },
      {
        id: 'beautiful-cervix',
        label: 'Beautiful Cervix Project',
        subtitle: 'Cervical photo galleries, cycle changes & variations of normal',
        href: 'https://www.beautifulcervix.com/',
        iconName: 'Camera',
        tintClass: 'text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/60',
      },
      {
        id: 'gp-paeds-tips',
        label: 'GP Paeds Tips',
        subtitle: 'Paediatrics for primary care',
        href: 'https://gppaedstips.blogspot.com/',
        iconName: 'Baby',
        tintClass: 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/60',
      },
      {
        id: 'dftb',
        label: "Don't Forget the Bubbles",
        subtitle: 'Paediatric emergency & primary care FOAMed resource',
        href: 'https://dontforgetthebubbles.com/',
        iconName: 'Sparkles',
        tintClass: 'text-violet-700 bg-violet-50 dark:text-violet-300 dark:bg-violet-950/60',
      },
    ],
  },
  {
    id: 'training-revision',
    title: 'Training & Revision',
    links: [
      {
        id: 'gpnotebook',
        label: 'GPnotebook',
        subtitle: 'Primary care clinical encyclopaedia',
        href: 'https://gpnotebook.com/en-GB',
        iconName: 'BookMarked',
        tintClass: 'text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60',
      },
      {
        id: 'fourteenfish',
        label: 'FourteenFish',
        subtitle: 'RCGP portfolio & AKT revision',
        href: 'https://www.fourteenfish.com/',
        iconName: 'GraduationCap',
        tintClass: 'text-violet-700 bg-violet-50 dark:text-violet-300 dark:bg-violet-950/60',
      },
      {
        id: 'passmedicine',
        label: 'Passmedicine',
        subtitle: 'AKT question bank & revision',
        href: 'https://www.passmedicine.com/',
        iconName: 'BookOpen',
        tintClass: 'text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-950/60',
      },
      {
        id: 'rcgp',
        label: 'RCGP',
        subtitle: 'Curriculum, training & guidelines',
        href: 'https://www.rcgp.org.uk/',
        iconName: 'Award',
        tintClass: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
      },
    ],
  },
];

/**
 * Companion document titles hidden from navigation lists (/tools and Notes dropdown)
 * without deleting any underlying Supabase data.
 */
const HIDDEN_COMPANION_TITLES = new Set([
  'websites',
  'leaflets',
  'websites and leaflets',
  'websites & leaflets',
]);

export function isHiddenCompanionDoc(title?: string | null): boolean {
  if (!title) return false;
  const cleaned = title.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim().toLowerCase();
  return HIDDEN_COMPANION_TITLES.has(cleaned);
}
