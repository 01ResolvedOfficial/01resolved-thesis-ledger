const tabs = [
  { label: "Theses", active: true },
  { label: "Leaderboard", active: false },
  { label: "About", active: false },
] as const;

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <header className="flex items-center justify-between border-b border-border py-4">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold tracking-tight">01Resolved</span>
          <span className="text-sm text-muted-foreground">Thesis Ledger</span>
        </div>
        <span className="text-xs text-muted-foreground">00:00 UTC scoring · immutable</span>
      </header>

      <nav className="flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-current={tab.active ? "page" : undefined}
            className={
              tab.active
                ? "-mb-px border-b-2 border-foreground px-3 py-2 text-sm font-medium"
                : "px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
            }
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="py-8">
        <section className="rounded-lg border border-border bg-white p-6">
          <h1 className="text-xl font-semibold tracking-tight">Signed price calls, scored in public</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Every thesis is a wallet-signed commitment: direction, target price and a 00:00 UTC check
            date, immutable from the moment it posts. Hit or missed — anyone can replay the tape and
            reach the same verdict.
          </p>
        </section>

        <section className="mt-6 rounded-lg border border-border bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Recent theses</h2>
            <span className="text-xs text-muted-foreground">0 posted</span>
          </div>
          <div className="mt-8 pb-8 text-center text-sm text-muted-foreground">
            No theses yet. The first signed call will appear here.
          </div>
        </section>
      </main>
    </div>
  );
}
