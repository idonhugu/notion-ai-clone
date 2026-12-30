/** Loading placeholder shaped like a page, so content does not jump in. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" className="w-full max-w-3xl mx-auto px-6 pt-24 space-y-4 animate-pulse">
      <div className="h-9 w-2/3 rounded-md bg-neutral-200 dark:bg-neutral-800" />
      {['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-3/5'].map((width, i) => (
        <div key={i} className={`h-4 rounded ${width} bg-neutral-100 dark:bg-neutral-800/70`} />
      ))}
    </div>
  );
}
