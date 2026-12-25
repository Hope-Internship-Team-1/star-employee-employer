const checks = ['lint', 'test', 'build'];

export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-6">
      <section className="w-full max-w-2xl rounded-panel border border-outline bg-surface-raised p-10">
        <p className="font-mono text-mono-meta uppercase tracking-[0.14em] text-primary">
          Employment Star
        </p>
        <h1 className="mt-4 font-display text-page-lg text-on-surface">Employer Console</h1>
        <p className="mt-4 max-w-xl text-lead-md text-text-secondary">
          The HR workspace for companies hiring through Employment Star. The app scaffold is ready;
          features land here next.
        </p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {checks.map((check) => (
            <li
              key={check}
              className="rounded-control border border-outline bg-surface-subtle px-3 py-1 font-mono text-mono-meta text-ink-soft"
            >
              {check}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
