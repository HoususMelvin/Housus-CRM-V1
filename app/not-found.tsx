import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-24 text-center text-ink">
      <p className="eyebrow">404 · Page not found</p>
      <h1 className="mt-4 font-serif text-4xl leading-[1.08] sm:text-5xl">
        This page isn&apos;t available
      </h1>
      <p className="mt-4 max-w-md text-base text-muted">
        The listing or page you&apos;re looking for may have moved or is no longer active.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/"
          className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-mahogany"
        >
          Back to home
        </Link>
        <Link
          href="/properties"
          className="rounded-full border border-line bg-surface px-6 py-3 text-sm font-medium text-ink transition hover:border-ink"
        >
          Browse properties
        </Link>
      </div>
    </main>
  );
}
