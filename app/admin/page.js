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
const API_KEY = FIREBASE_CONFIG.apiKey;
const PAGE_SIZE = 20;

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

function todayStr() {
  return new Date().toISOString().slice(0, 10);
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
  const [trash, setTrash] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [claims, setClaims] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [searchTerms, setSearchTerms] = useState([]);

  const [settings, setSettings] = useState({
    ...DEFAULT_SITE_SETTINGS,
    contactEmail: "iletisim@communify.tr",
    telegramBotToken: "",
    telegramChatId: "",
    telegramActive: false,
    pageAbout: "",
    pageContact: "",
    pagePrivacy: "",
    pageAdsInfo: "",
    customCategories: "Teknoloji, Sohbet, Oyun, Eğitim, Finans, Müzik, Spor",
    maintenanceMode: false,
    maintenanceText:
      "Sitemizde kısa bir bakım çalışması yapıyoruz. Çok yakında tekrar yayındayız.",
    blacklistWords: "",
    blacklistDomains: "",
    blacklistEmails: "",
    blacklistIps: "",
    seoTitle: "COMMUNIFY — En İyi Topluluk, Grup ve Kanalları Keşfet",
    seoDescription:
      "WhatsApp, Telegram, Discord, Slack, Reddit ve daha fazlasında güncel, aktif ve doğrulanmış topluluklara tek merkezden ulaş.",
    seoOgImage: "",
    googleVerifyCode: "",
  });

  const [lastSync, setLastSync] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Admin Hesap Güncelleme
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminPassword2, setNewAdminPassword2] = useState("");
  const [accountMsg, setAccountMsg] = useState("");

  // Yeni Vitrin / Sipariş State (Başlangıç, Bitiş ve Grup Linki eklendi)
  const [newOrder, setNewOrder] = useState({
    communityName: "",
    communityLink: "",
    ownerEmail: "",
    phone: "",
    tier: "vitrin",
    amount: "",
    status: "Bekliyor",
    startDate: todayStr(),
    endDate: "",
  });
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount: "20",
    limit: "20",
    expiresAt: "",
  });

  // Filtreler, Sayfalama & Toplu Seçim
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPlatform, setFilterPlatform] = useState("Hepsi");
  const [search, setSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [visibleLogsCount, setVisibleLogsCount] = useState(PAGE_SIZE);

  // Import ref
  const importJsonRef = useRef(null);
  const importCsvRef = useRef(null);

  // Modallar
  const [editing, setEditing] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Admin Hızlı Ekleme (Başlangıç & Bitiş Tarihi dahil)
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
    slotOrder: "",
    verified: true,
    vitrinStart: todayStr(),
    vitrinUntil: "",
  });

  useEffect(() => {
    const saved = localStorage.getItem("communify_admin");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.email && parsed?.idToken) {
          setAdminUser(parsed);
          setNewAdminEmail(parsed.email);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (adminUser?.idToken) {
      loadAll(adminUser.idToken);
    }
  }, [adminUser]);

  async function loadNodeList(nodeName, idToken) {
    try {
      const auth = idToken ? `?auth=${idToken}` : "";
      const res = await fetch(`${DB_URL}/${nodeName}.json${auth}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          notify(`⚠ Firebase izin/oturum hatası (${res.status}): ${nodeName}`);
        }
        return [];
      }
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

  async function writeAuditLog(action, detail = "") {
    try {
      const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
      const payload = {
        action,
        detail,
        admin: adminUser?.email || "admin",
        date: new Date().toLocaleDateString("tr-TR"),
        time: new Date().toLocaleTimeString("tr-TR"),
        isoTime: new Date().toISOString(),
      };
      await fetch(`${DB_URL}/audit_logs.json${auth}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setAuditLogs((prev) => [{ _k: String(Date.now()), ...payload }, ...prev]);
    } catch {}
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

  async function loadAll(tokenParam = "") {
    const activeToken = tokenParam || adminUser?.idToken || "";
    if (!activeToken) {
      notify("⚠ Oturum tokeni bulunamadı, tekrar giriş yap.");
      return;
    }
    setLoading(true);
    try {
      const [
        list,
        trashList,
        site,
        usrList,
        orderList,
        couponList,
        claimList,
        auditList,
        logList,
        msgList,
        repList,
        srchList,
      ] = await Promise.all([
        fetchFirebaseCommunities(),
        loadNodeList("trash_communities", activeToken),
        fetchSiteSettings(),
        loadNodeList("users", activeToken),
        loadNodeList("orders", activeToken),
        loadNodeList("coupons", activeToken),
        loadNodeList("claims", activeToken),
        loadNodeList("audit_logs", activeToken),
        loadLogs(activeToken),
        loadNodeList("messages", activeToken),
        loadNodeList("reports", activeToken),
        loadNodeList("search_stats", activeToken),
      ]);
      setCommunities(list);
      setTrash(
        trashList.sort((a, b) =>
          String(b.deletedAt || "").localeCompare(String(a.deletedAt || ""))
        )
      );
      setSettings((prev) => ({
        ...prev,
        ...DEFAULT_SITE_SETTINGS,
        ...(site || {}),
      }));
      setUsers(usrList);
      setOrders(
        orderList.sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        )
      );
      setCoupons(couponList);
      setClaims(
        claimList.sort((a, b) =>
          String(b.date || "").localeCompare(String(a.date || ""))
        )
      );
      setAuditLogs(
        auditList.sort((a, b) =>
          String(b.isoTime || "").localeCompare(String(a.isoTime || ""))
        )
      );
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
      const token = res.idToken || res.token || res.accessToken || "";
      const u = { email: res.email, uid: res.uid, idToken: token };
      setAdminUser(u);
      setNewAdminEmail(res.email);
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

  // ADMIN HESAP E-POSTA DEĞİŞTİRME
  const handleChangeAdminEmail = async (e) => {
    e.preventDefault();
    setAccountMsg("");
    const target = newAdminEmail.trim().toLowerCase();
    if (!target || !target.includes("@")) {
      setAccountMsg("Geçerli bir e-posta adresi gir.");
      return;
    }
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: adminUser.idToken,
            email: target,
            returnSecureToken: true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setAccountMsg(
          "Hata: " +
            (data?.error?.message ||
              "Güvenlik gereği çıkış yapıp tekrar giriş yaparak deneyin.")
        );
        return;
      }
      const updated = {
        ...adminUser,
        email: data.email || target,
        idToken: data.idToken || adminUser.idToken,
      };
      setAdminUser(updated);
      localStorage.setItem("communify_admin", JSON.stringify(updated));
      await writeAuditLog("ADMIN_EMAIL_CHANGED", `${adminUser.email} -> ${target}`);
      setAccountMsg("✓ Admin e-postası başarıyla güncellendi!");
    } catch (err) {
      setAccountMsg("Bağlantı hatası: " + (err?.message || "Bilinmeyen hata"));
    }
  };

  // ADMIN HESAP ŞİFRE DEĞİŞTİRME
  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();
    setAccountMsg("");
    if (newAdminPassword.length < 6) {
      setAccountMsg("Yeni şifre en az 6 karakter olmalı.");
      return;
    }
    if (newAdminPassword !== newAdminPassword2) {
      setAccountMsg("Şifreler birbiriyle eşleşmiyor.");
      return;
    }
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: adminUser.idToken,
            password: newAdminPassword,
            returnSecureToken: true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setAccountMsg(
          "Hata: " +
            (data?.error?.message ||
              "Güvenlik gereği çıkış yapıp tekrar giriş yaparak deneyin.")
        );
        return;
      }
      const updated = {
        ...adminUser,
        idToken: data.idToken || adminUser.idToken,
      };
      setAdminUser(updated);
      localStorage.setItem("communify_admin", JSON.stringify(updated));
      setNewAdminPassword("");
      setNewAdminPassword2("");
      await writeAuditLog("ADMIN_PASSWORD_CHANGED", adminUser.email);
      setAccountMsg("✓ Admin şifresi başarıyla değiştirildi!");
    } catch (err) {
      setAccountMsg("Bağlantı hatası: " + (err?.message || "Bilinmeyen hata"));
    }
  };

  // TELEGRAM TEST MESAJI
  const handleTestTelegram = async () => {
    if (!settings.telegramBotToken || !settings.telegramChatId) {
      alert("Önce Telegram Bot Token ve Chat ID gir.");
      return;
    }
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${settings.telegramBotToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: settings.telegramChatId,
            text: "✅ COMMUNIFY Admin Panelinden test bildirimi başarıyla ulaştı!",
          }),
        }
      );
      if (res.ok) {
        notify("✓ Telegram test mesajı gönderildi!");
      } else {
        alert("Telegram hatası: Token veya Chat ID hatalı olabilir.");
      }
    } catch {
      alert("Telegram API bağlantı hatası.");
    }
  };

  // YEDEKLEME (JSON & CSV DIŞA AKTARMA)
  const handleExportJSON = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      communities,
      trash,
      users,
      orders,
      coupons,
      claims,
      settings,
      logs,
      auditLogs,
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
    a.download = `communify-yedek-${todayStr()}.json`;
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
      "Slot",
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
      c.slotOrder || "",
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
    a.download = `communify-topluluklar-${todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("✓ CSV dışa aktarıldı.");
  };

  // JSON YEDEKTEN GERİ YÜKLEME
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
      await writeAuditLog("JSON_RESTORE", file.name);
      await loadAll(adminUser?.idToken);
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
        const cols = lines[i]
          .split(",")
          .map((c) => c.replace(/^"|"$/g, "").trim());
        const name = cols[1] || cols[0];
        const platform = cols[2] || "Telegram";
        const category = cols[3] || "Genel";
        const members = cols[4] || "";
        const link = cols[10] || cols[9] || cols[5] || "";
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
      await writeAuditLog("CSV_IMPORT", `${added} topluluk eklendi`);
      await loadAll(adminUser?.idToken);
      notify(`✓ CSV içe aktarıldı: ${added} topluluk eklendi.`);
    } catch (err) {
      alert("CSV aktarma hatası: " + (err?.message || "Bilinmeyen hata"));
    }
    e.target.value = "";
  };

  // SAĞLAM GİZLEME / GÖSTERME FONKSİYONU (Bakım bölümü dahil)
  const handleToggleApprove = async (item, forceApproved = null) => {
    const key = item._fbKey || item.id;
    const nextApproved =
      forceApproved !== null ? Boolean(forceApproved) : item.approved === false;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    try {
      const res = await fetch(`${DB_URL}/communities/${key}.json${auth}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: nextApproved }),
      });
      if (!res.ok) {
        alert("Güncelleme başarısız oldu. Firebase yetkisini kontrol et.");
        return;
      }
      setCommunities((prev) =>
        prev.map((c) =>
          (c._fbKey || c.id) === key ? { ...c, approved: nextApproved } : c
        )
      );
      await writeAuditLog(
        nextApproved ? "COMMUNITY_APPROVED" : "COMMUNITY_HIDDEN",
        item.name
      );
      notify(nextApproved ? "✓ Yayına alındı" : "✓ Gizlendi");
    } catch {
      alert("Bağlantı hatası nedeniyle gizleme yapılamadı.");
    }
  };

  // TOPLULUK GÜNCELLEME & ÇÖP KUTUSU
  const handleQuickUpdate = async (item, patch, label = "Güncellendi") => {
    const key = item._fbKey || item.id;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    try {
      const res = await fetch(`${DB_URL}/communities/${key}.json${auth}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        alert("Güncelleme başarısız oldu. Firebase Rules iznini kontrol et.");
        return;
      }
      setCommunities((prev) =>
        prev.map((c) => ((c._fbKey || c.id) === key ? { ...c, ...patch } : c))
      );
      await writeAuditLog("COMMUNITY_UPDATE", `${item.name}: ${label}`);
      notify(`✓ ${label}`);
    } catch {
      alert("Güncelleme sırasında bağlantı hatası oluştu.");
    }
  };

  const handleDelete = async (item) => {
    if (
      !confirm(
        `"${item.name}" Çöp Kutusuna taşınsın mı? (İstersen geri yükleyebilirsin)`
      )
    )
      return;
    const key = item._fbKey || item.id;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const trashPayload = {
      ...item,
      deletedAt: new Date().toISOString(),
      deletedBy: adminUser?.email || "admin",
    };
    delete trashPayload._fbKey;
    await fetch(`${DB_URL}/trash_communities/${key}.json${auth}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(trashPayload),
    });
    const ok = await deleteFirebaseCommunity(key, adminUser?.idToken);
    if (ok) {
      setCommunities((prev) => prev.filter((c) => (c._fbKey || c.id) !== key));
      setTrash((prev) => [{ _k: key, ...trashPayload }, ...prev]);
      setSelectedIds((prev) => prev.filter((id) => id !== key));
      await writeAuditLog("COMMUNITY_TRASHED", item.name);
      notify("Çöp kutusuna taşındı.");
    } else {
      alert("Silme işlemi başarısız oldu.");
    }
  };

  const handleRestoreTrash = async (item) => {
    const key = item._k || item.id;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const restorePayload = { ...item };
    delete restorePayload._k;
    delete restorePayload.deletedAt;
    delete restorePayload.deletedBy;
    await fetch(`${DB_URL}/communities/${key}.json${auth}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(restorePayload),
    });
    await fetch(`${DB_URL}/trash_communities/${key}.json${auth}`, {
      method: "DELETE",
    });
    setTrash((prev) => prev.filter((x) => (x._k || x.id) !== key));
    setCommunities((prev) => [{ ...restorePayload, _fbKey: key }, ...prev]);
    await writeAuditLog("COMMUNITY_RESTORED", item.name);
    notify("✓ Topluluk geri yüklendi!");
  };

  const handlePermanentDeleteTrash = async (item) => {
    if (!confirm(`"${item.name}" KALICI olarak silinecek. Emin misin?`))
      return;
    const key = item._k || item.id;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    await fetch(`${DB_URL}/trash_communities/${key}.json${auth}`, {
      method: "DELETE",
    });
    setTrash((prev) => prev.filter((x) => (x._k || x.id) !== key));
    await writeAuditLog("COMMUNITY_PERM_DELETED", item.name);
    notify("Kalıcı olarak silindi.");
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
      !confirm(`${selectedIds.length} topluluk çöp kutusuna taşınacak. Emin misin?`)
    )
      return;

    for (const key of selectedIds) {
      if (action === "approve") {
        await updateFirebaseCommunity(
          key,
          { approved: true, rejectReason: "" },
          adminUser?.idToken
        );
      } else if (action === "verify") {
        await updateFirebaseCommunity(
          key,
          { verified: true },
          adminUser?.idToken
        );
      } else if (action === "delete") {
        const target = communities.find((c) => (c._fbKey || c.id) === key);
        if (target) await handleDelete(target);
      }
    }

    if (action === "approve") {
      setCommunities((prev) =>
        prev.map((c) =>
          selectedIds.includes(c._fbKey || c.id)
            ? { ...c, approved: true, rejectReason: "" }
            : c
        )
      );
      await writeAuditLog("BULK_APPROVE", `${selectedIds.length} adet`);
      notify(`${selectedIds.length} topluluk onaylandı.`);
    } else if (action === "verify") {
      setCommunities((prev) =>
        prev.map((c) =>
          selectedIds.includes(c._fbKey || c.id) ? { ...c, verified: true } : c
        )
      );
      await writeAuditLog("BULK_VERIFY", `${selectedIds.length} adet`);
      notify(`${selectedIds.length} topluluk doğrulandı.`);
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
      slotOrder: editing.slotOrder === "" ? "" : Number(editing.slotOrder),
      rejectReason: String(editing.rejectReason || "").trim(),
      verified: Boolean(editing.verified),
      approved: editing.approved !== false,
      tier: editing.tier || "normal",
      featured:
        editing.tier === "vitrin" ||
        editing.tier === "kurucu" ||
        editing.tier === "sponsor",
      vitrinStart: editing.vitrinStart || "",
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
      slotOrder: newItem.slotOrder === "" ? "" : Number(newItem.slotOrder),
      verified: Boolean(newItem.verified),
      approved: true,
      tier: newItem.tier,
      featured: isFeatured,
      vitrinStart: newItem.vitrinStart || "",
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
        slotOrder: "",
        verified: true,
        vitrinStart: todayStr(),
        vitrinUntil: "",
      });
      await writeAuditLog("COMMUNITY_ADDED", payload.name);
      notify("✓ Yeni topluluk doğrudan yayına alındı!");
      setTab("communities");
    } else {
      alert("Ekleme sırasında hata oluştu.");
    }
  };

  // SİPARİŞ & KUPON YÖNETİMİ
  const handleAddOrder = async (e) => {
    e.preventDefault();
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const normalizedGroupLink = newOrder.communityLink.trim()
      ? newOrder.communityLink.trim().startsWith("http")
        ? newOrder.communityLink.trim()
        : `https://${newOrder.communityLink.trim()}`
      : "";

    const payload = {
      ...newOrder,
      communityLink: normalizedGroupLink,
      amount: Number(newOrder.amount) || 0,
      createdAt: new Date().toISOString(),
    };
    const res = await fetch(`${DB_URL}/orders.json${auth}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const d = await res.json();
      setOrders((prev) => [{ _k: d.name, ...payload }, ...prev]);
      setNewOrder({
        communityName: "",
        communityLink: "",
        ownerEmail: "",
        phone: "",
        tier: "vitrin",
        amount: "",
        status: "Bekliyor",
        startDate: todayStr(),
        endDate: "",
      });
      await writeAuditLog("ORDER_ADDED", payload.communityName);
      notify("✓ Vitrin siparişi eklendi.");
    }
  };

  const handleToggleOrderStatus = async (o) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const next = o.status === "Ödendi" ? "Bekliyor" : "Ödendi";
    await fetch(`${DB_URL}/orders/${o._k}.json${auth}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setOrders((prev) =>
      prev.map((x) => (x._k === o._k ? { ...x, status: next } : x))
    );
    notify(`Sipariş durumu: ${next}`);
  };

  const handleDeleteOrder = async (o) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    await fetch(`${DB_URL}/orders/${o._k}.json${auth}`, { method: "DELETE" });
    setOrders((prev) => prev.filter((x) => x._k !== o._k));
    notify("Sipariş silindi.");
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    const payload = {
      code: newCoupon.code.trim().toUpperCase(),
      discount: Number(newCoupon.discount) || 0,
      limit: Number(newCoupon.limit) || 0,
      used: 0,
      expiresAt: newCoupon.expiresAt || "",
    };
    const res = await fetch(`${DB_URL}/coupons.json${auth}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const d = await res.json();
      setCoupons((prev) => [{ _k: d.name, ...payload }, ...prev]);
      setNewCoupon({ code: "", discount: "20", limit: "20", expiresAt: "" });
      notify("✓ Kupon oluşturuldu.");
    }
  };

  const handleDeleteCoupon = async (c) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    await fetch(`${DB_URL}/coupons/${c._k}.json${auth}`, { method: "DELETE" });
    setCoupons((prev) => prev.filter((x) => x._k !== c._k));
    notify("Kupon silindi.");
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
      await writeAuditLog("USER_UPDATED", patch.email);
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
      await writeAuditLog(nextBanned ? "USER_BANNED" : "USER_UNBANNED", u.email);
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
      await writeAuditLog("USER_DELETED", u.email);
      notify("Kullanıcı kaydı silindi.");
    } else {
      alert("Silme başarısız.");
    }
  };

  // IP KARA LİSTEYE TEK TIKLA EKLE
  const handleBanIp = async (ip) => {
    if (!ip || ip === "-") return;
    const list = String(settings.blacklistIps || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!list.includes(ip)) list.push(ip);
    const updated = { ...settings, blacklistIps: list.join(", ") };
    setSettings(updated);
    await saveSiteSettings(updated, adminUser?.idToken);
    await writeAuditLog("IP_BANNED", ip);
    notify(`✓ IP engellendi: ${ip}`);
  };

  // LOG, MESAJ, RAPOR, CLAIM SİLME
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

  const handleDeleteClaim = async (c) => {
    const auth = adminUser?.idToken ? `?auth=${adminUser.idToken}` : "";
    await fetch(`${DB_URL}/claims/${c._k}.json${auth}`, { method: "DELETE" });
    setClaims((prev) => prev.filter((x) => x._k !== c._k));
    notify("Talep kapatıldı.");
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const ok = await saveSiteSettings(settings, adminUser?.idToken);
    if (ok) {
      await writeAuditLog("SETTINGS_SAVED", tab);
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

  // HESAPLAMALAR
  const pendingCount = communities.filter((c) => c.approved === false).length;
  const approvedCount = communities.filter((c) => c.approved !== false).length;
  const vitrinCount = communities.filter(isVitrinActive).length;
  const totalRevenue = orders
    .filter((o) => o.status === "Ödendi")
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const totalClicks = communities.reduce(
    (sum, c) => sum + (Number(c.clicks) || 0),
    0
  );
  const totalCopies = communities.reduce(
    (sum, c) => sum + (Number(c.copies) || 0),
    0
  );

  const expiringVitrins = communities.filter((c) => {
    const days = getDaysLeft(c.vitrinUntil);
    return days !== null && days <= 3 && c.tier && c.tier !== "normal";
  });

  const brokenLinks = communities.filter(
    (c) => !c.link || !isLinkSafe(c.link)
  );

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

  const dbSizeKB = (
    new Blob([
      JSON.stringify({
        communities,
        trash,
        users,
        orders,
        settings,
        logs,
        messages,
        reports,
      }),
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
    .sort((a, b) => {
      const sa = a.slotOrder ? Number(a.slotOrder) : 999999;
      const sb = b.slotOrder ? Number(b.slotOrder) : 999999;
      if (sa !== sb) return sa - sb;
      return (b.id || 0) - (a.id || 0);
    });

  const pagedCommunities = filtered.slice(0, visibleCount);
  const pagedLogs = logs.slice(0, visibleLogsCount);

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
        {/* Üst Başlık */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-amber-300 hover:underline">
              ← Ana Sayfaya Dön
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Tam Kontrol Yönetim Paneli
            </h1>
            <p className="text-[11px] text-slate-400 break-all">
              {adminUser.email} • Son Senk: {lastSync || "-"} • ~{dbSizeKB} KB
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
              onClick={() => loadAll(adminUser?.idToken)}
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
          <div
            className={`p-3 rounded-xl border text-xs font-bold ${
              statusMsg.includes("⚠") || statusMsg.toLowerCase().includes("hata")
                ? "bg-rose-500/20 border-rose-400/50 text-rose-200"
                : "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
            }`}
          >
            {statusMsg}
          </div>
        )}

        {settings.maintenanceMode && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-bold">
            ⚠ BAKIM MODU ŞU AN AKTİF — Ziyaretçiler bakım uyarısı görür.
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
          <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-emerald-500/40">
            <div className="text-2xl font-black text-emerald-300">
              {totalRevenue} ₺
            </div>
            <div className="text-[11px] text-slate-400">Ödenen Gelir</div>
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
            { id: "trash", label: `Çöp Kutusu (${trash.length})` },
            { id: "orders", label: `Gelir & Vitrin (${orders.length})` },
            {
              id: "maintenance",
              label: `Bakım (${brokenLinks.length + duplicateGroups.length})`,
            },
            { id: "claims", label: `Sahiplik (${claims.length})` },
            { id: "reports", label: `Şikayetler (${reports.length})` },
            { id: "users", label: `Kullanıcılar (${users.length})` },
            { id: "account", label: "Admin Hesap & İletişim" },
            { id: "cms", label: "Site Metinleri" },
            { id: "seo", label: "SEO & Kara Liste" },
            { id: "pages", label: "Sayfalar & Telegram" },
            { id: "ads", label: "Reklam & Duyuru" },
            { id: "messages", label: `Mesajlar (${messages.length})` },
            { id: "logs", label: `Loglar (${logs.length})` },
            { id: "audit", label: `Audit (${auditLogs.length})` },
            { id: "analytics", label: "Analitik" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border shrink-0 ${
                tab === t.id
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : "bg-white/5 text-slate-300 border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* SEKME: ADMIN HESAP & SİTE İLETİŞİM MAİLİ */}
        {tab === "account" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
            <div className="rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4">
              <h2 className="text-lg font-bold text-amber-300">
                Admin E-posta &amp; Şifre Değiştir
              </h2>
              {accountMsg && (
                <div className="p-3 rounded-xl bg-white/10 text-xs font-bold text-sky-200">
                  {accountMsg}
                </div>
              )}
              <form onSubmit={handleChangeAdminEmail} className="space-y-2.5">
                <label className="text-[11px] text-slate-400">
                  Yeni Admin Giriş E-postası
                </label>
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  required
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-400 text-slate-950 font-bold text-xs"
                >
                  Admin E-postasını Güncelle
                </button>
              </form>

              <hr className="border-white/10" />

              <form onSubmit={handleChangeAdminPassword} className="space-y-2.5">
                <label className="text-[11px] text-slate-400">
                  Yeni Admin Şifresi (min. 6 karakter)
                </label>
                <input
                  type="password"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Yeni şifre"
                  required
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={newAdminPassword2}
                  onChange={(e) => setNewAdminPassword2(e.target.value)}
                  placeholder="Yeni şifre (tekrar)"
                  required
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Admin Şifresini Değiştir
                </button>
              </form>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4 h-fit"
            >
              <h2 className="text-lg font-bold text-emerald-300">
                Sitede Görünen İletişim E-postası
              </h2>
              <p className="text-[11px] text-slate-400">
                Bu alan Firebase&apos;de <code>settings/contactEmail</code> olarak
                kaydedilir. Başvuru / iletişim sayfalarının bu adresi dinamik
                okuması için aşağıdaki kısa bağlantıyı da eklemen gerekir.
              </p>
              <input
                type="email"
                value={settings.contactEmail || ""}
                onChange={(e) =>
                  setSettings({ ...settings, contactEmail: e.target.value })
                }
                placeholder="iletisim@siteniz.com"
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Sitedeki İletişim Mailini Kaydet
              </button>
            </form>
          </div>
        )}

        {/* SEKME: TOPLULUKLAR */}
        {tab === "communities" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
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
                  Süresi Dolacak ({expiringVitrins.length})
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
                    Çöp Kutusuna Taşı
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
                {pagedCommunities.map((item) => {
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
                      className={`rounded-2xl p-4 bg-[#0B0F1A] space-y-2 ${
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
                              {item.slotOrder ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 font-black">
                                  #{item.slotOrder}
                                </span>
                              ) : null}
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
                                  ? "GİZLİ / ONAY BEKLİYOR"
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
                            {item.rejectReason && (
                              <p className="text-[11px] text-rose-300">
                                Ret Sebebi: {item.rejectReason}
                              </p>
                            )}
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
                            onClick={() => handleToggleApprove(item)}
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
                                slotOrder: item.slotOrder ?? "",
                                vitrinStart: item.vitrinStart || "",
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
                            Çöp
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {visibleCount < filtered.length && (
                  <button
                    onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
                    className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10"
                  >
                    Daha Fazla Göster ({filtered.length - visibleCount} kayıt
                    kaldı)
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* SEKME: ÇÖP KUTUSU */}
        {tab === "trash" && (
          <div className="space-y-3">
            {trash.length === 0 ? (
              <p className="text-xs text-slate-400">Çöp kutusu boş.</p>
            ) : (
              trash.map((item) => (
                <div
                  key={item._k || item.id}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold">{item.name}</span>{" "}
                    <span className="text-slate-400">({item.platform})</span>
                    <div className="text-[10px] text-slate-500">
                      Silinen: {item.deletedAt?.slice(0, 10) || "-"} • Silen:{" "}
                      {item.deletedBy || "-"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRestoreTrash(item)}
                      className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold"
                    >
                      Geri Yükle
                    </button>
                    <button
                      onClick={() => handlePermanentDeleteTrash(item)}
                      className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300"
                    >
                      Kalıcı Sil
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME: GELİR, VİTRİN SİPARİŞ & KUPON */}
        {tab === "orders" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddOrder}
              className="rounded-3xl p-5 bg-[#0B0F1A] border border-white/10 space-y-3"
            >
              <h2 className="text-sm font-bold text-emerald-300">
                + Yeni Vitrin / Sponsorluk Siparişi Ekle
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400">
                    Topluluk Adı *
                  </label>
                  <input
                    value={newOrder.communityName}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, communityName: e.target.value })
                    }
                    placeholder="Ör. Teknoloji Türkiye"
                    required
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    Vitrine Çıkan Grup Linki *
                  </label>
                  <input
                    value={newOrder.communityLink}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, communityLink: e.target.value })
                    }
                    placeholder="https://t.me/... veya whatsapp linki"
                    required
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    Müşteri E-posta
                  </label>
                  <input
                    value={newOrder.ownerEmail}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, ownerEmail: e.target.value })
                    }
                    placeholder="ornek@mail.com"
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    WhatsApp Telefon
                  </label>
                  <input
                    value={newOrder.phone}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, phone: e.target.value })
                    }
                    placeholder="905xxxxxxxxx"
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Paket</label>
                  <select
                    value={newOrder.tier}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, tier: e.target.value })
                    }
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  >
                    <option value="vitrin">Altın (Vitrin)</option>
                    <option value="kurucu">Zümrüt (Kurucu)</option>
                    <option value="sponsor">Mor (Sponsor)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    Tutar (TL) *
                  </label>
                  <input
                    type="number"
                    value={newOrder.amount}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, amount: e.target.value })
                    }
                    placeholder="500"
                    required
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    Başlangıç Tarihi
                  </label>
                  <input
                    type="date"
                    value={newOrder.startDate}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, startDate: e.target.value })
                    }
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">
                    Bitiş Tarihi
                  </label>
                  <input
                    type="date"
                    value={newOrder.endDate}
                    onChange={(e) =>
                      setNewOrder({ ...newOrder, endDate: e.target.value })
                    }
                    className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Vitrin Siparişini Kaydet
              </button>
            </form>

            <div className="space-y-2">
              {orders.map((o) => (
                <div
                  key={o._k}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-bold">
                      {o.communityName}{" "}
                      <span className="text-amber-300">({o.tier})</span> —{" "}
                      {o.amount} ₺
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {o.ownerEmail || "-"} • Başlangıç:{" "}
                      <span className="text-slate-200">{o.startDate || "-"}</span>{" "}
                      • Bitiş:{" "}
                      <span className="text-slate-200">{o.endDate || "-"}</span>
                    </div>
                    {o.communityLink && (
                      <a
                        href={o.communityLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-[11px] text-sky-400 hover:underline break-all"
                      >
                        🔗 {o.communityLink}
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {o.phone && (
                      <a
                        href={`https://wa.me/${o.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                          `Merhaba, ${o.communityName} topluluğunuzun vitrin süresi yaklaşıyor. Yenilemek ister misiniz?`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300"
                      >
                        WA Hatırlat
                      </a>
                    )}
                    <button
                      onClick={() => handleToggleOrderStatus(o)}
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        o.status === "Ödendi"
                          ? "bg-emerald-400 text-slate-950"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {o.status}
                    </button>
                    <button
                      onClick={() => handleDeleteOrder(o)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddCoupon}
              className="rounded-3xl p-5 bg-[#0B0F1A] border border-white/10 space-y-3"
            >
              <h2 className="text-sm font-bold text-amber-300">
                Promosyon / İndirim Kuponu Oluştur
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  value={newCoupon.code}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, code: e.target.value })
                  }
                  placeholder="KOD (ör. YENI2026)"
                  required
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={newCoupon.discount}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, discount: e.target.value })
                  }
                  placeholder="İndirim %"
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={newCoupon.limit}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, limit: e.target.value })
                  }
                  placeholder="Kullanım Limiti"
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  value={newCoupon.expiresAt}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, expiresAt: e.target.value })
                  }
                  className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Kupon Ekle
              </button>
              <div className="flex flex-wrap gap-2 pt-2">
                {coupons.map((c) => (
                  <div
                    key={c._k}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs"
                  >
                    <strong className="text-amber-300">{c.code}</strong>
                    <span>-%{c.discount}</span>
                    <span className="text-slate-400">
                      ({c.used || 0}/{c.limit})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c)}
                      className="text-rose-400"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </form>
          </div>
        )}

        {/* SEKME: YENİ EKLE */}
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
                placeholder="Üye (ör. 12K+)"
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
                Grup Rozetleri (en fazla 3):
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <select
                value={newItem.tier}
                onChange={(e) =>
                  setNewItem({ ...newItem, tier: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="vitrin">★ Altın</option>
                <option value="kurucu">◆ Zümrüt</option>
                <option value="sponsor">Mor</option>
              </select>
              <select
                value={newItem.color}
                onChange={(e) =>
                  setNewItem({ ...newItem, color: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
              >
                {COLOR_PRESETS.map((c) => (
                  <option key={c.label} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newItem.slotOrder}
                onChange={(e) =>
                  setNewItem({ ...newItem, slotOrder: e.target.value })
                }
                placeholder="Slot #"
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
              />
              <div>
                <label className="text-[10px] text-slate-400">
                  Vitrin Başlangıç
                </label>
                <input
                  type="date"
                  value={newItem.vitrinStart}
                  onChange={(e) =>
                    setNewItem({ ...newItem, vitrinStart: e.target.value })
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
              <div>
                <label className="text-[10px] text-slate-400">SEO</label>
                <input
                  type="number"
                  value={newItem.seoScore}
                  onChange={(e) =>
                    setNewItem({ ...newItem, seoScore: e.target.value })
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

        {/* SEKME: BAKIM & TARAMA */}
        {tab === "maintenance" && (
          <div className="space-y-6">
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

            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-rose-400/30 space-y-3">
              <h2 className="text-sm font-bold text-rose-300">
                Şüpheli veya Kırık Linkler ({brokenLinks.length})
              </h2>
              {brokenLinks.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Tüm linkler güvenlik kontrolünden geçti.
                </p>
              ) : (
                brokenLinks.map((item) => {
                  const isHidden = item.approved === false;
                  return (
                    <div
                      key={item._fbKey || item.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white/5 text-xs"
                    >
                      <div className="break-all">
                        <span className="font-bold">{item.name}</span>:{" "}
                        <span className="text-slate-400">
                          {item.link || "Boş"}
                        </span>{" "}
                        <span
                          className={`ml-1 text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            isHidden
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {isHidden ? "GİZLİ" : "YAYINDA"}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleToggleApprove(item)}
                          className={`px-2.5 py-1 rounded-lg font-bold ${
                            isHidden
                              ? "bg-emerald-400 text-slate-950"
                              : "bg-white/10 text-white"
                          }`}
                        >
                          {isHidden ? "Yayına Al" : "Gizle"}
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300"
                        >
                          Çöp
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-sky-400/30 space-y-3">
              <h2 className="text-sm font-bold text-sky-300">
                Mükerrer (Duplicate) Link Taraması ({duplicateGroups.length})
              </h2>
              {duplicateGroups.length === 0 ? (
                <p className="text-xs text-slate-400">Çift kayıt bulunmadı.</p>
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
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleToggleApprove(item)}
                            className="px-2 py-0.5 rounded bg-white/10"
                          >
                            {item.approved === false ? "Yayına Al" : "Gizle"}
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300"
                          >
                            Çöp
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SEKME: SAHİPLİK (CLAIM) TALEPLERİ */}
        {tab === "claims" && (
          <div className="space-y-3">
            {claims.length === 0 ? (
              <p className="text-xs text-slate-400">
                Bekleyen sahiplik devralma talebi yok.
              </p>
            ) : (
              claims.map((c) => (
                <div
                  key={c._k}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-amber-400/30 text-xs flex justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-amber-300">
                      {c.communityName} • {c.email}
                    </div>
                    <p className="text-slate-300">{c.proof || c.message}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteClaim(c)}
                    className="px-3 py-1 h-fit rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0"
                  >
                    Kapat
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME: ŞİKAYETLER */}
        {tab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <p className="text-xs text-slate-400">
                Henüz şikayet bildirimi yok.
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
                    <p className="text-slate-300">
                      {r.details || r.message || ""}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {r.email || "Anonim"} • {r.date || ""}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteReport(r)}
                    className="px-2.5 py-1 h-fit rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0"
                  >
                    Çözüldü
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME: KULLANICILAR */}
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
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 uppercase">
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

        {/* SEKME: SİTE METİNLERİ */}
        {tab === "cms" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">Tüm Site Metinleri</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={settings.brandName || ""}
                onChange={(e) =>
                  setSettings({ ...settings, brandName: e.target.value })
                }
                placeholder="Marka Adı"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.brandSubtitle || ""}
                onChange={(e) =>
                  setSettings({ ...settings, brandSubtitle: e.target.value })
                }
                placeholder="Alt Başlık"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.badgeText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, badgeText: e.target.value })
                }
                placeholder="Üst Rozet Yazısı"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.addButtonText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, addButtonText: e.target.value })
                }
                placeholder="Ekle Buton Yazısı"
                className="rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <input
              value={settings.heroTitle || ""}
              onChange={(e) =>
                setSettings({ ...settings, heroTitle: e.target.value })
              }
              placeholder="Hero Ana Başlık"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={settings.heroDesc || ""}
              onChange={(e) =>
                setSettings({ ...settings, heroDesc: e.target.value })
              }
              placeholder="Hero Açıklama"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <input
              value={settings.contactEmail || ""}
              onChange={(e) =>
                setSettings({ ...settings, contactEmail: e.target.value })
              }
              placeholder="Sitede görünen iletişim e-postası"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <input
              value={settings.customCategories || ""}
              onChange={(e) =>
                setSettings({ ...settings, customCategories: e.target.value })
              }
              placeholder="Kategoriler (virgülle)"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <input
              value={settings.footerText || ""}
              onChange={(e) =>
                setSettings({ ...settings, footerText: e.target.value })
              }
              placeholder="Footer Metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Tüm Metinleri Kaydet
            </button>
          </form>
        )}

        {/* SEKME: SEO, KARA LİSTE & BAKIM MODU */}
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
                Bakım Modu Aktif
              </label>
              <textarea
                rows={2}
                value={settings.maintenanceText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, maintenanceText: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="text-xs font-bold text-sky-300">Meta SEO</div>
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
                placeholder="OG Görsel URL"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.googleVerifyCode || ""}
                onChange={(e) =>
                  setSettings({ ...settings, googleVerifyCode: e.target.value })
                }
                placeholder="Google Search Console Kodu"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <div className="p-3 rounded-2xl bg-white/5 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                Kara Liste (Virgülle)
              </div>
              <input
                value={settings.blacklistWords || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistWords: e.target.value })
                }
                placeholder="Yasaklı kelimeler"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.blacklistDomains || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistDomains: e.target.value })
                }
                placeholder="Yasaklı domainler"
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
              <input
                value={settings.blacklistIps || ""}
                onChange={(e) =>
                  setSettings({ ...settings, blacklistIps: e.target.value })
                }
                placeholder="Yasaklı IP adresleri"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}

        {/* SEKME: STATİK SAYFALAR & TELEGRAM */}
        {tab === "pages" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">Sayfalar &amp; Telegram</h2>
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
                placeholder="Bot Token"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <input
                value={settings.telegramChatId || ""}
                onChange={(e) =>
                  setSettings({ ...settings, telegramChatId: e.target.value })
                }
                placeholder="Chat ID"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleTestTelegram}
                className="px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-bold"
              >
                Test Mesajı Gönder
              </button>
            </div>
            <textarea
              rows={3}
              value={settings.pageAbout || ""}
              onChange={(e) =>
                setSettings({ ...settings, pageAbout: e.target.value })
              }
              placeholder="/hakkimizda metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={settings.pageAdsInfo || ""}
              onChange={(e) =>
                setSettings({ ...settings, pageAdsInfo: e.target.value })
              }
              placeholder="/reklam metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={settings.pageContact || ""}
              onChange={(e) =>
                setSettings({ ...settings, pageContact: e.target.value })
              }
              placeholder="/iletisim metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={settings.pagePrivacy || ""}
              onChange={(e) =>
                setSettings({ ...settings, pagePrivacy: e.target.value })
              }
              placeholder="/gizlilik-politikasi metni"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}

        {/* SEKME: REKLAM & DUYURU */}
        {tab === "ads" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl p-6 bg-[#0B0F1A] border border-white/10 space-y-4"
          >
            <h2 className="text-lg font-bold">Reklam &amp; Duyuru</h2>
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
                Üst Duyuru Bandı
              </label>
              <input
                value={settings.announcementText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, announcementText: e.target.value })
                }
                placeholder="Duyuru metni"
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
                Orta Banner
              </label>
              <input
                value={settings.adMiddleImage || ""}
                onChange={(e) =>
                  setSettings({ ...settings, adMiddleImage: e.target.value })
                }
                placeholder="Görsel URL"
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
                Sabit Alt Bar
              </label>
              <input
                value={settings.sponsorBarText || ""}
                onChange={(e) =>
                  setSettings({ ...settings, sponsorBarText: e.target.value })
                }
                placeholder="Metin"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Kaydet
            </button>
          </form>
        )}

        {/* SEKME: MESAJLAR */}
        {tab === "messages" && (
          <div className="space-y-3">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-400">Henüz mesaj yok.</p>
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

        {/* SEKME: LOGLAR */}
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
            {pagedLogs.map((l, i) => (
              <div
                key={l._k || i}
                className="rounded-2xl p-3 bg-[#0B0F1A] border border-white/10 text-[11px] flex flex-wrap justify-between gap-2"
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
                <div className="flex gap-2 h-fit">
                  {l.ip && l.ip !== "-" && (
                    <button
                      onClick={() => handleBanIp(l.ip)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300"
                    >
                      IP Banla
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteLog(l)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300"
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
            {visibleLogsCount < logs.length && (
              <button
                onClick={() => setVisibleLogsCount((v) => v + PAGE_SIZE)}
                className="w-full py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold"
              >
                Daha Fazla Log Göster ({logs.length - visibleLogsCount} kaldı)
              </button>
            )}
          </div>
        )}

        {/* SEKME: AUDIT */}
        {tab === "audit" && (
          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-400">Henüz admin işlem kaydı yok.</p>
            ) : (
              auditLogs.map((a) => (
                <div
                  key={a._k}
                  className="rounded-xl p-3 bg-[#0B0F1A] border border-white/10 text-[11px]"
                >
                  <span className="font-bold text-sky-300">{a.action}</span> —{" "}
                  <span className="text-slate-300">{a.detail}</span>{" "}
                  <span className="text-slate-500">
                    ({a.admin} • {a.date} {a.time})
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* SEKME: ANALİTİK */}
        {tab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10">
                <div className="text-2xl font-black text-amber-300">
                  {totalClicks}
                </div>
                <div className="text-[11px] text-slate-400">Toplam Tıklanma</div>
              </div>
              <div className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10">
                <div className="text-2xl font-black text-emerald-400">
                  {totalCopies}
                </div>
                <div className="text-[11px] text-slate-400">Toplam Kopyalama</div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {platformStats.map((s) => (
                <div
                  key={s.name}
                  className="rounded-2xl p-4 bg-[#0B0F1A] border border-white/10 flex flex-col items-center gap-1"
                >
                  <PlatformIcon platform={s.name} className="w-5 h-5" />
                  <span className="text-xs text-slate-300">{s.name}</span>
                  <span className="text-xl font-black text-amber-300">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-3xl p-5 bg-[#0B0F1A] border border-white/10 space-y-2">
              <h2 className="text-sm font-bold text-amber-300">
                En Çok Aranan Kelimeler ({searchTerms.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {searchTerms.slice(0, 30).map((t) => (
                  <span
                    key={t._k}
                    className="px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-xs"
                  >
                    <strong>{t.term || t._k}</strong>{" "}
                    <span className="text-amber-300">({t.count || 1})</span>
                  </span>
                ))}
              </div>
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

            <div
              className={`p-3 rounded-2xl bg-slate-950/80 text-xs space-y-1 ${
                TIER_STYLES[editing.tier || "normal"] || "border border-white/10"
              }`}
            >
              <div className="text-[10px] text-amber-300 font-bold">
                Canlı Önizleme
              </div>
              <div className="font-bold flex items-center gap-1.5">
                <PlatformIcon platform={editing.platform} className="w-3.5 h-3.5" />
                <span>{editing.name || "Topluluk Adı"}</span>
                {editing.verified && <span className="text-sky-300">✓</span>}
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-1">
                {editing.desc || "Açıklama önizlemesi..."}
              </p>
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
                placeholder="Üye Sayısı"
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
                value={editing.slotOrder}
                onChange={(e) =>
                  setEditing({ ...editing, slotOrder: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                placeholder="Slot #"
              />
              <input
                type="number"
                value={editing.seoScore || 90}
                onChange={(e) =>
                  setEditing({ ...editing, seoScore: e.target.value })
                }
                className="rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                placeholder="SEO"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">
                  Vitrin Başlangıç
                </label>
                <input
                  type="date"
                  value={editing.vitrinStart || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, vitrinStart: e.target.value })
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
                  value={editing.vitrinUntil || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, vitrinUntil: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-2 py-2 text-xs"
                />
              </div>
            </div>
            <input
              value={editing.rejectReason || ""}
              onChange={(e) =>
                setEditing({ ...editing, rejectReason: e.target.value })
              }
              className="w-full rounded-xl bg-slate-900 border border-rose-500/30 px-3 py-2 text-xs"
              placeholder="Ret / Gizleme Sebebi (opsiyonel)"
            />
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
