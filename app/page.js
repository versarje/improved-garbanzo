"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import AdBanner from "./components/AdBanner";
import { COMMUNITIES, PLATFORMS } from "../data/communities";
import AddCommunityModal from "./components/AddCommunityModal";
import {
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  addFirebaseCommunity,
  fetchSiteSettings,
} from "../lib/firebase";

export default function HomePage() {
  const [selectedPlatform, setSelectedPlatform] = useState("Hepsi");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customItems, setCustomItems] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    Promise.all([fetchFirebaseCommunities(), fetchSiteSettings()]).then(
      ([items, siteData]) => {
        setCustomItems(items);
        setSettings(siteData);
      }
    );
  }, []);

  const allCommunities = useMemo(() => {
    const approvedCustom = customItems.filter((c) => c.approved !== false);
    const merged = [...approvedCustom, ...COMMUNITIES];
    return merged.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }, [customItems]);

  const handleAddCommunity = async (newItem) => {
    await addFirebaseCommunity(newItem);
  };

  const categories = [
    "Tümü",
    ...new Set(allCommunities.map((c) => c.category)),
  ];

  const filtered = useMemo(() => {
    return allCommunities.filter((item) => {
      const matchPlatform =
        selectedPlatform === "Hepsi" || item.platform === selectedPlatform;
      const matchCategory =
        selectedCategory === "Tümü" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.tags?.some((t) => t.toLowerCase().includes(q));
      return matchPlatform && matchCategory && matchSearch;
    });
  }, [allCommunities, selectedPlatform, selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Üst Menü */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-amber-500/20">
              {(settings.brandName || "C").charAt(0)}
            </div>
            <div>
              <span className="font-bold tracking-wider text-white text-lg">
                {settings.brandName}
              </span>
              <p className="text-[10px] text-slate-400 leading-none hidden sm:block">
                {settings.brandSubtitle}
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <a href="#kesfet" className="hover:text-amber-300 transition">
              Tüm Topluluklar
            </a>
            <a href="#platformlar" className="hover:text-amber-300 transition">
              Platformlar
            </a>
            <a href="#seo" className="hover:text-amber-300 transition">
              SEO Avantajları
            </a>
          </nav>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-semibold text-xs sm:text-sm hover:opacity-90 transition shadow-lg shadow-amber-500/20"
          >
            {settings.addButtonText}
          </button>
        </div>
      </header>

      {/* Hero Bölümü */}
      <section className="max-w-7xl mx-auto px-4 pt-14 pb-8 text-center w-full">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium mb-6">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {settings.badgeText}
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          {settings.heroTitle}
        </h1>

        <p className="mt-5 text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
          {settings.heroDesc}
        </p>

        {/* Platform Seçici Haplar */}
        <div
          id="platformlar"
          className="mt-8 flex flex-wrap justify-center gap-2 max-w-4xl mx-auto"
        >
          {PLATFORMS.map((platform) => {
            const active = selectedPlatform === platform;
            return (
              <button
                key={platform}
                onClick={() => setSelectedPlatform(platform)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? "bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-400/20"
                    : "bg-white/5 text-slate-300 border-white/10 hover:border-white/30"
                }`}
              >
                {platform}
              </button>
            );
          })}
        </div>

        {/* Arama ve Kategori Çubuğu */}
        <div className="mt-6 max-w-3xl mx-auto glass-card p-2 rounded-2xl flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Platform, kategori veya anahtar kelime ara (Örn: AI, Kripto, Python)..."
            className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* İstatistikler */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
          {[
            { label: settings.statLabel1, value: `${allCommunities.length}` },
            { label: settings.statLabel2, value: settings.statValue2 },
            { label: settings.statLabel3, value: `${categories.length - 1}` },
            { label: settings.statLabel4, value: settings.statValue4 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-white/10 bg-white/[0.03] py-3 px-4"
            >
              <div className="text-lg sm:text-xl font-bold text-white">
                {stat.value}
              </div>
              <div className="text-[11px] text-slate-400">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* SİTENİN ORTASINDA DİKKAT ÇEKEN DUYURU BANDI */}
      {settings.announcementActive && settings.announcementText && (
        <section className="max-w-7xl mx-auto px-4 w-full mb-4">
          <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-amber-400/15 to-emerald-500/20 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg shadow-amber-500/10">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[11px] tracking-wider uppercase shrink-0">
                DUYURU
              </span>
              <p className="text-sm sm:text-base font-semibold text-amber-100">
                {settings.announcementText}
              </p>
            </div>
            {settings.announcementLink && (
              <a
                href={settings.announcementLink}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition"
              >
                İncele →
              </a>
            )}
          </div>
        </section>
      )}

      {/* Topluluk Kartları */}
      <main id="kesfet" className="max-w-7xl mx-auto px-4 py-8 w-full flex-1">
                <AdBanner
          slot="Üst / Orta Banner"
          active={settings.adMiddleActive}
          imageUrl={settings.adMiddleImage}
          linkUrl={settings.adMiddleLink}
          alt="COMMUNIFY Sponsorlu Banner"
        />
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Öne Çıkan Topluluklar{" "}
            <span className="text-amber-400 text-sm font-normal">
              ({filtered.length})
            </span>
          </h2>
          <span className="text-xs text-slate-400 hidden sm:inline">
            Ultra Premium Dizin
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-slate-400">
            Aradığınız kriterlere uygun topluluk bulunamadı. Filtreleri
            sıfırlamayı deneyin.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((item) => {
              const detailUrl = `/topluluk/${item.platform.toLowerCase()}/${item.slug}`;
              return (
                <article
                  key={item.id}
                  className={`glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                    item.featured
                      ? "border-amber-400/60 ring-1 ring-amber-400/30 shadow-lg shadow-amber-500/10"
                      : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${item.color}`}
                      >
                        {item.platform}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.featured && (
                          <span className="text-[10px] font-extrabold tracking-wide text-slate-950 bg-gradient-to-r from-amber-300 to-amber-500 px-2 py-0.5 rounded-full">
                            ★ VİTRİN
                          </span>
                        )}
                        {item.verified ? (
                          <span className="text-[11px] text-emerald-400 font-medium">
                            ✓ Doğrulanmış
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-300 font-medium">
                            • Yeni
                          </span>
                        )}
                      </div>
                    </div>

                    <Link href={detailUrl}>
                      <h3 className="font-bold text-white text-base leading-snug hover:text-amber-300 transition">
                        {item.name}
                      </h3>
                    </Link>
                    <div className="text-xs text-slate-400 mt-1">
                      👥 {item.members} • {item.category}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                    <Link
                      href={detailUrl}
                      className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
                    >
                      İncele &amp; Katıl →
                    </Link>
                    <span className="text-[10px] text-emerald-400/90 bg-emerald-500/10 px-2 py-0.5 rounded">
                      SEO: {item.seoScore}/100
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <AdBanner
          slot="Alt Banner"
          active={settings.adBottomActive}
          imageUrl={settings.adBottomImage}
          linkUrl={settings.adBottomLink}
          alt="COMMUNIFY Alt Reklam Banner"
        />

        {/* Grubunu Vitrine Taşı / Sponsorluk Bölümü */}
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
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300">
                <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/10">
                  ✓ En Üstte Sabit Gösterim
                </span>
                <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/10">
                  ✓ Altın ★ VİTRİN Rozeti
                </span>
                <span className="px-3 py-1 rounded-lg bg-white/5 border border-white/10">
                  ✓ Platform Sayfalarında Öncelik
                </span>
              </div>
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

      <AddCommunityModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddCommunity}
      />

            <footer
        id="seo"
        className="border-t border-white/10 bg-[#05070C] mt-12 py-8 px-4"
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>{settings.footerText}</div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/hakkimizda" className="hover:text-amber-300 transition">
              Hakkımızda
            </Link>
            <Link href="/iletisim" className="hover:text-amber-300 transition">
              İletişim
            </Link>
            <Link
              href="/gizlilik-politikasi"
              className="hover:text-amber-300 transition"
            >
              Gizlilik Politikası
            </Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
