import Link from "next/link";
import {
  ArrowRight,
  FileSpreadsheet,
  Receipt,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm sm:h-9 sm:w-9">
              <Receipt className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-emerald-700 sm:text-lg">
              FreelanceLedger
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:px-4 sm:text-sm"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Built for Freelancers &amp; Small Agencies
            </span>
            <h1 className="font-display mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
              Invoicing &amp; Profit Tracking, Without the Spreadsheets
            </h1>
            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
              Create clean multi-item invoices, print PDFs in one click, track client
              payments, log business expenses, and see your real net profit — all in
              one private, secure cloud workspace.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Sign In to Dashboard
              </Link>
            </div>
          </div>

          {/* Feature Grid */}
          <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Receipt className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Professional Invoices &amp; PDF
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Build itemized invoices with automatic tax and cent-accurate totals.
                Track Draft, Sent, Paid, and Overdue statuses and export clean PDFs.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Live Revenue vs. Expenses
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Record software, hardware, travel, and contractor expenses. Compare
                monthly paid income against costs with instant net profit margins.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2 lg:col-span-1">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Private, Secure &amp; Exportable
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every workspace is completely private with encrypted sign-in, protected
                cloud records, and 1-click CSV expense exports whenever you need them.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} FreelanceLedger. All rights reserved.
      </footer>
    </div>
  );
}
