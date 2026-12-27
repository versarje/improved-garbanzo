"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { COMMUNITIES, PLATFORMS } from "../../data/communities";
import {
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  fetchSiteSettings,
  signInAdmin,
  addFirebaseCommunityAuth,
  updateFirebaseCommunityAuth,
  deleteFirebaseCommunityAuth,
  saveSiteSettingsAuth,
  fetchBrokenLinkReportsAuth,
  deleteBrokenLinkReportAuth,
} from "../../lib/firebase";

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

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [idToken, setIdToken] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authorized, setAuthorized] = useState(false);

  const [activeTab, setActiveTab] = useState("communities");
  const [items, setItems] = useState([]);
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [search, setSearch] = useState("");

  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: "",
    platform: "Telegram",
    category: "Teknoloji",
    members: "",
    tags: "",
    link: "",
    desc: "",
    seoScore: 95,
    verified: true,
    featured: false,
  });

  const showToast = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3000);
  };

  const loadAll = async (tokenToUse = idToken) => {
    setLoading(true);
    const [fbItems, siteData, reportData] = await Promise.all([
      fetchFirebaseCommunities(),
      fetchSiteSettings(),
      fetchBrokenLinkReportsAuth(tokenToUse),
    ]);
    setItems(fbItems);
    setSettings(siteData);
    setReports(reportData);
    setLoading(false);
  };

  useEffect(() => {
    if (authorized && idToken) loadAll(idToken);
  }, [authorized, idToken]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    const res = await signInAdmin(email.trim(), password);
    if (res.ok) {
      setIdToken(res.idToken);
      setAuthorized(true);
    } else {
      setLoginError("E-posta veya şifre hatalı.");
    }
  };

  const handleLogout = () => {
    setAuthorized(false);
    setIdToken("");
    setPassword("");
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const ok = await saveSiteSettingsAuth(settings, idToken);
    showToast(ok ? "Ayarlar kaydedildi!" : "Kaydetme hatası! Yetkinizi kontrol edin.");
  };

  const handleEditStart = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name || "",
      platform: item.platform || "Telegram",
      category: item.category || "Teknoloji",
      members: item.members || "",
      tags: (item.tags || []).join(", "),
      link: item.link || "",
      desc: item.desc || "",
      seoScore: item.seoScore || 90,
      verified: Boolean(item.verified),
      featured: Boolean(item.featured),
    });
    setActiveTab("form");
  };

  const handleNewStart = () => {
    setEditingItem(null);
    setForm({
      name: "",
      platform: "Telegram",
      category: "Teknoloji",
      members: "",
      tags: "",
      link: "",
      desc: "",
      seoScore: 95,
      verified: true,
      featured: false,
    });
    setActiveTab("form");
  };

  const handleSaveCommunity = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.link.trim()) {
      alert("İsim ve link zorunludur.");
      return;
    }

    const cleanTags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .slice(0, 4);

    const payload = {
      id: editingItem ? editingItem.id : Date.now(),
      slug: editingItem ? editingItem.slug : makeSlug(form.name),
      name: form.name.trim(),
      platform: form.platform,
      category: form.category,
      members: form.members.trim() || "Yeni Topluluk",
      seoScore: Number(form.seoScore) || 90,
      verified: form.verified,
      featured: form.featured,
      approved: editingItem ? editingItem.approved !== false : true,
      tags: cleanTags.length ? cleanTags : [`#${form.category}`],
      desc: form.desc.trim(),
      color: COLOR_MAP[form.platform] || "text-amber-300 bg-amber-500/10 border-amber-500/30",
      link: form.link.trim().startsWith("http")
        ? form.link.trim()
        : `https://${form.link.trim()}`,
    };

    if (editingItem) {
      const ok = await updateFirebaseCommunityAuth(editingItem.id, payload, idToken);
      if (ok) {
        setItems((prev) =>
          prev.map((c) => (c.id === editingItem.id ? payload : c))
        );
        showToast("Topluluk güncellendi!");
      } else {
        showToast("Güncelleme hatası!");
      }
    } else {
      const ok = await addFirebaseCommunityAuth(payload, idToken);
      if (ok) {
        setItems((prev) => [payload, ...prev]);
        showToast("Yeni topluluk eklendi!");
      } else {
        showToast("Ekleme hatası!");
      }
    }
    setActiveTab("communities");
  };

  const handleDelete = async (id) => {
    if (!confirm("Bu topluluğu kalıcı olarak silmek istiyor musun?")) return;
    const ok = await deleteFirebaseCommunityAuth(id, idToken);
    if (ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast("Topluluk silindi.");
    } else {
      showToast("Silme hatası!");
    }
  };

  const handleToggle = async (item, field) => {
    const currentVal = field === "approved" ? item.approved !== false : Boolean(item[field]);
    const nextVal = !currentVal;
    const ok = await updateFirebaseCommunityAuth(item.id, { [field]: nextVal }, idToken);
    if (ok) {
      setItems((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, [field]: nextVal } : c))
      );
      showToast("Durum güncellendi.");
    } else {
      showToast("Güncelleme hatası!");
    }
  };

  const handleDeleteReport = async (id) => {
    if (!confirm("Bu bildirimi çözüldü olarak işaretleyip silmek istiyor musun?")) return;
    const ok = await deleteBrokenLinkReportAuth(id, idToken);
    if (ok) {
      setReports((prev) => prev.filter((r) => r.id !== id));
      showToast("Bildirim silindi.");
    } else {
      showToast("Silme hatası!");
    }
  };

  const handleImportStatic = async () => {
    if (
      !confirm(
        `data/communities.js içindeki ${COMMUNITIES.length} topluluğu Firebase'e aktarmak istiyor musun? (Aynı ID'ye sahip olanlar zaten varsa üzerine yazılır.)`
      )
    ) {
      return;
    }

    setLoading(true);
    let count = 0;
    for (const item of COMMUNITIES) {
      const payload = { ...item, approved: true };
      const ok = await addFirebaseCommunityAuth(payload, idToken);
      if (ok) count++;
    }
    await loadAll(idToken);
    showToast(`${count} topluluk Firebase'e aktarıldı!`);
  };

  const filteredItems = items.filter((item) => {
    const q = search.toLowerCase();
    return (
      !q ||
      item.name?.toLowerCase().includes(q) ||
      item.platform?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q)
    );
  });

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#07090F]">
        <form
          onSubmit={handleLogin}
          className="glass-card w-full max-w-sm rounded-3xl p-7 space-y-4 text-center"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black text-xl">
            C
          </div>
          <h1 className="text-xl font-bold text-white">COMMUNIFY Admin</h1>
          <p className="text-xs text-slate-400">
            Firebase hesabınızla güvenli giriş yapın.
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin E-posta"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
          />
          {loginError && (
            <p className="text-xs text-rose-400">{loginError}</p>
          )}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm hover:opacity-90 transition"
          >
            Giriş Yap
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">
              COMMUNIFY Yönetim Paneli
            </h1>
            <p className="text-xs text-slate-400">
              {items.length} topluluk • {reports.length} kırık link bildirimi
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleImportStatic}
              className="px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs hover:bg-sky-500/25"
            >
              ↓ 18 İlanı Aktar
            </button>
            <button
              onClick={handleNewStart}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs"
            >
              + Yeni Ekle
            </button>
            <Link
              href="/"
              className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs hover:bg-white/10"
            >
              ← Siteyi Gör
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs hover:bg-rose-500/25"
            >
              Çıkış
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            ✓ {statusMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-6 border-b border-white/10 pb-3">
          {[
            { id: "communities", label: "Topluluklar" },
            {
              id: "reports",
              label: `Raporlar${reports.length > 0 ? ` (${reports.length})` : ""}`,
            },
            { id: "ads", label: "Reklam Banner" },
            { id: "general", label: "Site Metinleri & Marka" },
            { id: "announcement", label: "Duyuru Bandı" },
            { id: "seo", label: "SEO & İstatistikler" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-medium border transition ${
                activeTab === tab.id
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : tab.id === "reports" && reports.length > 0
                  ? "bg-rose-500/15 text-rose-300 border-rose-500/40 hover:border-rose-400"
                  : "bg-white/5 text-slate-300 border-white/10 hover:border-white/30"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TOPLULUKLAR SEKMESİ */}
        {activeTab === "communities" && (
          <div className="space-y-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Topluluk, platform veya kategori ara..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />

            {loading ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Yükleniyor...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Kayıtlı topluluk bulunamadı.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-amber-300">
                          {item.platform}
                        </span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs text-slate-400">
                          {item.category}
                        </span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs text-slate-400">
                          SEO: {item.seoScore || 90}
                        </span>
                        {item.approved === false && (
                          <span className="text-[10px] text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full">
                            ⏳ Onay Bekliyor
                          </span>
                        )}
                        {item.verified && (
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            ✓ Doğrulanmış
                          </span>
                        )}
                        {item.featured && (
                          <span className="text-[10px] text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">
                            ★ VİTRİN
                          </span>
                        )}
                      </div>
                      <h2 className="font-bold text-base">{item.name}</h2>
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-sky-400 hover:underline break-all"
                      >
                        {item.link}
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggle(item, "approved")}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border ${
                          item.approved === false
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        {item.approved === false ? "✓ Yayına Al" : "Gizle"}
                      </button>
                      <button
                        onClick={() => handleToggle(item, "featured")}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border ${
                          item.featured
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        ★ {item.featured ? "Vitrinde" : "Vitrine Al"}
                      </button>
                      <button
                        onClick={() => handleToggle(item, "verified")}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border ${
                          item.verified
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        ✓ {item.verified ? "Onaylı" : "Onayla"}
                      </button>
                      <button
                        onClick={() => handleEditStart(item)}
                        className="px-2.5 py-1.5 rounded-lg text-xs bg-sky-500/15 text-sky-300 border border-sky-500/30"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs bg-rose-500/15 text-rose-400 border border-rose-500/30"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* KIRIK LİNK RAPORLARI SEKMESİ */}
        {activeTab === "reports" && (
          <div className="space-y-3">
            {loading ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Yükleniyor...
              </div>
            ) : reports.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Harika! Bekleyen kırık link bildirimi yok.
              </div>
            ) : (
              reports.map((report) => (
                <div
                  key={report.id}
                  className="glass-card rounded-2xl p-4 border-rose-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full">
                        ⚠ KIRIK LİNK
                      </span>
                      <span className="text-xs font-semibold text-amber-300">
                        {report.platform}
                      </span>
                      {report.createdAt && (
                        <span className="text-[11px] text-slate-400">
                          • {new Date(report.createdAt).toLocaleString("tr-TR")}
                        </span>
                      )}
                    </div>
                    <h2 className="font-bold text-base text-white">
                      {report.name}
                    </h2>
                    <div className="text-xs text-slate-400 break-all">
                      Davet Linki:{" "}
                      <a
                        href={report.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline"
                      >
                        {report.link}
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {report.pageUrl && (
                      <a
                        href={report.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10"
                      >
                        Sayfayı Aç
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteReport(report.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                    >
                      ✓ Çözüldü / Sil
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* REKLAM BANNER YÖNETİMİ */}
        {activeTab === "ads" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-6 max-w-2xl"
          >
            <div>
              <h2 className="text-lg font-bold">Reklam Banner Yönetimi</h2>
              <p className="text-xs text-slate-400 mt-1">
                Aktif ettiğinizde ziyaretçilere görsel banner gösterilir. Pasif
                olduğunda şık bir reklam alanı kutusu görünür.
              </p>
            </div>

            <div className="space-y-3 p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-300">
                  1. Orta Banner (Kartların Üstü)
                </h3>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.adMiddleActive)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adMiddleActive: e.target.checked,
                      })
                    }
                  />
                  Aktif
                </label>
              </div>
              <input
                value={settings.adMiddleImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleImage: e.target.value })
                }
                placeholder="Banner Görsel URL (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
              <input
                value={settings.adMiddleLink || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleLink: e.target.value })
                }
                placeholder="Tıklanınca Gideceği Link (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-3 p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-300">
                  2. Alt Banner (Kartların Altı)
                </h3>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.adBottomActive)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adBottomActive: e.target.checked,
                      })
                    }
                  />
                  Aktif
                </label>
              </div>
              <input
                value={settings.adBottomImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adBottomImage: e.target.value })
                }
                placeholder="Banner Görsel URL (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
              <input
                value={settings.adBottomLink || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adBottomLink: e.target.value })
                }
                placeholder="Tıklanınca Gideceği Link (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Banner Ayarlarını Kaydet
            </button>
          </form>
        )}

        {/* EKLE / DÜZENLE FORMU */}
        {activeTab === "form" && (
          <form
            onSubmit={handleSaveCommunity}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">
              {editingItem ? "Topluluğu Düzenle" : "Yeni Topluluk Ekle"}
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ad *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Platform</label>
                <select
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                >
                  {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Kategori</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Üye Sayısı</label>
                <input
                  value={form.members}
                  onChange={(e) => setForm({ ...form, members: e.target.value })}
                  placeholder="Örn: 5.4K Üye"
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Davet Linki *</label>
              <input
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Etiketler (virgülle)</label>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="#AI, #Kripto"
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">SEO Skoru (0-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.seoScore}
                  onChange={(e) => setForm({ ...form, seoScore: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Açıklama</label>
              <textarea
                rows={3}
                value={form.desc}
                onChange={(e) => setForm({ ...form, desc: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.verified}
                  onChange={(e) => setForm({ ...form, verified: e.target.checked })}
                />
                ✓ Doğrulanmış Rozeti
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                ★ VİTRİN (Öne Çıkan)
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("communities")}
                className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm"
              >
                Vazgeç
              </button>
            </div>
          </form>
        )}

        {/* GENEL METİNLER */}
        {activeTab === "general" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">Site Metinleri & Marka</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Marka Adı</label>
                <input
                  value={settings.brandName}
                  onChange={(e) =>
                    setSettings({ ...settings, brandName: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Üst Alt-Başlık</label>
                <input
                  value={settings.brandSubtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, brandSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Üst Rozet Yazısı</label>
              <input
                value={settings.badgeText}
                onChange={(e) =>
                  setSettings({ ...settings, badgeText: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Ana Başlık (Hero H1)</label>
              <input
                value={settings.heroTitle}
                onChange={(e) =>
                  setSettings({ ...settings, heroTitle: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Ana Açıklama</label>
              <textarea
                rows={3}
                value={settings.heroDesc}
                onChange={(e) =>
                  setSettings({ ...settings, heroDesc: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ekleme Butonu Yazısı</label>
                <input
                  value={settings.addButtonText}
                  onChange={(e) =>
                    setSettings({ ...settings, addButtonText: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Alt Bilgi (Footer)</label>
                <input
                  value={settings.footerText}
                  onChange={(e) =>
                    setSettings({ ...settings, footerText: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Ayarları Kaydet
            </button>
          </form>
        )}

        {/* DUYURU BANDI */}
        {activeTab === "announcement" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">Duyuru Bandı</h2>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={settings.announcementActive}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcementActive: e.target.checked,
                  })
                }
              />
              Duyuru bandını sitede göster
            </label>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Duyuru Metni</label>
              <input
                value={settings.announcementText}
                onChange={(e) =>
                  setSettings({ ...settings, announcementText: e.target.value })
                }
                placeholder="Örn: Haftanın sponsorlu kanalı yayında! İncelemek için tıkla."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tıklanınca Gideceği Link (isteğe bağlı)</label>
              <input
                value={settings.announcementLink}
                onChange={(e) =>
                  setSettings({ ...settings, announcementLink: e.target.value })
                }
                placeholder="https://..."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Duyuruyu Kaydet
            </button>
          </form>
        )}

        {/* SEO & İSTATİSTİKLER */}
        {activeTab === "seo" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">SEO & İstatistik Etiketleri</h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Google Başlık (Meta Title)</label>
              <input
                value={settings.seoTitle}
                onChange={(e) =>
                  setSettings({ ...settings, seoTitle: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Google Açıklama (Meta Description)</label>
              <textarea
                rows={3}
                value={settings.seoDesc}
                onChange={(e) =>
                  setSettings({ ...settings, seoDesc: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">2. İstatistik Değeri</label>
                <input
                  value={settings.statValue2}
                  onChange={(e) =>
                    setSettings({ ...settings, statValue2: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">4. İstatistik Değeri</label>
                <input
                  value={settings.statValue4}
                  onChange={(e) =>
                    setSettings({ ...settings, statValue4: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
