"use client";

import { useEffect } from "react";

export type ToastMsg = { text: string; tone?: "ok" | "error" };

export default function Toast({ msg, onDone }: { msg?: ToastMsg; onDone: () => void }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [msg, onDone]);

  if (!msg) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-6 z-[1000] flex justify-center px-4">
      <div className={`rounded-xl px-4 py-3 text-sm font-medium shadow-2xl ${msg.tone === "error" ? "bg-red-500 text-white" : "bg-warm text-night"}`}>
        {msg.text}
      </div>
    </div>
  );
}
