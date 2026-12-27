"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PLATFORMS } from "../data/communities";
import {
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  fetchSiteSettings,
  addFirebaseCommunity,
} from "../lib/firebase";
import AdBanner from "./components/AdBanner";

function normalizeLink(url = "") {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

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

export default function HomePage() {
  const [communities, setCommunities] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [selectedPlatform, setSelectedPlatform] = useState("Hepsi");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCommunity, setNewCommunity] = useState({
    name: "",
    platform: "Telegram",
    category: "Teknoloji",
    members: "",
    tags: "",
    link: "",
    desc: "",
  });

  useEffect(() => {
    async function loadData() {
      const [fbItems, siteData] = await Promise.all([
        fetchFirebaseCommunities(),
        fetchSiteSettings(),
      ]);
      setCommunities(fbItems);
      setSettings(siteData);
      setLoading(false);
    }
    loadData();
  }, []);

  const filteredCommunities = communities
    .filter((item) => {
      if (item.approved === false) return false;
      if (onlyVerified && !item.verified) return false;
      if (onlyFeatured && !item.featured) return false;
      if (selectedPlatform !== "Hepsi" && item.platform !== selectedPlatform)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.desc?.toLowerCase().includes(q) ||
          (item.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "featured") {
        if (Boolean(a.featured) !== Boolean(b.featured))
          return a.featured ? -1 : 1;
        return (b.id || 0) - (a.id || 0);
      }
      if (sortBy === "newest") {
        return (b.id || 0) - (a.id || 0);
      }
      if (sortBy === "seo") {
        return (b.seoScore || 0) - (a.seoScore || 0);
      }
      if (sortBy === "az") {
        return (a.name || "").localeCompare(b.name || "", "tr");
      }
      return 0;
    });

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newCommunity.name.trim() || !newCommunity.link.trim()) {
      alert("Lütfen topluluk adı ve davet linkini girin.");
      return;
    }

    const cleanNewLink = normalizeLink(newCommunity.link);
    const cleanNewName = newCommunity.name.trim().toLowerCase();

    const isDuplicate = communities.some((item) => {
      const existingLink = normalizeLink(item.link || "");
      const existingName = (item.name || "").trim().toLowerCase();
      return (
        (cleanNewLink && existingLink === cleanNewLink) ||
        (existingName === cleanNewName &&
          item.platform === newCommunity.platform)
      );
    });

    if (isDuplicate) {
      alert(
        "Bu davet linki veya aynı isimdeki topluluk zaten sistemde kayıtlı (veya onay bekliyor)."
      );
      return;
    }

    const cleanTags = newCommunity.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .slice(0, 4);

    const payload = {
      id: Date.now(),
      slug: makeSlug(newCommunity.name),
      name: newCommunity.name.trim(),
      platform: newCommunity.platform,
      category: newCommunity.category,
      members: newCommunity.members.trim() || "Yeni Topluluk",
      seoScore: 90,
      verified: false,
      featured: false,
      approved: false,
      tags: cleanTags.length ? cleanTags : [`#${newCommunity.category}`],
      desc: newCommunity.desc.trim(),
      color:
        COLOR_MAP[newCommunity.platform] ||
        "text-amber-300 bg-amber-500/10 border-amber-500/30",
      link: newCommunity.link.trim().startsWith("http")
        ? newCommunity.link.trim()
        : `https://${newCommunity.link.trim()}`,
    };

    const ok = await addFirebaseCommunity(payload);
    if (ok) {
      setCommunities((prev) => [payload, ...prev]);
      alert("Topluluğunuz gönderildi! Yönetici onayından sonra yayına alınacaktır.");
      setIsModalOpen(false);
      setNewCommunity({
        name: "",
        platform: "Telegram",
        category: "Teknoloji",
        members: "",
        tags: "",
        link: "",
        desc: "",
      });
    } else {
      alert("Gönderim sırasında bir hata oluştu.");
    }
  };

  return (
    <div className="min-h-screen bg-[#07090F] text-white">
      {/* Duyuru Bandı */}
      {settings.announcementActive && settings.announcementText && (
        <div className="bg-amber-400 text-slate-950 text-xs font-bold py-2 px-4 text-center">
          {settings.announcementLink ? (
            <a
              href={settings.announcementLink}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {settings.announcementText} →
            </a>
          ) : (
            settings.announcementText
          )}
        </div>
      )}

      {/* Üst Menü */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black">
              C
            </div>
            <div>
              <span className="font-bold tracking-wider text-white block leading-none">
                {settings.brandName || "COMMUNIFY"}
              </span>
              <span className="text-[10px] text-slate-400 leading-none">
                {settings.brandSubtitle || "Topluluk Merkezi"}
              </span>
            </div>
          </Link>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs hover:opacity-90 transition shrink-0"
          >
            {settings.addButtonText || "+ Topluluk Ekle"}
          </button>
        </div>
      </header>

      {/* Hero Bölümü */}
      <section className="max-w-5xl mx-auto px-4 pt-12 pb-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-4">
          {settings.badgeText || "★ 10+ Platformda Doğrulanmış Topluluklar"}
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          {settings.heroTitle || "En İyi Topluluk, Grup ve Kanalları Keşfet"}
        </h1>
        <p className="mt-4 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
          {settings.heroDesc ||
            "WhatsApp, Telegram, Discord, Slack, Reddit ve daha fazlasında güncel, aktif ve doğrulanmış topluluklara tek merkezden ulaş."}
        </p>

        {/* Arama */}
        <div className="mt-8 max-w-xl mx-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Grup, kanal, kategori veya #etiket ara..."
            className="w-full rounded-2xl bg-slate-900/90 border border-white/15 px-5 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Platform Sekmeleri */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto flex-nowrap pb-2 justify-start sm:justify-center">
          {PLATFORMS.map((platform) => (
            <button
              key={platform}
              onClick={() => setSelectedPlatform(platform)}
              className={`px-4 py-2 rounded-xl text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                selectedPlatform === platform
                  ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                  : "bg-white/5 text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {platform}
            </button>
          ))}
        </div>
      </section>

      {/* Ana Liste */}
      <main id="kesfet" className="max-w-7xl mx-auto px-4 pb-16">
        <AdBanner
          slot="Üst / Orta Banner"
          active={settings.adMiddleActive}
          imageUrl={settings.adMiddleImage}
          linkUrl={settings.adMiddleLink}
          alt="COMMUNIFY Sponsorlu Banner"
        />

        {/* Gelişmiş Filtre & Sıralama Çubuğu */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 p-3 rounded-2xl bg-white/[0.03] border border-white/10">
          <div className="flex items-center gap-2 overflow-x-auto flex-nowrap">
            <button
              type="button"
              onClick={() => setOnlyVerified(!onlyVerified)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                onlyVerified
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : "bg-white/5 text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              ✓ Doğrulanmış
            </button>
            <button
              type="button"
              onClick={() => setOnlyFeatured(!onlyFeatured)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                onlyFeatured
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                  : "bg-white/5 text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              ★ Vitrindekiler
            </button>
            {(onlyVerified || onlyFeatured || sortBy !== "featured") && (
              <button
                type="button"
                onClick={() => {
                  setOnlyVerified(false);
                  setOnlyFeatured(false);
                  setSortBy("featured");
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs text-rose-300 hover:bg-rose-500/10 whitespace-nowrap shrink-0"
              >
                Temizle
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Sırala:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full sm:w-auto rounded-xl bg-slate-900 border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              <option value="featured">★ Vitrin Öncelikli</option>
              <option value="newest">En Yeniler</option>
              <option value="seo">En Yüksek SEO</option>
              <option value="az">İsme Göre (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Kartlar */}
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Topluluklar yükleniyor...
          </div>
        ) : filteredCommunities.length === 0 ? (
          <div className="text-center py-16 glass-card rounded-2xl text-slate-400 text-sm">
            Aramanızla eşleşen topluluk bulunamadı.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCommunities.map((item) => (
              <Link
                key={item.id}
                href={`/topluluk/${item.platform.toLowerCase()}/${item.slug}`}
                className={`glass-card rounded-2xl p-5 flex flex-col justify-between transition hover:-translate-y-0.5 ${
                  item.featured ? "border-amber-400/50" : "border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${
                        item.color ||
                        COLOR_MAP[item.platform] ||
                        "text-amber-300 bg-amber-500/10 border-amber-500/30"
                      }`}
                    >
                      {item.platform}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.featured && (
                        <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">
                          ★ VİTRİN
                        </span>
                      )}
                      {item.verified && (
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          ✓ Onaylı
                        </span>
                      )}
                    </div>
                  </div>
                  <h2 className="font-bold text-lg text-white mb-1">
                    {item.name}
                  </h2>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">{item.category}</span>
                  <span className="text-amber-300 font-semibold">
                    İncele →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <AdBanner
          slot="Alt Banner"
          active={settings.adBottomActive}
          imageUrl={settings.adBottomImage}
          linkUrl={settings.adBottomLink}
          alt="COMMUNIFY Alt Reklam Banner"
        />

        {/* Grubunu Vitrine Taşı */}
        <section className="mt-14 glass-card rounded-3xl p-6 sm:p-10 border-amber-400/40 bg-gradient-to-br from-amber-500/10 via-[#0B0F1A] to-emerald-500/10 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold tracking-wider">
                ★ SPONSORLU &amp; VİTRİN İLAN
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Grubunu veya Kanalını{" "}
                <span className="text-amber-300">Vitrine Taşı</span>
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Topluluğunu ana sayfanın en üst sıralarında,{" "}
                <strong className="text-amber-200">★ VİTRİN</strong> rozeti ve
                altın çerçeveyle öne çıkararak organik üye kazanımını katla.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-auto shrink-0">
              <Link
                href="/iletisim"
                className="text-center px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm hover:opacity-90 transition shadow-lg shadow-amber-500/20"
              >
                ★ Vitrin Başvurusu Yap →
              </Link>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="text-center px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-medium text-xs hover:bg-white/10 transition"
              >
                Veya Ücretsiz Topluluk Ekle
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-400 space-y-2">
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/hakkimizda" className="hover:text-white">
            Hakkımızda
          </Link>
          <Link href="/iletisim" className="hover:text-white">
            İletişim
          </Link>
          <Link href="/gizlilik-politikasi" className="hover:text-white">
            Gizlilik Politikası
          </Link>
          <Link href="/admin" className="hover:text-amber-300">
            Admin
          </Link>
        </div>
        <p>{settings.footerText || "© 2026 COMMUNIFY. Tüm hakları saklıdır."}</p>
      </footer>

      {/* Topluluk Ekle Modalı */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSubmit}
            className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4 bg-[#0B0F1A]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Yeni Topluluk Öner</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>
            <input
              value={newCommunity.name}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, name: e.target.value })
              }
              placeholder="Topluluk / Kanal Adı *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newCommunity.platform}
                onChange={(e) =>
                  setNewCommunity({ ...newCommunity, platform: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
              >
                {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={newCommunity.category}
                onChange={(e) =>
                  setNewCommunity({ ...newCommunity, category: e.target.value })
                }
                placeholder="Kategori"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <input
              value={newCommunity.link}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, link: e.target.value })
              }
              placeholder="Davet Linki (https://...) *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <input
              value={newCommunity.tags}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, tags: e.target.value })
              }
              placeholder="Etiketler (virgülle: AI, Kripto)"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <textarea
              rows={3}
              value={newCommunity.desc}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, desc: e.target.value })
              }
              placeholder="Kısa açıklama..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Onaya Gönder
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
