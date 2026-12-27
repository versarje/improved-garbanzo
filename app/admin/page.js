"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PLATFORMS } from "../../data/communities";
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
import { RULE_BADGES, isVitrinActive } from "../../lib/helpers";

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
  const [selectedIds, setSelectedIds] = useState([]);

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
    tier: "normal",
    vitrinUntil: "",
    badges: [],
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

  const pendingItems = items.filter((i) => i.approved === false);

  const topPlatform = (() => {
    const counts = {};
    items.forEach((i) => {
      counts[i.platform] = (counts[i.platform] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted[0]?.[0] || "-";
  })();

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
    if (e) e.preventDefault();
    const ok = await saveSiteSettingsAuth(settings, idToken);
    showToast(ok ? "Ayarlar kaydedildi!" : "Kaydetme hatası!");
  };

  const handleMoveToAnnouncement = async (item) => {
    const updated = {
      ...settings,
      announcementActive: true,
      announcementText: `★ Öne Çıkan: ${item.name} (${item.platform}) — Katılmak için tıkla!`,
      announcementLink: item.link,
    };
    setSettings(updated);
    const ok = await saveSiteSettingsAuth(updated, idToken);
    showToast(ok ? "Duyuru bandına taşındı!" : "Taşıma hatası!");
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = async () => {
    for (const id of selectedIds) {
      await updateFirebaseCommunityAuth(id, { approved: true }, idToken);
    }
    setItems((prev) =>
      prev.map((c) =>
        selectedIds.includes(c.id) ? { ...c, approved: true } : c
      )
    );
    setSelectedIds([]);
    showToast("Seçilenler yayına alındı!");
  };

  const handleBulkDelete = async () => {
    if (!confirm(`${selectedIds.length} ilanı silmek istediğine emin misin?`))
      return;
    for (const id of selectedIds) {
      await deleteFirebaseCommunityAuth(id, idToken);
    }
    setItems((prev) => prev.filter((c) => !selectedIds.includes(c.id)));
    setSelectedIds([]);
    showToast("Seçilenler silindi!");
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
      tier: item.tier || "normal",
      vitrinUntil: item.vitrinUntil || "",
      badges: item.badges || [],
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
      tier: "normal",
      vitrinUntil: "",
      badges: [],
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
      tier: form.tier || "normal",
      vitrinUntil: form.vitrinUntil || "",
      badges: form.badges || [],
      approved: editingItem ? editingItem.approved !== false : true,
      tags: cleanTags.length ? cleanTags : [`#${form.category}`],
      desc: form.desc.trim(),
      color:
        COLOR_MAP[form.platform] ||
        "text-amber-300 bg-amber-500/10 border-amber-500/30",
      link: form.link.trim().startsWith("http")
        ? form.link.trim()
        : `https://${form.link.trim()}`,
    };

    if (editingItem) {
      const ok = await updateFirebaseCommunityAuth(
        editingItem.id,
        payload,
        idToken
      );
      if (ok) {
        setItems((prev) =>
          prev.map((c) => (c.id === editingItem.id ? payload : c))
        );
        showToast("Topluluk güncellendi!");
      }
    } else {
      const ok = await addFirebaseCommunityAuth(payload, idToken);
      if (ok) {
        setItems((prev) => [payload, ...prev]);
        showToast("Yeni topluluk eklendi!");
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
    }
  };

  const handleToggle = async (item, field) => {
    const currentVal =
      field === "approved" ? item.approved !== false : Boolean(item[field]);
    const nextVal = !currentVal;
    const ok = await updateFirebaseCommunityAuth(
      item.id,
      { [field]: nextVal },
      idToken
    );
    if (ok) {
      setItems((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, [field]: nextVal } : c))
      );
      showToast("Durum güncellendi.");
    }
  };

  const handleDeleteReport = async (id) => {
    if (!confirm("Bildirimi çözüldü olarak silmek istiyor musun?")) return;
    const ok = await deleteBrokenLinkReportAuth(id, idToken);
    if (ok) {
      setReports((prev) => prev.filter((r) => r.id !== id));
      showToast("Bildirim silindi.");
    }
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
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin E-posta"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-3 text-sm text-white"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre"
            required
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-3 text-sm text-white"
          />
          {loginError && <p className="text-xs text-rose-400">{loginError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black">
              C
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Yönetim Paneli</h1>
              <p className="text-[11px] text-slate-400">
                {items.length} topluluk • {pendingItems.length} onay bekleyen
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 sm:flex items-center gap-2">
            <button
              onClick={handleNewStart}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs text-center whitespace-nowrap"
            >
              + Yeni Ekle
            </button>
            <Link
              href="/"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-center whitespace-nowrap"
            >
              ← Site
            </Link>
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs text-center whitespace-nowrap"
            >
              Çıkış
            </button>
          </div>
        </div>

        {/* 4'lü Basit Analitik Kartları */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
          <div className="glass-card rounded-2xl p-3">
            <div className="text-xl font-black text-amber-300">
              {items.length}
            </div>
            <div className="text-[10px] text-slate-400">Toplam İlan</div>
          </div>
          <div className="glass-card rounded-2xl p-3">
            <div className="text-xl font-black text-emerald-400">
              {pendingItems.length}
            </div>
            <div className="text-[10px] text-slate-400">Onay Bekleyen</div>
          </div>
          <div className="glass-card rounded-2xl p-3">
            <div className="text-xl font-black text-sky-400">{topPlatform}</div>
            <div className="text-[10px] text-slate-400">Lider Platform</div>
          </div>
          <div className="glass-card rounded-2xl p-3">
            <div className="text-xl font-black text-rose-400">
              {reports.length}
            </div>
            <div className="text-[10px] text-slate-400">Açık Rapor</div>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            ✓ {statusMsg}
          </div>
        )}

        {/* Tek Satır Yatay Kaydırılabilir Sekmeler */}
        <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-3 mb-5 border-b border-white/10">
          {[
            { id: "communities", label: "Topluluklar" },
            {
              id: "pending",
              label: `Hızlı Onay (${pendingItems.length})`,
            },
            { id: "reports", label: `Raporlar (${reports.length})` },
            { id: "ads", label: "Reklamlar" },
            { id: "announcement", label: "Duyuru" },
            { id: "general", label: "Genel" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                  : "bg-white/5 text-slate-300 border-white/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TOPLULUKLAR + TOPLU İŞLEM (BULK ACTIONS) */}
        {activeTab === "communities" && (
          <div className="space-y-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Topluluk, platform veya kategori ara..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-2.5 text-sm text-white"
            />
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs">
                <span className="font-bold text-amber-300">
                  {selectedIds.length} seçili:
                </span>
                <button
                  onClick={handleBulkApprove}
                  className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                >
                  ✓ Yayına Al
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40"
                >
                  Sil
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-2 py-1 text-slate-400"
                >
                  İptal
                </button>
              </div>
            )}
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-amber-300">
                          {item.platform}
                        </span>
                        <span className="text-slate-400">{item.category}</span>
                        {item.vitrinUntil && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full ${
                              isVitrinActive(item)
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {isVitrinActive(item)
                              ? `Vitrin: ${item.vitrinUntil}`
                              : "Vitrin Süresi Doldu"}
                          </span>
                        )}
                      </div>
                      <h2 className="font-bold text-base">{item.name}</h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleMoveToAnnouncement(item)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] bg-purple-500/15 text-purple-300 border border-purple-500/30"
                    >
                      📢 Duyuruya Taşı
                    </button>
                    <button
                      onClick={() => handleToggle(item, "featured")}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] border ${
                        item.featured
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : "bg-white/5 text-slate-300 border-white/10"
                      }`}
                    >
                      ★ {item.featured ? "Vitrinde" : "Vitrin"}
                    </button>
                    <button
                      onClick={() => handleEditStart(item)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] bg-sky-500/15 text-sky-300 border border-sky-500/30"
                    >
                      Düzenle
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] bg-rose-500/15 text-rose-400 border border-rose-500/30"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HIZLI ONAY SEKMESİ */}
        {activeTab === "pending" && (
          <div className="space-y-3">
            {pendingItems.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Onay bekleyen yeni topluluk yok.
              </div>
            ) : (
              pendingItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-4 border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-xs text-amber-300 font-bold">
                      {item.platform} • {item.category}
                    </span>
                    <h2 className="font-bold text-base">{item.name}</h2>
                    <p className="text-xs text-sky-400 break-all">{item.link}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleToggle(item, "approved")}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    >
                      ✓ Onayla &amp; Yayınla
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="px-3.5 py-2 rounded-xl text-xs bg-rose-500/15 text-rose-400 border border-rose-500/30"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* RAPORLAR (KIRIK LİNK / SPAM) */}
        {activeTab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
                Bekleyen rapor yok.
              </div>
            ) : (
              reports.map((report) => (
                <div
                  key={report.id}
                  className="glass-card rounded-2xl p-4 border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] font-bold text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full">
                      ⚠ {report.reason || "KIRIK LİNK / SPAM"}
                    </span>
                    <h2 className="font-bold text-base mt-1">{report.name}</h2>
                    <p className="text-xs text-sky-400 break-all">
                      {report.link}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteReport(report.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  >
                    ✓ Çözüldü / Sil
                  </button>
                </div>
              ))
            )}
          </div>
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
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ad *"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
              <select
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              >
                {PLATFORMS.filter((p) => p !== "Hepsi").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Kategori"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
              <input
                value={form.members}
                onChange={(e) => setForm({ ...form, members: e.target.value })}
                placeholder="Üye Sayısı"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              placeholder="Davet Linki *"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={form.tier}
                onChange={(e) => setForm({ ...form, tier: e.target.value })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="normal">Çerçeve: Normal</option>
                <option value="vitrin">Çerçeve: ★ Vitrin (Altın)</option>
                <option value="kurucu">Çerçeve: ◆ Kurucu (Zümrüt)</option>
                <option value="sponsor">Çerçeve: 💎 Sponsor (Mor)</option>
              </select>
              <input
                type="date"
                value={form.vitrinUntil}
                onChange={(e) =>
                  setForm({ ...form, vitrinUntil: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
                title="Vitrin Bitiş Tarihi"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {RULE_BADGES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      badges: prev.badges.includes(b)
                        ? prev.badges.filter((x) => x !== b)
                        : [...prev.badges, b],
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                    form.badges.includes(b)
                      ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                      : "bg-white/5 text-slate-300 border-white/10"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
              placeholder="Açıklama"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.verified}
                  onChange={(e) =>
                    setForm({ ...form, verified: e.target.checked })
                  }
                />{" "}
                ✓ Doğrulanmış
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm({ ...form, featured: e.target.checked })
                  }
                />{" "}
                ★ Vitrin
              </label>
            </div>
            <div className="flex gap-2">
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

        {/* REKLAMLAR, DUYURU VE GENEL */}
        {activeTab === "ads" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">Reklam Banner Yönetimi</h2>
            <input
              value={settings.adMiddleImage || ""}
              onChange={(e) =>
                setSettings({ ...settings, adMiddleImage: e.target.value })
              }
              placeholder="Orta Banner Görsel URL"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <input
              value={settings.adMiddleLink || ""}
              onChange={(e) =>
                setSettings({ ...settings, adMiddleLink: e.target.value })
              }
              placeholder="Orta Banner Link"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(settings.adMiddleActive)}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleActive: e.target.checked })
                }
              />{" "}
              Orta Banner Aktif
            </label>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}

        {activeTab === "announcement" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">Duyuru Bandı</h2>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(settings.announcementActive)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcementActive: e.target.checked,
                  })
                }
              />{" "}
              Aktif
            </label>
            <input
              value={settings.announcementText || ""}
              onChange={(e) =>
                setSettings({ ...settings, announcementText: e.target.value })
              }
              placeholder="Duyuru Metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <input
              value={settings.announcementLink || ""}
              onChange={(e) =>
                setSettings({ ...settings, announcementLink: e.target.value })
              }
              placeholder="Link"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}

        {activeTab === "general" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-card rounded-2xl p-6 space-y-4 max-w-2xl"
          >
            <h2 className="text-lg font-bold">Genel Site Metinleri</h2>
            <input
              value={settings.brandName || ""}
              onChange={(e) =>
                setSettings({ ...settings, brandName: e.target.value })
              }
              placeholder="Marka Adı"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <input
              value={settings.heroTitle || ""}
              onChange={(e) =>
                setSettings({ ...settings, heroTitle: e.target.value })
              }
              placeholder="Hero Başlık"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={3}
              value={settings.heroDesc || ""}
              onChange={(e) =>
                setSettings({ ...settings, heroDesc: e.target.value })
              }
              placeholder="Hero Açıklama"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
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
