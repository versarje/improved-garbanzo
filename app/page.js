"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PLATFORMS } from "../data/communities";
import {
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  fetchSiteSettings,
  addFirebaseCommunity,
  signUpUser,
  signInUser,
  saveUserProfile,
  addPrivateLog,
} from "../lib/firebase";
import {
  RULE_BADGES,
  isLinkSafe,
  isNewCommunity,
  isVitrinActive,
  sendTelegramAlert,
} from "../lib/helpers";
import AdBanner from "./components/AdBanner";
import PlatformIcon from "./components/PlatformIcon";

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

function calculateAge(birthDateStr) {
  if (!birthDateStr) return 0;
  const today = new Date();
  const birth = new Date(birthDateStr);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

const TIER_RANK = {
  sponsor: 0,
  kurucu: 1,
  vitrin: 2,
  normal: 3,
};

const TIER_FRAME_MAP = {
  sponsor:
    "relative rounded-2xl p-5 pt-7 flex flex-col justify-between transition hover:-translate-y-0.5 bg-[#0B0F1A] border-2 border-purple-400 shadow-[0_0_30px_rgba(192,132,252,0.55)]",
  kurucu:
    "relative rounded-2xl p-5 pt-7 flex flex-col justify-between transition hover:-translate-y-0.5 bg-[#0B0F1A] border-2 border-emerald-400 shadow-[0_0_26px_rgba(52,211,153,0.45)]",
  vitrin:
    "relative rounded-2xl p-5 pt-7 flex flex-col justify-between transition hover:-translate-y-0.5 bg-[#0B0F1A] border-2 border-amber-400 shadow-[0_0_26px_rgba(251,191,36,0.45)]",
  normal:
    "relative glass-card rounded-2xl p-5 pt-7 flex flex-col justify-between transition hover:-translate-y-0.5 border border-white/10",
};

function resolveCardTier(item = {}) {
  const expired =
    item?.vitrinUntil && new Date(item.vitrinUntil).getTime() <= Date.now();
  if (expired) return "normal";

  const raw = String(
    item?.tier || item?.package || item?.frame || item?.plan || item?.paket || ""
  )
    .trim()
    .toLowerCase();

  if (
    raw.includes("sponsor") ||
    raw.includes("mor") ||
    raw.includes("purple")
  ) {
    return "sponsor";
  }
  if (
    raw.includes("kurucu") ||
    raw.includes("elmas") ||
    raw.includes("diamond") ||
    raw.includes("zumrut") ||
    raw.includes("zümrüt") ||
    raw.includes("emerald")
  ) {
    return "kurucu";
  }
  if (
    raw.includes("vitrin") ||
    raw.includes("altin") ||
    raw.includes("altın") ||
    raw.includes("gold") ||
    raw.includes("featured") ||
    Boolean(item?.featured)
  ) {
    return "vitrin";
  }
  return "normal";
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

const PAGE_SIZE = 12;

export default function HomePage() {
  const [communities, setCommunities] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [selectedPlatform, setSelectedPlatform] = useState("Hepsi");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [copiedId, setCopiedId] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showSponsorBar, setShowSponsorBar] = useState(true);

  // Üyelik / Oturum State'leri
  const [currentUser, setCurrentUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authFullName, setAuthFullName] = useState("");
  const [authBirthDate, setAuthBirthDate] = useState("");
  const [authCity, setAuthCity] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCommunity, setNewCommunity] = useState({
    name: "",
    platform: "Telegram",
    category: "Teknoloji",
    members: "",
    tags: "",
    link: "",
    desc: "",
    badges: [],
  });

  useEffect(() => {
    async function loadData() {
      const [fbItems, siteData] = await Promise.all([
        fetchFirebaseCommunities(),
        fetchSiteSettings(),
      ]);
      setCommunities(fbItems);
      setSettings({ ...DEFAULT_SITE_SETTINGS, ...(siteData || {}) });
      setLoading(false);
    }
    loadData();
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("communify_user");
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {}
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openAddCommunity = (prefillName = "") => {
    if (prefillName) {
      setNewCommunity((prev) => ({ ...prev, name: prefillName }));
    }
    if (!currentUser) {
      setAuthMode("login");
      setAuthModalOpen(true);
      return;
    }
    setIsModalOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");

    let calculatedAge = 0;
    if (authMode === "register") {
      if (!authFullName.trim() || !authBirthDate || !authCity.trim()) {
        setAuthError(
          "Lütfen ad soyad, doğum tarihi ve şehir bilgilerinizi girin."
        );
        return;
      }

      calculatedAge = calculateAge(authBirthDate);
      if (calculatedAge < 18) {
        setAuthError(
          "18 yaşından küçüklerin kayıt ve topluluk ekleme başvurusu kabul edilmemektedir."
        );
        return;
      }
    }

    const fn = authMode === "register" ? signUpUser : signInUser;
    const res = await fn(authEmail.trim(), authPassword);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }

    const userObj = {
      email: res.email,
      uid: res.uid,
      idToken: res.idToken,
      fullName: authMode === "register" ? authFullName.trim() : "",
      birthDate: authMode === "register" ? authBirthDate : "",
      age: authMode === "register" ? calculatedAge : "",
      city: authMode === "register" ? authCity.trim() : "",
    };

    if (authMode === "register") {
      try {
        const clientInfo = await fetch("/api/client-info").then((r) => r.json());
        const now = new Date();
        await saveUserProfile(
          res.uid,
          {
            fullName: userObj.fullName,
            birthDate: userObj.birthDate,
            age: userObj.age,
            city: userObj.city,
            email: userObj.email,
            registeredAt: clientInfo.timestamp,
          },
          res.idToken
        );
        await addPrivateLog(
          {
            action: "USER_REGISTER",
            uid: res.uid,
            email: userObj.email,
            fullName: userObj.fullName,
            ip: clientInfo.ip,
            device: clientInfo.userAgent,
            date: now.toLocaleDateString("tr-TR"),
            time: now.toLocaleTimeString("tr-TR"),
            isoTime: clientInfo.timestamp,
          },
          res.idToken
        );
      } catch {}
    }

    setCurrentUser(userObj);
    localStorage.setItem("communify_user", JSON.stringify(userObj));
    setAuthModalOpen(false);
    setAuthFullName("");
    setAuthBirthDate("");
    setAuthCity("");
    setAuthEmail("");
    setAuthPassword("");
    setIsModalOpen(true);
  };

  const handleUserLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("communify_user");
  };

  const approvedCommunities = communities.filter((c) => c.approved !== false);
  const activeVitrinCount = approvedCommunities.filter(
    (item) => resolveCardTier(item) !== "normal" || isVitrinActive(item)
  ).length;

  const filteredCommunities = approvedCommunities
    .filter((item) => {
      if (onlyVerified && !item.verified) return false;
      if (onlyFeatured && resolveCardTier(item) === "normal") return false;
      if (selectedPlatform !== "Hepsi" && item.platform !== selectedPlatform)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.desc?.toLowerCase().includes(q) ||
          (item.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          (item.badges || []).some((b) => b.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "featured") {
        const ra = TIER_RANK[resolveCardTier(a)] ?? 3;
        const rb = TIER_RANK[resolveCardTier(b)] ?? 3;
        if (ra !== rb) return ra - rb;
        return (b.id || 0) - (a.id || 0);
      }
      if (sortBy === "newest") return (b.id || 0) - (a.id || 0);
      if (sortBy === "seo") return (b.seoScore || 0) - (a.seoScore || 0);
      if (sortBy === "az")
        return (a.name || "").localeCompare(b.name || "", "tr");
      return 0;
    });

  const visibleItems = filteredCommunities.slice(0, visibleCount);
  const hasMore = visibleCount < filteredCommunities.length;

  const handleCopyLink = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(item.link || "");
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleNewBadge = (badge) => {
    setNewCommunity((prev) => ({
      ...prev,
      badges: prev.badges.includes(badge)
        ? prev.badges.filter((b) => b !== badge)
        : [...prev.badges, badge].slice(0, 3),
    }));
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setIsModalOpen(false);
      setAuthModalOpen(true);
      return;
    }

    if (currentUser.birthDate && calculateAge(currentUser.birthDate) < 18) {
      alert("18 yaşından küçüklerin topluluk ekleme başvurusu iptal edildi.");
      setIsModalOpen(false);
      return;
    }

    if (!newCommunity.name.trim() || !newCommunity.link.trim()) {
      alert("Lütfen topluluk adı ve davet linkini girin.");
      return;
    }

    if (!isLinkSafe(newCommunity.link)) {
      alert(
        "Güvenlik uyarısı: Yalnızca bilinen platform davet linkleri (t.me, chat.whatsapp.com, discord.gg, reddit.com vb.) kabul edilmektedir."
      );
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
      tier: "normal",
      ownerUid: currentUser.uid || "",
      ownerEmail: currentUser.email || "",
      ownerName: currentUser.fullName || "",
      ownerBirthDate: currentUser.birthDate || "",
      ownerAge: currentUser.age || "",
      ownerCity: currentUser.city || "",
      badges: newCommunity.badges,
      tags: cleanTags.length ? cleanTags : [`#${newCommunity.category}`],
      desc: newCommunity.desc.trim(),
      color:
        COLOR_MAP[newCommunity.platform] ||
        "text-amber-300 bg-amber-500/10 border-amber-500/30",
      link: newCommunity.link.trim().startsWith("http")
        ? newCommunity.link.trim()
        : `https://${newCommunity.link.trim()}`,
    };

    const ok = await addFirebaseCommunity(payload, currentUser.idToken);
    if (ok) {
      setCommunities((prev) => [payload, ...prev]);
      sendTelegramAlert(
        `Yeni Topluluk Önerildi!\nAd: ${payload.name}\nPlatform: ${payload.platform}\nEkleyen: ${payload.ownerName || payload.ownerEmail} (${payload.ownerCity || "-"})\nLink: ${payload.link}`
      );
      try {
        const clientInfo = await fetch("/api/client-info").then((r) => r.json());
        const now = new Date();
        await addPrivateLog(
          {
            action: "COMMUNITY_ADDED",
            uid: currentUser.uid,
            email: currentUser.email,
            communityId: payload.id,
            communityName: payload.name,
            platform: payload.platform,
            link: payload.link,
            ip: clientInfo.ip,
            device: clientInfo.userAgent,
            date: now.toLocaleDateString("tr-TR"),
            time: now.toLocaleTimeString("tr-TR"),
            isoTime: clientInfo.timestamp,
          },
          currentUser.idToken
        );
      } catch {}
      alert(
        "Topluluğunuz gönderildi! Yönetici onayından sonra yayına alınacaktır."
      );
      setIsModalOpen(false);
      setNewCommunity({
        name: "",
        platform: "Telegram",
        category: "Teknoloji",
        members: "",
        tags: "",
        link: "",
        desc: "",
        badges: [],
      });
    } else {
      alert("Gönderim sırasında bir hata oluştu.");
    }
  };

  const contactEmail = settings.contactEmail || "iletisim@communify.tr";

  return (
    <div className="min-h-screen bg-[#07090F] text-white pb-20 overflow-x-hidden w-full">
      {/* Duyuru Bandı */}
      {settings.announcementActive && settings.announcementText && (
        <div className="bg-amber-400 text-slate-950 text-xs font-bold py-2 px-4 text-center">
          {settings.announcementLink ? (
            <a
              href={settings.announcementLink}
              target="_blank"
              rel="nofollow noopener noreferrer"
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
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black">
              C
            </div>
            <div>
              <span className="font-bold tracking-wider text-white block leading-none text-sm">
                {settings.brandName || "COMMUNIFY"}
              </span>
              <span className="text-[10px] text-slate-400 leading-none">
                {settings.brandSubtitle || "Topluluk Merkezi"}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/en-iyi"
              className="hidden sm:inline-block px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200 hover:bg-white/10"
            >
              En İyiler
            </Link>
            <Link
              href="/reklam"
              className="hidden sm:inline-block px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-300 hover:bg-amber-500/20"
            >
              ★ Vitrin
            </Link>
            {currentUser ? (
              <>
                <Link
                  href="/profil"
                  className="px-2.5 sm:px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-300 shrink-0"
                >
                  Profil
                </Link>
                <button
                  onClick={handleUserLogout}
                  className="px-2.5 sm:px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:text-rose-300 shrink-0"
                  title={currentUser.email}
                >
                  Çıkış
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthModalOpen(true);
                }}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:text-white shrink-0"
              >
                Giriş
              </button>
            )}
            <button
              onClick={() => openAddCommunity()}
              className="px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs hover:opacity-90 transition shrink-0"
            >
              {settings.addButtonText || "+ Ekle"}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Bölümü */}
      <section className="max-w-5xl mx-auto px-4 pt-10 pb-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-4">
          {settings.badgeText || "★ 10+ Platformda Doğrulanmış Topluluklar"}
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          {settings.heroTitle || "En İyi Topluluk, Grup ve Kanalları Keşfet"}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
          {settings.heroDesc ||
            "WhatsApp, Telegram, Discord, Slack, Reddit ve daha fazlasında güncel, aktif ve doğrulanmış topluluklara tek merkezden ulaş."}
        </p>

        {/* Otomatik Canlı İstatistik Şeridi */}
        <div className="mt-6 grid grid-cols-3 gap-2 max-w-lg mx-auto">
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 py-2.5 px-2">
            <div className="text-lg sm:text-xl font-black text-amber-300">
              {approvedCommunities.length}
            </div>
            <div className="text-[10px] text-slate-400">Onaylı Topluluk</div>
          </div>
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 py-2.5 px-2">
            <div className="text-lg sm:text-xl font-black text-emerald-400">
              {PLATFORMS.length - 1}
            </div>
            <div className="text-[10px] text-slate-400">Platform</div>
          </div>
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 py-2.5 px-2">
            <div className="text-lg sm:text-xl font-black text-purple-400">
              {activeVitrinCount}
            </div>
            <div className="text-[10px] text-slate-400">Aktif Vitrin</div>
          </div>
        </div>

        {/* Arama */}
        <div className="mt-6 max-w-xl mx-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Grup, kanal, kategori veya #etiket ara..."
            className="w-full rounded-2xl bg-slate-900/90 border border-white/15 px-5 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Platform Sekmeleri (Gerçek SVG İkonlar) */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto flex-nowrap pb-2 justify-start sm:justify-center">
          {PLATFORMS.map((platform) => (
            <button
              key={platform}
              onClick={() => {
                setSelectedPlatform(platform);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                selectedPlatform === platform
                  ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                  : "bg-white/5 text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {platform !== "Hepsi" && (
                <PlatformIcon
                  platform={platform}
                  className="w-3.5 h-3.5 shrink-0"
                />
              )}
              <span>{platform}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Ana Liste */}
      <main id="kesfet" className="max-w-7xl mx-auto px-4 pb-12">
        <AdBanner
          slot="Üst / Orta Banner"
          active={settings.adMiddleActive}
          imageUrl={settings.adMiddleImage}
          linkUrl={settings.adMiddleLink}
          alt="COMMUNIFY Sponsorlu Banner"
        />

        {/* Gelişmiş Filtre & Sıralama Çubuğu */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 p-3 rounded-2xl bg-white/[0.03] border border-white/10">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl p-5 bg-white/[0.03] border border-white/10 animate-pulse space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-6 w-20 bg-white/10 rounded-lg" />
                  <div className="h-5 w-14 bg-white/10 rounded-full" />
                </div>
                <div className="h-5 w-3/4 bg-white/10 rounded" />
                <div className="h-4 w-full bg-white/5 rounded" />
                <div className="h-4 w-2/3 bg-white/5 rounded" />
              </div>
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="text-center py-14 px-4 glass-card rounded-2xl space-y-4">
            <p className="text-slate-300 text-sm">
              <strong>&quot;{searchQuery}&quot;</strong> için sonuç bulunamadı.
            </p>
            <button
              onClick={() => openAddCommunity(searchQuery.trim())}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs"
            >
              + Bu Grubu İlk Sen Öner
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {visibleItems.map((item) => {
                const activeTier = resolveCardTier(item);
                const tierClass =
                  TIER_FRAME_MAP[activeTier] || TIER_FRAME_MAP.normal;

                return (
                  <Link
                    key={item._fbKey || item.id}
                    href={`/topluluk/${item.platform.toLowerCase()}/${item.slug}`}
                    className={tierClass}
                  >
                    {/* Çerçeve Üst Başlık Rozeti (Admin Panelinden Yönetilir) */}
                    {activeTier === "sponsor" && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-black tracking-wider bg-gradient-to-r from-purple-400 to-fuchsia-400 text-slate-950 border border-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.65)] whitespace-nowrap z-10">
                        {settings.labelSponsor || "SPONSOR • MOR ÇERÇEVE"}
                      </span>
                    )}
                    {activeTier === "kurucu" && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-black tracking-wider bg-emerald-400 text-slate-950 border border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.55)] whitespace-nowrap z-10">
                        {settings.labelKurucu || "ELMAS / KURUCU • ZÜMRÜT ÇERÇEVE"}
                      </span>
                    )}
                    {activeTier === "vitrin" && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-black tracking-wider bg-amber-400 text-slate-950 border border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.55)] whitespace-nowrap z-10">
                        {settings.labelVitrin || "VİTRİN • ALTIN ÇERÇEVE"}
                      </span>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                            item.color ||
                            COLOR_MAP[item.platform] ||
                            "text-amber-300 bg-amber-500/10 border-amber-500/30"
                          }`}
                        >
                          <PlatformIcon
                            platform={item.platform}
                            className="w-3.5 h-3.5 shrink-0"
                          />
                          <span>{item.platform}</span>
                        </span>
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          {isNewCommunity(item) && (
                            <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-full">
                              YENİ
                            </span>
                          )}
                          {item.verified && (
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                              ✓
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

                      {item.badges?.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {item.badges.map((b) => (
                            <span
                              key={b}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-400 truncate">
                        {item.category}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleCopyLink(e, item)}
                          className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-[10px]"
                        >
                          {copiedId === item.id ? "✓ Kopyalandı" : "Kopyala"}
                        </button>
                        <span className="text-amber-300 font-semibold">
                          İncele →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {hasMore && (
              <div className="text-center mt-8">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-6 py-3 rounded-xl bg-white/5 border border-white/15 hover:bg-white/10 text-sm font-semibold text-white transition"
                >
                  Daha Fazla Yükle ({filteredCommunities.length - visibleCount}{" "}
                  kaldı)
                </button>
              </div>
            )}
          </>
        )}

        <AdBanner
          slot="Alt Banner"
          active={settings.adBottomActive}
          imageUrl={settings.adBottomImage}
          linkUrl={settings.adBottomLink}
          alt="COMMUNIFY Alt Reklam Banner"
        />

        {/* Platformlara Göre Keşfet Izgarası */}
        <section className="mt-12">
          <h2 className="text-lg font-bold mb-4 text-white">
            Platformlara Göre Keşfet
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
              <button
                key={p}
                onClick={() => {
                  setSelectedPlatform(p);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex items-center gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-400/40 text-xs font-medium text-slate-200 transition"
              >
                <PlatformIcon platform={p} className="w-4 h-4 shrink-0" />
                <span>{p}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Grubunu Vitrine Taşı (Admin Panelinden Yönetilir) */}
        {settings.promoActive !== false && (
          <section className="relative mt-14 rounded-3xl p-6 pt-9 sm:p-10 border-2 border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.28)] bg-gradient-to-br from-amber-500/10 via-[#0B0F1A] to-emerald-500/10">
            <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[10px] font-black tracking-wider bg-amber-400 text-slate-950 border border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.55)] whitespace-nowrap">
              {settings.promoBadge || "★ SPONSORLU & VİTRİN İLAN ALANI"}
            </span>
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  {settings.promoTitle || "Grubunu Vitrine Taşı"}
                </h2>
                <p className="text-sm text-slate-300">
                  {settings.promoDesc ||
                    "Kurucu, Vitrin veya Sponsor çerçeveleriyle ana sayfanın en üstünde yer al."}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto shrink-0">
                <Link
                  href="/reklam"
                  className="text-center px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm hover:opacity-90"
                >
                  {settings.promoBtnText || "★ Paketleri İncele →"}
                </Link>
                <button
                  type="button"
                  onClick={() => openAddCommunity()}
                  className="text-center px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-medium text-xs hover:bg-white/10"
                >
                  Ücretsiz Ekle
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-400 space-y-2">
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/en-iyi" className="hover:text-amber-300">
            En İyiler
          </Link>
          <Link href="/reklam" className="hover:text-amber-300">
            Reklam &amp; Vitrin
          </Link>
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
        <p>
          <a
            href={`mailto:${contactEmail}`}
            className="text-amber-300 hover:underline break-all"
          >
            {contactEmail}
          </a>
        </p>
      </footer>

      {/* Sabit Alt Sponsor / Günün Tavsiyesi Barı (Admin Panelinden Yönetilir) */}
      {showSponsorBar && settings.sponsorBarActive !== false && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0B0F1A]/95 border-t-2 border-emerald-400 shadow-[0_-4px_20px_rgba(52,211,153,0.25)] backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-black tracking-wider bg-emerald-400 text-slate-950 border border-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.5)] whitespace-nowrap">
            {settings.sponsorBarBadge || "◆ GÜNÜN TAVSİYESİ"}
          </span>
          <p className="text-[11px] sm:text-xs text-slate-200 truncate">
            {settings.sponsorBarText ||
              "Topluluğunu öne çıkarıp yeni üyeler kazanmak ister misin?"}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={settings.sponsorBarLink || "/reklam"}
              className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold text-[11px]"
            >
              {settings.sponsorBarBtn || "İncele"}
            </Link>
            <button
              onClick={() => setShowSponsorBar(false)}
              className="text-slate-400 hover:text-white text-sm px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Yukarı Çık Butonu */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-16 right-4 z-40 w-10 h-10 rounded-full bg-amber-400 text-slate-950 font-black shadow-lg flex items-center justify-center hover:opacity-90"
          aria-label="Yukarı çık"
        >
          ↑
        </button>
      )}

      {/* Üye Girişi / Kayıt Modalı */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleAuthSubmit}
            className="glass-card w-full max-w-sm rounded-3xl p-6 space-y-4 bg-[#0B0F1A]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {authMode === "register" ? "Üye Ol" : "Giriş Yap"}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Yeni topluluk eklemek için ücretsiz üye olmanız veya giriş yapmanız
              gerekmektedir. (18 yaş sınırı vardır.)
            </p>

            {authMode === "register" && (
              <>
                <input
                  type="text"
                  value={authFullName}
                  onChange={(e) => setAuthFullName(e.target.value)}
                  placeholder="Ad Soyad"
                  required
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Doğum Tarihi
                    </label>
                    <input
                      type="date"
                      value={authBirthDate}
                      onChange={(e) => setAuthBirthDate(e.target.value)}
                      required
                      className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Şehir
                    </label>
                    <input
                      type="text"
                      value={authCity}
                      onChange={(e) => setAuthCity(e.target.value)}
                      placeholder="Şehir"
                      required
                      className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <input
              type="email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="E-posta adresiniz"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="Şifre (en az 6 karakter)"
              minLength={6}
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            {authError && <p className="text-xs text-rose-400">{authError}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              {authMode === "register" ? "Üye Ol & Devam Et" : "Giriş Yap"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "register" ? "login" : "register");
                setAuthError("");
              }}
              className="w-full text-xs text-amber-300 hover:underline"
            >
              {authMode === "register"
                ? "Zaten hesabın var mı? Giriş yap"
                : "Hesabın yok mu? Hemen üye ol"}
            </button>
          </form>
        </div>
      )}

      {/* Topluluk Ekle Modalı */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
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
              placeholder="Davet Linki (t.me, discord.gg vb.) *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400">
                Grup Kuralları / Özellikleri (en fazla 3):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RULE_BADGES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleNewBadge(b)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                      newCommunity.badges.includes(b)
                        ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                        : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <input
              value={newCommunity.tags}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, tags: e.target.value })
              }
              placeholder="Etiketler (virgülle: AI, Kripto)"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <textarea
              rows={2}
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
