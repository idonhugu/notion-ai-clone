import {
  BookOpen,
  ShieldAlert,
  FlaskConical,
  FileText,
  Eye,
  Smartphone,
  Monitor,
  type LucideIcon,
} from 'lucide-react';

export type ClinicalToolKey =
  | 'evidence'
  | 'interactions'
  | 'pathology'
  | 'guidelines'
  | 'derm'
  | 'accurx'
  | 'explainer';

export const CLINICAL_TOOLS: {
  key: ClinicalToolKey;
  label: string;
  hint: string;
  icon: LucideIcon;
}[] = [
  { key: 'evidence', label: 'Clinical evidence', hint: 'Heidi, NICE, BNF', icon: BookOpen },
  { key: 'interactions', label: 'Drug interactions', hint: 'Stockley', icon: ShieldAlert },
  { key: 'pathology', label: 'Pathology results', hint: 'BSG, NICE', icon: FlaskConical },
  { key: 'guidelines', label: 'Guidelines and conferences', hint: 'NICE, CPD', icon: FileText },
  { key: 'derm', label: 'Dermatology photos', hint: 'BAD, 2WW', icon: Eye },
  { key: 'accurx', label: 'Accurx SMS and leaflets', hint: 'NHS PILs', icon: Smartphone },
  { key: 'explainer', label: 'Patient explainer', hint: 'Turn the screen', icon: Monitor },
];
