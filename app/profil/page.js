"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ProfilPage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    fullName: "",
    birthDate: "",
    city: "",
    email: "",
  });
  const [myCommunities, setMyCommunities] = useState([]);
  const [debugError, setDebugError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const saved = localStorage.getItem("communify_user");
        if (!saved) {
          if (active) setLoading(false);
          return;
        }

        const parsed = JSON.parse(saved);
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
              setMyCommunities(
                list.filter(
                  (c) =>
                    (parsed.uid && c.ownerUid === parsed.uid) ||
                    (parsed.email && c.ownerEmail === parsed.email)
                )
              );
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090F] text-white flex items-center justify-center text-sm">
        Profil yükleniyor...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#07090F] text-white flex flex-col items-center justify-center p-6 gap-4">
        <p className="text-sm text-slate-300">Giriş yapılmamış.</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
        >
          Ana Sayfaya Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-6 space-y-4 max-w-2xl mx-auto">
      <Link href="/" className="text-xs text-amber-300 hover:underline">
        ← Ana Sayfa
      </Link>
      <h1 className="text-2xl font-bold">Profilim</h1>

      {debugError && (
        <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400 text-xs text-rose-200">
          {debugError}
        </div>
      )}

      <div className="p-4 rounded-2xl bg-[#0B0F1A] border border-white/10 space-y-1 text-sm">
        <div>Ad Soyad: {profile.fullName || "-"}</div>
        <div>Şehir: {profile.city || "-"}</div>
        <div>Doğum Tarihi: {profile.birthDate || "-"}</div>
        <div>E-posta: {profile.email || "-"}</div>
        <div>Topluluk Sayısı: {myCommunities.length}</div>
      </div>
    </div>
  );
}
