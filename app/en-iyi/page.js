"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { fetchFirebaseCommunities } from "../../lib/firebase";
import PlatformIcon from "../components/PlatformIcon";

export default function EnIyiPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetchFirebaseCommunities().then((data) => {
      const sorted = data
        .filter((c) => c.approved !== false)
        .sort((a, b) => (b.seoScore || 0) - (a.seoScore || 0))
        .slice(0, 10);
      setItems(sorted);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#07090F] text-white p-6">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="text-xs text-amber-300 hover:underline">
          ← Ana Sayfaya Dön
        </Link>
        <h1 className="text-3xl font-extrabold mt-4">
          🏆 2026&apos;nın En İyi 10 Topluluğu
        </h1>
        <p className="text-slate-400 text-sm mt-2">
          SEO skoru, aktiflik ve doğrulama durumuna göre yan yana karşılaştırma.
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/5 text-slate-300">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">Topluluk</th>
                <th className="p-3">Platform</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">SEO</th>
                <th className="p-3">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-white/[0.02]">
                  <td className="p-3 font-bold text-amber-300">{idx + 1}</td>
                  <td className="p-3 font-bold">
                    <Link
                      href={`/topluluk/${item.platform.toLowerCase()}/${item.slug}`}
                      className="hover:underline"
                    >
                      {item.name}
                    </Link>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <PlatformIcon
                        platform={item.platform}
                        className="w-4 h-4 shrink-0"
                      />
                      <span>{item.platform}</span>
                    </div>
                  </td>
                  <td className="p-3 text-slate-400">{item.category}</td>
                  <td className="p-3 font-bold text-emerald-400">
                    {item.seoScore || 90}
                  </td>
                  <td className="p-3">
                    {item.verified ? "✓ Onaylı" : "Aktif"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
