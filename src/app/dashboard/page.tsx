"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Clock,
  DollarSign,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Printer,
  Receipt,
  Settings,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { formatCents } from "@/lib/invoice-math";

type UserInfo = {
  id: string;
  email: string;
  name: string;
  businessName: string;
};

type ClientRow = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
};

type InvoiceItemRow = {
  id: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  status: "DRAFT" | "SENT" | "PAID" | "OVERDUE";
  issueDate: string;
  dueDate: string;
  taxRatePct: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  notes: string;
  client: ClientRow;
  items: InvoiceItemRow[];
};

type ExpenseRow = {
  id: string;
  title: string;
  category:
    | "SOFTWARE"
    | "HARDWARE"
    | "TRAVEL"
    | "OFFICE"
    | "MARKETING"
    | "CONTRACTOR"
    | "OTHER";
  amountCents: number;
  expenseDate: string;
  notes: string;
};

type OverviewPayload = {
  user: UserInfo;
  summary: {
    paidRevenueCents: number;
    pendingRevenueCents: number;
    totalExpensesCents: number;
    netProfitCents: number;
    profitMarginPct: number;
    clientCount: number;
    invoiceCount: number;
    expenseCount: number;
  };
  monthlySeries: {
    key: string;
    label: string;
    revenueCents: number;
    expenseCents: number;
  }[];
  clients: ClientRow[];
  invoices: InvoiceRow[];
  expenses: ExpenseRow[];
};

type TabKey = "overview" | "clients" | "invoices" | "expenses" | "settings";

const STATUS_BADGES: Record<InvoiceRow["status"], string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  SENT: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  OVERDUE: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
};

const EXPENSE_CATEGORIES: ExpenseRow["category"][] = [
  "SOFTWARE",
  "HARDWARE",
  "TRAVEL",
  "OFFICE",
  "MARKETING",
  "CONTRACTOR",
  "OTHER",
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysFromTodayIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function DashboardPage() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  // Client form
  const [clientName, setClientName] = useState("");
  const [clientCompany, setClientCompany] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientAddress, setClientAddress] = useState("");

  // Invoice form
  const [invClientId, setInvClientId] = useState("");
  const [invNumber, setInvNumber] = useState(`INV-${new Date().getFullYear()}-001`);
  const [invIssueDate, setInvIssueDate] = useState(todayIso());
  const [invDueDate, setInvDueDate] = useState(daysFromTodayIso(14));
  const [invTaxRate, setInvTaxRate] = useState("0");
  const [invNotes, setInvNotes] = useState("Thank you for your business.");
  const [invItems, setInvItems] = useState([
    { description: "Web Application Development", quantity: "1", unitPriceDollars: "1500" },
  ]);

  // Expense form
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseRow["category"]>("SOFTWARE");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(todayIso());
  const [expNotes, setExpNotes] = useState("");

  // Settings form
  const [profileName, setProfileName] = useState("");
  const [profileBusiness, setProfileBusiness] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/overview", { credentials: "include", cache: "no-store" });
      if (res.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!res.ok) throw new Error("Failed to load");
      const json = (await res.json()) as OverviewPayload;
      setData(json);
      setProfileName(json.user.name);
      setProfileBusiness(json.user.businessName);
      if (json.clients.length > 0 && !invClientId) {
        setInvClientId(json.clients[0].id);
      }
      setInvNumber(
        `INV-${new Date().getFullYear()}-${String(json.invoices.length + 1).padStart(3, "0")}`,
      );
    } catch {
      notify("err", "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [invClientId]);

  useEffect(() => {
    void loadData();
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setLoading(true);
        setData(null);
        void loadData();
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [loadData]);

  async function handleLogout() {
    setData(null);
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.replace("/login");
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: profileName, businessName: profileBusiness }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        notify("err", body.message || "Could not update profile.");
        return;
      }
      notify("ok", "Business profile updated.");
      await loadData();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddClient(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: clientName,
        company: clientCompany,
        email: clientEmail,
        phone: clientPhone,
        address: clientAddress,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      notify("err", body.message || "Could not add client.");
      return;
    }
    setClientName("");
    setClientCompany("");
    setClientEmail("");
    setClientPhone("");
    setClientAddress("");
    notify("ok", "Client added.");
    await loadData();
  }

  async function handleDeleteClient(id: string) {
    const res = await fetch(`/api/clients/${id}`, { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      notify("err", "Failed to remove client.");
      return;
    }
    notify("ok", "Client deleted.");
    await loadData();
  }

  async function handleCreateInvoice(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        clientId: invClientId,
        invoiceNumber: invNumber,
        issueDate: invIssueDate,
        dueDate: invDueDate,
        taxRatePct: Number(invTaxRate) || 0,
        notes: invNotes,
        items: invItems.map((it) => ({
          description: it.description,
          quantity: Number(it.quantity) || 1,
          unitPriceDollars: Number(it.unitPriceDollars) || 0,
        })),
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      notify("err", body.message || "Could not create invoice.");
      return;
    }
    setInvItems([{ description: "", quantity: "1", unitPriceDollars: "" }]);
    notify("ok", "Invoice created.");
    await loadData();
  }

  async function handleStatusChange(id: string, status: InvoiceRow["status"]) {
    const res = await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      notify("err", "Failed to update invoice status.");
      return;
    }
    notify("ok", `Invoice marked ${status}.`);
    await loadData();
  }

  async function handleDeleteInvoice(id: string) {
    const res = await fetch(`/api/invoices/${id}`, { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      notify("err", "Failed to delete invoice.");
      return;
    }
    notify("ok", "Invoice deleted.");
    await loadData();
  }

  async function handleAddExpense(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        title: expTitle,
        category: expCategory,
        amountDollars: Number(expAmount),
        expenseDate: expDate,
        notes: expNotes,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      notify("err", body.message || "Could not add expense.");
      return;
    }
    setExpTitle("");
    setExpAmount("");
    setExpNotes("");
    notify("ok", "Expense recorded.");
    await loadData();
  }

  async function handleDeleteExpense(id: string) {
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      notify("err", "Failed to delete expense.");
      return;
    }
    notify("ok", "Expense deleted.");
    await loadData();
  }

  function exportExpensesCsv() {
    if (!data || data.expenses.length === 0) return;
    const header = "Date,Title,Category,Amount (USD),Notes\n";
    const rows = data.expenses
      .map((e) => {
        const date = e.expenseDate.slice(0, 10);
        const amt = (e.amountCents / 100).toFixed(2);
        const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
        return `${date},${esc(e.title)},${e.category},${amt},${esc(e.notes)}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `freelance-ledger-expenses-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium text-slate-600 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          Loading FreelanceLedger...
        </div>
      </div>
    );
  }

  const paidCount = data.invoices.filter((i) => i.status === "PAID").length;
  const pendingCount = data.invoices.filter(
    (i) => i.status === "SENT" || i.status === "OVERDUE",
  ).length;

  const hasChartData = data.monthlySeries.some(
    (m) => m.revenueCents > 0 || m.expenseCents > 0,
  );
  const maxChartVal = Math.max(
    10_000,
    ...data.monthlySeries.flatMap((m) => [m.revenueCents, m.expenseCents]),
  );

  // Smooth SVG Area Chart coordinates (viewBox 640 x 210)
  const chartW = 640;
  const chartH = 175;
  const padX = 28;
  const padTop = 18;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padTop - 10;

  const revPoints = data.monthlySeries.map((m, idx) => ({
    x: padX + (plotW * idx) / Math.max(1, data.monthlySeries.length - 1),
    y: padTop + plotH - (m.revenueCents / maxChartVal) * plotH,
  }));
  const expPoints = data.monthlySeries.map((m, idx) => ({
    x: padX + (plotW * idx) / Math.max(1, data.monthlySeries.length - 1),
    y: padTop + plotH - (m.expenseCents / maxChartVal) * plotH,
  }));

  const revLinePath = buildSmoothPath(revPoints);
  const expLinePath = buildSmoothPath(expPoints);
  const baselineY = padTop + plotH;
  const revAreaPath =
    revPoints.length > 0
      ? `${revLinePath} L ${revPoints[revPoints.length - 1].x} ${baselineY} L ${revPoints[0].x} ${baselineY} Z`
      : "";

  const previewSubtotal = invItems.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPriceDollars) || 0),
    0,
  );
  const previewTax = (previewSubtotal * (Number(invTaxRate) || 0)) / 100;
  const previewTotal = previewSubtotal + previewTax;

  const navItems: { key: TabKey; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "clients", label: "Clients", icon: Users, badge: data.clients.length },
    { key: "invoices", label: "Invoices", icon: FileText, badge: data.invoices.length },
    { key: "expenses", label: "Expenses", icon: Wallet, badge: data.expenses.length },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  const firstName = data.user.name.split(" ")[0] || data.user.name;

  return (
    <div className="flex min-h-screen bg-slate-50/90 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0B192C] text-slate-200 lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-white">
              FreelanceLedger
            </p>
            <p className="truncate text-[11px] text-slate-400">{data.user.businessName}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map(({ key, label, icon: Icon, badge }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                      active ? "bg-emerald-500/20 text-emerald-200" : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="truncate text-xs font-semibold text-white">{data.user.name}</p>
            <p className="truncate text-[11px] text-slate-400">{data.user.email}</p>
            <button
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#0B192C] text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Receipt className="h-4 w-4" />
                </div>
                <span className="font-display text-sm font-bold text-white">
                  FreelanceLedger
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
              {navItems.map(({ key, label, icon: Icon, badge }) => (
                <button
                  key={key}
                  onClick={() => {
                    setTab(key);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                    tab === key
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {label}
                  </span>
                  {badge !== undefined && (
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px]">
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="border-t border-white/10 p-4">
              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                  {tab === "overview" && `Welcome back, ${firstName}`}
                  {tab === "clients" && "Clients Directory"}
                  {tab === "invoices" && "Invoices & Billing"}
                  {tab === "expenses" && "Business Expenses"}
                  {tab === "settings" && "Workspace Settings"}
                </h1>
                <p className="text-xs text-slate-500">{data.user.businessName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setTab("clients")}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                Client
              </button>
              <button
                onClick={() => setTab("expenses")}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                Expense
              </button>
              <button
                onClick={() => setTab("invoices")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New Invoice
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {toast && (
            <div
              className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
                toast.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {toast.text}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === "overview" && (
            <div className="space-y-6">
              {/* 4 Polished KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-emerald-200">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Paid Revenue</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <DollarSign className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                    {formatCents(data.summary.paidRevenueCents)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {paidCount} paid {paidCount === 1 ? "invoice" : "invoices"}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-sky-200">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Pending Invoices</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                      <Clock className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                    {formatCents(data.summary.pendingRevenueCents)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {pendingCount} awaiting payment
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Total Expenses</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Wallet className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                    {formatCents(data.summary.totalExpensesCents)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {data.summary.expenseCount} recorded{" "}
                    {data.summary.expenseCount === 1 ? "expense" : "expenses"}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-[#0B192C] to-[#112A45] p-5 text-white shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-300">Net Profit</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                      <TrendingUp className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-emerald-400">
                    {formatCents(data.summary.netProfitCents)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                      Margin {data.summary.profitMarginPct}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Smooth Gradient Area Chart Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Cash Flow — Income vs. Expenses
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Last 6 months settled revenue compared against business expenses.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                      Expenses
                    </span>
                  </div>
                </div>

                {!hasChartData ? (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      Your cash flow chart will appear here
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-500">
                      Add your first client and mark an invoice as Paid — or log an expense — to
                      see live monthly trends.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button
                        onClick={() => setTab("clients")}
                        className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        + Add First Client
                      </button>
                      <button
                        onClick={() => setTab("expenses")}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        + Log Expense
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5">
                    {hoveredMonthIdx !== null && data.monthlySeries[hoveredMonthIdx] && (
                      <div className="mb-2 flex items-center justify-end gap-4 text-xs">
                        <span className="font-bold text-slate-700">
                          {data.monthlySeries[hoveredMonthIdx].label}:
                        </span>
                        <span className="font-semibold text-emerald-600">
                          Rev {formatCents(data.monthlySeries[hoveredMonthIdx].revenueCents)}
                        </span>
                        <span className="font-semibold text-slate-500">
                          Exp {formatCents(data.monthlySeries[hoveredMonthIdx].expenseCents)}
                        </span>
                      </div>
                    )}
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH + 26}`}
                      className="h-52 w-full overflow-visible"
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    >
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal gridlines */}
                      {[0, 0.33, 0.66, 1].map((t) => {
                        const y = padTop + plotH * t;
                        return (
                          <line
                            key={t}
                            x1={padX}
                            y1={y}
                            x2={chartW - padX}
                            y2={y}
                            stroke="#e2e8f0"
                            strokeDasharray="4 4"
                            strokeWidth="1"
                          />
                        );
                      })}

                      {/* Revenue Area & Curve */}
                      <path d={revAreaPath} fill="url(#revGrad)" />
                      <path
                        d={revLinePath}
                        fill="none"
                        stroke="#059669"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />

                      {/* Expense Curve */}
                      <path
                        d={expLinePath}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                        strokeLinecap="round"
                      />

                      {/* Interactive Points + Labels */}
                      {data.monthlySeries.map((m, idx) => (
                        <g
                          key={m.key}
                          onMouseEnter={() => setHoveredMonthIdx(idx)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={revPoints[idx].x}
                            cy={revPoints[idx].y}
                            r={hoveredMonthIdx === idx ? 5.5 : 4}
                            fill="#059669"
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <circle
                            cx={expPoints[idx].x}
                            cy={expPoints[idx].y}
                            r={hoveredMonthIdx === idx ? 4.5 : 3}
                            fill="#64748b"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            x={revPoints[idx].x}
                            y={chartH + 16}
                            textAnchor="middle"
                            className="fill-slate-500 text-[11px] font-medium"
                          >
                            {m.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                )}
              </div>

              {/* Recent Invoices & Expenses */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Recent Invoices</h3>
                    <button
                      onClick={() => setTab("invoices")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      Manage all
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {data.invoices.length === 0 ? (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                      No invoices yet. Add a client first, then create your first invoice.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {data.invoices.slice(0, 5).map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {inv.invoiceNumber} · {inv.client.name}
                            </p>
                            <p className="text-slate-500">Due {inv.dueDate.slice(0, 10)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {formatCents(inv.totalCents)}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGES[inv.status]}`}
                            >
                              {inv.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Recent Expenses</h3>
                    <button
                      onClick={() => setTab("expenses")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      Manage all
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {data.expenses.length === 0 ? (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                      No expenses recorded yet. Track your software, hardware, or travel costs.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {data.expenses.slice(0, 5).map((exp) => (
                        <div
                          key={exp.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{exp.title}</p>
                            <p className="text-slate-500">
                              {exp.category} · {exp.expenseDate.slice(0, 10)}
                            </p>
                          </div>
                          <span className="font-bold text-slate-900">
                            -{formatCents(exp.amountCents)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CLIENTS TAB */}
          {tab === "clients" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleAddClient}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <h2 className="text-base font-bold text-slate-900">Add New Client</h2>
                <div className="mt-4 space-y-3">
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Client Name (e.g. Sarah Chen)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <input
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    placeholder="Company (e.g. Northstar Labs)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <input
                    required
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Email (e.g. sarah@northstar.io)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <input
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <input
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    placeholder="Billing Address (optional)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    Save Client
                  </button>
                </div>
              </form>

              <div className="space-y-3 lg:col-span-2">
                {data.clients.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No clients yet. Add your first client on the left to start invoicing.
                  </div>
                ) : (
                  data.clients.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {c.name}{" "}
                          {c.company && (
                            <span className="font-normal text-slate-500">· {c.company}</span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">{c.email}</p>
                        {(c.phone || c.address) && (
                          <p className="mt-1 text-xs text-slate-500">
                            {[c.phone, c.address].filter(Boolean).join(" • ")}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteClient(c.id)}
                        title="Delete client"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* INVOICES TAB */}
          {tab === "invoices" && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateInvoice}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <h2 className="text-base font-bold text-slate-900">Create Invoice</h2>
                {data.clients.length === 0 ? (
                  <p className="mt-3 text-sm text-amber-700">
                    Please add at least one client in the{" "}
                    <button
                      type="button"
                      onClick={() => setTab("clients")}
                      className="font-semibold underline"
                    >
                      Clients tab
                    </button>{" "}
                    first.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <select
                        required
                        value={invClientId}
                        onChange={(e) => setInvClientId(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      >
                        {data.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.company ? `(${c.company})` : ""}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        value={invNumber}
                        onChange={(e) => setInvNumber(e.target.value)}
                        placeholder="Invoice #"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        required
                        type="date"
                        value={invIssueDate}
                        onChange={(e) => setInvIssueDate(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        required
                        type="date"
                        value={invDueDate}
                        onChange={(e) => setInvDueDate(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={invTaxRate}
                        onChange={(e) => setInvTaxRate(e.target.value)}
                        placeholder="Tax %"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Line Items
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setInvItems([
                              ...invItems,
                              { description: "", quantity: "1", unitPriceDollars: "" },
                            ])
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add line item
                        </button>
                      </div>
                      {invItems.map((item, idx) => (
                        <div key={idx} className="grid gap-2 sm:grid-cols-12">
                          <input
                            required
                            value={item.description}
                            onChange={(e) => {
                              const copy = [...invItems];
                              copy[idx] = { ...copy[idx], description: e.target.value };
                              setInvItems(copy);
                            }}
                            placeholder="Service description"
                            className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-7"
                          />
                          <input
                            required
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => {
                              const copy = [...invItems];
                              copy[idx] = { ...copy[idx], quantity: e.target.value };
                              setInvItems(copy);
                            }}
                            placeholder="Qty"
                            className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                          />
                          <div className="flex gap-1.5 sm:col-span-3">
                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPriceDollars}
                              onChange={(e) => {
                                const copy = [...invItems];
                                copy[idx] = { ...copy[idx], unitPriceDollars: e.target.value };
                                setInvItems(copy);
                              }}
                              placeholder="Unit $ price"
                              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                            />
                            {invItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setInvItems(invItems.filter((_, i) => i !== idx))}
                                className="rounded-xl border border-slate-200 px-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <input
                        value={invNotes}
                        onChange={(e) => setInvNotes(e.target.value)}
                        placeholder="Invoice notes (optional)"
                        className="w-full max-w-md rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <div className="flex items-center gap-4">
                        <div className="text-right text-xs">
                          <p className="text-slate-500">
                            Subtotal: ${previewSubtotal.toFixed(2)} · Tax: ${previewTax.toFixed(2)}
                          </p>
                          <p className="text-base font-extrabold text-slate-900">
                            Total: ${previewTotal.toFixed(2)}
                          </p>
                        </div>
                        <button
                          type="submit"
                          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                          Create Invoice
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </form>

              <div className="space-y-3">
                {data.invoices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No invoices created yet.
                  </div>
                ) : (
                  data.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900">{inv.invoiceNumber}</p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGES[inv.status]}`}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {inv.client.name}
                          {inv.client.company ? ` (${inv.client.company})` : ""} · Issued{" "}
                          {inv.issueDate.slice(0, 10)} · Due {inv.dueDate.slice(0, 10)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-2 text-base font-extrabold text-slate-900">
                          {formatCents(inv.totalCents)}
                        </span>
                        <select
                          value={inv.status}
                          onChange={(e) =>
                            handleStatusChange(inv.id, e.target.value as InvoiceRow["status"])
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          <option value="DRAFT">DRAFT</option>
                          <option value="SENT">SENT</option>
                          <option value="PAID">PAID</option>
                          <option value="OVERDUE">OVERDUE</option>
                        </select>
                        <Link
                          href={`/invoices/${inv.id}/print`}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          PDF / Print
                        </Link>
                        <button
                          onClick={() => handleDeleteInvoice(inv.id)}
                          title="Delete invoice"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* EXPENSES TAB */}
          {tab === "expenses" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={handleAddExpense}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <h2 className="text-base font-bold text-slate-900">Record Expense</h2>
                <div className="mt-4 space-y-3">
                  <input
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Title (e.g. Vercel Pro Hosting)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseRow["category"])}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Amount (USD)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    value={expNotes}
                    onChange={(e) => setExpNotes(e.target.value)}
                    placeholder="Notes (optional)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add Expense
                  </button>
                </div>
              </form>

              <div className="space-y-3 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Recorded Expenses ({data.expenses.length})
                  </h3>
                  <button
                    onClick={exportExpensesCsv}
                    disabled={data.expenses.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                </div>

                {data.expenses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    No expenses logged yet.
                  </div>
                ) : (
                  data.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{exp.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {exp.category} · {exp.expenseDate.slice(0, 10)}
                          {exp.notes ? ` · ${exp.notes}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-slate-900">
                          {formatCents(exp.amountCents)}
                        </span>
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          title="Delete expense"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {tab === "settings" && (
            <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Business Profile</h2>
              <p className="mt-1 text-xs text-slate-500">
                Your studio or company name appears on all printed PDF invoices and the sidebar.
              </p>
              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Your Name</label>
                  <input
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Business / Studio Name
                  </label>
                  <input
                    required
                    value={profileBusiness}
                    onChange={(e) => setProfileBusiness(e.target.value)}
                    placeholder="e.g. Imran Digital Studio"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
