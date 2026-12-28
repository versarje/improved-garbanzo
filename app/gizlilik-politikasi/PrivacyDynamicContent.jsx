"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings } from "../../lib/firebase";

export default function PrivacyDynamicContent() {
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

  const customPolicy = settings.footerPrivacyText || settings.pagePrivacy || "";

  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-slate-300 leading-relaxed">
      {customPolicy && (
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
          <h2 className="text-base font-bold text-amber-300">
            {settings.footerPrivacyTitle || "Güncel Bilgilendirme"}
          </h2>
          <p className="whitespace-pre-line">{customPolicy}</p>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">1. Toplanan Bilgiler</h2>
        <p>
          COMMUNIFY, ziyaretçilerden üyelik talep etmez. Yalnızca topluluk
          ekleme formu aracılığıyla kullanıcıların kendi rızasıyla gönderdiği
          topluluk adı, platform, kategori, açıklama ve davet bağlantısı
          bilgileri dizinde yayınlanmak üzere kaydedilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">
          2. Çerezler ve Üçüncü Taraf Reklamlar
        </h2>
        <p>
          Sitemizde kullanıcı deneyimini iyileştirmek ve reklam göstermek
          amacıyla çerezler (cookies) kullanılabilir. Google dahil üçüncü
          taraf reklam sağlayıcıları, kullanıcıların bu siteye veya diğer
          web sitelerine yaptığı önceki ziyaretlere dayalı olarak reklam
          sunmak için çerez kullanabilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">3. Dış Bağlantılar</h2>
        <p>
          Platformumuz WhatsApp, Telegram, Discord gibi üçüncü taraf
          uygulamalara ve web sitelerine yönlendiren bağlantılar içerir. Bu
          harici sitelerin içerik ve gizlilik uygulamalarından COMMUNIFY
          sorumlu değildir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">4. İletişim</h2>
        <p>
          Gizlilik politikamızla ilgili sorularınız veya veri/bağlantı
          kaldırma talepleriniz için{" "}
          <Link href="/iletisim" className="text-amber-300 hover:underline">
            İletişim
          </Link>{" "}
          sayfamızdan bize ulaşabilirsiniz.
        </p>
      </section>
    </div>
  );
}
