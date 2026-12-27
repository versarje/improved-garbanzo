import Link from "next/link";
import { notFound } from "next/navigation";
import { COMMUNITIES } from "../../../../data/communities";
import { fetchFirebaseCommunities } from "../../../../lib/firebase";
import CommunityActions from "../../../../components/CommunityActions";

export const dynamic = "force-dynamic";

async function findCommunity(platform, slug) {
  const staticItem = COMMUNITIES.find(
    (c) =>
      c.platform.toLowerCase() === platform.toLowerCase() && c.slug === slug
  );
  if (staticItem) return staticItem;

  const fbItems = await fetchFirebaseCommunities();
  return fbItems.find(
    (c) =>
      c.platform?.toLowerCase() === platform.toLowerCase() && c.slug === slug
  );
}

export async function generateMetadata({ params }) {
  const item = await findCommunity(params.platform, params.slug);
  if (!item) return { title: "Topluluk Bulunamadı — COMMUNIFY" };

  return {
    title: `${item.name} (${item.platform}) — Katıl & İncele | COMMUNIFY`,
    description: item.desc,
  };
}

export default async function CommunityDetailPage({ params }) {
  const item = await findCommunity(params.platform, params.slug);

  if (!item) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black">
              C
            </div>
            <span className="font-bold tracking-wider text-white">
              COMMUNIFY
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs sm:text-sm text-slate-300 hover:text-amber-300 transition"
          >
            ← Tüm Topluluklara Dön
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 w-full flex-1">
        <div className="text-xs text-slate-400 mb-4 flex items-center gap-2">
          <Link href="/" className="hover:text-amber-300">
            Ana Sayfa
          </Link>
          <span>/</span>
          <Link
            href={`/topluluk/${item.platform.toLowerCase()}`}
            className="capitalize text-slate-300 hover:text-amber-300"
          >
            {item.platform}
          </Link>
          <span>/</span>
          <span className="text-amber-300 truncate">{item.name}</span>
        </div>

        <div
          className={`glass-card rounded-3xl p-6 sm:p-10 ${
            item.featured ? "border-amber-400/60" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${item.color}`}
            >
              {item.platform} • {item.category}
            </span>
            <div className="flex items-center gap-2">
              {item.featured && (
                <span className="text-xs font-extrabold text-slate-950 bg-gradient-to-r from-amber-300 to-amber-500 px-3 py-1 rounded-full">
                  ★ VİTRİN
                </span>
              )}
              {item.verified && (
                <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                  ✓ Doğrulanmış Topluluk
                </span>
              )}
              <span className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                SEO: {item.seoScore}/100
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            {item.name}
          </h1>

          <div className="mt-3 text-sm text-slate-300 flex flex-wrap gap-4">
            <span>👥 {item.members}</span>
            <span>📂 {item.category}</span>
          </div>

          <p className="mt-6 text-slate-300 text-sm sm:text-base leading-relaxed">
            {item.desc}
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            {item.tags?.map((tag) => (
              <span
                key={tag}
                className="text-xs px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row gap-3">
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm hover:opacity-90 transition shadow-lg shadow-amber-500/20"
            >
              {item.platform} Üzerinden Katıl →
            </a>
            <Link
              href={`/topluluk/${item.platform.toLowerCase()}`}
              className="py-3.5 px-6 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-medium text-sm text-center hover:bg-white/10 transition"
            >
              Diğer {item.platform} Grupları
            </Link>
          </div>

          <CommunityActions item={item} />
        </div>
      </main>
    </div>
  );
}
