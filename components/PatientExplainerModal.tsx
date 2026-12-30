'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Search,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Smartphone,
  ShieldAlert,
  FileText,
  Loader2,
  BookOpen,
  Monitor,
  Maximize2,
  Minimize2,
  Send,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import {
  PATIENT_EXPLAINER_TOPICS,
  PatientExplainerTopic,
} from '@/lib/patientExplainers';
import { PatientVisualAid } from './PatientVisualAid';

interface PatientExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDocId?: string;
  currentDocTitle?: string;
  currentDocContext?: string;
  onInsertIntoPage?: (markdown: string) => void;
}

const PRESET_AI_PROMPTS = [
  {
    label: 'Statins with Normal Cholesterol',
    prompt:
      'Explain to a patient why they should take a statin for cardiovascular risk reduction / plaque fireproofing even if their cholesterol numbers are normal.',
  },
  {
    label: 'Frozen Shoulder',
    prompt:
      'Explain the 3 phases of frozen shoulder (freezing, frozen, thawing) and why exercises hurt initially but are crucial for capsule stretching.',
  },
  {
    label: 'HRT Patches & Clot Safety',
    prompt:
      'Explain how transdermal estrogen (patches/gel) bypasses the liver and does not increase blood clot risk compared to older oral tablets.',
  },
  {
    label: 'Acid Reflux & PPI Healing',
    prompt:
      'Explain why stomach acid splashing into the esophagus causes heartburn, and how a 4-8 week course of omeprazole lets the lining heal.',
  },
  {
    label: 'Inner Ear Crystals (BPPV)',
    prompt:
      'Explain BPPV: how microscopic calcium crystals dislodge into balance canals, causing brief spinning when turning in bed, and how the Epley manoeuvre rolls them back.',
  },
  {
    label: 'Subclinical Hypothyroidism',
    prompt:
      'Explain why slightly raised TSH with normal T4 often self-corrects and why repeating blood tests in 3 months is safer than rushing into lifelong thyroxine tablets.',
  },
];

export function PatientExplainerModal({
  isOpen,
  onClose,
  currentDocTitle = '',
  currentDocContext = '',
  onInsertIntoPage,
}: PatientExplainerModalProps) {
  const [activeTab, setActiveTab] = useState<'catalog' | 'ai_generator'>('catalog');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(PATIENT_EXPLAINER_TOPICS[0].id);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [copiedSmsId, setCopiedSmsId] = useState<string | null>(null);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);
  const [insertedId, setInsertedId] = useState<string | null>(null);

  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [aiStreamedOutput, setAiStreamedOutput] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const aiOutputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (isFullscreen) setIsFullscreen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFullscreen, onClose]);

  useEffect(() => {
    if (isOpen && currentDocTitle) {
      const lower = currentDocTitle.toLowerCase();
      const match = PATIENT_EXPLAINER_TOPICS.find(
        (t) =>
          lower.includes(t.title.toLowerCase()) ||
          t.title.toLowerCase().includes(lower) ||
          (t.id.includes('glue') && lower.includes('ear')) ||
          (t.id.includes('sciatica') && (lower.includes('back') || lower.includes('sciatica'))) ||
          (t.id.includes('gout') && lower.includes('gout')) ||
          (t.id.includes('eczema') && lower.includes('eczema')) ||
          (t.id.includes('asthma') && lower.includes('asthma'))
      );
      if (match) setSelectedTopicId(match.id);
    }
  }, [isOpen, currentDocTitle]);

  const filteredTopics = useMemo(() => {
    let list = PATIENT_EXPLAINER_TOPICS;
    if (selectedCategory !== 'All') {
      list = list.filter((t) => t.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.analogy.title.toLowerCase().includes(q) ||
          t.analogy.description.toLowerCase().includes(q) ||
          t.whyIntuitiveTreatmentFails.treatment.toLowerCase().includes(q)
      );
    }
    return list;
  }, [selectedCategory, searchQuery]);

  const activeTopic = useMemo(
    () =>
      PATIENT_EXPLAINER_TOPICS.find((t) => t.id === selectedTopicId) ||
      PATIENT_EXPLAINER_TOPICS[0],
    [selectedTopicId]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(PATIENT_EXPLAINER_TOPICS.map((t) => t.category)))],
    []
  );

  const handleCopySms = (topic: PatientExplainerTopic) => {
    navigator.clipboard.writeText(topic.smsSummary);
    setCopiedSmsId(topic.id);
    setTimeout(() => setCopiedSmsId(null), 2000);
  };

  const handleCopyNote = (topic: PatientExplainerTopic) => {
    navigator.clipboard.writeText(topic.consultationNoteSnippet);
    setCopiedNoteId(topic.id);
    setTimeout(() => setCopiedNoteId(null), 2000);
  };

  const handleInsertIntoDoc = (topic: PatientExplainerTopic) => {
    if (!onInsertIntoPage) return;
    const markdown = `
> **Patient Visual Explainer Used in Consultation:**
> **Topic:** ${topic.title} (${topic.category})
> **Lay Analogy:** "${topic.analogy.title}" — *${topic.analogy.tagline}*
>
> **Consultation Summary:**
> ${topic.consultationNoteSnippet}
>
> *Patient SMS sent with verified NHS PIL: [${topic.pilTitle}](${topic.pilUrl})*
`;
    onInsertIntoPage(markdown);
    setInsertedId(topic.id);
    setTimeout(() => setInsertedId(null), 2500);
  };

  const handleGenerateCustomExplainer = async (promptToUse = aiPrompt) => {
    if (!promptToUse.trim() || isAiGenerating) return;
    setIsAiGenerating(true);
    setAiStreamedOutput('');
    setAiError(null);
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_patient_explainer',
          prompt: promptToUse,
          documentTitle: currentDocTitle,
          context: currentDocContext,
        }),
        signal: abortControllerRef.current.signal,
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status} failed`);
      }
      const reader = res.body?.getReader();
      if (!reader) throw new Error('No streaming response body');
      const decoder = new TextDecoder();
      let accumulated = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setAiStreamedOutput(accumulated);
        if (aiOutputRef.current) aiOutputRef.current.scrollTop = aiOutputRef.current.scrollHeight;
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setAiError(err.message || 'Failed to generate visual explainer.');
    } finally {
      setIsAiGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 bg-[#2A3330]/25 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-150">
      <div
        className={`relative w-full ${
          isFullscreen
            ? 'h-screen max-h-screen rounded-none'
            : 'max-w-6xl h-[94vh] max-h-[940px] rounded-2xl'
        } bg-[#F8FAF9] dark:bg-[#141A18] shadow-[0_24px_70px_rgba(42,51,48,0.18)] border border-[#DCE7E2] dark:border-[#2C3833] flex flex-col overflow-hidden text-[#2A3330] dark:text-[#E8EFEC] font-sans transition-all`}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[#E4EDE8] dark:border-[#2A3631] bg-white/90 dark:bg-[#18201D]/90 backdrop-blur-md shrink-0 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246] text-[#3D6A58] dark:text-[#98C7B4] flex items-center justify-center shrink-0">
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold text-[#2A3330] dark:text-[#E8EFEC] truncate">
                  Patient Explainer
                </h2>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EDE8F8] dark:bg-[#2C263B] text-[#4E3F73] dark:text-[#DFD7F5] border border-[#D8CEEE] dark:border-[#463C5E]">
                  Turn the Screen
                </span>
              </div>
              <p className="text-[11.5px] text-[#5C6B66] dark:text-[#8E9F98] hidden sm:block">
                Calm diagrams, live sketching &amp; plain-English explanations for clinic
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 bg-[#E6F3EE]/80 dark:bg-[#222C28] border border-[#D3E4DC] dark:border-[#2F3D37] rounded-full text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-white dark:bg-[#1C2421] text-[#2B5446] dark:text-[#CBE6DA] shadow-xs'
                    : 'text-[#5C6B66] dark:text-[#8E9F98] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden xs:inline">Topics ({PATIENT_EXPLAINER_TOPICS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai_generator')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition cursor-pointer ${
                  activeTab === 'ai_generator'
                    ? 'bg-white dark:bg-[#1C2421] text-[#2B5446] dark:text-[#CBE6DA] shadow-xs'
                    : 'text-[#5C6B66] dark:text-[#8E9F98] hover:text-[#2A3330] dark:hover:text-[#E8EFEC]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden xs:inline">Custom AI</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#5C6B66] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Turn the Screen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#5C6B66] hover:text-[#2A3330] dark:hover:text-[#E8EFEC] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] transition cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {activeTab === 'catalog' ? (
            <>
              {/* SIDEBAR LIST */}
              <aside className="w-full md:w-72 border-b md:border-b-0 md:border-r border-[#E4EDE8] dark:border-[#2A3631] flex flex-col bg-white/70 dark:bg-[#18201D] shrink-0">
                <div className="p-3 border-b border-[#EDF3F0] dark:border-[#26312D] space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#7FAF9B]" />
                    <input
                      type="text"
                      placeholder="Search condition..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-xl text-[13px] bg-[#F8FAF9] dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] text-[#2A3330] dark:text-[#E8EFEC] placeholder-[#7D8C87] focus:outline-none focus:border-[#7FAF9B]"
                    />
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition shrink-0 cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-[#E6F3EE] dark:bg-[#22332C] text-[#2B5446] dark:text-[#CBE6DA] border border-[#C4DDD3] dark:border-[#355246] font-semibold'
                            : 'text-[#5C6B66] dark:text-[#8E9F98] hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] border border-transparent'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-1 max-h-40 md:max-h-full">
                  {filteredTopics.map((topic) => {
                    const isSelected = topic.id === activeTopic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => setSelectedTopicId(topic.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F3EE] dark:bg-[#22332C] border border-[#C4DDD3] dark:border-[#355246]'
                            : 'hover:bg-[#F1F6F3] dark:hover:bg-[#222C28] border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[13.5px] font-semibold text-[#2A3330] dark:text-[#E8EFEC] truncate">
                            {topic.title}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-[#141A18]/50 text-[#5C6B66] dark:text-[#8E9F98] shrink-0">
                            {topic.category}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[#5C6B66] dark:text-[#8E9F98] truncate mt-0.5">
                          {topic.analogy.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* PATIENT-FACING STAGE */}
              <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7 space-y-6">
                {/* Large Clean Heading + Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-[#E6F3EE] dark:bg-[#22332C] text-[#2B5446] dark:text-[#CBE6DA] border border-[#C4DDD3] dark:border-[#355246] mb-2">
                      {activeTopic.category}
                    </span>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2A3330] dark:text-[#E8EFEC] tracking-tight leading-tight">
                      {activeTopic.title}
                    </h1>
                    <p className="text-[15px] sm:text-base text-[#424D49] dark:text-[#A3B3AC] mt-1">
                      {activeTopic.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopySms(activeTopic)}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full text-xs font-semibold bg-[#E0F0FA] hover:bg-[#D2E8F6] dark:bg-[#1F2E39] text-[#2B5472] dark:text-[#CFE6F7] border border-[#CBE3F2] dark:border-[#32495A] transition cursor-pointer"
                    >
                      {copiedSmsId === activeTopic.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />
                      )}
                      <span>{copiedSmsId === activeTopic.id ? 'SMS Copied' : 'Copy SMS'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyNote(activeTopic)}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full text-xs font-semibold bg-white dark:bg-[#1C2421] text-[#2A3330] dark:text-[#E8EFEC] hover:border-[#7FAF9B] border border-[#DCE7E2] dark:border-[#2C3833] transition cursor-pointer"
                    >
                      {copiedNoteId === activeTopic.id ? (
                        <Check className="w-3.5 h-3.5 text-[#3D6A58]" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                      )}
                      <span>{copiedNoteId === activeTopic.id ? 'Note Copied' : 'EHR Note'}</span>
                    </button>

                    {onInsertIntoPage && (
                      <button
                        type="button"
                        onClick={() => handleInsertIntoDoc(activeTopic)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full text-xs font-semibold bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:text-[#E8EFEC] transition cursor-pointer"
                      >
                        {insertedId === activeTopic.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Send className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                        )}
                        <span>{insertedId === activeTopic.id ? 'Inserted' : 'Insert'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* CLEAN VISUAL AID SLOT (UPLOAD REAL DIAGRAM OR DRAW/ANNOTATE) */}
                <PatientVisualAid
                  topicId={activeTopic.id}
                  topicTitle={activeTopic.title}
                  isFullscreen={isFullscreen}
                />

                {/* EVERYDAY ANALOGY (BUTTERCREAM) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#FDF3D7] dark:bg-[#362F1E] border border-[#EBDBAD] dark:border-[#52462B] space-y-2">
                  <div className="flex items-start gap-2.5">
                    <Lightbulb
                      className="w-5 h-5 text-[#6E561C] dark:text-[#E8CE82] mt-0.5 shrink-0"
                      strokeWidth={1.75}
                    />
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#3F3212] dark:text-[#F5E5B8] leading-snug">
                        {activeTopic.analogy.title}
                      </h3>
                      <p className="text-[14px] font-semibold text-[#6E561C] dark:text-[#E8CE82]">
                        {activeTopic.analogy.tagline}
                      </p>
                    </div>
                  </div>
                  <p className="text-[15.5px] sm:text-base text-[#3F3212] dark:text-[#F5E9C6] leading-relaxed pl-7">
                    {activeTopic.analogy.description}
                  </p>
                </div>

                {/* WHY INTUITIVE TREATMENT WON'T HELP (BLUSH) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] space-y-3">
                  <div className="flex items-center gap-2 text-[#7A3446] dark:text-[#F4CFD9]">
                    <ShieldAlert className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                    <h3 className="font-display text-base sm:text-lg font-bold">
                      Why {activeTopic.whyIntuitiveTreatmentFails.treatment} Won&apos;t Help Here
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-white/90 dark:bg-[#1C2421]/70 border border-[#F0D6DC] dark:border-[#4B2F37]">
                      <div className="text-[12px] font-bold uppercase tracking-wider text-[#7A3446] dark:text-[#E8A5B8] mb-1">
                        What often feels right
                      </div>
                      <p className="text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] leading-relaxed">
                        {activeTopic.whyIntuitiveTreatmentFails.misconception}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white/90 dark:bg-[#1C2421]/70 border border-[#C4DDD3] dark:border-[#355246]">
                      <div className="text-[12px] font-bold uppercase tracking-wider text-[#2B5446] dark:text-[#98C7B4] mb-1">
                        What actually works
                      </div>
                      <p className="text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] leading-relaxed">
                        {activeTopic.whyIntuitiveTreatmentFails.medicalReality}
                      </p>
                    </div>
                  </div>
                </div>

                {/* HOME ACTION PLAN (SAGE) */}
                <div className="space-y-3">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#2A3330] dark:text-[#E8EFEC] flex items-center gap-2">
                    <CheckCircle2
                      className="w-5 h-5 text-[#3D6A58] dark:text-[#98C7B4]"
                      strokeWidth={1.75}
                    />
                    <span>What You Can Do at Home</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeTopic.homeActionPlan.map((action, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-2xl bg-[#E6F3EE]/60 dark:bg-[#22332C]/80 border border-[#C4DDD3] dark:border-[#355246] space-y-1.5"
                      >
                        <div className="font-display text-[15px] font-bold text-[#2B5446] dark:text-[#CBE6DA]">
                          {i + 1}. {action.title}
                        </div>
                        <p className="text-[14px] text-[#2A3330] dark:text-[#E8EFEC] leading-relaxed">
                          {action.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SAFETY NETTING (BABY BLUE) */}
                <div className="p-5 rounded-2xl bg-[#F0F7FC] dark:bg-[#1C2A35] border border-[#D4E6F3] dark:border-[#2E4454] border-l-[3px] border-l-[#6EA4C9] space-y-2">
                  <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#2B5472] dark:text-[#9FCBE8] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" strokeWidth={1.75} />
                    <span>When to Seek Urgent Help</span>
                  </h4>
                  <ul className="text-[15px] text-[#2A3330] dark:text-[#E2EFF8] space-y-1.5 leading-relaxed">
                    {activeTopic.safetyNetting.map((warning, wIdx) => (
                      <li key={wIdx} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#6EA4C9] mt-2.5 shrink-0" />
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* LEAFLET FOOTER */}
                <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6B66] dark:text-[#8E9F98] border-t border-[#E4EDE8] dark:border-[#2A3631]">
                  <div className="flex items-center gap-1.5">
                    <span>Verified UK Leaflet:</span>
                    <a
                      href={activeTopic.pilUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#3D6A58] dark:text-[#98C7B4] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{activeTopic.pilTitle}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <span className="text-[11.5px] text-[#6E7D77] dark:text-[#7D9189]">
                    Laksha&apos;s GP Workplace
                  </span>
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: CUSTOM AI EXPLAINER */
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7 space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                  <h2 className="font-display text-lg font-bold text-[#2A3330] dark:text-[#E8EFEC]">
                    Custom Patient Explainer
                  </h2>
                </div>
                <p className="text-[14px] text-[#424D49] dark:text-[#A3B3AC] mt-1">
                  Describe any condition or medication question for a plain-English analogy, home plan, and SMS summary.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESET_AI_PROMPTS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setAiPrompt(preset.prompt);
                      handleGenerateCustomExplainer(preset.prompt);
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-[#1C2421] hover:bg-[#E6F3EE] dark:hover:bg-[#22332C] text-[#2A3330] dark:text-[#E8EFEC] border border-[#DCE7E2] dark:border-[#2C3833] transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. Explain why statins prevent heart attacks even when cholesterol is normal..."
                  className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] text-[14.5px] text-[#2A3330] dark:text-[#E8EFEC] placeholder-[#7D8C87] focus:outline-none focus:border-[#7FAF9B]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6E7D77] dark:text-[#7D9189]">
                    Powered by Claude Opus 5.5
                  </span>
                  <div className="flex items-center gap-2">
                    {isAiGenerating && (
                      <button
                        type="button"
                        onClick={() => abortControllerRef.current?.abort()}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#7A3446] bg-[#FDF2F4] border border-[#F0D6DC]"
                      >
                        Stop
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isAiGenerating || !aiPrompt.trim()}
                      onClick={() => handleGenerateCustomExplainer()}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-full text-xs font-semibold bg-[#E6F3EE] hover:bg-[#D4EADF] border border-[#7FAF9B] text-[#2A3330] dark:bg-[#22332C] dark:text-[#E8EFEC] transition disabled:opacity-50 cursor-pointer"
                    >
                      {isAiGenerating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
                          <span>Generate Explainer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {aiError && (
                <div className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F0D6DC] text-xs text-[#7A3446]">
                  {aiError}
                </div>
              )}

              {aiStreamedOutput && (
                <div
                  ref={aiOutputRef}
                  className="p-5 rounded-2xl bg-white dark:bg-[#1C2421] border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] space-y-4 max-h-[460px] overflow-y-auto overscroll-contain"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[#EDF3F0] dark:border-[#26312D]">
                    <span className="font-display text-xs font-bold text-[#2A3330] dark:text-[#E8EFEC]">
                      Generated Patient Explainer
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(aiStreamedOutput)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F1F6F3] dark:bg-[#222C28] border border-[#DCE7E2] dark:border-[#2C3833] text-[#2A3330] dark:text-[#E8EFEC] cursor-pointer"
                      >
                        Copy All
                      </button>
                      {onInsertIntoPage && (
                        <button
                          type="button"
                          onClick={() => onInsertIntoPage(aiStreamedOutput)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E6F3EE] border border-[#7FAF9B] text-[#2A3330] cursor-pointer"
                        >
                          Insert
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-[14.5px] leading-relaxed whitespace-pre-wrap text-[#2A3330] dark:text-[#E8EFEC]">
                    {aiStreamedOutput}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
