"use client";

import { useState, useMemo } from "react";

const PLATFORMS = [
  "Hepsi",
  "WhatsApp",
  "Telegram",
  "Discord",
  "Slack",
  "Reddit",
  "LinkedIn",
  "Facebook",
  "Twitch",
  "Threads",
  "Signal",
];


,
const COMMUNITIES = [
  // --- YAZILIM & TEKNOLOJİ ---
  {
    id: 1,
    name: "Reactiflux (React & Next.js)",
    platform: "Discord",
    category: "Yazılım",
    members: "220K+ Üye",
    rating: "4.9",
    reviews: 840,
    seoScore: 98,
    verified: true,
    tags: ["#React", "#NextJS", "#JavaScript"],
    desc: "React, Next.js ve modern web geliştiricileri için dünyanın en büyük resmi olmayan Discord topluluğu.",
    color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
    link: "https://discord.gg/reactiflux",
  },
  {
    id: 2,
    name: "r/programming",
    platform: "Reddit",
    category: "Yazılım",
    members: "6.1M+ Üye",
    rating: "4.8",
    reviews: 1200,
    seoScore: 99,
    verified: true,
    tags: ["#Yazılım", "#Kodlama", "#Backend"],
    desc: "Yazılım mühendisliği, açık kaynak projeler, yeni diller ve teknik makalelerin paylaşıldığı ana topluluk.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/programming/",
  },
  {
    id: 3,
    name: "r/ArtificialIntelligence",
    platform: "Reddit",
    category: "Teknoloji",
    members: "1.5M+ Üye",
    rating: "4.8",
    reviews: 620,
    seoScore: 97,
    verified: true,
    tags: ["#AI", "#YapayZeka", "#LLM"],
    desc: "Yapay zeka haberleri, açık kaynak modeller, otomasyon araçları ve tartışmaların merkezi.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/artificial/",
  },
  {
    id: 4,
    name: "OpenAI Developer Forum / Discord",
    platform: "Discord",
    category: "Teknoloji",
    members: "600K+ Üye",
    rating: "4.9",
    reviews: 950,
    seoScore: 98,
    verified: true,
    tags: ["#OpenAI", "#API", "#Prompt"],
    desc: "ChatGPT, API entegrasyonları ve yapay zeka geliştiricilerinin resmi Discord topluluğu.",
    color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
    link: "https://discord.com/invite/openai",
  },
  {
    id: 5,
    name: "Telegram Resmi Duyuru Kanalı",
    platform: "Telegram",
    category: "Teknoloji",
    members: "10M+ Abone",
    rating: "4.9",
    reviews: 2100,
    seoScore: 99,
    verified: true,
    tags: ["#Telegram", "#Güncelleme", "#Tech"],
    desc: "Telegram'ın yeni özellikleri, bot API güncellemeleri ve güvenlik duyurularının paylaşıldığı resmi kanal.",
    color: "text-sky-400 bg-sky-500/10 border-sky-500/30",
    link: "https://t.me/telegram",
  },

  // --- FİNANS & KRİPTO ---
  {
    id: 6,
    name: "Binance Official Announcements",
    platform: "Telegram",
    category: "Finans",
    members: "900K+ Abone",
    rating: "4.8",
    reviews: 780,
    seoScore: 97,
    verified: true,
    tags: ["#Kripto", "#Binance", "#Listeleme"],
    desc: "Yeni coin listelemeleri, launchpool duyuruları ve piyasa güncellemelerini anlık paylaşan resmi kanal.",
    color: "text-sky-400 bg-sky-500/10 border-sky-500/30",
    link: "https://t.me/binance_announcements",
  },
  {
    id: 7,
    name: "r/CryptoCurrency",
    platform: "Reddit",
    category: "Finans",
    members: "8.5M+ Üye",
    rating: "4.7",
    reviews: 1500,
    seoScore: 98,
    verified: true,
    tags: ["#Bitcoin", "#Ethereum", "#DeFi"],
    desc: "Küresel kripto para haberleri, analizler, güvenlik uyarıları ve piyasa tartışmaları.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/CryptoCurrency/",
  },
  {
    id: 8,
    name: "r/Yatirim",
    platform: "Reddit",
    category: "Finans",
    members: "140K+ Üye",
    rating: "4.8",
    reviews: 410,
    seoScore: 96,
    verified: true,
    tags: ["#BIST", "#Hisse", "#HalkaArz"],
    desc: "Borsa İstanbul, halka arzlar, fonlar, döviz ve bireysel yatırım stratejileri üzerine Türkçe topluluk.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/Yatirim/",
  },

  // --- GİRİŞİMCİLİK & PAZARLAMA ---
  {
    id: 9,
    name: "r/Entrepreneur",
    platform: "Reddit",
    category: "Girişimcilik",
    members: "4.1M+ Üye",
    rating: "4.8",
    reviews: 890,
    seoScore: 97,
    verified: true,
    tags: ["#Startup", "#SaaS", "#İşFikirleri"],
    desc: "Sıfırdan iş kurma, gelir modelleri, dijital ürün satışı ve büyüme hikayeleri.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/Entrepreneur/",
  },
  {
    id: 10,
    name: "r/SEO",
    platform: "Reddit",
    category: "Pazarlama",
    members: "310K+ Üye",
    rating: "4.7",
    reviews: 340,
    seoScore: 99,
    verified: true,
    tags: ["#SEO", "#Google", "#Backlink"],
    desc: "Teknik SEO, Google algoritma güncellemeleri, anahtar kelime araştırması ve trafik artırma rehberleri.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/SEO/",
  },
  {
    id: 11,
    name: "Indie Hackers Slack & Topluluğu",
    platform: "Slack",
    category: "Girişimcilik",
    members: "50K+ Üye",
    rating: "4.8",
    reviews: 270,
    seoScore: 94,
    verified: true,
    tags: ["#IndieHacker", "#MikroSaaS", "#Gelir"],
    desc: "Kendi başına ürün geliştirip gelir elde eden bağımsız girişimcilerin deneyim paylaşım ağı.",
    color: "text-rose-400 bg-rose-500/10 border-rose-500/30",
    link: "https://www.indiehackers.com/",
  },

  // --- KARİYER & PROFESYONEL ---
  {
    id: 12,
    name: "Remote Work & Digital Nomads",
    platform: "LinkedIn",
    category: "Kariyer",
    members: "420K+ Üye",
    rating: "4.7",
    reviews: 190,
    seoScore: 93,
    verified: true,
    tags: ["#Remote", "#Freelance", "#Kariyer"],
    desc: "Uzaktan çalışma ilanları, global şirketlere başvuru ipuçları ve dijital göçebelik ağı.",
    color: "text-blue-400 bg-blue-500/10 border-blue-500/30",
    link: "https://www.linkedin.com/groups/",
  },
  {
    id: 13,
    name: "WhatsApp Official Channel",
    platform: "WhatsApp",
    category: "Teknoloji",
    members: "150M+ Takipçi",
    rating: "4.9",
    reviews: 3400,
    seoScore: 99,
    verified: true,
    tags: ["#WhatsApp", "#Yenilikler", "#Resmi"],
    desc: "WhatsApp'ın yeni özelliklerini ve kanal/grup duyurularını paylaştığı resmi doğrulanmış kanal.",
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    link: "https://whatsapp.com/channel/0029Va4K0PZ5a245NkngBA2M",
  },

  // --- MEDYA & OYUN ---
  {
    id: 14,
    name: "r/Turkey",
    platform: "Reddit",
    category: "Medya",
    members: "1.4M+ Üye",
    rating: "4.7",
    reviews: 980,
    seoScore: 96,
    verified: true,
    tags: ["#Türkiye", "#Gündem", "#Topluluk"],
    desc: "Türkiye'deki güncel gelişmeler, kültür, teknoloji ve genel konuların konuşulduğu en büyük subreddit.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/Turkey/",
  },
  {
    id: 15,
    name: "Twitch Creators Official",
    platform: "Twitch",
    category: "Medya",
    members: "180K+ Üye",
    rating: "4.8",
    reviews: 310,
    seoScore: 93,
    verified: true,
    tags: ["#Twitch", "#Yayıncı", "#Espor"],
    desc: "Yayıncılar için büyüme rehberleri, ekipman önerileri ve topluluk etkinliklerinin paylaşıldığı resmi alan.",
    color: "text-purple-400 bg-purple-500/10 border-purple-500/30",
    link: "https://www.twitch.tv/creatorcamp",
  },
  {
    id: 16,
    name: "Midjourney Official",
    platform: "Discord",
    category: "Medya",
    members: "20M+ Üye",
    rating: "4.9",
    reviews: 4500,
    seoScore: 99,
    verified: true,
    tags: ["#AIArt", "#Tasarım", "#Midjourney"],
    desc: "Yapay zeka ile görsel üretme, prompt paylaşımı ve dijital tasarım üzerine dünyanın en büyük Discord sunucusu.",
    color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
    link: "https://discord.gg/midjourney",
  },

  // --- GÜVENLİK & GİZLİLİK ---
  {
    id: 17,
    name: "Signal Community & Support",
    platform: "Signal",
    category: "Güvenlik",
    members: "45K+ Üye",
    rating: "4.9",
    reviews: 210,
    seoScore: 94,
    verified: true,
    tags: ["#Gizlilik", "#Şifreleme", "#Signal"],
    desc: "Uçtan uca şifreleme, güvenli mesajlaşma ve açık kaynak gizlilik teknolojileri topluluğu.",
    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
    link: "https://community.signalusers.org/",
  },
  {
    id: 18,
    name: "r/privacy",
    platform: "Reddit",
    category: "Güvenlik",
    members: "1.5M+ Üye",
    rating: "4.9",
    reviews: 670,
    seoScore: 97,
    verified: true,
    tags: ["#DNS", "#SiberGüvenlik", "#Privacy"],
    desc: "Dijital gizlilik, reklam/izleyici engelleme, DNS filtreleme ve güvenli yazılım önerileri.",
    color: "text-orange-400 bg-orange-500/10 border-orange-500/30",
    link: "https://www.reddit.com/r/privacy/",
  },
];


export default function HomePage() {
  const [selectedPlatform, setSelectedPlatform] = useState("Hepsi");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");

  const categories = ["Tümü", ...new Set(COMMUNITIES.map((c) => c.category))];

  const filtered = useMemo(() => {
    return COMMUNITIES.filter((item) => {
      const matchPlatform =
        selectedPlatform === "Hepsi" || item.platform === selectedPlatform;
      const matchCategory =
        selectedCategory === "Tümü" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchPlatform && matchCategory && matchSearch;
    });
  }, [selectedPlatform, selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Üst Menü */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-amber-500/20">
              C
            </div>
            <div>
              <span className="font-bold tracking-wider text-white text-lg">
                COMMUNIFY
              </span>
              <p className="text-[10px] text-slate-400 leading-none hidden sm:block">
                Global Topluluk &amp; Kanal Dizini
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <a href="#kesfet" className="hover:text-amber-300 transition">
              Tüm Topluluklar
            </a>
            <a href="#platformlar" className="hover:text-amber-300 transition">
              Platformlar (10+)
            </a>
            <a href="#seo" className="hover:text-amber-300 transition">
              SEO Avantajları
            </a>
          </nav>

          <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-semibold text-xs sm:text-sm hover:opacity-90 transition shadow-lg shadow-amber-500/20">
            + Topluluk Ekle
          </button>
        </div>
      </header>

      {/* Hero Bölümü */}
      <section className="max-w-7xl mx-auto px-4 pt-14 pb-10 text-center w-full">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium mb-6">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          GOOGLE SEO DOSTU &amp; DOĞRULANMIŞ TOPLULUK DİZİNİ
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Dünyanın En Büyük{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-emerald-300">
            Topluluk, Grup ve Kanal
          </span>{" "}
          Keşif Merkezi
        </h1>

        <p className="mt-5 text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
          WhatsApp, Telegram, Discord, Slack, Reddit, LinkedIn, Twitch, Threads
          ve Signal dahil 10+ platformda milyonlarca aktif üyeyle buluşun.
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
            { label: "Topluluk", value: "48,200+" },
            { label: "Aktif Üye", value: "3.2M+" },
            { label: "Kategori", value: "240+" },
            { label: "Platform", value: "12+" },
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

      {/* Topluluk Kartları */}
      <main id="kesfet" className="max-w-7xl mx-auto px-4 py-10 w-full flex-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Öne Çıkan &amp; Sponsorlu Topluluklar{" "}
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
            {filtered.map((item) => (
              <article
                key={item.id}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${item.color}`}
                    >
                      {item.platform}
                    </span>
                    {item.verified && (
                      <span className="text-[11px] text-emerald-400 font-medium">
                        ✓ Doğrulanmış
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-white text-base leading-snug">
                    {item.name}
                  </h3>
                  <div className="text-xs text-slate-400 mt-1">
                    ⭐ {item.rating} ({item.reviews}) • {item.members}
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {item.tags.map((tag) => (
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
                  <a
                    href={item.link}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
                  >
                    Katıl / İncele →
                  </a>
                  <span className="text-[10px] text-emerald-400/90 bg-emerald-500/10 px-2 py-0.5 rounded">
                    SEO: {item.seoScore}/100
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* SEO Bilgi Kutusu & Alt Bilgi */}
      <footer
        id="seo"
        className="border-t border-white/10 bg-[#05070C] mt-12 py-8 px-4"
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            <strong className="text-white">COMMUNIFY</strong> — Next.js &amp;
            Tailwind CSS ile SEO uyumlu olarak geliştirildi.
          </div>
          <div className="flex gap-4">
            <span>✓ Google Rich Snippets Hazır</span>
            <span>✓ Hızlı Vercel Altyapısı</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
