"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-x py-20 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-slate-600">Please try again. If it keeps happening, message us on WhatsApp.</p>
      <button onClick={reset} className="btn-primary mt-6">Try again</button>
    </div>
  );
}
