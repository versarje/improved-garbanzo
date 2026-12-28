export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB9wUPDvrox_REIBNEOuIYbUMAJhAdY96c",
  authDomain: "yesilvadi51.firebaseapp.com",
  databaseURL: "https://yesilvadi51-default-rtdb.firebaseio.com",
  projectId: "yesilvadi51",
  storageBucket: "yesilvadi51.firebasestorage.app",
  messagingSenderId: "57313233226",
  appId: "1:57313233226:web:c67c16b939cda8966f19b3",
};

const API_KEY = FIREBASE_CONFIG.apiKey;
const DB_URL = FIREBASE_CONFIG.databaseURL.replace(/\/+$/, "");

export const DEFAULT_SITE_SETTINGS = {
  brandName: "COMMUNIFY",
  brandSubtitle: "Topluluk Merkezi",
  badgeText: "★ 10+ Platformda Doğrulanmış Topluluklar",
  heroTitle: "En İyi Topluluk, Grup ve Kanalları Keşfet",
  heroDesc:
    "WhatsApp, Telegram, Discord, Slack, Reddit ve daha fazlasında güncel, aktif ve doğrulanmış topluluklara tek merkezden ulaş.",
  addButtonText: "+ Ekle",
  footerText: "© 2026 COMMUNIFY. Tüm hakları saklıdır.",
  // Çerçeve Üst Başlık Etiketleri
  labelVitrin: "VİTRİN • ALTIN ÇERÇEVE",
  labelKurucu: "KURUCU • ZÜMRÜT ÇERÇEVE",
  labelSponsor: "SPONSOR • MOR ÇERÇEVE",
  // Grubunu Vitrine Taşı Alanı
  promoActive: true,
  promoBadge: "★ SPONSORLU & VİTRİN İLAN ALANI",
  promoTitle: "Grubunu Vitrine Taşı",
  promoDesc:
    "Kurucu, Vitrin veya Sponsor çerçeveleriyle ana sayfanın en üstünde yer al.",
  promoBtnText: "★ Paketleri İncele →",
  // Sabit Alt Bar
  sponsorBarActive: true,
  sponsorBarBadge: "◆ GÜNÜN TAVSİYESİ",
  sponsorBarText:
    "Topluluğunu öne çıkarıp yeni üyeler kazanmak ister misin?",
  sponsorBarBtn: "İncele",
  sponsorBarLink: "/reklam",
  // Duyuru Bandı
  announcementActive: false,
  announcementText: "",
  announcementLink: "",
  // Reklam Bannerları
  adMiddleActive: false,
  adMiddleImage: "",
  adMiddleLink: "",
  adBottomActive: false,
  adBottomImage: "",
  adBottomLink: "",
};

async function getClientMeta() {
  if (typeof window === "undefined") {
    return { device: "server", ip: "-" };
  }

  const device = navigator.userAgent || "unknown";
  let ip = "-";

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch("/api/client-ip", {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.ip) ip = String(data.ip);
    }
  } catch {}

  return { device, ip };
}

// ---------------- AUTH (Giriş / Kayıt) ----------------

export async function signUpUser(email, password, profile = {}) {
  try {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          returnSecureToken: true,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: `Firebase Hatası: ${data?.error?.message || "KAYIT_HATASI"}`,
      };
    }

    const uid = data.localId;
    const idToken = data.idToken;
    const meta = await getClientMeta();

    const userDoc = {
      uid,
      email: cleanEmail,
      fullName: String(profile.fullName || "").trim(),
      city: String(profile.city || "").trim(),
      birthDate: String(profile.birthDate || "").trim(),
      age: profile.age || "",
      role: "user",
      banned: false,
      lastIp: meta.ip,
      lastDevice: meta.device,
      createdAt: new Date().toISOString(),
    };

    if (uid && idToken) {
      await saveUserProfile(uid, userDoc, idToken);
      await addPrivateLog(
        {
          action: "USER_REGISTERED",
          uid,
          email: cleanEmail,
          fullName: userDoc.fullName,
          ip: meta.ip,
          device: meta.device,
        },
        idToken
      );
    }

    return {
      ok: true,
      email: data.email || cleanEmail,
      uid,
      idToken,
      profile: userDoc,
    };
  } catch (err) {
    return { ok: false, error: `Bağlantı Hatası: ${err?.message}` };
  }
}

export async function signInUser(email, password) {
  try {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          returnSecureToken: true,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: `Firebase Hatası: ${data?.error?.message || "GIRIS_HATASI"}`,
      };
    }

    const uid = data.localId;
    const idToken = data.idToken;
    const meta = await getClientMeta();

    if (uid && idToken) {
      const existing = await fetchUserProfile(uid, idToken);
      const userPatch = existing
        ? {
            email: cleanEmail,
            lastIp: meta.ip,
            lastDevice: meta.device,
            lastLoginAt: new Date().toISOString(),
          }
        : {
            uid,
            email: cleanEmail,
            fullName: "",
            city: "",
            birthDate: "",
            age: "",
            role: "user",
            banned: false,
            lastIp: meta.ip,
            lastDevice: meta.device,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          };

      await saveUserProfile(uid, userPatch, idToken);
      await addPrivateLog(
        {
          action: "USER_LOGIN",
          uid,
          email: cleanEmail,
          fullName: existing?.fullName || "",
          ip: meta.ip,
          device: meta.device,
        },
        idToken
      );
    }

    return {
      ok: true,
      email: data.email || cleanEmail,
      uid,
      idToken,
    };
  } catch (err) {
    return { ok: false, error: `Bağlantı Hatası: ${err?.message}` };
  }
}

// ---------------- TOPLULUKLAR (Realtime Database) ----------------

export async function fetchFirebaseCommunities() {
  try {
    const res = await fetch(`${DB_URL}/communities.json`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data) return [];
    if (Array.isArray(data)) return data.filter(Boolean);
    return Object.entries(data).map(([key, val]) => ({
      ...val,
      _fbKey: key,
    }));
  } catch {
    return [];
  }
}

export async function addFirebaseCommunity(payload, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(`${DB_URL}/communities/${payload.id}.json${auth}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateFirebaseCommunity(id, patch, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(`${DB_URL}/communities/${id}.json${auth}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteFirebaseCommunity(id, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(`${DB_URL}/communities/${id}.json${auth}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ---------------- SİTE & REKLAM AYARLARI ----------------

export async function fetchSiteSettings() {
  try {
    const res = await fetch(`${DB_URL}/settings.json`, {
      cache: "no-store",
    });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const data = await res.json();
    return { ...DEFAULT_SITE_SETTINGS, ...(data || {}) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(`${DB_URL}/settings.json${auth}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ---------------- KULLANICI PROFİLİ & LOGLAR ----------------

export async function saveUserProfile(uid, profile, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(
      `${DB_URL}/users/${encodeURIComponent(uid)}.json${auth}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchUserProfile(uid, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const res = await fetch(
      `${DB_URL}/users/${encodeURIComponent(uid)}.json${auth}`,
      {
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateOwnCommunity(id, patch, idToken = "") {
  return updateFirebaseCommunity(id, patch, idToken);
}

export async function addPrivateLog(logData, idToken = "") {
  try {
    const auth = idToken ? `?auth=${encodeURIComponent(idToken)}` : "";
    const now = new Date();
    const payload = {
      ...logData,
      date: logData?.date || now.toLocaleDateString("tr-TR"),
      time: logData?.time || now.toLocaleTimeString("tr-TR"),
      isoTime: logData?.isoTime || now.toISOString(),
    };
    const res = await fetch(`${DB_URL}/logs.json${auth}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
