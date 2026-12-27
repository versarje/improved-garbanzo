import Link from "next/link";

const PACKAGES = [
  {
    name: "★ Haftalık Vitrin",
    badge: "★ ALTIN ÇERÇEVE",
    price: "250 TL",
    period: "/ hafta",
    frame:
      "border-2 border-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.28)]",
    badgeStyle:
      "bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.5)]",
    features: [
      "Ana sayfa üst sıralarda listeleme",
      "★ VİTRİN rozeti ve altın çerçeve",
      "Otomatik bitiş takibi",
    ],
  },
  {
    name: "◆ Aylık Kurucu Paket",
    badge: "◆ ZÜMRÜT ÇERÇEVE",
    price: "750 TL",
    period: "/ ay",
    frame:
      "border-2 border-emerald-400 shadow-[0_0_22px_rgba(52,211,153,0.28)]",
    badgeStyle:
      "bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.5)]",
    features: [
      "30 gün boyunca üst sırada",
      "◆ KURUCU zümrüt çerçeve",
      "Üst duyuru bandında 1 hafta tanıtım",
    ],
  },
  {
    name: "💎 Sponsor & Banner",
    badge: "💎 MOR PARLAYAN ÇERÇEVE",
    price: "1.500 TL",
    period: "/ ay",
    frame:
      "border-2 border-purple-400 shadow-[0_0_30px_rgba(192,132,252,0.45)]",
    badgeStyle:
      "bg-gradient-to-r from-purple-400 to-fuchsia-400 text-slate-950 border-purple-200 shadow-[0_0_16px_rgba(192,132,252,0.65)]",
    features: [
      "💎 SPONSOR mor parlayan çerçeve",
      "Orta/Alt banner alanında görsel reklam",
      "Öncelikli doğrulama (✓) rozeti",
    ],
  },
];

export default function ReklamPage() {
  return (
    <div className="min-h-screen bg-[#07090F] text-white p-6">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="text-xs text-amber-300 hover:underline">
          ← Ana Sayfaya Dön
        </Link>
        <h1 className="text-3xl sm:text-4xl font-extrabold mt-4">
          Reklam &amp; Vitrin Paketleri
        </h1>
        <p className="text-slate-400 text-sm mt-2 max-w-2xl">
          Topluluğunu binlerce aktif ziyaretçinin önüne çıkararak organik üye
          sayını hızlıca büyüt.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
          {PACKAGES.map((pkg) => (
            <div
              key={pkg.name}
              className={`relative rounded-3xl p-6 pt-8 bg-[#0B0F1A] flex flex-col justify-between transition hover:-translate-y-1 ${pkg.frame}`}
            >
              {/* Çerçeve Üst Başlık Rozeti */}
              <span
                className={`absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-[10px] font-black tracking-wider border whitespace-nowrap ${pkg.badgeStyle}`}
              >
                {pkg.badge}
              </span>

              <div>
                <h2 className="text-lg font-bold">{pkg.name}</h2>
                <div className="mt-3">
                  <span className="text-3xl font-black text-amber-300">
                    {pkg.price}
                  </span>
                  <span className="text-xs text-slate-400"> {pkg.period}</span>
                </div>
                <ul className="mt-5 space-y-2 text-xs text-slate-300">
                  {pkg.features.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
              </div>
              <Link
                href="/iletisim"
                className="mt-6 text-center py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs hover:opacity-90 transition"
              >
                Başvuru Yap →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
