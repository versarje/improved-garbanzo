"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FIREBASE_CONFIG,
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettings,
} from "../../lib/firebase";

const DB_URL = FIREBASE_CONFIG.databaseURL.replace(/\/+$/, "");

export default function ContactPage() {
  const [settings, setSettings] = useState({
    ...DEFAULT_SITE_SETTINGS,
    contactEmail: "iletisim@communify.tr",
    pageContact: "",
  });
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "Genel Başvuru / İletişim",
    message: "",
  });
  const [sending, setSending] = useState(false);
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

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setStatus("Lütfen ad, e-posta ve mesaj alanlarını doldurun.");
      return;
    }
    setSending(true);
    setStatus("");
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        subject: form.subject.trim() || "İletişim",
        message: form.message.trim(),
        toEmail: contactEmail,
        date: new Date().toLocaleDateString("tr-TR"),
        time: new Date().toLocaleTimeString("tr-TR"),
        isoTime: new Date().toISOString(),
      };
      const res = await fetch(`${DB_URL}/messages.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setStatus("Mesaj gönderilemedi. Lütfen daha sonra tekrar deneyin.");
      } else {
        setForm({
          name: "",
          email: "",
          subject: "Genel Başvuru / İletişim",
          message: "",
        });
        setStatus("✓ Mesajınız alındı. En kısa sürede dönüş yapılacaktır.");
      }
    } catch {
      setStatus("Bağlantı hatası oluştu.");
    }
    setSending(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#07090F] text-white p-4 sm:p-6 pb-20">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Link href="/" className="text-xs text-amber-300 hover:underline">
            ← Ana Sayfaya Dön
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            İletişim &amp; Başvuru
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {settings.pageContact ||
              "Topluluk başvuruları, vitrin talepleri ve destek için aşağıdaki e-posta adresini veya formu kullanabilirsin."}
          </p>
        </div>

        {/* Dinamik İletişim E-posta Kartı */}
        <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-amber-400/30 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
              Resmi Başvuru &amp; İletişim E-postası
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
              href={`mailto:${contactEmail}`}
              className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
            >
              Mail Gönder
            </a>
          </div>
        </div>

        {/* İletişim / Başvuru Formu */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
        >
          <h2 className="text-lg font-bold">Mesaj veya Başvuru Gönder</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Ad Soyad *
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Adınız"
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                E-posta Adresiniz *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ornek@mail.com"
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Konu
            </label>
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            >
              <option value="Genel Başvuru / İletişim">
                Genel Başvuru / İletişim
              </option>
              <option value="Vitrin / Sponsorluk Başvurusu">
                Vitrin / Sponsorluk Başvurusu
              </option>
              <option value="Sahiplik / Doğrulama Talebi">
                Sahiplik / Doğrulama Talebi
              </option>
              <option value="Hata / Şikayet Bildirimi">
                Hata / Şikayet Bildirimi
              </option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Mesajınız *
            </label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Başvuru veya mesaj detayını yazın..."
              required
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
          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm disabled:opacity-60"
          >
            {sending ? "Gönderiliyor..." : "Gönder"}
          </button>
        </form>
      </div>
    </div>
  );
}
