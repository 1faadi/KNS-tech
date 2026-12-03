"use client";

import { RotateCw } from "lucide-react";

/** Admin error boundary: keeps the sidebar, offers a retry (e.g. a slow/failed Supabase request). */
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-2xl font-bold">Couldn&apos;t load this page</h1>
      <p className="mt-2 text-slate-600">The database didn&apos;t respond in time. Check your connection and try again.</p>
      <button type="button" onClick={reset} className="btn-primary mt-6 h-10">
        <RotateCw className="size-4" aria-hidden /> Try again
      </button>
    </div>
  );
}
