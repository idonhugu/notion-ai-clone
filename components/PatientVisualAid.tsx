'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Upload,
  PenTool,
  Undo2,
  Trash2,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';

interface StrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

interface Stroke {
  color: string;
  width: number;
  points: StrokePoint[];
}

const PEN_COLORS = [
  { id: 'sage', label: 'Sage', hex: '#558773' },
  { id: 'rose', label: 'Rose', hex: '#B95E75' },
  { id: 'slate', label: 'Slate', hex: '#2A3330' },
] as const;

async function compressDiagramImage(file: File): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image'));
      el.src = url;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, '') || 'diagram';
    return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface PatientVisualAidProps {
  topicId: string;
  topicTitle: string;
  isFullscreen?: boolean;
}

export function PatientVisualAid({
  topicId,
  topicTitle,
  isFullscreen = false,
}: PatientVisualAidProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Canvas annotation states
  const [surfaceMode, setSurfaceMode] = useState<'image' | 'blank'>('blank');
  const [isDrawEnabled, setIsDrawEnabled] = useState(true);
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0].hex);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch private signed URL when topic changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setStrokes([]);

    fetch(`/api/explainer-diagrams?topicId=${encodeURIComponent(topicId)}`, {
      cache: 'no-store',
    })
      .then((r) => r.json())
      .then((payload) => {
        if (!active) return;
        if (payload?.signedUrl) {
          setImageUrl(payload.signedUrl);
          setSurfaceMode('image');
        } else {
          setImageUrl(null);
          setSurfaceMode('blank');
        }
      })
      .catch(() => {
        if (active) {
          setImageUrl(null);
          setSurfaceMode('blank');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [topicId]);

  // Redraw strokes cleanly whenever size or strokes change
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const rect = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawOne = (s: Stroke) => {
      if (s.points.length < 2) return;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * rect.width, s.points[0].y * rect.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * rect.width, s.points[i].y * rect.height);
      }
      ctx.stroke();
    };

    for (const s of strokes) drawOne(s);
    if (activeStrokeRef.current) drawOne(activeStrokeRef.current);
  }, [strokes]);

  useEffect(() => {
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [redraw, imageUrl, surfaceMode, isFullscreen]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawEnabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    if (!pt) return;
    activeStrokeRef.current = { color: penColor, width: 3, points: [pt] };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = getPoint(e);
    if (!pt) return;
    activeStrokeRef.current.points.push(pt);
    redraw();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (completed.points.length >= 2) {
      setStrokes((prev) => [...prev, completed]);
    } else {
      redraw();
    }
  };

  const handleUpload = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
      setError('Please select a PNG, JPG, or WEBP medical diagram image.');
      return;
    }

    setUploading(true);
    try {
      const prepared = await compressDiagramImage(file);
      const fd = new FormData();
      fd.append('topicId', topicId);
      fd.append('file', prepared);

      const res = await fetch('/api/explainer-diagrams', {
        method: 'POST',
        body: fd,
      });
      const text = await res.text();
      let payload: any = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {}

      if (!res.ok || !payload?.signedUrl) {
        throw new Error(payload?.error || `HTTP ${res.status}: Upload failed`);
      }

      setImageUrl(payload.signedUrl);
      setSurfaceMode('image');
      setStrokes([]);
    } catch (err: any) {
      setError(err?.message || 'Could not upload diagram.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteImage = async () => {
    if (!imageUrl) return;
    setError(null);
    try {
      await fetch(`/api/explainer-diagrams?topicId=${encodeURIComponent(topicId)}`, {
        method: 'DELETE',
      });
      setImageUrl(null);
      setSurfaceMode('blank');
      setStrokes([]);
    } catch (err: any) {
      setError(err?.message || 'Could not remove diagram.');
    }
  };

  return (
    <section
      aria-label="Visual aid and drawing pad"
      className="bg-white dark:bg-[#1C2421] rounded-2xl border border-[#E4EDE8] dark:border-[#2A3631] shadow-[0_2px_12px_rgba(42,51,48,0.04)] overflow-hidden"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => handleUpload(e.target.files?.[0])}
      />

      {/* Calm Minimal Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#EDF3F0] dark:border-[#26312D] bg-[#F8FAF9]/80 dark:bg-[#18201D]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-display text-[12px] font-bold uppercase tracking-wider text-[#3D6A58] dark:text-[#98C7B4]">
            Visual Aid
          </span>

          {/* Mode switch if an image is present */}
          {imageUrl && (
            <div className="inline-flex p-0.5 rounded-full bg-[#E6F3EE]/80 dark:bg-[#22332C] border border-[#D3E4DC] dark:border-[#355246] text-[11.5px] font-medium">
              <button
                type="button"
                onClick={() => setSurfaceMode('image')}
                className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                  surfaceMode === 'image'
                    ? 'bg-white dark:bg-[#1C2421] text-[#2B5446] dark:text-[#CBE6DA] shadow-2xs'
                    : 'text-[#5C6B66] dark:text-[#8E9F98]'
                }`}
              >
                Diagram
              </button>
              <button
                type="button"
                onClick={() => setSurfaceMode('blank')}
                className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                  surfaceMode === 'blank'
                    ? 'bg-white dark:bg-[#1C2421] text-[#2B5446] dark:text-[#CBE6DA] shadow-2xs'
                    : 'text-[#5C6B66] dark:text-[#8E9F98]'
                }`}
              >
                Blank Pad
              </button>
            </div>
          )}

          {/* Pen toggle + calm colour dots */}
          <div className="flex items-center gap-1.5 pl-1">
            <button
              type="button"
              onClick={() => setIsDrawEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-full border text-[11.5px] font-semibold transition cursor-pointer ${
                isDrawEnabled
                  ? 'bg-[#E6F3EE] border-[#7FAF9B] text-[#2B5446] dark:bg-[#22332C] dark:text-[#CBE6DA]'
                  : 'bg-white dark:bg-[#1C2421] border-[#DCE7E2] dark:border-[#2C3833] text-[#5C6B66]'
              }`}
              title="Toggle pen annotation"
            >
              <PenTool className="w-3 h-3" strokeWidth={1.75} />
              <span>Draw</span>
            </button>

            {PEN_COLORS.map((c) => {
              const active = isDrawEnabled && penColor === c.hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setIsDrawEnabled(true);
                    setPenColor(c.hex);
                  }}
                  title={`${c.label} pen`}
                  aria-label={`${c.label} pen`}
                  className={`w-6 h-6 rounded-full transition cursor-pointer ${
                    active ? 'ring-2 ring-offset-2 ring-[#7FAF9B] scale-105' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}

            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              title="Undo last stroke"
              aria-label="Undo"
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-[#5C6B66] hover:text-[#2A3330] hover:bg-[#E6F3EE]/80 dark:hover:bg-[#22332C] disabled:opacity-35 transition cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              title="Clear drawing"
              aria-label="Clear drawing"
              className="px-2 h-7 rounded-full inline-flex items-center gap-1 text-[11px] font-medium text-[#5C6B66] hover:text-[#7A3446] hover:bg-[#FDF2F4] dark:hover:bg-[#3A252B] disabled:opacity-35 transition cursor-pointer"
            >
              <Trash2 className="w-3 h-3" strokeWidth={1.75} />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>

        {/* Upload / Replace / Remove Diagram */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[32px] rounded-full bg-white dark:bg-[#1C2421] border border-[#DCE7E2] dark:border-[#2C3833] hover:border-[#7FAF9B] text-[12px] font-medium text-[#2A3330] dark:text-[#E8EFEC] transition cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7FAF9B]" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-[#3D6A58] dark:text-[#98C7B4]" strokeWidth={1.75} />
            )}
            <span>{imageUrl ? 'Replace Diagram' : 'Upload Diagram'}</span>
          </button>

          {imageUrl && (
            <button
              type="button"
              onClick={handleDeleteImage}
              title="Remove uploaded diagram"
              aria-label="Remove uploaded diagram"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#7D8C87] hover:text-[#7A3446] hover:bg-[#FDF2F4] dark:hover:bg-[#3A252B] transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FDF2F4] dark:bg-[#2E1E22] border border-[#F0D6DC] dark:border-[#4B2F37] text-xs text-[#7A3446] dark:text-[#F4CFD9]">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Interactive Stage: Uploaded Medical Diagram OR Soft-Cream Blank Canvas */}
      <div
        ref={stageRef}
        className={`relative w-full select-none ${
          isFullscreen ? 'h-[420px] sm:h-[480px]' : 'h-[280px] sm:h-[340px]'
        } ${
          surfaceMode === 'image' && imageUrl
            ? 'bg-white'
            : 'bg-[#FAF7F0] dark:bg-[#19201D]'
        }`}
      >
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#7FAF9B]" />
          </div>
        ) : surfaceMode === 'image' && imageUrl ? (
          <img
            src={imageUrl}
            alt={`Medical diagram for ${topicTitle}`}
            draggable={false}
            className="w-full h-full object-contain pointer-events-none select-none p-2"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-6 pointer-events-none">
            <ImageIcon
              className={`w-7 h-7 text-[#7FAF9B]/60 ${strokes.length > 0 ? 'opacity-0' : 'opacity-100'} transition-opacity`}
              strokeWidth={1.5}
            />
            <p
              className={`text-[13.5px] font-medium text-[#5C6B66] dark:text-[#8E9F98] max-w-sm ${
                strokes.length > 0 ? 'opacity-0' : 'opacity-100'
              } transition-opacity`}
            >
              Sketch directly here with your mouse, trackpad or pencil &mdash; or upload a real
              medical diagram (PNG / JPG / WEBP) to circle &amp; annotate.
            </p>
          </div>
        )}

        {/* Transparent Annotation Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={finishStroke}
          className={`absolute inset-0 w-full h-full touch-none ${
            isDrawEnabled ? 'cursor-crosshair' : 'pointer-events-none'
          }`}
        />
      </div>
    </section>
  );
}
