export default function Loading() {
  return (
    <div className="grid gap-3" aria-busy="true" aria-live="polite">
      <p className="text-sm text-muted">Loading the portfolio</p>
      <div className="h-12 w-64 rounded-2xl bg-white" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-28 rounded-2xl bg-white" />
        <div className="h-28 rounded-2xl bg-white" />
      </div>
    </div>
  );
}
