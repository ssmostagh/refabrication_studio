'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled client error caught by ErrorBoundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-xl text-center space-y-4">
        <h2 className="text-xl font-bold text-red-400">Application Notice</h2>
        <p className="text-xs text-slate-400 font-mono bg-slate-950 p-3 rounded-lg overflow-x-auto text-left">
          {error.message || "An error occurred during client-side hydration."}
        </p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-md active:scale-95"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
