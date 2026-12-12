"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Download,
  FileText,
  LogOut,
  Plus,
  Printer,
  Receipt,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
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
  category: "SOFTWARE" | "HARDWARE" | "TRAVEL" | "OFFICE" | "MARKETING" | "CONTRACTOR" | "OTHER";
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

type TabKey = "overview" | "clients" | "invoices" | "expenses";

const STATUS_BADGES: Record<InvoiceRow["status"], string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-sky-100 text-sky-700",
  PAID: "bg-emerald-100 text-emerald-700",
  OVERDUE: "bg-rose-100 text-rose-700",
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

export default function DashboardPage() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
      if (json.clients.length > 0 && !invClientId) {
        setInvClientId(json.clients[0].id);
      }
      setInvNumber(`INV-${new Date().getFullYear()}-${String(json.invoices.length + 1).padStart(3, "0")}`);
    } catch {
      notify("err", "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [invClientId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.assign("/login");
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        Loading your workspace...
      </div>
    );
  }

  const maxBar = Math.max(
    100,
    ...data.monthlySeries.flatMap((m) => [m.revenueCents, m.expenseCents]),
  );

  const previewSubtotal = invItems.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPriceDollars) || 0),
    0,
  );
  const previewTax = (previewSubtotal * (Number(invTaxRate) || 0)) / 100;
  const previewTotal = previewSubtotal + previewTax;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{data.user.businessName}</p>
              <p className="text-xs text-slate-500">{data.user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {[
            { key: "overview" as TabKey, label: "Overview", icon: TrendingUp },
            { key: "clients" as TabKey, label: `Clients (${data.clients.length})`, icon: Users },
            { key: "invoices" as TabKey, label: `Invoices (${data.invoices.length})`, icon: FileText },
            { key: "expenses" as TabKey, label: `Expenses (${data.expenses.length})`, icon: Wallet },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === key
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {toast && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Paid Revenue</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-600">
                  {formatCents(data.summary.paidRevenueCents)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Pending Invoices</p>
                <p className="mt-2 text-2xl font-extrabold text-sky-600">
                  {formatCents(data.summary.pendingRevenueCents)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Total Expenses</p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {formatCents(data.summary.totalExpensesCents)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
                <p className="text-xs font-medium text-slate-300">Net Profit</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-400">
                  {formatCents(data.summary.netProfitCents)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Margin: {data.summary.profitMarginPct}%
                </p>
              </div>
            </div>

            {/* Monthly Bar Chart */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Income vs. Expenses (Last 6 Months)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Paid invoices compared against recorded business expenses.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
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

              <div className="mt-6 grid grid-cols-6 gap-3">
                {data.monthlySeries.map((m) => {
                  const revH = Math.max(4, Math.round((m.revenueCents / maxBar) * 140));
                  const expH = Math.max(4, Math.round((m.expenseCents / maxBar) * 140));
                  return (
                    <div key={m.key} className="flex flex-col items-center">
                      <div className="flex h-36 items-end gap-1.5">
                        <div
                          title={`Revenue: ${formatCents(m.revenueCents)}`}
                          style={{ height: `${revH}px` }}
                          className="w-4 rounded-t-md bg-emerald-500 sm:w-6"
                        />
                        <div
                          title={`Expenses: ${formatCents(m.expenseCents)}`}
                          style={{ height: `${expH}px` }}
                          className="w-4 rounded-t-md bg-slate-300 sm:w-6"
                        />
                      </div>
                      <span className="mt-2 text-xs font-medium text-slate-600">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Lists */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Recent Invoices</h3>
                  <button
                    onClick={() => setTab("invoices")}
                    className="text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Manage all →
                  </button>
                </div>
                {data.invoices.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    No invoices yet. Add a client first, then create your first invoice.
                  </p>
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

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Recent Expenses</h3>
                  <button
                    onClick={() => setTab("expenses")}
                    className="text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Manage all →
                  </button>
                </div>
                {data.expenses.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    No expenses recorded yet. Track your software, hardware, or travel costs.
                  </p>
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
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="text-base font-bold text-slate-900">Add New Client</h2>
              <div className="mt-4 space-y-3">
                <input
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Client Name (e.g. Sarah Chen)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  placeholder="Company (e.g. Northstar Labs)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Email (e.g. sarah@northstar.io)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Billing Address (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                    className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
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
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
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

                  {/* Line Items */}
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

            {/* Invoices List */}
            <div className="space-y-3">
              {data.invoices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No invoices created yet.
                </div>
              ) : (
                data.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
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
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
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
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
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
      </main>
    </div>
  );
}
