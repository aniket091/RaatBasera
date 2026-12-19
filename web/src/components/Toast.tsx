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
    <div role="status" className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[1000] flex justify-center px-4">
      <div className={`rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${msg.tone === "error" ? "bg-red-500 text-white" : "bg-warm text-night"}`}>
        {msg.text}
      </div>
    </div>
  );
}
