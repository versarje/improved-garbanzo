"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PLATFORMS } from "../../data/communities";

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

const EMPTY_NEW_COMMUNITY = {
  name: "",
  platform: "Telegram",
  category: "Teknoloji",
  link: "",
  desc: "",
};

export default function ProfilPage() {
  const [fbApi, setFbApi] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    fullName: "",
    birthDate: "",
    city: "",
    email: "",
  });
  const [allCommunities, setAllCommunities] = useState([]);
  const [tab, setTab] = useState("mine"); // "mine" | "others"
  const [editing, setEditing] = useState(null);
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newCommunity, setNewCommunity] = useState(EMPTY_NEW_COMMUNITY);
  const [status, setStatus] = useState("");
  const [debugError, setDebugError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingCommunity, setSavingCommunity] = useState(false);
  const [creatingCommunity, setCreatingCommunity] = useState(false);

  const showMsg = (msg) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3000);
  };

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const saved = localStorage.getItem("communify_user");
        if (!saved) {
          if (active) setLoading(false);
          return;
        }

        let parsed = null;
        try {
          parsed = JSON.parse(saved);
        } catch {
          parsed = null;
        }

        if (!parsed || (!parsed.uid && !parsed.email)) {
          if (active) setLoading(false);
          return;
        }

        if (active) {
          setUser(parsed);
          setProfile({
            fullName: parsed.fullName || "",
            birthDate: parsed.birthDate || "",
            city: parsed.city || "",
            email: parsed.email || "",
          });
        }

        const fb = await import("../../lib/firebase");
        if (active) setFbApi(fb);

        if (typeof fb.fetchUserProfile === "function" && parsed.uid) {
          try {
            const p = await fb.fetchUserProfile(parsed.uid, parsed.idToken);
            if (active && p) {
              setProfile((prev) => ({
                fullName: p.fullName || prev.fullName,
                birthDate: p.birthDate || prev.birthDate,
                city: p.city || prev.city,
                email: parsed.email || prev.email,
              }));
            }
          } catch (err) {
            if (active) setDebugError(`Profil okuma: ${err?.message || err}`);
          }
        }

        if (typeof fb.fetchFirebaseCommunities === "function") {
          try {
            const list = await fb.fetchFirebaseCommunities();
            if (active && Array.isArray(list)) {
              setAllCommunities(list.filter(Boolean));
            }
          } catch (err) {
            if (active) setDebugError(`Liste okuma: ${err?.message || err}`);
          }
        }
      } catch (err) {
        if (active) setDebugError(`Genel hata: ${err?.message || err}`);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const isOwner = (item) => {
    if (!user || !item) return false;
    if (user.uid && item.ownerUid && item.ownerUid === user.uid) return true;
    if (
      user.email &&
      item.ownerEmail &&
      String(item.ownerEmail).toLowerCase() === String(user.email).toLowerCase()
    ) {
      return true;
    }
    return false;
  };

  const myCommunities = allCommunities.filter(isOwner);
  const otherCommunities = allCommunities.filter(
    (item) => item.approved !== false && !isOwner(item)
  );

  const openNewCommunityModal = (prefillPlatform = "Telegram") => {
    setNewCommunity({
      ...EMPTY_NEW_COMMUNITY,
      platform: prefillPlatform || "Telegram",
    });
    setCreatingOpen(true);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!user || savingProfile) return;
    setSavingProfile(true);
    try {
      if (typeof fbApi?.saveUserProfile === "function") {
        const ok = await fbApi.saveUserProfile(
          user.uid,
          {
            fullName: profile.fullName.trim(),
            birthDate: profile.birthDate,
            city: profile.city.trim(),
            email: user.email,
            updatedAt: new Date().toISOString(),
          },
          user.idToken
        );
        if (!ok) {
          showMsg("Güncelleme başarısız oldu.");
          return;
        }
      }
      const updatedUser = {
        ...user,
        fullName: profile.fullName.trim(),
        birthDate: profile.birthDate,
        city: profile.city.trim(),
      };
      setUser(updatedUser);
      localStorage.setItem("communify_user", JSON.stringify(updatedUser));
      showMsg("Profil bilgileriniz güncellendi!");
    } catch {
      showMsg("Bağlantı hatası oluştu.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCommunitySave = async (e) => {
    e.preventDefault();
    if (!editing || !user || savingCommunity) return;
    if (!isOwner(editing)) {
      alert("Bu içeriği düzenleme yetkiniz yok.");
      return;
    }

    setSavingCommunity(true);
    try {
      const updatedData = {
        name: (editing.name || "").trim(),
        platform: editing.platform || "Telegram",
        category: (editing.category || "").trim(),
        link: (editing.link || "").trim(),
        desc: (editing.desc || "").trim(),
        updatedAt: new Date().toISOString(),
      };

      let ok = true;
      if (typeof fbApi?.updateOwnCommunity === "function") {
        ok = await fbApi.updateOwnCommunity(
          editing.id,
          updatedData,
          user.idToken
        );
      }

      if (ok) {
        setAllCommunities((prev) =>
          prev.map((item) =>
            item.id === editing.id ? { ...item, ...updatedData } : item
          )
        );
        if (typeof fbApi?.addPrivateLog === "function") {
          try {
            const clientRes = await fetch("/api/client-info").then((r) =>
              r.json()
            );
            await fbApi.addPrivateLog(
              {
                action: "COMMUNITY_UPDATED",
                uid: user.uid,
                email: user.email,
                communityId: editing.id,
                communityName: updatedData.name,
                ip: clientRes.ip,
                device: clientRes.userAgent,
                date: new Date().toLocaleDateString("tr-TR"),
                time: new Date().toLocaleTimeString("tr-TR"),
                isoTime: clientRes.timestamp,
              },
              user.idToken
            );
          } catch {}
        }
        setEditing(null);
        showMsg("Topluluğunuz güncellendi!");
      } else {
        showMsg("Topluluk güncellenemedi.");
      }
    } catch {
      showMsg("Bağlantı hatası oluştu.");
    } finally {
      setSavingCommunity(false);
    }
  };

  // Kullanıcıya ait sıfırdan yeni grup/kanal ekle
  const handleCreateOwnCommunity = async (e) => {
    e.preventDefault();
    if (!user || creatingCommunity) return;
    if (!newCommunity.name.trim() || !newCommunity.link.trim()) {
      showMsg("Lütfen topluluk adı ve davet linkini girin.");
      return;
    }

    setCreatingCommunity(true);
    try {
      const normalizedLink = newCommunity.link.trim().startsWith("http")
        ? newCommunity.link.trim()
        : `https://${newCommunity.link.trim()}`;

      const payload = {
        id: Date.now(),
        slug: makeSlug(newCommunity.name) || `topluluk-${Date.now()}`,
        name: newCommunity.name.trim(),
        platform: newCommunity.platform || "Telegram",
        category: (newCommunity.category || "Genel").trim(),
        members: "Yeni Topluluk",
        seoScore: 90,
        verified: false,
        featured: false,
        approved: false,
        tier: "normal",
        ownerUid: user.uid || "",
        ownerEmail: user.email || "",
        ownerName: profile.fullName || user.fullName || "",
        ownerCity: profile.city || user.city || "",
        tags: [`#${(newCommunity.category || "Genel").trim()}`],
        desc: newCommunity.desc.trim(),
        link: normalizedLink,
        createdAt: new Date().toISOString(),
      };

      if (typeof fbApi?.addFirebaseCommunity === "function") {
        const ok = await fbApi.addFirebaseCommunity(payload, user.idToken);
        if (!ok) {
          showMsg("Kanal eklenemedi.");
          return;
        }
      }

      if (typeof fbApi?.addPrivateLog === "function") {
        try {
          const clientRes = await fetch("/api/client-info").then((r) =>
            r.json()
          );
          await fbApi.addPrivateLog(
            {
              action: "COMMUNITY_ADDED_FROM_PROFILE",
              uid: user.uid,
              email: user.email,
              communityId: payload.id,
              communityName: payload.name,
              platform: payload.platform,
              link: payload.link,
              ip: clientRes.ip,
              device: clientRes.userAgent,
              date: new Date().toLocaleDateString("tr-TR"),
              time: new Date().toLocaleTimeString("tr-TR"),
              isoTime: clientRes.timestamp,
            },
            user.idToken
          );
        } catch {}
      }

      setAllCommunities((prev) => [payload, ...prev]);
      setCreatingOpen(false);
      setNewCommunity(EMPTY_NEW_COMMUNITY);
      setTab("mine");
      showMsg("Yeni grup/kanalınız hesabınıza eklendi (onay bekliyor).");
    } catch {
      showMsg("Kanal eklenirken hata oluştu.");
    } finally {
      setCreatingCommunity(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090F] text-white flex items-center justify-center text-sm text-slate-400">
        Profil yükleniyor...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#07090F] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-slate-300 text-sm">
          Profil sayfasını görmek için giriş yapmalısınız.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
        >
          ← Ana Sayfaya Dön
        </Link>
      </div>
    );
  }

  const activeList = tab === "mine" ? myCommunities : otherCommunities;

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-4 sm:p-8 pb-20">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-amber-300 hover:underline">
              ← Ana Sayfaya Dön
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
              Profilim
            </h1>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openNewCommunityModal("Telegram")}
              className="px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              + Yeni Kanal Ekle
            </button>
            <Link
              href="/reklam"
              className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-bold"
            >
              ★ Vitrin Başvurusu
            </Link>
          </div>
        </div>

        {debugError && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-xs text-rose-200">
            {debugError}
          </div>
        )}

        {status && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            ✓ {status}
          </div>
        )}

        {/* Kişisel Bilgiler Formu */}
        <form
          onSubmit={handleProfileSave}
          className="glass-card rounded-3xl p-6 space-y-4 border border-white/10 bg-[#0B0F1A]"
        >
          <h2 className="text-lg font-bold">Kişisel Bilgilerim</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) =>
                setProfile({ ...profile, fullName: e.target.value })
              }
              placeholder="Ad Soyad"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              placeholder="Şehir"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2.5 text-sm text-white"
            />
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Doğum Tarihi
              </label>
              <input
                type="date"
                value={profile.birthDate}
                onChange={(e) =>
                  setProfile({ ...profile, birthDate: e.target.value })
                }
                required
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                E-posta (Değiştirilemez)
              </label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full rounded-xl bg-slate-900/50 border border-white/5 px-3 py-2 text-xs text-slate-400"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs disabled:opacity-60"
          >
            {savingProfile ? "Kaydediliyor..." : "Bilgileri Kaydet"}
          </button>
        </form>

        {/* Sekmeler: Benim Grup/Kanallarım vs Diğer Topluluklar */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("mine")}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                tab === "mine"
                  ? "bg-amber-400 text-slate-950 border-amber-300"
                  : "bg-white/5 text-slate-300 border-white/10"
              }`}
            >
              Grup / Kanallarım ({myCommunities.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("others")}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                tab === "others"
                  ? "bg-emerald-400 text-slate-950 border-emerald-300"
                  : "bg-white/5 text-slate-300 border-white/10"
              }`}
            >
              Diğer Topluluklar ({otherCommunities.length})
            </button>
          </div>

          {activeList.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-xs text-slate-400 bg-[#0B0F1A] border border-white/10">
              {tab === "mine"
                ? "Henüz size ait bir grup veya kanal bulunmuyor."
                : "Listelenecek başka topluluk bulunmuyor."}
            </div>
          ) : (
            <div className="space-y-3">
              {activeList.map((item) => {
                const owner = isOwner(item);
                return (
                  <div
                    key={item._fbKey || item.id}
                    className="glass-card rounded-2xl p-4 border border-white/10 bg-[#0B0F1A] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-300">
                        <span>{item.platform}</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-400">{item.category}</span>
                        {owner ? (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] ${
                              item.approved === false
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {item.approved === false
                              ? "Onay Bekliyor"
                              : "Yayında"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/5 text-slate-400">
                            Başka Sahip
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-base text-white truncate">
                        {item.name}
                      </h3>
                      {item.desc && (
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                          {item.desc}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {owner ? (
                        <button
                          type="button"
                          onClick={() => setEditing(item)}
                          className="px-4 py-2 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-semibold hover:bg-sky-500/25"
                        >
                          Düzenle
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openNewCommunityModal(item.platform)}
                          className="px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:opacity-90"
                        >
                          + Ekle
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Yeni Grup / Kanal Ekleme Modalı (Kullanıcıya Ait) */}
      {creatingOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateOwnCommunity}
            className="glass-card w-full max-w-md rounded-3xl p-6 space-y-3 bg-[#0B0F1A] border border-white/10"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Yeni Grup / Kanal Ekle</h3>
              <button
                type="button"
                onClick={() => setCreatingOpen(false)}
                className="text-slate-400 hover:text-white"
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
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCommunity.platform}
                onChange={(e) =>
                  setNewCommunity({ ...newCommunity, platform: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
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
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              value={newCommunity.link}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, link: e.target.value })
              }
              placeholder="Davet Linki (t.me, discord.gg vb.) *"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={3}
              value={newCommunity.desc}
              onChange={(e) =>
                setNewCommunity({ ...newCommunity, desc: e.target.value })
              }
              placeholder="Kısa açıklama"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={creatingCommunity}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-300 to-emerald-500 text-slate-950 font-bold text-sm disabled:opacity-60"
            >
              {creatingCommunity ? "Ekleniyor..." : "Kanalı Hesabıma Ekle"}
            </button>
          </form>
        </div>
      )}

      {/* Kendi Grup / Kanalını Düzenleme Modalı */}
      {editing && isOwner(editing) && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCommunitySave}
            className="glass-card w-full max-w-md rounded-3xl p-6 space-y-3 bg-[#0B0F1A] border border-white/10"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Topluluğu Düzenle</h3>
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
              placeholder="Topluluk Adı"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={editing.platform || "Telegram"}
                onChange={(e) =>
                  setEditing({ ...editing, platform: e.target.value })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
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
                placeholder="Kategori"
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              value={editing.link || ""}
              onChange={(e) => setEditing({ ...editing, link: e.target.value })}
              placeholder="Davet Linki"
              required
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={3}
              value={editing.desc || ""}
              onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
              placeholder="Açıklama"
              className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={savingCommunity}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm disabled:opacity-60"
            >
              {savingCommunity ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
