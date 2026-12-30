'use client';

import type { ClinicalToolKey } from '@/lib/clinicalToolNav';
import { useClinicalTools } from './ClinicalToolsContext';

export function useToolActions(): Record<ClinicalToolKey, () => void> {
  const t = useClinicalTools();
  return {
    interactions: t.openInteractions,
    pathology: t.openPathology,
    derm: t.openDermEvidence,
    accurx: t.openAccurx,
    explainer: t.openPatientExplainer,
  };
}
