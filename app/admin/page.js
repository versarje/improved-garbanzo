"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  fetchFirebaseCommunities,
  deleteFirebaseCommunity,
  toggleVerifyFirebaseCommunity,
} from "../../lib/firebase";

const ADMIN_PIN = "1234"; // Bunu kendine göre değiştir

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadItems = async () => {
    setLoading(true);
    const data = await fetchFirebaseCommunities();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    if (authorized) {
      loadItems();
    }
  }, [authorized]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      setAuthorized(true);
    } else {
      alert("Hatalı şifre!");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bu topluluğu silmek istediğine emin misin?")) return;
    await deleteFirebaseCommunity(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleVerify = async (item) => {
    const nextState = !item.verified;
    await toggleVerifyFirebaseCommunity(item.id, nextState);
    setItems((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, verified: nextState } : c))
    );
  };

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#07090F]">
        <form
          onSubmit={handleLogin}
          className="glass-card w-full max-w-sm rounded-2xl p-6 space-y-4 text-center"
        >
          <h1 className="text-xl font-bold text-white">COMMUNIFY Admin</h1>
          <p className="text-xs text-slate-400">
            Yönetim paneline erişmek için şifrenizi girin.
          </p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Şifre"
            className="w-full rounded-xl bg-slate-900 border border-white/10 px-4 py-2.5 text-sm text-white text-center focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm"
          >
            Giriş Yap
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Yönetim Paneli</h1>
            <p className="text-xs text-slate-400">
              Firebase&apos;e eklenen toplam {items.length} topluluk
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs hover:bg-white/10"
          >
            ← Siteye Dön
          </Link>
        </div>

        {loading ? (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
            Yükleniyor...
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
            Henüz kullanıcılar tarafından eklenmiş topluluk yok.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-amber-300">
                      {item.platform}
                    </span>
                    <span className="text-xs text-slate-500">•</span>
                    <span className="text-xs text-slate-400">
                      {item.category}
                    </span>
                    {item.verified && (
                      <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        ✓ Doğrulanmış
                      </span>
                    )}
                  </div>
                  <h2 className="font-bold text-base mt-1">{item.name}</h2>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-400 hover:underline break-all"
                  >
                    {item.link}
                  </a>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleVerify(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      item.verified
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                        : "bg-white/5 text-slate-300 border-white/10 hover:border-emerald-400"
                    }`}
                  >
                    {item.verified ? "Onayı Kaldır" : "✓ Doğrula"}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20"
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
