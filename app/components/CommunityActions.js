"use client";

import { useState } from "react";
import { reportBrokenLink } from "../../lib/firebase";

export default function CommunityActions({ item }) {
  const [copied, setCopied] = useState(false);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);

  const handleCopy = async () => {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert("Link kopyalanamadı.");
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${item.name} (${item.platform})`,
          text: item.desc,
          url: shareUrl,
        });
        return;
      } catch {
        // Kullanıcı paylaşımı iptal ederse kopyalamaya düşer
      }
    }
    handleCopy();
  };

  const handleReport = async () => {
    if (reported || reporting) return;
    if (
      !confirm(
        `"${item.name}" davet linkinin çalışmadığını bildirmek istiyor musun?`
      )
    ) {
      return;
    }

    setReporting(true);
    const ok = await reportBrokenLink({
      id: Date.now(),
      communityId: item.id,
      name: item.name,
      platform: item.platform,
      slug: item.slug,
      link: item.link,
      pageUrl: window.location.href,
      createdAt: new Date().toISOString(),
    });
    setReporting(false);

    if (ok) {
      setReported(true);
    } else {
      alert("Bildirim gönderilirken bir hata oluştu.");
    }
  };

  return (
    <div className="mt-4 flex flex-wrap gap-2.5">
      <button
        type="button"
        onClick={handleShare}
        className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 text-xs font-semibold hover:bg-white/10 transition"
      >
        {copied ? "✓ Link Kopyalandı!" : "↗ Paylaş / Linki Kopyala"}
      </button>

      <button
        type="button"
        onClick={handleReport}
        disabled={reported || reporting}
        className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition ${
          reported
            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 cursor-default"
            : "bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20"
        }`}
      >
        {reported
          ? "✓ Bildiriminiz Alındı"
          : reporting
          ? "Gönderiliyor..."
          : "⚠ Kırık Link Bildir"}
      </button>
    </div>
  );
}
