"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings } from "../../lib/firebase";

export default function AboutDynamicContent() {
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((s) => {
        if (!active || !s) return;
        setSettings((prev) => ({
          ...prev,
          ...DEFAULT_SITE_SETTINGS,
          ...Object.fromEntries(
            Object.entries(s).filter(([, v]) => v !== "" && v != null)
          ),
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const brandName = settings.brandName || "COMMUNIFY";
  const leadText =
    settings.footerAboutText ||
    settings.heroDesc ||
    `${brandName}; WhatsApp, Telegram, Discord, Slack, Reddit, LinkedIn, Twitch, Threads ve Signal dahil birçok farklı platformdaki kaliteli grup, kanal ve toplulukları tek bir merkezde toplayan bağımsız bir keşif platformudur.`;

  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-300 leading-relaxed">
      <p>
        <strong className="text-white">{brandName}</strong> — {leadText}
      </p>
      <p>
        Amacımız; internet kullanıcılarının ilgi alanlarına uygun, aktif ve
        güvenilir topluluklara hızlıca ulaşmasını sağlarken, topluluk
        yöneticilerine de kitlelerini organik olarak büyütme imkânı
        sunmaktır.
      </p>
      <p>
        Dizinimize gönderilen tüm topluluklar yayınlanmadan önce inceleme
        sürecinden geçirilir. Çalışmayan davet bağlantıları kullanıcı
        bildirimleri sayesinde düzenli olarak güncellenir veya kaldırılır.
      </p>
    </div>
  );
}
