'use client';

import React from 'react';
import {
  LayoutGrid,
  HeartPulse,
  Wind,
  Activity,
  ScanFace,
  Bone,
  Baby,
  Flower2,
  Brain,
  Ear,
  Pill,
  Stethoscope,
} from 'lucide-react';
import { SpecialtyId, getSpecialtyMeta } from '@/lib/clinicalTaxonomy';

const ICON_MAP = {
  LayoutGrid,
  HeartPulse,
  Wind,
  Activity,
  ScanFace,
  Bone,
  Baby,
  Flower2,
  Brain,
  Ear,
  Pill,
  Stethoscope,
};

export function SpecialtyGlyph({
  specialtyId,
  className = 'w-4 h-4',
}: {
  specialtyId: SpecialtyId;
  className?: string;
}) {
  if (specialtyId === 'all') {
    return <LayoutGrid className={className} />;
  }
  const meta = getSpecialtyMeta(specialtyId);
  const Icon = ICON_MAP[meta.iconName] || Stethoscope;
  return <Icon className={className} />;
}

export function SpecialtyIconBox({
  specialtyId,
  size = 'md',
}: {
  specialtyId: SpecialtyId;
  size?: 'sm' | 'md' | 'lg';
}) {
  const meta = getSpecialtyMeta(specialtyId);
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : 'w-9 h-9 rounded-lg';
  const iconClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-[18px] h-[18px]';

  return (
    <div
      className={`${sizeClass} ${meta.iconBgClass} inline-flex items-center justify-center flex-shrink-0`}
    >
      <SpecialtyGlyph specialtyId={specialtyId} className={iconClass} />
    </div>
  );
}
