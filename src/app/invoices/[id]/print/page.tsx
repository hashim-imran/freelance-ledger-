"use client";

import { use, useEffect, useState } from "react";
import { Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { formatCents } from "@/lib/invoice-math";

type PrintPayload = {
  user: { name: string; email: string; businessName: string };
  invoice: {
    id: string;
    invoiceNumber: string;
    status: string;
    issueDate: string;
    dueDate: string;
    taxRatePct: number;
    subtotalCents: number;
    taxCents: number;
    totalCents: number;
    notes: string;
    client: {
      name: string;
      company: string;
      email: string;
      phone: string;
      address: string;
    };
    items: {
      id: string;
      description: string;
      quantity: number;
      unitPriceCents: number;
      lineTotalCents: number;
    }[];
  };
};

export default function PrintableInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [payload, setPayload] = useState<PrintPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/invoices/${id}`, { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.assign("/login");
          return;
        }
        if (!res.ok) throw new Error("Invoice not found");
        setPayload((await res.json()) as PrintPayload);
      })
      .catch(() => setError("Invoice not found."));
  }, [id]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-sm text-rose-600">
        {error}
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-sm text-slate-500">
        Preparing printable invoice...
      </div>
    );
  }

  const { invoice, user } = payload;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="no-print mx-auto mb-5 flex max-w-3xl items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save as PDF
        </button>
      </div>

      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Invoice
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {user.businessName}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {user.name} · {user.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-extrabold text-slate-900">{invoice.invoiceNumber}</p>
            <p className="mt-1 text-xs text-slate-500">
              Issued: {invoice.issueDate.slice(0, 10)}
            </p>
            <p className="text-xs text-slate-500">Due: {invoice.dueDate.slice(0, 10)}</p>
            <span className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
              {invoice.status}
            </span>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Billed To
          </p>
          <p className="mt-1 text-sm font-bold text-slate-900">{invoice.client.name}</p>
          {invoice.client.company && (
            <p className="text-xs text-slate-600">{invoice.client.company}</p>
          )}
          <p className="text-xs text-slate-600">{invoice.client.email}</p>
          {invoice.client.address && (
            <p className="text-xs text-slate-500">{invoice.client.address}</p>
          )}
        </div>

        <table className="mt-8 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5">Description</th>
              <th className="py-2.5 text-right">Qty</th>
              <th className="py-2.5 text-right">Unit Price</th>
              <th className="py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 font-medium text-slate-900">{item.description}</td>
                <td className="py-3 text-right text-slate-600">{item.quantity}</td>
                <td className="py-3 text-right text-slate-600">
                  {formatCents(item.unitPriceCents)}
                </td>
                <td className="py-3 text-right font-semibold text-slate-900">
                  {formatCents(item.lineTotalCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCents(invoice.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax ({invoice.taxRatePct}%)</span>
              <span>{formatCents(invoice.taxCents)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
              <span>Total Due</span>
              <span>{formatCents(invoice.totalCents)}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p className="font-semibold text-slate-700">Notes</p>
            <p className="mt-1">{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
