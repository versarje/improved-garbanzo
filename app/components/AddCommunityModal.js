"use client";

import { useState } from "react";
import { PLATFORMS } from "../../data/communities";

const COLOR_MAP = {
  WhatsApp: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  Telegram: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  Discord: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
  Slack: "text-rose-400 bg-rose-500/10 border-rose-500/30",
  Reddit: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  LinkedIn: "text-blue-400 bg-blue-500/10 border-blue-500/30",
  Facebook: "text-blue-400 bg-blue-500/10 border-blue-500/30",
  Twitch: "text-purple-400 bg-purple-500/10 border-purple-500/30",
  Threads: "text-slate-300 bg-slate-500/10 border-slate-500/30",
  Signal: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
};

function makeSlug(text) {
  return text
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function AddCommunityModal({ isOpen, onClose, onAdd }) {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("Telegram");
  const [category, setCategory] = useState("Teknoloji");
  const [members, setMembers] = useState("");
  const [tags, setTags] = useState("");
  const [link, setLink] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !link.trim() || !desc.trim()) {
      setError("Lütfen topluluk adı, davet linki ve açıklama alanlarını doldurun.");
      return;
    }

    const cleanTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .slice(0, 3);

    const newItem = {
      id: Date.now(),
      slug: makeSlug(name),
      name: name.trim(),
      platform,
      category,
      members: members.trim() || "Yeni Topluluk",
      seoScore: 90,
      verified: false,
      approved: false,
      featured: false,
      tags: cleanTags.length ? cleanTags : [`#${category}`],
      desc: desc.trim(),
      color: COLOR_MAP[platform] || "text-amber-300 bg-amber-500/10 border-amber-500/30",
      link: link.trim().startsWith("http") ? link.trim() : `https://${link.trim()}`,
    };

    onAdd(newItem);
    alert("Topluluğunuz alındı! Yönetici onayından sonra yayına alınacaktır.");
    setName("");
    setMembers("");
    setTags("");
    setLink("");
    setDesc("");
    setError("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="glass-card w-full max-w-lg rounded-3xl p-6 max-h-[90vh] overflow-y-auto border border-white/15">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">Topluluk / Kanal Ekle</h2>
            <p className="text-xs text-slate-400">
              Grubunuz yönetici onayının ardından dizinde yayınlanacaktır.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Topluluk Adı *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Yapay Zeka & Otomasyon TR"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Platform *</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-white focus:outline-none focus:border-amber-400"
              >
                {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Kategori *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-white focus:outline-none focus:border-amber-400"
              >
                <option>Teknoloji</option>
                <option>Yazılım</option>
                <option>Finans</option>
                <option>Girişimcilik</option>
                <option>Pazarlama</option>
                <option>Kariyer</option>
                <option>Medya</option>
                <option>Güvenlik</option>
                <option>Eğitim</option>
                <option>Oyun</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Davet Linki *</label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://t.me/... veya https://discord.gg/..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Üye Sayısı</label>
              <input
                type="text"
                value={members}
                onChange={(e) => setMembers(e.target.value)}
                placeholder="Örn: 1.2K Üye"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Etiketler (virgülle)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="AI, Kripto, Haber"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Açıklama *</label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Topluluğunuz ne hakkında? Kimler katılmalı?"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold hover:opacity-90"
            >
              Onaya Gönder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
