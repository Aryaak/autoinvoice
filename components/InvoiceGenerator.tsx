"use client";

import React, { useState } from "react";
import { Plus, Trash2, Download, FileText, User, Building2, CreditCard, ClipboardList, Calendar } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  price: number;
}

interface InvoiceData {
  invoiceNumber: string;
  date: string;
  paymentTo: { name: string; address: string; phone: string; email: string };
  billTo:    { name: string; address: string; phone: string; email: string };
  items: InvoiceItem[];
  bankInfo:  { bankName: string; accountName: string; accountNumber: string };
  terms: string;
  notes: string;
}

const DEFAULT_INVOICE: InvoiceData = {
  invoiceNumber: "",
  date: "",
  paymentTo: {
    name: "PT. Teknologi Maju Jaya",
    address: "Jl. Sudirman No. 123, Jakarta Selatan, 12190",
    phone: "0812-3456-7890",
    email: "info@tmjaya.co.id",
  },
  billTo: {
    name: "Bapak Budi Santoso",
    address: "Jl. Gatot Subroto No. 45, Jakarta Pusat, 10210",
    phone: "0856-9876-5432",
    email: "budi@example.com",
  },
  items: [
    { id: crypto.randomUUID(), description: "DP Website Company Profile", quantity: 1, price: 5000000 },
  ],
  bankInfo: {
    bankName: "Bank Central Asia (BCA)",
    accountName: "PT. Teknologi Maju Jaya",
    accountNumber: "8820123456",
  },
  terms: "1. Pembayaran dilakukan maksimal 7 hari setelah invoice diterima.\n2. Pembayaran melalui transfer bank yang tertera di atas.\n3. Harap kirimkan bukti transfer setelah pembayaran.",
  notes: "Terima kasih telah mempercayakan kebutuhan digital Anda kepada kami.",
};

export default function InvoiceGenerator() {
  const [invoice, setInvoice] = React.useState<InvoiceData>(DEFAULT_INVOICE);

  React.useEffect(() => {
    setInvoice(prev => ({
      ...prev,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
      date: new Date().toISOString().split("T")[0],
    }));
  }, []);

  const fmt = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

  const fmtDate = (s: string) => {
    if (!s) return "";
    return new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  };

  const setField = (section: keyof InvoiceData, field: string, val: string) =>
    setInvoice(prev => ({
      ...prev,
      [section]: typeof prev[section] === "object" && !Array.isArray(prev[section])
        ? { ...(prev[section] as object), [field]: val }
        : val,
    }));

  const setItem = (id: string, field: keyof InvoiceItem, val: string | number) =>
    setInvoice(prev => ({ ...prev, items: prev.items.map(it => it.id === id ? { ...it, [field]: val } : it) }));

  const addItem = () =>
    setInvoice(prev => ({ ...prev, items: [...prev.items, { id: crypto.randomUUID(), description: "", quantity: 1, price: 0 }] }));

  const removeItem = (id: string) => {
    if (invoice.items.length === 1) return;
    setInvoice(prev => ({ ...prev, items: prev.items.filter(it => it.id !== id) }));
  };

  const sub = (it: InvoiceItem) => it.quantity * it.price;
  const total = () => invoice.items.reduce((s, it) => s + sub(it), 0);

  const generatePDF = () => {
    const pwd = prompt("Masukkan password untuk generate PDF:");
    if (pwd === null) return;
    if (pwd !== "PTI123") { alert("Password salah!"); return; }

    const doc = new jsPDF({ unit: "mm", format: "a4" });

    const PW = 210;
    const ML = 20, MR = 20;
    const CW = PW - ML - MR;

    type RGB = [number, number, number];
    const C: Record<string, RGB> = {
      ink:    [30, 41, 59],   // slate-800
      mid:    [100, 116, 139], // slate-500
      muted:  [148, 163, 184], // slate-400
      accent: [79, 70, 229],   // indigo-600
      border: [226, 232, 240], // slate-200
      white:  [255, 255, 255],
    };

    const sf = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
    const sd = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
    const st = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
    const B  = (sz: number) => { doc.setFont("helvetica", "bold");   doc.setFontSize(sz); };
    const N  = (sz: number) => { doc.setFont("helvetica", "normal"); doc.setFontSize(sz); };

    let curY = 25;

    // ── HEADER ───────────────────────────────────────────────────────────────
    // Company Info (Left)
    B(16); st(C.ink);
    doc.text(invoice.paymentTo.name, ML, curY);
    
    // "INVOICE" (Right)
    B(24); st(C.accent);
    // Letter spacing simulation (jspdf doesn't support it directly well)
    doc.text("INVOICE", PW - MR, curY, { align: "right" });

    curY += 10;
    N(10); st(C.mid);
    doc.text(invoice.paymentTo.email, ML, curY);
    
    // Invoice details below "INVOICE"
    N(9); st(C.muted);
    doc.text("Nomor:", PW - MR - 45, curY, { align: "right" });
    st(C.ink); B(9);
    doc.text(invoice.invoiceNumber, PW - MR, curY, { align: "right" });

    curY += 5;
    N(9); st(C.muted);
    doc.text("Tanggal:", PW - MR - 45, curY, { align: "right" });
    st(C.ink); B(9);
    doc.text(fmtDate(invoice.date), PW - MR, curY, { align: "right" });

    curY += 5;
    N(9); st(C.mid);
    doc.text(invoice.paymentTo.phone, ML, curY - 5);

    curY = 60;

    // ── BILLING SECTION ──────────────────────────────────────────────────────
    const colW = CW / 2 - 5;
    const toX = ML + CW / 2 + 5;

    // From
    st(C.muted); B(7);
    doc.text("DARI", ML, curY);
    sd(C.border); doc.setLineWidth(0.1);
    doc.line(ML, curY + 1.5, ML + colW, curY + 1.5);
    
    curY += 7;
    B(10); st(C.ink);
    const fn = doc.splitTextToSize(invoice.paymentTo.name, colW);
    doc.text(fn, ML, curY);
    
    N(8.5); st(C.mid);
    const fa = doc.splitTextToSize(invoice.paymentTo.address, colW);
    doc.text(fa, ML, curY + fn.length * 4.5 + 1);

    // To
    curY = 60;
    st(C.muted); B(7);
    doc.text("TAGIHAN KEPADA", toX, curY);
    doc.line(toX, curY + 1.5, toX + colW, curY + 1.5);

    curY += 7;
    B(10); st(C.ink);
    const tn = doc.splitTextToSize(invoice.billTo.name, colW);
    doc.text(tn, toX, curY);

    N(8.5); st(C.mid);
    const ta = doc.splitTextToSize(invoice.billTo.address, colW);
    doc.text(ta, toX, curY + tn.length * 4.5 + 1);
    
    const nextY = Math.max(
      67 + fn.length * 4.5 + fa.length * 4 + 10,
      67 + tn.length * 4.5 + ta.length * 4 + 10
    );
    curY = nextY;

    // ── TABLE ───────────────────────────────────────────────────────────────
    autoTable(doc, {
      startY: curY,
      margin: { left: ML, right: MR },
      head: [["#", "DESKRIPSI", "QTY", "HARGA", "SUBTOTAL"]],
      body: invoice.items.map((it, i) => [
        String(i + 1),
        it.description,
        String(it.quantity),
        fmt(it.price),
        fmt(sub(it)),
      ]),
      theme: "plain",
      headStyles: {
        fontSize: 8,
        fontStyle: "bold",
        textColor: C.muted,
        cellPadding: { top: 4, bottom: 4, left: 2, right: 2 },
      },
      bodyStyles: {
        fontSize: 9,
        textColor: C.ink,
        cellPadding: { top: 5, bottom: 5, left: 2, right: 2 },
      },
      didDrawPage: (data) => {
        // Simple line under header
        sd(C.ink); doc.setLineWidth(0.3);
        doc.line(ML, data.settings.startY + 8, PW - MR, data.settings.startY + 8);
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10, textColor: C.muted },
        1: { cellWidth: "auto" },
        2: { halign: "center", cellWidth: 12 },
        3: { halign: "right",  cellWidth: 35 },
        4: { halign: "right",  cellWidth: 35, fontStyle: "bold" },
      },
    });

    let finalY = (doc as any).lastAutoTable.finalY + 10;

    // ── TOTAL ───────────────────────────────────────────────────────────────
    const totalW = 80;
    const totalX = PW - MR - totalW;
    
    st(C.mid); N(10);
    doc.text("Total Tagihan", totalX, finalY);
    st(C.accent); B(16);
    doc.text(fmt(total()), PW - MR, finalY + 1, { align: "right" });

    finalY += 20;

    // ── FOOTER SECTIONS (Bank & Terms) ──────────────────────────────────────
    if (finalY > 230) { doc.addPage(); finalY = 25; }

    const footColW = CW / 2 - 10;
    
    // Payment Info
    st(C.muted); B(7);
    doc.text("INFORMASI PEMBAYARAN", ML, finalY);
    sd(C.border); doc.setLineWidth(0.1);
    doc.line(ML, finalY + 1.5, ML + footColW, finalY + 1.5);

    curY = finalY + 7;
    N(8); st(C.muted);
    doc.text("Bank:", ML, curY);
    st(C.ink); B(8);
    doc.text(invoice.bankInfo.bankName, ML + 25, curY);
    
    curY += 5;
    N(8); st(C.muted);
    doc.text("Atas Nama:", ML, curY);
    st(C.ink); B(8);
    doc.text(invoice.bankInfo.accountName, ML + 25, curY);
    
    curY += 5;
    N(8); st(C.muted);
    doc.text("No. Rekening:", ML, curY);
    st(C.accent); B(9);
    doc.text(invoice.bankInfo.accountNumber, ML + 25, curY);

    // Terms
    st(C.muted); B(7);
    doc.text("SYARAT & KETENTUAN", toX, finalY);
    doc.line(toX, finalY + 1.5, toX + footColW, finalY + 1.5);

    curY = finalY + 7;
    N(8); st(C.mid);
    const terms = doc.splitTextToSize(invoice.terms, footColW);
    doc.text(terms, toX, curY);

    // Notes
    if (invoice.notes) {
      curY = Math.max(curY + terms.length * 4 + 10, finalY + 30);
      if (curY > 270) { doc.addPage(); curY = 25; }
      N(8.5); st(C.mid);
      const notes = doc.splitTextToSize(invoice.notes, CW);
      doc.text(notes, ML, curY);
    }

    // ── FINAL FOOTER ─────────────────────────────────────────────────────────
    N(7); st(C.muted);
    doc.text("Dibuat secara digital dan sah tanpa tanda tangan.", ML, 285);
    doc.text("Terima kasih atas kerja samanya.", PW - MR, 285, { align: "right" });
    
    sd(C.border); doc.setLineWidth(0.1);
    doc.line(ML, 281, PW - MR, 281);

    doc.save(`${invoice.invoiceNumber}.pdf`);
  };


  // ── UI STYLES ──────────────────────────────────────────────────────────────
  const inp = "w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition";
  const lbl = "block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1";

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      {/* Topbar */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-800">Invoice Generator</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-7 space-y-5">

        {/* Invoice detail + bank */}
        <div className="grid md:grid-cols-5 gap-5">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" /> Detail Invoice
            </h3>
            <div>
              <label className={lbl}>Nomor Invoice</label>
              <input className={inp} value={invoice.invoiceNumber}
                onChange={e => setInvoice(p => ({ ...p, invoiceNumber: e.target.value }))} />
            </div>
            <div>
              <label className={lbl}>Tanggal</label>
              <input type="date" className={inp} value={invoice.date}
                onChange={e => setInvoice(p => ({ ...p, date: e.target.value }))} />
            </div>
          </div>

          <div className="md:col-span-3 bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-indigo-500" /> Rekening Pembayaran
            </h3>
            <div>
              <label className={lbl}>Nama Bank</label>
              <input className={inp} placeholder="Bank Central Asia (BCA)"
                value={invoice.bankInfo.bankName}
                onChange={e => setField("bankInfo", "bankName", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Atas Nama</label>
                <input className={inp} placeholder="Nama pemilik rekening"
                  value={invoice.bankInfo.accountName}
                  onChange={e => setField("bankInfo", "accountName", e.target.value)} />
              </div>
              <div>
                <label className={lbl}>No. Rekening</label>
                <input className={inp} placeholder="0000000000"
                  value={invoice.bankInfo.accountNumber}
                  onChange={e => setField("bankInfo", "accountNumber", e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* Pengirim + Penerima */}
        <div className="grid md:grid-cols-2 gap-5">
          {([
            { key: "paymentTo" as const, title: "Payment To (Pengirim)", Icon: Building2 },
            { key: "billTo"    as const, title: "Bill To (Penerima)",    Icon: User      },
          ] as const).map(({ key, title, Icon }) => (
            <div key={key} className="bg-white rounded-2xl border border-slate-100 p-5 space-y-3">
              <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Icon className="w-3.5 h-3.5 text-indigo-500" /> {title}
              </h3>
              <div><label className={lbl}>Nama</label>
                <input className={inp} placeholder="Nama lengkap / perusahaan"
                  value={(invoice[key] as any).name} onChange={e => setField(key, "name", e.target.value)} /></div>
              <div><label className={lbl}>Alamat</label>
                <textarea rows={2} className={inp + " resize-none"} placeholder="Alamat lengkap"
                  value={(invoice[key] as any).address} onChange={e => setField(key, "address", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>No. HP</label>
                  <input className={inp} placeholder="08xx-xxxx-xxxx"
                    value={(invoice[key] as any).phone} onChange={e => setField(key, "phone", e.target.value)} /></div>
                <div><label className={lbl}>Email</label>
                  <input className={inp} placeholder="email@domain.com"
                    value={(invoice[key] as any).email} onChange={e => setField(key, "email", e.target.value)} /></div>
              </div>
            </div>
          ))}
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Item Layanan</h3>
            <button onClick={addItem}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-semibold rounded-lg border border-indigo-100 transition">
              <Plus className="w-3.5 h-3.5" /> Tambah Item
            </button>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="py-2 px-2 text-[11px] font-semibold text-slate-300 uppercase tracking-wider text-left w-8">No</th>
                <th className="py-2 px-2 text-[11px] font-semibold text-slate-300 uppercase tracking-wider text-left">Deskripsi</th>
                <th className="py-2 px-2 text-[11px] font-semibold text-slate-300 uppercase tracking-wider text-center w-16">Qty</th>
                <th className="py-2 px-2 text-[11px] font-semibold text-slate-300 uppercase tracking-wider text-left w-36">Harga</th>
                <th className="py-2 px-2 text-[11px] font-semibold text-slate-300 uppercase tracking-wider text-right w-36">Subtotal</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {invoice.items.map((it, idx) => (
                <tr key={it.id} className="group">
                  <td className="py-3 px-2 text-xs text-slate-300 font-bold">{String(idx+1).padStart(2,"0")}</td>
                  <td className="py-3 px-2">
                    <input className="w-full text-sm text-slate-700 bg-transparent outline-none placeholder:text-slate-200"
                      placeholder="Deskripsi layanan…" value={it.description}
                      onChange={e => setItem(it.id, "description", e.target.value)} />
                  </td>
                  <td className="py-3 px-2">
                    <input type="number" className="w-12 text-center text-sm text-slate-700 bg-transparent outline-none"
                      value={it.quantity} onChange={e => setItem(it.id, "quantity", +e.target.value)} />
                  </td>
                  <td className="py-3 px-2">
                    <input type="number" className="w-full text-sm text-slate-700 bg-transparent outline-none"
                      value={it.price} onChange={e => setItem(it.id, "price", +e.target.value)} />
                  </td>
                  <td className="py-3 px-2 text-right text-sm font-bold text-slate-800">{fmt(sub(it))}</td>
                  <td className="py-3 px-2 text-center">
                    <button onClick={() => removeItem(it.id)}
                      className="text-slate-200 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-100">
                <td colSpan={4} className="py-4 px-2 text-right text-[11px] font-bold text-slate-300 uppercase tracking-wider">Total Keseluruhan</td>
                <td className="py-4 px-2 text-right text-lg font-bold text-indigo-600">{fmt(total())}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Terms + Notes */}
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <ClipboardList className="w-3.5 h-3.5 text-indigo-500" /> Syarat & Ketentuan
            </h3>
            <textarea rows={5} className={inp + " resize-none"} placeholder="Tulis syarat & ketentuan…"
              value={invoice.terms} onChange={e => setInvoice(p => ({ ...p, terms: e.target.value }))} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <FileText className="w-3.5 h-3.5 text-indigo-500" /> Catatan
            </h3>
            <textarea rows={5} className={inp + " resize-none"} placeholder="Catatan atau ucapan terima kasih…"
              value={invoice.notes} onChange={e => setInvoice(p => ({ ...p, notes: e.target.value }))} />
          </div>
        </div>

        {/* CTA */}
        <div className="flex justify-center py-6">
          <button onClick={generatePDF}
            className="flex items-center gap-2.5 px-10 py-3.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-base rounded-xl shadow-lg shadow-indigo-200 transition-all">
            <Download className="w-5 h-5" /> Generate Invoice PDF
          </button>
        </div>
      </div>
    </div>
  );
}