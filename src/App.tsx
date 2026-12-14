export default function App() {
  return (
    <main className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
      <div className="max-w-sm w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--ink-secondary)]">
          Kopi Passport
        </p>
        <h1 className="mt-2 text-2xl font-bold">Siap Menyeduh</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Fondasi Tauri v2 + React + TypeScript + Tailwind aktif.
        </p>
      </div>
    </main>
  );
}
