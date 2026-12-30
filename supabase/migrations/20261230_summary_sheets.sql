-- Reusable Summary Sheet JSONB column on public.documents
-- Stores structured pastel card data merged from a Red Whale GEMS sheet + existing notes.
-- Raw Red Whale images/PDFs are processed strictly in memory and are NEVER stored.

alter table public.documents
  add column if not exists summary_sheet jsonb default null;

comment on column public.documents.summary_sheet is
  'Structured sage-pastel Summary Sheet JSON generated via Claude Sonnet 5.5 from an uploaded Red Whale GEMS sheet merged with existing notes (raw file discarded).';
