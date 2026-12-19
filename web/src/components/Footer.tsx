"use client";

import { useT } from "@/lib/i18n";

export default function Footer() {
  const { t } = useT();
  return (
    <footer className="mx-auto w-full max-w-5xl px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col gap-2 border-t border-line pt-6 text-sm text-mute sm:flex-row sm:justify-between">
        <p>Raat Basera · रैन बसेरा</p>
        <p>
          <a href="https://github.com/aniket091/RaatBasera" target="_blank" rel="noreferrer" className="hover:text-ink">{t("f.source")}</a>
          {" · "}
          {t("f.aws")}
        </p>
      </div>
    </footer>
  );
}
