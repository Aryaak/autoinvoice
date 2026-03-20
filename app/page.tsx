"use client";

import dynamic from "next/dynamic";

const InvoiceGenerator = dynamic(() => import("@/components/InvoiceGenerator"), {
  ssr: false,
});

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 py-12 transition-colors duration-500">
      <InvoiceGenerator />
    </div>
  );
}
