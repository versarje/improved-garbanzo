import Link from "next/link";
import { COMMUNITIES } from "../../../data/communities";
import { fetchFirebaseCommunities } from "../../../lib/firebase";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const platformName = decodeURIComponent(params.platform);
  const formatted =
    platformName.charAt(0).toUpperCase() + platformName.slice(1);

  return {
    title: `En İyi ${formatted} Grupları ve Kanalları | COMMUNIFY`,
    description: `${formatted} platformundaki güncel, aktif ve doğrulanmış toplulukları, grupları ve kanalları keşfedin.`,
  };
}

export default async function PlatformListPage({ params }) {
  const platformSlug = decodeURIComponent(params.platform).toLowerCase();
  const fbItems = await fetchFirebaseCommunities();
  const approvedFb = fbItems.filter((c) => c.approved !== false);
  const all = [...approvedFb, ...COMMUNITIES];

  const items = all
    .filter((c) => c.platform?.toLowerCase() === platformSlug)
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  const titleName =
    items[0]?.platform ||
    platformSlug.charAt(0).toUpperCase() + platformSlug.slice(1);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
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
            ← Tüm Platformlara Dön
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12 w-full flex-1">
        <div className="text-xs text-slate-400 mb-4 flex items-center gap-2">
          <Link href="/" className="hover:text-amber-300">
            Ana Sayfa
          </Link>
          <span>/</span>
          <span className="text-amber-300 capitalize">{titleName}</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
          En İyi {titleName} Grupları ve Kanalları
        </h1>
        <p className="text-sm text-slate-400 mt-2 mb-8">
          Toplam {items.length} aktif ve listelenmiş {titleName} topluluğu.
        </p>

        {items.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center text-slate-400">
            Bu platformda henüz listelenmiş bir topluluk yok.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((item) => {
              const detailUrl = `/topluluk/${item.platform.toLowerCase()}/${item.slug}`;
              return (
                <article
                  key={item.id}
                  className={`glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                    item.featured ? "border-amber-400/60" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${item.color}`}
                      >
                        {item.platform}
                      </span>
                      {item.featured && (
                        <span className="text-[10px] font-extrabold text-slate-950 bg-gradient-to-r from-amber-300 to-amber-500 px-2 py-0.5 rounded-full">
                          ★ VİTRİN
                        </span>
                      )}
                    </div>

                    <Link href={detailUrl}>
                      <h2 className="font-bold text-white text-base leading-snug hover:text-amber-300 transition">
                        {item.name}
                      </h2>
                    </Link>
                    <div className="text-xs text-slate-400 mt-1">
                      👥 {item.members} • {item.category}
                    </div>
                    <p className="text-xs text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10">
                    <Link
                      href={detailUrl}
                      className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
                    >
                      İncele &amp; Katıl →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
