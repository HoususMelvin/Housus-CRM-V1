import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';
import logoBlownUp from '@/assets/logo-blown-up.jpg';

export const metadata: Metadata = {
  title: 'Agent Login | Housus Real Estate',
  description: 'Sign in to the Housus agent portal.',
};

// Cut the house mark from the large logo for the Rich Mahogany brand panel.
const H = { x: 652, y: 248, w: 786, h: 1036 };

export default function AgentLoginPage() {
  return (
    <section className="flex min-h-screen items-center bg-paper text-ink pb-16 pt-28 lg:pb-20 lg:pt-32">
      <div className="container-site">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to Housus
          </Link>

          <div className="mt-6 grid overflow-hidden rounded-2xl border border-line bg-surface shadow-sm lg:grid-cols-2">
            <div className="relative flex flex-col justify-between overflow-hidden bg-[#2E0F10] p-8 text-[#E8DED2] lg:p-12">
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35" />
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-10 right-6 w-52 overflow-hidden opacity-[0.14]"
                style={{ aspectRatio: `${H.w} / ${H.h}` }}
              >
                <div
                  className="absolute"
                  style={{
                    width: `${(2048 / H.w) * 100}%`,
                    height: `${(2048 / H.h) * 100}%`,
                    left: `${(-H.x / H.w) * 100}%`,
                    top: `${(-H.y / H.h) * 100}%`,
                    backgroundImage: `url(${logoBlownUp.src})`,
                    backgroundSize: '100% 100%',
                  }}
                />
              </div>

              <div className="relative">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E8DED2]/70">
                  Housus Agent Portal
                </p>
                <h1 className="mt-3 font-serif text-4xl leading-[1.08] lg:text-5xl">
                  Welcome back.
                </h1>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#E8DED2]/80">
                  Sign in with your Housus agent account to access your pipeline, client records, and viewings.
                </p>
              </div>

              <div className="relative mt-10 border-t border-[#E8DED2]/15 pt-5 text-xs text-[#E8DED2]/70">
                <span className="font-serif text-base tracking-[0.2em] text-[#E8DED2]">HOUSUS</span>
                <span className="ml-2 uppercase tracking-[0.18em]">Real Estate</span>
              </div>
            </div>

            <div className="p-6 sm:p-8 lg:p-12">
              <p className="eyebrow">Sign in</p>
              <h2 className="mt-2 font-serif text-2xl text-ink lg:text-3xl">Agent login</h2>
              <div className="mt-6">
                <LoginForm />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
