"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  fetchUserProfile,
  saveUserProfile,
  fetchFirebaseCommunities,
  updateOwnCommunity,
  addPrivateLog,
} from "../../lib/firebase";
import { PLATFORMS } from "../../data/communities";

export default function ProfilPage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    fullName: "",
    birthDate: "",
    city: "",
    email: "",
  });
  const [myCommunities, setMyCommunities] = useState([]);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const saved = localStorage.getItem("communify_user");
      if (!saved) {
        setLoading(false);
        return;
      }
      const parsed = JSON.parse(saved);
      setUser(parsed);

      const [fbProfile, allCommunities] = await Promise.all([
        fetchUserProfile(parsed.uid, parsed.idToken),
        fetchFirebaseCommunities(),
      ]);

      setProfile({
        fullName: fbProfile?.fullName || parsed.fullName || "",
        birthDate: fbProfile?.birthDate || parsed.birthDate || "",
        city: fbProfile?.city || parsed.city || "",
        email: parsed.email || "",
      });

      // Sadece bu kullanıcının eklediği içerikler
      const mine = (allCommunities || []).filter(
        (c) => c.ownerUid && c.ownerUid === parsed.uid
      );
      setMyCommunities(mine);
      setLoading(false);
    }
    load();
  }, []);

  const showMsg = (msg) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3000);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    const ok = await saveUserProfile(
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

    if (ok) {
      const updatedUser = {
        ...user,
        fullName: profile.fullName.trim(),
        birthDate: profile.birthDate,
        city: profile.city.trim(),
      };
      setUser(updatedUser);
      localStorage.setItem("communify_user", JSON.stringify(updatedUser));
      showMsg("Profil bilgileriniz güncellendi!");
    } else {
      showMsg("Güncelleme başarısız oldu.");
    }
  };

  const handleCommunitySave = async (e) => {
    e.preventDefault();
    if (!editing || !user) return;
    // Güvenlik kontrolü: sadece ekleyen kişi düzenleyebilir
    if (editing.ownerUid !== user.uid) {
      alert("Bu içeriği düzenleme yetkiniz yok.");
      return;
    }

    const updatedData = {
      name: editing.name.trim(),
      platform: editing.platform,
      category: editing.category.trim(),
      link: editing.link.trim(),
      desc: editing.desc.trim(),
      updatedAt: new Date().toISOString(),
    };

    const ok = await updateOwnCommunity(editing.id, updatedData, user.idToken);
    if (ok) {
      setMyCommunities((prev) =>
        prev.map((item) =>
          item.id === editing.id ? { ...item, ...updatedData } : item
        )
      );
      const clientRes = await fetch("/api/client-info").then((r) => r.json());
      await addPrivateLog(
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
      setEditing(null);
      showMsg("Topluluğunuz güncellendi!");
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

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/" className="text-xs text-amber-300 hover:underline">
              ← Ana Sayfaya Dön
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
              Profilim
            </h1>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
        </div>

        {status && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            ✓ {status}
          </div>
        )}

        {/* Profil Bilgileri Formu */}
        <form
          onSubmit={handleProfileSave}
          className="glass-card rounded-3xl p-6 space-y-4 border border-white/10"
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
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs"
          >
            Bilgileri Kaydet
          </button>
        </form>

        {/* Kullanıcının Eklediği Topluluklar */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold">
            Eklediğim Topluluklar ({myCommunities.length})
          </h2>
          {myCommunities.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-xs text-slate-400">
              Henüz eklediğiniz bir topluluk bulunmuyor.
            </div>
          ) : (
            <div className="space-y-3">
              {myCommunities.map((item) => (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-4 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-amber-300">
                      <span>{item.platform}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">{item.category}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] ${
                          item.approved === false
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {item.approved === false ? "Onay Bekliyor" : "Yayında"}
                      </span>
                    </div>
                    <h3 className="font-bold text-base">{item.name}</h3>
                  </div>
                  <button
                    onClick={() => setEditing(item)}
                    className="px-4 py-2 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-semibold shrink-0"
                  >
                    Düzenle
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Kendi İçeriğini Düzenleme Modalı */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCommunitySave}
            className="glass-card w-full max-w-md rounded-3xl p-6 space-y-3 bg-[#0B0F1A]"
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
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
            >
              Değişiklikleri Kaydet
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
