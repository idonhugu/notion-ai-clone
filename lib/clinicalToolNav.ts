import {
  ShieldAlert,
  FlaskConical,
  Eye,
  Smartphone,
  Monitor,
  type LucideIcon,
} from 'lucide-react';

export type ClinicalToolKey =
  | 'interactions'
  | 'pathology'
  | 'derm'
  | 'accurx'
  | 'explainer';

export const CLINICAL_TOOLS: {
  key: ClinicalToolKey;
  label: string;
  hint: string;
  icon: LucideIcon;
}[] = [
  { key: 'interactions', label: 'Drug interactions', hint: 'Stockley', icon: ShieldAlert },
  { key: 'pathology', label: 'Pathology results', hint: 'BSG, NICE', icon: FlaskConical },
  { key: 'derm', label: 'Dermatology photos', hint: 'BAD, 2WW', icon: Eye },
  { key: 'accurx', label: 'Accurx SMS and leaflets', hint: 'NHS PILs', icon: Smartphone },
  { key: 'explainer', label: 'Patient explainer', hint: 'Turn the screen', icon: Monitor },
];
