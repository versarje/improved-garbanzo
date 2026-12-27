"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PLATFORMS } from "../../data/communities";
import {
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  fetchSiteSettings,
  saveSiteSettings,
  addFirebaseCommunity,
  updateFirebaseCommunity,
  deleteFirebaseCommunity,
  signInUser,
} from "../../lib/firebase";
import { isVitrinActive, TIER_STYLES } from "../../lib/helpers";
import PlatformIcon from "../components/PlatformIcon";

function makeSlug(text = "") {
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
  const [adminUser, setAdminUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState("communities"); // "communities" | "add" | "settings"
  const [communities, setCommunities] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Filtreler
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "pending" | "approved" | "vitrin"
  const [search, setSearch] = useState("");

  // Düzenleme Modalı
  const [editing, setEditing] = useState(null);

  // Admin Hızlı Topluluk Ekleme
  const [newItem, setNewItem] = useState({
    name: "",
    platform: "Telegram",
    category: "Teknoloji",
    link: "",
    desc: "",
    tier: "normal",
    verified: true,
    vitrinUntil: "",
  });

  useEffect(() => {
    const saved =
      localStorage.getItem("communify_admin") ||
      localStorage.getItem("communify_user");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.email && parsed?.idToken) {
          setAdminUser(parsed);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (adminUser) {
      loadAll();
    }
  }, [adminUser]);

  async function loadAll() {
    setLoading(true);
    try {
      const [list, site] = await Promise.all([
        fetchFirebaseCommunities(),
        fetchSiteSettings(),
      ]);
      setCommunities(list);
      setSettings({ ...DEFAULT_SITE_SETTINGS, ...site });
    } catch (err) {
      notify("Veri çekme hatası: " + (err?.message || "Bilinmeyen hata"));
    }
    setLoading(false);
  }

  function notify(msg) {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPass = password.trim();
      const res = await signInUser(cleanEmail, cleanPass);

      if (!res || !res.ok) {
        const detail =
          res?.error ||
          JSON.stringify(res) ||
          "Firebase Auth boş yanıt döndürdü.";
        setAuthError(`Giriş başarısız → ${detail}`);
        setAuthLoading(false);
        return;
      }

      const u = { email: res.email, uid: res.uid, idToken: res.idToken };
      setAdminUser(u);
      localStorage.setItem("communify_admin", JSON.stringify(u));
    } catch (err) {
      setAuthError(
        `Bağlantı / Kod hatası → ${err?.message || "Bilinmeyen hata"}`
      );
    }
    setAuthLoading(false);
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem("communify_admin");
  };

  const handleQuickUpdate = async (item, patch, label = "Güncellendi") => {
    const updated = { ...item, ...patch };
    const ok = await updateFirebaseCommunity(
      item.id,
      patch,
      adminUser?.idToken
    );
    if (ok !== false) {
      setCommunities((prev) =>
        prev.map((c) => (c.id === item.id ? updated : c))
      );
      notify(`✓ ${label}`);
    } else {
      alert("Güncelleme başarısız oldu (yetki veya bağlantı hatası).");
    }
  };

  const handleDelete = async (item) => {
    if (!confirm(`"${item.name}" topluluğunu silmek istediğine emin misin?`))
      return;
    const ok = await deleteFirebaseCommunity(item.id, adminUser?.idToken);
    if (ok !== false) {
      setCommunities((prev) => prev.filter((c) => c.id !== item.id));
      notify("Silindi.");
    } else {
      alert("Silme işlemi başarısız oldu.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    const patch = {
      name: editing.name.trim(),
      slug: makeSlug(editing.name),
      platform: editing.platform,
      category: editing.category,
      link: editing.link.trim(),
      desc: editing.desc.trim(),
      seoScore: Number(editing.seoScore) || 90,
      verified: Boolean(editing.verified),
      approved: editing.approved !== false,
      tier: editing.tier || "normal",
      featured:
        editing.tier === "vitrin" ||
        editing.tier === "kurucu" ||
        editing.tier === "sponsor",
      vitrinUntil: editing.vitrinUntil || "",
    };
    await handleQuickUpdate(editing, patch, "Topluluk kaydedildi");
    setEditing(null);
  };

  const handleAdminAdd = async (e) => {
    e.preventDefault();
    if (!newItem.name.trim() || !newItem.link.trim()) {
      alert("Ad ve link zorunlu.");
      return;
    }
    const isFeatured =
      newItem.tier === "vitrin" ||
      newItem.tier === "kurucu" ||
      newItem.tier === "sponsor";

    const payload = {
      id: Date.now(),
      slug: makeSlug(newItem.name),
      name: newItem.name.trim(),
      platform: newItem.platform,
      category: newItem.category || "Genel",
      link: newItem.link.trim().startsWith("http")
        ? newItem.link.trim()
        : `https://${newItem.link.trim()}`,
      desc: newItem.desc.trim(),
      seoScore: 95,
      verified: Boolean(newItem.verified),
      approved: true,
      tier: newItem.tier,
      featured: isFeatured,
      vitrinUntil: newItem.vitrinUntil || "",
      ownerEmail: adminUser?.email || "admin",
      tags: [`#${newItem.category || "Genel"}`],
      badges: [],
    };
    const ok = await addFirebaseCommunity(payload);
    if (ok) {
      setCommunities((prev) => [payload, ...prev]);
      setNewItem({
        name: "",
        platform: "Telegram",
        category: "Teknoloji",
        link: "",
        desc: "",
        tier: "normal",
        verified: true,
        vitrinUntil: "",
      });
      notify("✓ Yeni topluluk doğrudan yayına alındı!");
      setTab("communities");
    } else {
      alert("Ekleme sırasında hata oluştu.");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const ok = await saveSiteSettings(settings, adminUser?.idToken);
    if (ok !== false) {
      notify("✓ Site ve banner ayarları kaydedildi!");
    } else {
      alert("Ayarlar kaydedilemedi.");
    }
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#07090F] text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
        >
          <h1 className="text-xl font-black">Admin Girişi</h1>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Yönetici E-posta"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
          />
          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 break-words">
              {authError}
            </div>
          )}
          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm disabled:opacity-60"
          >
            {authLoading ? "Kontrol ediliyor..." : "Giriş Yap"}
          </button>
          <Link
            href="/"
            className="block text-center text-xs text-slate-400 hover:text-white"
          >
            ← Ana Sayfaya Dön
          </Link>
        </form>
      </div>
    );
  }

  const pendingCount = communities.filter((c) => c.approved === false).length;
  const approvedCount = communities.filter((c) => c.approved !== false).length;
  const vitrinCount = communities.filter(isVitrinActive).length;

  const filtered = communities
    .filter((item) => {
      if (filterStatus === "pending" && item.approved !== false) return false;
      if (filterStatus === "approved" && item.approved === false) return false;
      if (filterStatus === "vitrin" && !isVitrinActive(item)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name?.toLowerCase().includes(q) ||
          item.platform?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.ownerEmail?.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => (b.id || 0) - (a.id || 0));

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-4 sm:p-6 pb-16">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Üst Başlık */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-amber-300 hover:underline">
              ← Ana Sayfaya Dön
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Yönetim Paneli
            </h1>
            <p className="text-xs text-slate-400">{adminUser.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAll}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs hover:bg-white/10"
            >
              Yenile
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300"
            >
              Çıkış
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
            {statusMsg}
          </div>
        )}

        {/* Özet Kartlar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10">
            <div className="text-2xl font-black">{communities.length}</div>
            <div className="text-[11px] text-slate-400">Toplam Kayıt</div>
          </div>
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-amber-400/40">
            <div className="text-2xl font-black text-amber-300">
              {pendingCount}
            </div>
            <div className="text-[11px] text-slate-400">Onay Bekleyen</div>
          </div>
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-emerald-400/40">
            <div className="text-2xl font-black text-emerald-400">
              {approvedCount}
            </div>
            <div className="text-[11px] text-slate-400">Yayında</div>
          </div>
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-purple-400/40">
            <div className="text-2xl font-black text-purple-300">
              {vitrinCount}
            </div>
            <div className="text-[11px] text-slate-400">Aktif Çerçeve</div>
          </div>
        </div>

        {/* Sekmeler */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "communities", label: "Topluluk Yönetimi" },
            { id: "add", label: "+ Yeni Topluluk Ekle" },
            { id: "settings", label: "Site & Banner Ayarları" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border ${
                tab === t.id
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : "bg-white/5 text-slate-300 border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* SEKME 1: TOPLULUKLAR */}
        {tab === "communities" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ad, platform, kategori veya ekleyen e-posta ara..."
                className="flex-1 rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              >
                <option value="all">Tümü ({communities.length})</option>
                <option value="pending">Onay Bekleyen ({pendingCount})</option>
                <option value="approved">Yayında ({approvedCount})</option>
                <option value="vitrin">Çerçeveli / Vitrin ({vitrinCount})</option>
              </select>
            </div>

            {loading ? (
              <p className="text-xs text-slate-400">Yükleniyor...</p>
            ) : filtered.length === 0 ? (
              <p className="text-xs text-slate-400">Kayıt bulunamadı.</p>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => {
                  const activeTier =
                    item.tier === "sponsor" ||
                    item.tier === "kurucu" ||
                    item.tier === "vitrin"
                      ? item.tier
                      : item.featured
                      ? "vitrin"
                      : "normal";

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl p-4 bg-[#0B0F1A] space-y-3 ${
                        TIER_STYLES[activeTier] || "border border-white/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <PlatformIcon
                              platform={item.platform}
                              className="w-4 h-4"
                            />
                            <span className="font-bold text-sm">
                              {item.name}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                item.approved === false
                                  ? "bg-amber-500/20 text-amber-300"
                                  : "bg-emerald-500/20 text-emerald-300"
                              }`}
                            >
                              {item.approved === false
                                ? "ONAY BEKLİYOR"
                                : "YAYINDA"}
                            </span>
                            {item.verified && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300">
                                ✓ DOĞRULANMIŞ
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {item.platform} • {item.category} • Ekleyen:{" "}
                            {item.ownerEmail || "-"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            value={activeTier}
                            onChange={(e) => {
                              const tier = e.target.value;
                              handleQuickUpdate(
                                item,
                                {
                                  tier,
                                  featured: tier !== "normal",
                                },
                                `Çerçeve: ${tier}`
                              );
                            }}
                            className="rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-[11px]"
                          >
                            <option value="normal">Normal</option>
                            <option value="vitrin">★ Altın (Vitrin)</option>
                            <option value="kurucu">◆ Zümrüt (Kurucu)</option>
                            <option value="sponsor">Mor (Sponsor)</option>
                          </select>

                          <button
                            onClick={() =>
                              handleQuickUpdate(
                                item,
                                { approved: item.approved === false },
                                item.approved === false
                                  ? "Onaylandı"
                                  : "Yayından kaldırıldı"
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                              item.approved === false
                                ? "bg-emerald-400 text-slate-950"
                                : "bg-white/10 text-slate-200"
                            }`}
                          >
                            {item.approved === false ? "Onayla" : "Gizle"}
                          </button>

                          <button
                            onClick={() =>
                              handleQuickUpdate(
                                item,
                                { verified: !item.verified },
                                item.verified
                                  ? "Doğrulama kaldırıldı"
                                  : "Doğrulandı"
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px]"
                          >
                            {item.verified ? "✓ Kaldır" : "✓ Doğrula"}
                          </button>

                          <button
                            onClick={() =>
                              setEditing({ ...item, tier: activeTier })
                            }
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[11px]"
                          >
                            Düzenle
                          </button>

                          <button
                            onClick={() => handleDelete(item)}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[11px]"
                          >
                            Sil
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SEKME 2: YENİ TOPLULUK EKLE */}
        {tab === "add" && (
          <form
            onSubmit={handleAdminAdd}
            className="max-w-xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">Doğrudan Yayında Topluluk Ekle</h2>
            <input
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="Topluluk Adı *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newItem.platform}
                onChange={(e) =>
                  setNewItem({ ...newItem, platform: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              >
                {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={newItem.category}
                onChange={(e) =>
                  setNewItem({ ...newItem, category: e.target.value })
                }
                placeholder="Kategori"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
            </div>
            <input
              value={newItem.link}
              onChange={(e) => setNewItem({ ...newItem, link: e.target.value })}
              placeholder="Davet Linki *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={newItem.desc}
              onChange={(e) => setNewItem({ ...newItem, desc: e.target.value })}
              placeholder="Kısa açıklama..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-slate-400">
                  Çerçeve Tipi
                </label>
                <select
                  value={newItem.tier}
                  onChange={(e) =>
                    setNewItem({ ...newItem, tier: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                >
                  <option value="normal">Normal</option>
                  <option value="vitrin">★ Altın (Vitrin)</option>
                  <option value="kurucu">◆ Zümrüt (Kurucu)</option>
                  <option value="sponsor">Mor (Sponsor)</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  Vitrin Bitiş Tarihi (opsiyonel)
                </label>
                <input
                  type="date"
                  value={newItem.vitrinUntil}
                  onChange={(e) =>
                    setNewItem({ ...newItem, vitrinUntil: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={newItem.verified}
                onChange={(e) =>
                  setNewItem({ ...newItem, verified: e.target.checked })
                }
              />
              Doğrulanmış rozeti (✓) ekle
            </label>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Yayına Al
            </button>
          </form>
        )}

        {/* SEKME 3: SİTE & BANNER AYARLARI */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">Site &amp; Reklam Banner Ayarları</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-slate-400">Marka Adı</label>
                <input
                  value={settings.brandName || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, brandName: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Alt Başlık</label>
                <input
                  value={settings.brandSubtitle || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, brandSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <input
                  type="checkbox"
                  checked={Boolean(settings.announcementActive)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementActive: e.target.checked,
                    })
                  }
                />
                Üst Duyuru Bandı Aktif
              </label>
              <input
                value={settings.announcementText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, announcementText: e.target.value })
                }
                placeholder="Duyuru metni..."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.announcementLink || ""}
                onChange={(e) =>
                  setSettings({ ...settings, announcementLink: e.target.value })
                }
                placeholder="Duyuru linki (opsiyonel)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-purple-300">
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
                Orta / Üst Reklam Banner Aktif
              </label>
              <input
                value={settings.adMiddleImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleImage: e.target.value })
                }
                placeholder="Görsel URL (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.adMiddleLink || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleLink: e.target.value })
                }
                placeholder="Tıklama Linki (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-purple-300">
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
                Alt Reklam Banner Aktif
              </label>
              <input
                value={settings.adBottomImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adBottomImage: e.target.value })
                }
                placeholder="Görsel URL (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.adBottomLink || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adBottomLink: e.target.value })
                }
                placeholder="Tıklama Linki (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400">Footer Metni</label>
              <input
                value={settings.footerText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, footerText: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Ayarları Kaydet
            </button>
          </form>
        )}
      </div>

      {/* DÜZENLEME MODALI */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-3xl p-6 bg-[#0B0F1A] border border-white/15 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Topluluk Düzenle</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <input
              value={editing.name || ""}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm"
              placeholder="Ad"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={editing.platform || "Telegram"}
                onChange={(e) =>
                  setEditing({ ...editing, platform: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              >
                {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={editing.category || ""}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                placeholder="Kategori"
              />
            </div>
            <input
              value={editing.link || ""}
              onChange={(e) => setEditing({ ...editing, link: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Link"
            />
            <textarea
              rows={2}
              value={editing.desc || ""}
              onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Açıklama"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={editing.tier || "normal"}
                onChange={(e) =>
                  setEditing({ ...editing, tier: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="vitrin">★ Altın (Vitrin)</option>
                <option value="kurucu">◆ Zümrüt (Kurucu)</option>
                <option value="sponsor">Mor (Sponsor)</option>
              </select>
              <input
                type="date"
                value={editing.vitrinUntil || ""}
                onChange={(e) =>
                  setEditing({ ...editing, vitrinUntil: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(editing.verified)}
                  onChange={(e) =>
                    setEditing({ ...editing, verified: e.target.checked })
                  }
                />
                Doğrulanmış
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editing.approved !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, approved: e.target.checked })
                  }
                />
                Yayında
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
