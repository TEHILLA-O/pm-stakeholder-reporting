"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-10">
      <h1 className="font-serif text-4xl">Something went wrong</h1>
      <p className="mt-2 text-muted">Reload this view and try the action again.</p>
      <button type="button" className="press mt-4 h-11 rounded-full bg-teal px-4 text-sm text-white" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
