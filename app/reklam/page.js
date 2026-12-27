"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FIREBASE_CONFIG,
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettings,
} from "../../lib/firebase";

const DB_URL = FIREBASE_CONFIG.databaseURL.replace(/\/+$/, "");

const PACKAGES = [
  {
    id: "vitrin",
    name: "Altın (Vitrin)",
    price: 500,
    badge: "★ Vitrin",
    desc: "Üst vitrin alanında öne çıkma, altın çerçeve ve 14 gün görünürlük.",
    accent: "#fbbf24",
    borderIdle: "rgba(251, 191, 36, 0.55)",
    glowIdle: "0 0 14px rgba(251, 191, 36, 0.22)",
    glowActive:
      "0 0 28px rgba(251, 191, 36, 0.65), inset 0 0 14px rgba(251, 191, 36, 0.14)",
    badgeBg: "rgba(251, 191, 36, 0.18)",
  },
  {
    id: "kurucu",
    name: "Zümrüt (Kurucu)",
    price: 900,
    badge: "◆ Kurucu",
    desc: "Zümrüt çerçeve, öncelikli sıralama ve 30 gün vitrin desteği.",
    accent: "#34d399",
    borderIdle: "rgba(52, 211, 153, 0.55)",
    glowIdle: "0 0 14px rgba(52, 211, 153, 0.22)",
    glowActive:
      "0 0 28px rgba(52, 211, 153, 0.65), inset 0 0 14px rgba(52, 211, 153, 0.14)",
    badgeBg: "rgba(52, 211, 153, 0.18)",
  },
  {
    id: "sponsor",
    name: "Mor (Sponsor)",
    price: 1500,
    badge: "Sponsor",
    desc: "Maksimum görünürlük, özel çerçeve ve kampanya duyurusu.",
    accent: "#c084fc",
    borderIdle: "rgba(192, 132, 252, 0.6)",
    glowIdle: "0 0 16px rgba(192, 132, 252, 0.26)",
    glowActive:
      "0 0 32px rgba(192, 132, 252, 0.72), inset 0 0 16px rgba(192, 132, 252, 0.16)",
    badgeBg: "rgba(192, 132, 252, 0.18)",
  },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdsPage() {
  const [settings, setSettings] = useState({
    ...DEFAULT_SITE_SETTINGS,
    contactEmail: "iletisim@communify.tr",
    pageAdsInfo: "",
  });

  const [form, setForm] = useState({
    communityName: "",
    communityLink: "",
    ownerEmail: "",
    phone: "",
    tier: "vitrin",
    startDate: todayStr(),
    endDate: "",
    couponCode: "",
    note: "",
  });

  const [discountPct, setDiscountPct] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((s) => {
        if (!active || !s) return;
        setSettings((prev) => ({
          ...prev,
          ...DEFAULT_SITE_SETTINGS,
          ...s,
          contactEmail:
            s.contactEmail || prev.contactEmail || "iletisim@communify.tr",
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const contactEmail = settings.contactEmail || "iletisim@communify.tr";
  const selectedPkg =
    PACKAGES.find((p) => p.id === form.tier) || PACKAGES[0];
  const finalAmount = Math.max(
    0,
    Math.round(selectedPkg.price * (1 - discountPct / 100))
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleApplyCoupon = async () => {
    const code = form.couponCode.trim().toUpperCase();
    setCouponMsg("");
    if (!code) {
      setDiscountPct(0);
      return;
    }
    try {
      const res = await fetch(`${DB_URL}/coupons.json`, { cache: "no-store" });
      if (!res.ok) {
        setCouponMsg("Kupon doğrulanamadı.");
        return;
      }
      const data = await res.json();
      const list = data ? Object.values(data) : [];
      const found = list.find(
        (c) => String(c?.code || "").toUpperCase() === code
      );
      if (!found) {
        setDiscountPct(0);
        setCouponMsg("Geçersiz kupon kodu.");
        return;
      }
      if (found.expiresAt && found.expiresAt < todayStr()) {
        setDiscountPct(0);
        setCouponMsg("Bu kuponun süresi dolmuş.");
        return;
      }
      if (found.limit && Number(found.used || 0) >= Number(found.limit)) {
        setDiscountPct(0);
        setCouponMsg("Kupon kullanım limiti dolmuş.");
        return;
      }
      const pct = Number(found.discount) || 0;
      setDiscountPct(pct);
      setCouponMsg(`✓ %${pct} indirim uygulandı.`);
    } catch {
      setCouponMsg("Bağlantı hatası.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.communityName.trim() || !form.communityLink.trim()) {
      setStatus("Lütfen topluluk adı ve grup linkini girin.");
      return;
    }
    setSubmitting(true);
    setStatus("");

    const normalizedLink = form.communityLink.trim().startsWith("http")
      ? form.communityLink.trim()
      : `https://${form.communityLink.trim()}`;

    try {
      const payload = {
        communityName: form.communityName.trim(),
        communityLink: normalizedLink,
        ownerEmail: form.ownerEmail.trim().toLowerCase(),
        phone: form.phone.trim(),
        tier: form.tier,
        amount: finalAmount,
        baseAmount: selectedPkg.price,
        discountPct,
        couponCode: discountPct > 0 ? form.couponCode.trim().toUpperCase() : "",
        startDate: form.startDate || todayStr(),
        endDate: form.endDate || "",
        note: form.note.trim(),
        contactEmail,
        status: "Bekliyor",
        createdAt: new Date().toISOString(),
      };

      const res = await fetch(`${DB_URL}/orders.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        setStatus("Başvuru kaydedilemedi. Lütfen tekrar deneyin.");
      } else {
        setStatus(
          `✓ Başvurunuz alındı (${finalAmount} ₺). İsterseniz ${contactEmail} adresine de özet mail gönderebilirsiniz.`
        );
        setForm({
          communityName: "",
          communityLink: "",
          ownerEmail: "",
          phone: "",
          tier: form.tier,
          startDate: todayStr(),
          endDate: "",
          couponCode: "",
          note: "",
        });
        setDiscountPct(0);
        setCouponMsg("");
      }
    } catch {
      setStatus("Bağlantı hatası oluştu.");
    }
    setSubmitting(false);
  };

  const mailtoHref = `mailto:${contactEmail}?subject=${encodeURIComponent(
    `Vitrin / Reklam Başvurusu: ${form.communityName || "Topluluk"}`
  )}&body=${encodeURIComponent(
    `Topluluk: ${form.communityName || "-"}\nLink: ${
      form.communityLink || "-"
    }\nPaket: ${selectedPkg.name} (${finalAmount} TL)\nTarih: ${
      form.startDate || "-"
    } - ${form.endDate || "-"}\nNot: ${form.note || "-"}`
  )}`;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#07090F] text-white p-4 sm:p-6 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <Link href="/" className="text-xs text-amber-300 hover:underline">
            ← Ana Sayfaya Dön
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Reklam, Sponsorluk &amp; Vitrin Başvurusu
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {settings.pageAdsInfo ||
              "Topluluğunuzu ana sayfada vitrine çıkarın, çerçeve avantajlarından yararlanın veya doğrudan iletişim maili üzerinden teklif alın."}
          </p>
        </div>

        {/* Dinamik Başvuru / İletişim Maili */}
        <div
          style={{ border: "1px solid rgba(251, 191, 36, 0.35)" }}
          className="rounded-3xl p-5 bg-[#0B0F1A] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
              Reklam &amp; Başvuru İletişim E-postası
            </div>
            <a
              href={`mailto:${contactEmail}`}
              className="text-base sm:text-lg font-bold text-white hover:text-amber-300 break-all"
            >
              {contactEmail}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold"
            >
              {copied ? "✓ Kopyalandı" : "Kopyala"}
            </button>
            <a
              href={mailtoHref}
              className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
            >
              Mail ile Başvur
            </a>
          </div>
        </div>

        {/* Paket Seçimi (Kendi Renginde Çerçeveli ve Parlamalı) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 overflow-visible">
          {PACKAGES.map((pkg) => {
            const active = form.tier === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setForm({ ...form, tier: pkg.id })}
                style={{
                  backgroundColor: "#0B0F1A",
                  border: active
                    ? `2px solid ${pkg.accent}`
                    : `1px solid ${pkg.borderIdle}`,
                  boxShadow: active ? pkg.glowActive : pkg.glowIdle,
                }}
                className="text-left rounded-3xl p-5 transition space-y-2 overflow-visible"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-white">
                    {pkg.name}
                  </span>
                  <span
                    style={{
                      color: pkg.accent,
                      backgroundColor: pkg.badgeBg,
                      borderColor: pkg.borderIdle,
                    }}
                    className="text-[10px] px-2 py-0.5 rounded-full border font-bold whitespace-nowrap"
                  >
                    {pkg.badge}
                  </span>
                </div>
                <div style={{ color: pkg.accent }} className="text-2xl font-black">
                  {pkg.price} ₺
                </div>
                <p className="text-xs text-slate-400">{pkg.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Başvuru Formu (Sade Çerçeve, Kart Parlaması Karışmaz) */}
        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: "#0B0F1A",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            boxShadow: "none",
          }}
          className="rounded-3xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Vitrin Başvuru Formu</h2>
            <div className="text-xs font-bold text-emerald-300">
              Seçili Tutar: {finalAmount} ₺
              {discountPct > 0 && (
                <span className="text-slate-400 line-through ml-1.5">
                  {selectedPkg.price} ₺
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Topluluk Adı *
              </label>
              <input
                value={form.communityName}
                onChange={(e) =>
                  setForm({ ...form, communityName: e.target.value })
                }
                placeholder="Ör. Teknoloji Türkiye"
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Vitrine Çıkan Grup Linki *
              </label>
              <input
                value={form.communityLink}
                onChange={(e) =>
                  setForm({ ...form, communityLink: e.target.value })
                }
                placeholder="https://t.me/... veya davet linki"
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                İletişim E-postası
              </label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) =>
                  setForm({ ...form, ownerEmail: e.target.value })
                }
                placeholder="ornek@mail.com"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                WhatsApp Telefon
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="905xxxxxxxxx"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Başlangıç Tarihi
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Bitiş Tarihi
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={form.couponCode}
              onChange={(e) => setForm({ ...form, couponCode: e.target.value })}
              placeholder="İndirim kuponu (opsiyonel)"
              className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold"
            >
              Kuponu Uygula
            </button>
          </div>
          {couponMsg && (
            <div className="text-xs text-amber-300 font-semibold">
              {couponMsg}
            </div>
          )}

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Ek Not
            </label>
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Hedef kitle, yayın saati veya özel talepler..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
          </div>

          {status && (
            <div
              className={`p-3 rounded-xl text-xs font-bold border ${
                status.startsWith("✓")
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200"
                  : "bg-rose-500/15 border-rose-400/40 text-rose-200"
              }`}
            >
              {status}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm disabled:opacity-60"
            >
              {submitting ? "Gönderiliyor..." : "Başvuruyu Gönder"}
            </button>
            <a
              href={mailtoHref}
              className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-center font-bold text-sm"
            >
              {contactEmail} ile Aç
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
