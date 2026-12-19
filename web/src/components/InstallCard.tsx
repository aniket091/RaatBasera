"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const standalone = () =>
  matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

export default function InstallCard() {
  const { t } = useT();
  const [prompt, setPrompt] = useState<InstallPrompt>();
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (standalone() || localStorage.getItem("rb:install") === "no") return;
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      setIos(true);
      setShow(true);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
      setShow(true);
    };
    const onInstalled = () => setShow(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!show) return null;

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === "accepted") setShow(false);
    setPrompt(undefined);
  };

  const later = () => {
    localStorage.setItem("rb:install", "no");
    setShow(false);
  };

  return (
    <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <img src="/icon-192.png" alt="" className="size-12 shrink-0 rounded-lg" />
        <div>
          <h2 className="font-semibold">{t("app.title")}</h2>
          <p className="text-sm text-mute">{ios ? t("app.ios") : t("app.body")}</p>
        </div>
      </div>
      <div className="flex gap-2">
        {prompt && (
          <button onClick={install} className="btn-ember flex-1 py-2 text-sm sm:flex-none">
            {t("app.install")}
          </button>
        )}
        <button onClick={later} className="btn-ghost flex-1 py-2 text-sm sm:flex-none">
          {t("app.later")}
        </button>
      </div>
    </section>
  );
}
