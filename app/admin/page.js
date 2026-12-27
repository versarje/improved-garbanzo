"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { PLATFORMS } from "../../data/communities";
import {
  FIREBASE_CONFIG,
  DEFAULT_SITE_SETTINGS,
  fetchFirebaseCommunities,
  fetchSiteSettings,
  saveSiteSettings,
  addFirebaseCommunity,
  updateFirebaseCommunity,
  deleteFirebaseCommunity,
  signInUser,
} from "../../lib/firebase";
import {
  RULE_BADGES,
  isVitrinActive,
  isLinkSafe,
  TIER_STYLES,
} from "../../lib/helpers";
import PlatformIcon from "../components/PlatformIcon";

const DB_URL = FIREBASE_CONFIG.databaseURL.replace(/\/+$/, "");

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

function normalizeLink(url = "") {
  return String(url)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

function getDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

const COLOR_PRESETS = [
  { label: "Varsayılan (Platform)", value: "" },
  {
    label: "Altın",
    value: "text-amber-300 bg-amber-500/10 border-amber-500/30",
  },
  {
    label: "Zümrüt",
    value: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  },
  {
    label: "Mor",
    value: "text-purple-400 bg-purple-500/10 border-purple-500/30",
  },
  {
    label: "Gökyüzü",
    value: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  },
  {
    label: "Gül",
    value: "text-rose-400 bg-rose-500/10 border-rose-500/30",
  },
];

export default function AdminPage() {
  const [adminUser, setAdminUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState("communities");
  const [communities, setCommunities] = useState([]);
  const [users, setUsers] = useState([]);
  const [settings, setSettings] = useState({
    ...DEFAULT_SITE_SETTINGS,
    telegramBotToken: "",
    telegramChatId: "",
    telegramActive: false,
    pageAbout: "",
    pageContact: "",
    pagePrivacy: "",
    pageAdsInfo: "",
    customCategories: "Teknoloji, Sohbet, Oyun, Eğitim, Finans, Müzik, Spor",
    // Bakım Modu & Güvenlik
    maintenanceMode: false,
    maintenanceText:
      "Sitemizde kısa bir bakım çalışması yapıyoruz. Çok yakında tekrar yayındayız.",
    blacklistWords: "",
    blacklistDomains: "",
    blacklistEmails: "",
    // Meta SEO & Doğrulama
    seoTitle: "COMMUNIFY — En İyi Topluluk, Grup ve Kanalları Keşfet",
    seoDescription:
      "WhatsApp, Telegram, Discord, Slack, Reddit ve daha fazlasında güncel, aktif ve doğrulanmış topluluklara tek merkezden ulaş.",
    seoOgImage: "",
    googleVerifyCode: "",
  });
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [searchTerms, setSearchTerms] = useState([]);
  const [lastSync, setLastSync] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Filtreler & Toplu Seçim
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPlatform, setFilterPlatform] = useState("Hepsi");
  const [search, setSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  // Import ref
  const importJsonRef = useRef(null);
  const importCsvRef = useRef(null);

  // Modallar
  const [editing, setEditing] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Admin Hızlı Ekleme
  const [newItem, setNewItem] = useState({
    name: "",
    platform: "Telegram",
    category: "Teknoloji",
    members: "",
    link: "",
    desc: "",
    tags: "",
    badges: [],
    color: "",
    seoScore: 95,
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

  async function loadNodeList(nodeName, idToken) {
    try {
      const auth = idToken ? `?auth=${idToken}` : "";
      const res = await fetch(`${DB_URL}/${nodeName}.json${auth}`, {
        cache: "no-store",
      });
      if (!res.ok) return [];
      const data = await res.json();
      if (!data) return [];
      return Object.entries(data).map(([k, v]) => ({
        _k: k,
        uid: k,
        ...(v || {}),
      }));
    } catch {
      return [];
    }
  }

  async function loadLogs(idToken) {
    try {
      const [d1, d2] = await Promise.all([
        loadNodeList("logs", idToken),
        loadNodeList("user_logs", idToken),
      ]);
      const merged = [
        ...d1.map((x) => ({ ...x, _node: "logs" })),
        ...d2.map((x) => ({ ...x, _node: "user_logs" })),
      ];
      merged.sort((a, b) =>
        String(b.isoTime || b.date || "").localeCompare(
          String(a.isoTime || a.date || "")
        )
      );
      return merged;
    } catch {
      return [];
    }
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [list, site, usrList, logList, msgList, repList, srchList] =
        await Promise.all([
          fetchFirebaseCommunities(),
          fetchSiteSettings(),
          loadNodeList("users", adminUser?.idToken),
          loadLogs(adminUser?.idToken),
          loadNodeList("messages", adminUser?.idToken),
          loadNodeList("reports", adminUser?.idToken),
          loadNodeList("search_stats", adminUser?.idToken),
        ]);
      setCommunities(list);
      setSettings((prev) => ({
        ...prev,
        ...DEFAULT_SITE_SETTINGS,
        ...(site || {}),
      }));
      setUsers(usrList);
      setLogs(logList);
      setMessages(
        msgList.sort((a, b) =>
          String(b.date || "").localeCompare(String(a.date || ""))
        )
      );
      setReports(
        repList.sort((a, b) =>
          String(b.date || "").localeCompare(String(a.date || ""))
        )
      );
      setSearchTerms(
        srchList.sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0))
      );
      setLastSync(new Date().toLocaleTimeString("tr-TR"));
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
      const res = await signInUser(email.trim().toLowerCase(), password.trim());
      if (!res || !res.ok) {
        setAuthError(res?.error || "Giriş başarısız.");
        setAuthLoading(false);
        return;
      }
      const u = { email: res.email, uid: res.uid, idToken: res.idToken };
      setAdminUser(u);
      localStorage.setItem("communify_admin", JSON.stringify(u));
    } catch (err) {
      setAuthError("Bağlantı hatası: " + (err?.message || "Bilinmeyen hata"));
    }
    setAuthLoading(false);
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem("communify_admin");
  };

  // YEDEKLEME (JSON & CSV DIŞA AKTARMA)
  const handleExportJSON = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      communities,
      users,
      settings,
      logs,
      messages,
      reports,
      searchTerms,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `communify-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("✓ JSON yedeği indirildi.");
  };

  const handleExportCSV = () => {
    const headers = [
      "ID",
      "Ad",
      "Platform",
      "Kategori",
      "Uye",
      "Cerceve",
      "Dogrulanmis",
      "Yayinda",
      "SEO",
      "Link",
    ];
    const rows = communities.map((c) => [
      c.id || "",
      `"${String(c.name || "").replace(/"/g, '""')}"`,
      c.platform || "",
      c.category || "",
      `"${String(c.members || "").replace(/"/g, '""')}"`,
      c.tier || "normal",
      c.verified ? "Evet" : "Hayir",
      c.approved !== false ? "Evet" : "Hayir",
      c.seoScore || 90,
      c.link || "",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `communify-topluluklar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("✓ CSV dışa aktarıldı.");
  };

  // JSON YEDEKTEN GERİ YÜKLEME (RESTORE)
  const handleImportJSON = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.communities && !parsed.settings) {
        alert("Geçerli bir COMMUNIFY yedek dosyası değil.");
        return;
      }
      if (
        !confirm(
          "Seçilen JSON dosyasındaki topluluk ve ayar verileri Firebase'e geri yüklenecek. Devam edilsin mi?"
        )
      )
        return;

      const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
      if (Array.isArray(parsed.communities)) {
        const obj = {};
        parsed.communities.forEach((c) => {
          const k = c._fbKey || c.id || Date.now();
          obj[k] = { ...c };
          delete obj[k]._fbKey;
        });
        await fetch(`${DB_URL}/communities.json${auth}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(obj),
        });
      }
      if (parsed.settings) {
        await saveSiteSettings(parsed.settings, adminUser?.idToken);
      }
      await loadAll();
      notify("✓ JSON yedeği başarıyla geri yüklendi!");
    } catch (err) {
      alert("JSON okuma hatası: " + (err?.message || "Bilinmeyen hata"));
    }
    e.target.value = "";
  };

  // TOPLU CSV İÇE AKTARMA
  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        alert("CSV dosyasında eklenecek satır bulunamadı.");
        return;
      }
      let added = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        const name = cols[1] || cols[0];
        const platform = cols[2] || "Telegram";
        const category = cols[3] || "Genel";
        const members = cols[4] || "";
        const link = cols[9] || cols[5] || "";
        if (!name || !link) continue;
        const payload = {
          id: Date.now() + i,
          slug: makeSlug(name),
          name,
          platform,
          category,
          members,
          link: link.startsWith("http") ? link : `https://${link}`,
          desc: "",
          seoScore: 90,
          verified: false,
          approved: true,
          tier: "normal",
          featured: false,
          ownerEmail: adminUser?.email || "admin-import",
          tags: [`#${category}`],
          badges: [],
          clicks: 0,
          copies: 0,
        };
        const ok = await addFirebaseCommunity(payload, adminUser?.idToken);
        if (ok) added++;
      }
      await loadAll();
      notify(`✓ CSV içe aktarıldı: ${added} topluluk eklendi.`);
    } catch (err) {
      alert("CSV aktarma hatası: " + (err?.message || "Bilinmeyen hata"));
    }
    e.target.value = "";
  };

  // TOPLULUK GÜNCELLEME & SİLME
  const handleQuickUpdate = async (item, patch, label = "Güncellendi") => {
    const key = item._fbKey || item.id;
    const ok = await updateFirebaseCommunity(key, patch, adminUser?.idToken);
    if (ok) {
      setCommunities((prev) =>
        prev.map((c) => ((c._fbKey || c.id) === key ? { ...c, ...patch } : c))
      );
      notify(`✓ ${label}`);
    } else {
      alert("Güncelleme başarısız oldu. Firebase Rules iznini kontrol et.");
    }
  };

  const handleDelete = async (item) => {
    if (!confirm(`"${item.name}" topluluğunu silmek istediğine emin misin?`))
      return;
    const key = item._fbKey || item.id;
    const ok = await deleteFirebaseCommunity(key, adminUser?.idToken);
    if (ok) {
      setCommunities((prev) => prev.filter((c) => (c._fbKey || c.id) !== key));
      setSelectedIds((prev) => prev.filter((id) => id !== key));
      notify("Silindi.");
    } else {
      alert("Silme işlemi başarısız oldu.");
    }
  };

  const toggleSelect = (key) => {
    setSelectedIds((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const toggleBadge = (target, setTarget, badge) => {
    const current = Array.isArray(target.badges) ? target.badges : [];
    const next = current.includes(badge)
      ? current.filter((b) => b !== badge)
      : [...current, badge].slice(0, 3);
    setTarget({ ...target, badges: next });
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (
      action === "delete" &&
      !confirm(`${selectedIds.length} topluluk silinecek. Emin misin?`)
    )
      return;

    for (const key of selectedIds) {
      if (action === "approve") {
        await updateFirebaseCommunity(
          key,
          { approved: true },
          adminUser?.idToken
        );
      } else if (action === "verify") {
        await updateFirebaseCommunity(
          key,
          { verified: true },
          adminUser?.idToken
        );
      } else if (action === "delete") {
        await deleteFirebaseCommunity(key, adminUser?.idToken);
      }
    }

    if (action === "approve") {
      setCommunities((prev) =>
        prev.map((c) =>
          selectedIds.includes(c._fbKey || c.id) ? { ...c, approved: true } : c
        )
      );
      notify(`${selectedIds.length} topluluk onaylandı.`);
    } else if (action === "verify") {
      setCommunities((prev) =>
        prev.map((c) =>
          selectedIds.includes(c._fbKey || c.id) ? { ...c, verified: true } : c
        )
      );
      notify(`${selectedIds.length} topluluk doğrulandı.`);
    } else if (action === "delete") {
      setCommunities((prev) =>
        prev.filter((c) => !selectedIds.includes(c._fbKey || c.id))
      );
      notify(`${selectedIds.length} topluluk silindi.`);
    }
    setSelectedIds([]);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    const cleanTags = Array.isArray(editing.tags)
      ? editing.tags
      : String(editing.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const patch = {
      name: editing.name.trim(),
      slug: makeSlug(editing.name),
      platform: editing.platform,
      category: editing.category,
      members: String(editing.members || "").trim(),
      link: editing.link.trim(),
      desc: editing.desc.trim(),
      tags: cleanTags,
      badges: Array.isArray(editing.badges) ? editing.badges : [],
      color: editing.color || "",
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

    const cleanTags = newItem.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      id: Date.now(),
      slug: makeSlug(newItem.name),
      name: newItem.name.trim(),
      platform: newItem.platform,
      category: newItem.category || "Genel",
      members: newItem.members.trim() || "Yeni Topluluk",
      link: newItem.link.trim().startsWith("http")
        ? newItem.link.trim()
        : `https://${newItem.link.trim()}`,
      desc: newItem.desc.trim(),
      color: newItem.color || "",
      seoScore: Number(newItem.seoScore) || 95,
      verified: Boolean(newItem.verified),
      approved: true,
      tier: newItem.tier,
      featured: isFeatured,
      vitrinUntil: newItem.vitrinUntil || "",
      ownerEmail: adminUser?.email || "admin",
      tags: cleanTags.length ? cleanTags : [`#${newItem.category || "Genel"}`],
      badges: newItem.badges || [],
      clicks: 0,
      copies: 0,
    };
    const ok = await addFirebaseCommunity(payload, adminUser?.idToken);
    if (ok) {
      setCommunities((prev) => [
        { ...payload, _fbKey: String(payload.id) },
        ...prev,
      ]);
      setNewItem({
        name: "",
        platform: "Telegram",
        category: "Teknoloji",
        members: "",
        link: "",
        desc: "",
        tags: "",
        badges: [],
        color: "",
        seoScore: 95,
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

  // KULLANICI DÜZENLEME, BAN, ROL & SİLME
  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const patch = {
      fullName: editingUser.fullName || "",
      city: editingUser.city || "",
      birthDate: editingUser.birthDate || "",
      email: editingUser.email || "",
      role: editingUser.role || "user",
      banned: Boolean(editingUser.banned),
    };
    const res = await fetch(`${DB_URL}/users/${editingUser.uid}.json${auth}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.uid === editingUser.uid ? { ...u, ...patch } : u))
      );
      setEditingUser(null);
      notify("✓ Kullanıcı güncellendi.");
    } else {
      alert("Kullanıcı güncellenemedi.");
    }
  };

  const handleToggleBan = async (u) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const nextBanned = !u.banned;
    const res = await fetch(`${DB_URL}/users/${u.uid}.json${auth}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ banned: nextBanned }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((x) => (x.uid === u.uid ? { ...x, banned: nextBanned } : x))
      );
      notify(nextBanned ? "Kullanıcı engellendi." : "Engel kaldırıldı.");
    }
  };

  const handleDeleteUser = async (u) => {
    if (!confirm(`"${u.fullName || u.email}" kaydını silmek istiyor musun?`))
      return;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const res = await fetch(`${DB_URL}/users/${u.uid}.json${auth}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setUsers((prev) => prev.filter((x) => x.uid !== u.uid));
      notify("Kullanıcı kaydı silindi.");
    } else {
      alert("Silme başarısız.");
    }
  };

  // LOG SİLME & TOPLU TEMİZLEME
  const handleDeleteLog = async (l) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const res = await fetch(`${DB_URL}/${l._node}/${l._k}.json${auth}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLogs((prev) => prev.filter((x) => x._k !== l._k));
      notify("Log silindi.");
    }
  };

  const handleClearAllLogs = async () => {
    if (!confirm("TÜM log kayıtları kalıcı olarak silinecek. Emin misin?"))
      return;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    await Promise.all([
      fetch(`${DB_URL}/logs.json${auth}`, { method: "DELETE" }),
      fetch(`${DB_URL}/user_logs.json${auth}`, { method: "DELETE" }),
    ]);
    setLogs([]);
    notify("✓ Tüm loglar temizlendi.");
  };

  // MESAJ & RAPOR SİLME
  const handleDeleteMessage = async (m) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const res = await fetch(`${DB_URL}/messages/${m._k}.json${auth}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((x) => x._k !== m._k));
      notify("Mesaj silindi.");
    }
  };

  const handleDeleteReport = async (r) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const res = await fetch(`${DB_URL}/reports/${r._k}.json${auth}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setReports((prev) => prev.filter((x) => x._k !== r._k));
      notify("Şikayet kaydı kapatıldı.");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const ok = await saveSiteSettings(settings, adminUser?.idToken);
    if (ok) {
      notify("✓ Tüm site ayarları canlı kaydedildi!");
    } else {
      alert("Ayarlar kaydedilemedi.");
    }
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-[#07090F] text-white flex items-center justify-center p-4">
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

  // HESAPLAMALAR & BAKIM TARAMALARI
  const pendingCount = communities.filter((c) => c.approved === false).length;
  const approvedCount = communities.filter((c) => c.approved !== false).length;
  const vitrinCount = communities.filter(isVitrinActive).length;
  const totalClicks = communities.reduce(
    (sum, c) => sum + (Number(c.clicks) || 0),
    0
  );
  const totalCopies = communities.reduce(
    (sum, c) => sum + (Number(c.copies) || 0),
    0
  );

  // Süresi dolmuş veya bitmesine <= 3 gün kalmış vitrinler
  const expiringVitrins = communities.filter((c) => {
    const days = getDaysLeft(c.vitrinUntil);
    return days !== null && days <= 3 && c.tier && c.tier !== "normal";
  });

  // Şüpheli / Kırık Linkler
  const brokenLinks = communities.filter(
    (c) => !c.link || !isLinkSafe(c.link)
  );

  // Mükerrer (Duplicate) Kayıtlar
  const linkMap = {};
  communities.forEach((c) => {
    const nl = normalizeLink(c.link);
    if (!nl) return;
    if (!linkMap[nl]) linkMap[nl] = [];
    linkMap[nl].push(c);
  });
  const duplicateGroups = Object.entries(linkMap).filter(
    ([, arr]) => arr.length > 1
  );

  // Yaklaşık DB boyutu (KB)
  const dbSizeKB = (
    new Blob([
      JSON.stringify({ communities, users, settings, logs, messages, reports }),
    ]).size / 1024
  ).toFixed(1);

  const filtered = communities
    .filter((item) => {
      if (filterStatus === "pending" && item.approved !== false) return false;
      if (filterStatus === "approved" && item.approved === false) return false;
      if (filterStatus === "vitrin" && !isVitrinActive(item)) return false;
      if (filterStatus === "expiring") {
        const d = getDaysLeft(item.vitrinUntil);
        if (d === null || d > 3 || !item.tier || item.tier === "normal")
          return false;
      }
      if (filterPlatform !== "Hepsi" && item.platform !== filterPlatform)
        return false;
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

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.city?.toLowerCase().includes(q)
    );
  });

  const platformStats = PLATFORMS.filter((p) => p !== "Hepsi").map((p) => ({
    name: p,
    count: communities.filter((c) => c.platform === p).length,
  }));

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#07090F] text-white p-4 sm:p-6 pb-20">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Üst Başlık & Yedek / Import Araçları */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-amber-300 hover:underline">
              ← Ana Sayfaya Dön
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Tam Kontrol Yönetim Paneli
            </h1>
            <p className="text-[11px] text-slate-400 break-all">
              {adminUser.email} • Son Senk: {lastSync || "-"} • Veri Boyutu: ~
              {dbSizeKB} KB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importJsonRef}
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
            <input
              ref={importCsvRef}
              type="file"
              accept=".csv"
              onChange={handleImportCSV}
              className="hidden"
            />
            <button
              onClick={handleExportJSON}
              className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-xs text-sky-300"
            >
              JSON Yedek
            </button>
            <button
              onClick={() => importJsonRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-xs text-indigo-300"
            >
              JSON Geri Yükle
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-300"
            >
              CSV İndir
            </button>
            <button
              onClick={() => importCsvRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-teal-500/15 border border-teal-400/30 text-xs text-teal-300"
            >
              CSV İçe Aktar
            </button>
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

        {/* Bakım Modu Aktif Uyarısı */}
        {settings.maintenanceMode && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold">
            ⚠ BAKIM MODU ŞU AN AKTİF — Ziyaretçiler ana sayfada bakım uyarısı
            görür.
          </div>
        )}

        {/* Özet Kartlar */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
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
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-rose-400/40">
            <div className="text-2xl font-black text-rose-300">
              {expiringVitrins.length}
            </div>
            <div className="text-[11px] text-slate-400">Süresi Dolacak</div>
          </div>
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-sky-400/40">
            <div className="text-2xl font-black text-sky-300">
              {users.length}
            </div>
            <div className="text-[11px] text-slate-400">Üye</div>
          </div>
        </div>

        {/* Sekmeler */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "communities", label: "Topluluklar" },
            { id: "add", label: "+ Yeni Ekle" },
            {
              id: "maintenance",
              label: `Bakım & Tarama (${brokenLinks.length + duplicateGroups.length})`,
            },
            { id: "reports", label: `Şikayetler (${reports.length})` },
            { id: "users", label: `Kullanıcılar (${users.length})` },
            { id: "cms", label: "Site Metinleri & CMS" },
            { id: "seo", label: "SEO, Güvenlik & Bakım" },
            { id: "pages", label: "Sayfalar & Telegram" },
            { id: "ads", label: "Reklam & Duyuru" },
            { id: "messages", label: `Mesajlar (${messages.length})` },
            { id: "logs", label: `Loglar (${logs.length})` },
            { id: "analytics", label: "Analitik" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border shrink-0 ${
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
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value)}
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              >
                <option value="all">Tümü ({communities.length})</option>
                <option value="pending">Onay Bekleyen ({pendingCount})</option>
                <option value="approved">Yayında ({approvedCount})</option>
                <option value="vitrin">Çerçeveli ({vitrinCount})</option>
                <option value="expiring">
                  Süresi Dolacak/Dolmuş ({expiringVitrins.length})
                </option>
              </select>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-xs">
                <span className="font-bold text-amber-300">
                  {selectedIds.length} öğe seçildi
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleBulkAction("approve")}
                    className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold"
                  >
                    Toplu Onayla
                  </button>
                  <button
                    onClick={() => handleBulkAction("verify")}
                    className="px-3 py-1 rounded-lg bg-sky-400 text-slate-950 font-bold"
                  >
                    Toplu Doğrula
                  </button>
                  <button
                    onClick={() => handleBulkAction("delete")}
                    className="px-3 py-1 rounded-lg bg-rose-500 text-white font-bold"
                  >
                    Toplu Sil
                  </button>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="px-2 py-1 text-slate-300"
                  >
                    İptal
                  </button>
                </div>
              </div>
            )}

            {loading ? (
              <p className="text-xs text-slate-400">Yükleniyor...</p>
            ) : filtered.length === 0 ? (
              <p className="text-xs text-slate-400">Kayıt bulunamadı.</p>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => {
                  const key = item._fbKey || item.id;
                  const activeTier =
                    item.tier === "sponsor" ||
                    item.tier === "kurucu" ||
                    item.tier === "vitrin"
                      ? item.tier
                      : item.featured
                      ? "vitrin"
                      : "normal";
                  const daysLeft = getDaysLeft(item.vitrinUntil);

                  return (
                    <div
                      key={key}
                      className={`rounded-2xl p-4 bg-[#0B0F1A] space-y-3 ${
                        TIER_STYLES[activeTier] || "border border-white/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            className="mt-1"
                            checked={selectedIds.includes(key)}
                            onChange={() => toggleSelect(key)}
                          />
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
                              {daysLeft !== null &&
                                activeTier !== "normal" &&
                                daysLeft <= 3 && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/25 text-rose-300 font-bold">
                                    {daysLeft < 0
                                      ? "SÜRESİ DOLDU"
                                      : `${daysLeft} GÜN KALDI`}
                                  </span>
                                )}
                            </div>
                            <p className="text-[11px] text-slate-400 break-all">
                              {item.platform} • {item.category} • Üye:{" "}
                              {item.members || "-"} • SEO:{" "}
                              {item.seoScore || 90} • Ekleyen:{" "}
                              {item.ownerEmail || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            value={activeTier}
                            onChange={(e) => {
                              const tier = e.target.value;
                              handleQuickUpdate(
                                item,
                                { tier, featured: tier !== "normal" },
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
                                  : "Gizlendi"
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
                              setEditing({
                                ...item,
                                tier: activeTier,
                                tags: Array.isArray(item.tags)
                                  ? item.tags.join(", ")
                                  : item.tags || "",
                                badges: Array.isArray(item.badges)
                                  ? item.badges
                                  : [],
                              })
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

        {/* SEKME 2: YENİ EKLE */}
        {tab === "add" && (
          <form
            onSubmit={handleAdminAdd}
            className="max-w-xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">
              Doğrudan Yayında Topluluk Ekle
            </h2>
            <input
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="Topluluk Adı *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
              <input
                value={newItem.members}
                onChange={(e) =>
                  setNewItem({ ...newItem, members: e.target.value })
                }
                placeholder="Üye Sayısı (ör. 12K+)"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm col-span-2 sm:col-span-1"
              />
            </div>
            <input
              value={newItem.link}
              onChange={(e) => setNewItem({ ...newItem, link: e.target.value })}
              placeholder="Davet Linki *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <input
              value={newItem.tags}
              onChange={(e) => setNewItem({ ...newItem, tags: e.target.value })}
              placeholder="Etiketler (virgülle: AI, Sohbet)"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400">
                Grup Kuralları / Özellik Rozetleri (en fazla 3):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RULE_BADGES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBadge(newItem, setNewItem, b)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                      newItem.badges.includes(b)
                        ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                        : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={newItem.desc}
              onChange={(e) => setNewItem({ ...newItem, desc: e.target.value })}
              placeholder="Kısa açıklama..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] text-slate-400">Çerçeve</label>
                <select
                  value={newItem.tier}
                  onChange={(e) =>
                    setNewItem({ ...newItem, tier: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                >
                  <option value="normal">Normal</option>
                  <option value="vitrin">★ Altın</option>
                  <option value="kurucu">◆ Zümrüt</option>
                  <option value="sponsor">Mor</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Renk Teması</label>
                <select
                  value={newItem.color}
                  onChange={(e) =>
                    setNewItem({ ...newItem, color: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                >
                  {COLOR_PRESETS.map((c) => (
                    <option key={c.label} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] text-slate-400">SEO Skoru</label>
                <input
                  type="number"
                  value={newItem.seoScore}
                  onChange={(e) =>
                    setNewItem({ ...newItem, seoScore: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  Vitrin Bitiş
                </label>
                <input
                  type="date"
                  value={newItem.vitrinUntil}
                  onChange={(e) =>
                    setNewItem({ ...newItem, vitrinUntil: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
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

        {/* SEKME 3: BAKIM & TARAMA (KIRIK LİNK, MÜKERRER, SÜRESİ DOLAN) */}
        {tab === "maintenance" && (
          <div className="space-y-6">
            {/* Süresi Dolan Vitrinler */}
            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-amber-400/30 space-y-3">
              <h2 className="text-sm font-bold text-amber-300">
                Süresi Dolmuş / 3 Gün İçinde Bitecek Vitrinler (
                {expiringVitrins.length})
              </h2>
              {expiringVitrins.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Süresi dolacak vitrin kaydı yok.
                </p>
              ) : (
                expiringVitrins.map((item) => (
                  <div
                    key={item._fbKey || item.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white/5 text-xs"
                  >
                    <div>
                      <span className="font-bold">{item.name}</span>{" "}
                      <span className="text-rose-300">
                        (Bitiş: {item.vitrinUntil})
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        handleQuickUpdate(
                          item,
                          { tier: "normal", featured: false },
                          "Normal çerçeveye düşürüldü"
                        )
                      }
                      className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold"
                    >
                      Normal&apos;e Düşür
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Şüpheli / Kırık Linkler */}
            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-rose-400/30 space-y-3">
              <h2 className="text-sm font-bold text-rose-300">
                Şüpheli veya Kırık Linkler ({brokenLinks.length})
              </h2>
              {brokenLinks.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Tüm kayıtlı linkler güvenlik kontrolünden geçti.
                </p>
              ) : (
                brokenLinks.map((item) => (
                  <div
                    key={item._fbKey || item.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white/5 text-xs"
                  >
                    <div className="break-all">
                      <span className="font-bold">{item.name}</span>:{" "}
                      <span className="text-slate-400">
                        {item.link || "Boş"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          handleQuickUpdate(
                            item,
                            { approved: false },
                            "Gizlendi"
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/10"
                      >
                        Gizle
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mükerrer Kayıtlar */}
            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-sky-400/30 space-y-3">
              <h2 className="text-sm font-bold text-sky-300">
                Mükerrer (Duplicate) Link Taraması ({duplicateGroups.length})
              </h2>
              {duplicateGroups.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Aynı davet linkine sahip çift kayıt bulunmadı.
                </p>
              ) : (
                duplicateGroups.map(([link, arr]) => (
                  <div
                    key={link}
                    className="p-3 rounded-xl bg-white/5 space-y-2 text-xs"
                  >
                    <div className="text-sky-300 break-all font-bold">
                      {link} ({arr.length} kopya)
                    </div>
                    {arr.map((item) => (
                      <div
                        key={item._fbKey || item.id}
                        className="flex justify-between items-center gap-2 pl-2 border-l border-white/15"
                      >
                        <span>
                          {item.name} ({item.platform})
                        </span>
                        <button
                          onClick={() => handleDelete(item)}
                          className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300"
                        >
                          Sil
                        </button>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SEKME 4: ŞİKAYETLER / RAPORLAR */}
        {tab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <p className="text-xs text-slate-400">
                Henüz şikayet veya kırık link bildirimi yok.
              </p>
            ) : (
              reports.map((r) => (
                <div
                  key={r._k}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-rose-400/30 text-xs flex justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-rose-300">
                      {r.communityName || r.name || "Topluluk Raporu"} •{" "}
                      {r.reason || "Bildirim"}
                    </div>
                    <p className="text-slate-300">{r.details || r.message || ""}</p>
                    <p className="text-[10px] text-slate-500">
                      {r.email || "Anonim"} • {r.date || ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteReport(r)}
                    className="px-2.5 py-1 h-fit rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0"
                  >
                    Çözüldü / Sil
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME 5: KULLANICILAR */}
        {tab === "users" && (
          <div className="space-y-4">
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Ad, e-posta veya şehir ara..."
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            {filteredUsers.length === 0 ? (
              <p className="text-xs text-slate-400">Kayıtlı üye bulunamadı.</p>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    className={`rounded-2xl p-4 bg-[#0B0F1A] border flex flex-wrap items-center justify-between gap-3 ${
                      u.banned ? "border-rose-500/50" : "border-white/10"
                    }`}
                  >
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-white flex items-center gap-2 flex-wrap">
                        <span>{u.fullName || "İsimsiz Üye"}</span>
                        <span className="text-amber-300 font-normal">
                          ({u.city || "-"})
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-200 uppercase">
                          {u.role || "user"}
                        </span>
                        {u.banned && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
                            ENGELLİ
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400 break-all">
                        {u.email} • Doğum: {u.birthDate || "-"} • Yaş:{" "}
                        {u.age || "-"}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleToggleBan(u)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                          u.banned
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {u.banned ? "Engeli Kaldır" : "Banla"}
                      </button>
                      <button
                        onClick={() => setEditingUser(u)}
                        className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[11px]"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="px-3 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px]"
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

        {/* SEKME 6: SİTE METİNLERİ & CMS */}
        {tab === "cms" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">
              Tüm Site Metinleri &amp; Başlıklar
            </h2>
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
              <div>
                <label className="text-[10px] text-slate-400">
                  Üst Rozet Yazısı
                </label>
                <input
                  value={settings.badgeText || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, badgeText: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  Ekle Buton Yazısı (Mobilde kısa tut: + Ekle)
                </label>
                <input
                  value={settings.addButtonText || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, addButtonText: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                Hero Ana Başlık
              </label>
              <input
                value={settings.heroTitle || ""}
                onChange={(e) =>
                  setSettings({ ...settings, heroTitle: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                Hero Açıklama
              </label>
              <textarea
                rows={2}
                value={settings.heroDesc || ""}
                onChange={(e) =>
                  setSettings({ ...settings, heroDesc: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                Çerçeve Üst Başlık Metinleri
              </div>
              <input
                value={settings.labelVitrin || ""}
                onChange={(e) =>
                  setSettings({ ...settings, labelVitrin: e.target.value })
                }
                placeholder="Altın çerçeve üst başlık"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.labelKurucu || ""}
                onChange={(e) =>
                  setSettings({ ...settings, labelKurucu: e.target.value })
                }
                placeholder="Zümrüt çerçeve üst başlık"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.labelSponsor || ""}
                onChange={(e) =>
                  setSettings({ ...settings, labelSponsor: e.target.value })
                }
                placeholder="Mor çerçeve üst başlık"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <input
                  type="checkbox"
                  checked={settings.promoActive !== false}
                  onChange={(e) =>
                    setSettings({ ...settings, promoActive: e.target.checked })
                  }
                />
                &quot;Grubunu Vitrine Taşı&quot; Tanıtım Alanı Aktif
              </label>
              <input
                value={settings.promoBadge || ""}
                onChange={(e) =>
                  setSettings({ ...settings, promoBadge: e.target.value })
                }
                placeholder="Üst rozet"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.promoTitle || ""}
                onChange={(e) =>
                  setSettings({ ...settings, promoTitle: e.target.value })
                }
                placeholder="Başlık"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={settings.promoDesc || ""}
                onChange={(e) =>
                  setSettings({ ...settings, promoDesc: e.target.value })
                }
                placeholder="Açıklama..."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.promoBtnText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, promoBtnText: e.target.value })
                }
                placeholder="Buton yazısı"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                Kategori Listesi (virgülle)
              </label>
              <input
                value={settings.customCategories || ""}
                onChange={(e) =>
                  setSettings({ ...settings, customCategories: e.target.value })
                }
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
              Tüm Metinleri Kaydet
            </button>
          </form>
        )}

        {/* SEKME 7: SEO, KARA LİSTE & BAKIM MODU */}
        {tab === "seo" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">
              Meta SEO, Kara Liste &amp; Bakım Modu
            </h2>

            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-rose-300">
                <input
                  type="checkbox"
                  checked={Boolean(settings.maintenanceMode)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      maintenanceMode: e.target.checked,
                    })
                  }
                />
                Bakım Modu Aktif (Ana sayfayı geçici kapatır)
              </label>
              <textarea
                rows={2}
                value={settings.maintenanceText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, maintenanceText: e.target.value })
                }
                placeholder="Bakım modu mesajı..."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="text-xs font-bold text-sky-300">
                Meta SEO &amp; Arama Motoru Ayarları
              </div>
              <input
                value={settings.seoTitle || ""}
                onChange={(e) =>
                  setSettings({ ...settings, seoTitle: e.target.value })
                }
                placeholder="Meta Title"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={settings.seoDescription || ""}
                onChange={(e) =>
                  setSettings({ ...settings, seoDescription: e.target.value })
                }
                placeholder="Meta Description"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.seoOgImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, seoOgImage: e.target.value })
                }
                placeholder="Open Graph Paylaşım Görseli URL (https://...)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.googleVerifyCode || ""}
                onChange={(e) =>
                  setSettings({ ...settings, googleVerifyCode: e.target.value })
                }
                placeholder="Google Search Console Doğrulama Kodu"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                Kara Liste (Blacklist) — Virgülle Ayır
              </div>
              <input
                value={settings.blacklistWords || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistWords: e.target.value })
                }
                placeholder="Yasaklı kelimeler (ör. bahis, kumar, spam)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.blacklistDomains || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistDomains: e.target.value })
                }
                placeholder="Yasaklı domainler (ör. bit.ly, spam.com)"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.blacklistEmails || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistEmails: e.target.value })
                }
                placeholder="Yasaklı e-postalar"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              SEO, Kara Liste &amp; Bakım Ayarlarını Kaydet
            </button>
          </form>
        )}

        {/* SEKME 8: STATİK SAYFALAR & TELEGRAM AYARLARI */}
        {tab === "pages" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">
              Sayfa İçerikleri &amp; Telegram Bildirimleri
            </h2>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <input
                  type="checkbox"
                  checked={Boolean(settings.telegramActive)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      telegramActive: e.target.checked,
                    })
                  }
                />
                Telegram Bildirimleri Aktif
              </label>
              <input
                value={settings.telegramBotToken || ""}
                onChange={(e) =>
                  setSettings({ ...settings, telegramBotToken: e.target.value })
                }
                placeholder="Telegram Bot Token"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.telegramChatId || ""}
                onChange={(e) =>
                  setSettings({ ...settings, telegramChatId: e.target.value })
                }
                placeholder="Telegram Chat ID"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400">
                /hakkimizda Sayfası Metni
              </label>
              <textarea
                rows={3}
                value={settings.pageAbout || ""}
                onChange={(e) =>
                  setSettings({ ...settings, pageAbout: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                /reklam Sayfası Paket &amp; Fiyat Bilgisi
              </label>
              <textarea
                rows={3}
                value={settings.pageAdsInfo || ""}
                onChange={(e) =>
                  setSettings({ ...settings, pageAdsInfo: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                /iletisim Sayfası Metni
              </label>
              <textarea
                rows={2}
                value={settings.pageContact || ""}
                onChange={(e) =>
                  setSettings({ ...settings, pageContact: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400">
                /gizlilik-politikasi Sayfası Metni
              </label>
              <textarea
                rows={3}
                value={settings.pagePrivacy || ""}
                onChange={(e) =>
                  setSettings({ ...settings, pagePrivacy: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Sayfa &amp; Telegram Ayarlarını Kaydet
            </button>
          </form>
        )}

        {/* SEKME 9: REKLAM & DUYURU */}
        {tab === "ads" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">
              Reklam Alanları, Duyuru &amp; Alt Bar
            </h2>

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
                placeholder="Duyuru linki"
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
                placeholder="Tıklama Linki"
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
                placeholder="Tıklama Linki"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <input
                  type="checkbox"
                  checked={settings.sponsorBarActive !== false}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      sponsorBarActive: e.target.checked,
                    })
                  }
                />
                Sabit Alt Bar (Günün Tavsiyesi) Aktif
              </label>
              <input
                value={settings.sponsorBarBadge || ""}
                onChange={(e) =>
                  setSettings({ ...settings, sponsorBarBadge: e.target.value })
                }
                placeholder="Alt bar üst rozet"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.sponsorBarText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, sponsorBarText: e.target.value })
                }
                placeholder="Alt bar metni..."
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={settings.sponsorBarBtn || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, sponsorBarBtn: e.target.value })
                  }
                  placeholder="Buton yazısı"
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <input
                  value={settings.sponsorBarLink || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, sponsorBarLink: e.target.value })
                  }
                  placeholder="Buton linki"
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Reklam &amp; Duyuru Ayarlarını Kaydet
            </button>
          </form>
        )}

        {/* SEKME 10: MESAJ KUTUSU */}
        {tab === "messages" && (
          <div className="space-y-3">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-400">
                Henüz iletişim mesajı yok.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m._k}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10 text-xs flex justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-amber-300">
                      {m.name || "Ziyaretçi"} • {m.email || "-"}
                    </div>
                    <p className="text-slate-200">{m.message || m.text || ""}</p>
                    <p className="text-[10px] text-slate-500">{m.date || ""}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteMessage(m)}
                    className="px-2.5 py-1 h-fit rounded-lg bg-rose-500/20 text-rose-300 shrink-0"
                  >
                    Sil
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME 11: LOGLAR */}
        {tab === "logs" && (
          <div className="space-y-3">
            {logs.length > 0 && (
              <div className="flex justify-end">
                <button
                  onClick={handleClearAllLogs}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold"
                >
                  Tüm Logları Temizle
                </button>
              </div>
            )}
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400">Henüz kayıt logu yok.</p>
            ) : (
              logs.map((l, i) => (
                <div
                  key={l._k || i}
                  className="rounded-2xl p-3 bg-[#0B0F1A] border border-white/10 text-[11px] flex justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-amber-300">
                      {l.action || "ISLEM"} • {l.date || ""} {l.time || ""}
                    </div>
                    <div className="text-slate-300 break-all">
                      {l.email || "-"} {l.fullName ? `(${l.fullName})` : ""}
                    </div>
                    <div className="text-slate-500 break-all">
                      IP: {l.ip || "-"} • Cihaz: {l.device || "-"}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteLog(l)}
                    className="px-2.5 py-1 h-fit rounded-lg bg-rose-500/20 text-rose-300 shrink-0"
                  >
                    Sil
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME 12: ANALİTİK & ARANAN KELİMELER */}
        {tab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10">
                <div className="text-2xl font-black text-amber-300">
                  {totalClicks}
                </div>
                <div className="text-[11px] text-slate-400">
                  Toplam Kart Tıklanması
                </div>
              </div>
              <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10">
                <div className="text-2xl font-black text-emerald-400">
                  {totalCopies}
                </div>
                <div className="text-[11px] text-slate-400">
                  Toplam Link Kopyalama
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {platformStats.map((s) => (
                <div
                  key={s.name}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10 flex flex-col items-center gap-1.5"
                >
                  <PlatformIcon platform={s.name} className="w-5 h-5" />
                  <span className="text-xs text-slate-300">{s.name}</span>
                  <span className="text-xl font-black text-amber-300">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-white/10 space-y-3">
              <h2 className="text-sm font-bold text-amber-300">
                En Çok Aranan Kelimeler ({searchTerms.length})
              </h2>
              {searchTerms.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Henüz arama istatistiği birikmedi.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {searchTerms.slice(0, 30).map((t) => (
                    <span
                      key={t._k}
                      className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs"
                    >
                      <strong>{t.term || t._k}</strong>{" "}
                      <span className="text-amber-300">({t.count || 1})</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* TOPLULUK DÜZENLEME MODALI */}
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
            <div className="grid grid-cols-2 gap-2">
              <input
                value={editing.members || ""}
                onChange={(e) =>
                  setEditing({ ...editing, members: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                placeholder="Üye Sayısı (ör. 12K+)"
              />
              <select
                value={editing.color || ""}
                onChange={(e) =>
                  setEditing({ ...editing, color: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
              >
                {COLOR_PRESETS.map((c) => (
                  <option key={c.label} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={editing.link || ""}
              onChange={(e) => setEditing({ ...editing, link: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Link"
            />
            <input
              value={editing.tags || ""}
              onChange={(e) => setEditing({ ...editing, tags: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Etiketler (virgülle)"
            />
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400">
                Grup Kuralları / Özellik Rozetleri (en fazla 3):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RULE_BADGES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBadge(editing, setEditing, b)}
                    className={`px-2 py-1 rounded-lg text-[10px] border ${
                      (editing.badges || []).includes(b)
                        ? "bg-amber-400 text-slate-950 border-amber-300 font-bold"
                        : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={editing.desc || ""}
              onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Açıklama"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={editing.tier || "normal"}
                onChange={(e) =>
                  setEditing({ ...editing, tier: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="vitrin">★ Altın</option>
                <option value="kurucu">◆ Zümrüt</option>
                <option value="sponsor">Mor</option>
              </select>
              <input
                type="number"
                value={editing.seoScore || 90}
                onChange={(e) =>
                  setEditing({ ...editing, seoScore: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                placeholder="SEO"
              />
              <input
                type="date"
                value={editing.vitrinUntil || ""}
                onChange={(e) =>
                  setEditing({ ...editing, vitrinUntil: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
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

      {/* KULLANICI DÜZENLEME MODALI */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="w-full max-w-sm rounded-3xl p-6 bg-[#0B0F1A] border border-white/15 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Kullanıcı Düzenle</h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <input
              value={editingUser.fullName || ""}
              onChange={(e) =>
                setEditingUser({ ...editingUser, fullName: e.target.value })
              }
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Ad Soyad"
            />
            <input
              value={editingUser.city || ""}
              onChange={(e) =>
                setEditingUser({ ...editingUser, city: e.target.value })
              }
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              placeholder="Şehir"
            />
            <input
              type="date"
              value={editingUser.birthDate || ""}
              onChange={(e) =>
                setEditingUser({ ...editingUser, birthDate: e.target.value })
              }
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <select
              value={editingUser.role || "user"}
              onChange={(e) =>
                setEditingUser({ ...editingUser, role: e.target.value })
              }
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            >
              <option value="user">Standart Üye (user)</option>
              <option value="moderator">Moderatör (moderator)</option>
              <option value="admin">Admin (admin)</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-rose-300">
              <input
                type="checkbox"
                checked={Boolean(editingUser.banned)}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, banned: e.target.checked })
                }
              />
              Hesabı Engelle (Ban)
            </label>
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
