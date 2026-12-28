'use client';

import React from 'react';

interface TaskProgressBarProps {
  total: number;
  completed: number;
}

export function TaskProgressBar({ total, completed }: TaskProgressBarProps) {
  if (total === 0) return null;

  const percentage = Math.round((completed / total) * 100);
  const isAllComplete = total > 0 && completed === total;

  return (
    <div className="my-4 flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400 select-none">
      <span className="tabular-nums whitespace-nowrap">
        {isAllComplete ? `All ${total} tasks done` : `${completed} of ${total} tasks`}
      </span>
      <div
        role="progressbar"
        aria-label="Tasks completed"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        className="flex-1 max-w-48 h-1.5 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${isAllComplete ? 'bg-emerald-500' : 'bg-purple-600'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
