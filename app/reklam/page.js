import Link from "next/link";

const PACKAGES = [
  {
    name: "★ Haftalık Vitrin",
    price: "250 TL",
    period: "/ hafta",
    color: "border-amber-400/50",
    features: [
      "Ana sayfa üst sıralarda listeleme",
      "★ VİTRİN rozeti ve altın çerçeve",
      "Otomatik bitiş takibi",
    ],
  },
  {
    name: "◆ Aylık Kurucu Paket",
    price: "750 TL",
    period: "/ ay",
    color: "border-emerald-400/50",
    features: [
      "30 gün boyunca üst sırada",
      "◆ KURUCU zümrüt çerçeve",
      "Üst duyuru bandında 1 hafta tanıtım",
    ],
  },
  {
    name: "💎 Sponsor & Banner",
    price: "1.500 TL",
    period: "/ ay",
    color: "border-purple-400/50",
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
          {PACKAGES.map((pkg) => (
            <div
              key={pkg.name}
              className={`glass-card rounded-3xl p-6 border ${pkg.color} flex flex-col justify-between`}
            >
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
                className="mt-6 text-center py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-xs"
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
