const DATABASE_URL = "https://yesilvadi51-default-rtdb.firebaseio.com/";
const FIREBASE_API_KEY = "AIzaSyB9wUPDvrox_REIBNEOuIYbUMAJhAdY96c";


export const DEFAULT_SITE_SETTINGS = {
  brandName: "COMMUNIFY",
  brandSubtitle: "Global Topluluk & Kanal Dizini",
  badgeText: "GOOGLE SEO DOSTU & DOĞRULANMIŞ TOPLULUK DİZİNİ",
  heroTitle: "Dünyanın En Büyük Topluluk, Grup ve Kanal Keşif Merkezi",
  heroDesc:
    "WhatsApp, Telegram, Discord, Slack, Reddit, LinkedIn, Twitch, Threads ve Signal dahil 10+ platformda milyonlarca aktif üyeyle buluşun.",
  addButtonText: "+ Topluluk Ekle",
  announcementText: "",
  announcementLink: "",
  announcementActive: false,
  footerText:
    "COMMUNIFY — Next.js & Tailwind CSS ile SEO uyumlu olarak geliştirildi.",
  statLabel1: "Topluluk",
  statLabel2: "Platform",
  statValue2: "10+",
  statLabel3: "Kategori",
  statLabel4: "SEO Yapısı",
  statValue4: "%100",
  seoTitle: "COMMUNIFY — En Büyük Topluluk, Grup ve Kanal Keşif Merkezi",
  seoDesc:
    "WhatsApp, Telegram, Discord, Slack, Reddit, LinkedIn ve daha fazla platformda doğrulanmış toplulukları keşfedin.",
    adMiddleActive: false,
  adMiddleImage: "",
  adMiddleLink: "",
  adBottomActive: false,
  adBottomImage: "",
  adBottomLink: "",
};

export async function fetchFirebaseCommunities() {
  try {
    const res = await fetch(`${DATABASE_URL}/communities.json`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data) return [];
    return Object.values(data).sort((a, b) => (b.id || 0) - (a.id || 0));
  } catch (err) {
    console.error("Firebase okuma hatası:", err);
    return [];
  }
}

export async function addFirebaseCommunity(item) {
  const res = await fetch(`${DATABASE_URL}/communities/${item.id}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  return res.ok;
}

export async function updateFirebaseCommunity(id, updates) {
  const res = await fetch(`${DATABASE_URL}/communities/${id}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  return res.ok;
}

export async function deleteFirebaseCommunity(id) {
  const res = await fetch(`${DATABASE_URL}/communities/${id}.json`, {
    method: "DELETE",
  });
  return res.ok;
}

export async function fetchSiteSettings() {
  try {
    const res = await fetch(`${DATABASE_URL}/settings.json`, {
      cache: "no-store",
    });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const data = await res.json();
    return data ? { ...DEFAULT_SITE_SETTINGS, ...data } : DEFAULT_SITE_SETTINGS;
  } catch (err) {
    console.error("Ayarlar okuma hatası:", err);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings) {
  const res = await fetch(`${DATABASE_URL}/settings.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  return res.ok;
}

export async function reportBrokenLink(report) {
  try {
    const res = await fetch(`${DATABASE_URL}/reports/${report.id}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
    });
    return res.ok;
  } catch (err) {
    console.error("Rapor gönderme hatası:", err);
    return false;
  }
}

export async function fetchBrokenLinkReports() {
  try {
    const res = await fetch(`${DATABASE_URL}/reports.json`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data) return [];
    return Object.values(data).sort((a, b) => (b.id || 0) - (a.id || 0));
  } catch (err) {
    console.error("Rapor okuma hatası:", err);
    return [];
  }
}

export async function deleteBrokenLinkReport(id) {
  const res = await fetch(`${DATABASE_URL}/reports/${id}.json`, {
    method: "DELETE",
  });
  return res.ok;
}

export async function signInAdmin(email, password) {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error?.message || "Giriş başarısız." };
    }
    return { ok: true, idToken: data.idToken, email: data.email };
  } catch {
    return { ok: false, error: "Bağlantı hatası." };
  }
}

export async function addFirebaseCommunityAuth(item, token) {
  const res = await fetch(
    `${DATABASE_URL}/communities/${item.id}.json?auth=${token}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    }
  );
  return res.ok;
}

export async function updateFirebaseCommunityAuth(id, updates, token) {
  const res = await fetch(
    `${DATABASE_URL}/communities/${id}.json?auth=${token}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }
  );
  return res.ok;
}

export async function deleteFirebaseCommunityAuth(id, token) {
  const res = await fetch(
    `${DATABASE_URL}/communities/${id}.json?auth=${token}`,
    { method: "DELETE" }
  );
  return res.ok;
}

export async function saveSiteSettingsAuth(settings, token) {
  const res = await fetch(`${DATABASE_URL}/settings.json?auth=${token}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  return res.ok;
}

export async function fetchBrokenLinkReportsAuth(token) {
  try {
    const res = await fetch(`${DATABASE_URL}/reports.json?auth=${token}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!data) return [];
    return Object.values(data).sort((a, b) => (b.id || 0) - (a.id || 0));
  } catch {
    return [];
  }
}

export async function deleteBrokenLinkReportAuth(id, token) {
  const res = await fetch(`${DATABASE_URL}/reports/${id}.json?auth=${token}`, {
    method: "DELETE",
  });
  return res.ok;
}

export async function signUpUser(email, password) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      error:
        data?.error?.message === "EMAIL_EXISTS"
          ? "Bu e-posta zaten kayıtlı."
          : "Kayıt başarısız (şifre en az 6 karakter olmalı).",
    };
  }
  return { ok: true, idToken: data.idToken, email: data.email, uid: data.localId };
}

export async function signInUser(email, password) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    return { ok: false, error: "E-posta veya şifre hatalı." };
  }
  return { ok: true, idToken: data.idToken, email: data.email, uid: data.localId };
}


function getDbUrl() {
  return process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.replace(/\/+$/, "");
}

export async function saveUserProfile(uid, profileData, idToken) {
  const url = `${getDbUrl()}/users/${uid}.json${idToken ? `?auth=${idToken}` : ""}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileData),
  });
  return res.ok;
}

export async function fetchUserProfile(uid, idToken) {
  const url = `${getDbUrl()}/users/${uid}.json${idToken ? `?auth=${idToken}` : ""}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  return await res.json();
}

export async function addPrivateLog(logData, idToken) {
  const url = `${getDbUrl()}/user_logs.json${idToken ? `?auth=${idToken}` : ""}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(logData),
  });
  return res.ok;
}

export async function updateOwnCommunity(id, data, idToken) {
  const url = `${getDbUrl()}/communities/${id}.json${idToken ? `?auth=${idToken}` : ""}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.ok;
}



