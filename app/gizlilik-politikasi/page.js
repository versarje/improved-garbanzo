import Link from "next/link";

export const metadata = {
  title: "Gizlilik Politikası — COMMUNIFY",
  description:
    "COMMUNIFY gizlilik politikası, çerez kullanımı ve üçüncü taraf reklam hizmetleri hakkında bilgilendirme.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#07090F] text-white flex flex-col">
      <header className="border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold tracking-wider text-white">
            COMMUNIFY
          </Link>
          <Link href="/" className="text-xs text-slate-300 hover:text-amber-300">
            ← Ana Sayfaya Dön
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 flex-1 space-y-6">
        <h1 className="text-3xl font-extrabold">Gizlilik Politikası</h1>
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">1. Toplanan Bilgiler</h2>
            <p>
              COMMUNIFY, ziyaretçilerden üyelik talep etmez. Yalnızca topluluk
              ekleme formu aracılığıyla kullanıcıların kendi rızasıyla gönderdiği
              topluluk adı, platform, kategori, açıklama ve davet bağlantısı
              bilgileri dizinde yayınlanmak üzere kaydedilir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">
              2. Çerezler ve Üçüncü Taraf Reklamlar
            </h2>
            <p>
              Sitemizde kullanıcı deneyimini iyileştirmek ve reklam göstermek
              amacıyla çerezler (cookies) kullanılabilir. Google dahil üçüncü
              taraf reklam sağlayıcıları, kullanıcıların bu siteye veya diğer
              web sitelerine yaptığı önceki ziyaretlere dayalı olarak reklam
              sunmak için çerez kullanabilir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">
              3. Dış Bağlantılar
            </h2>
            <p>
              Platformumuz WhatsApp, Telegram, Discord gibi üçüncü taraf
              uygulamalara ve web sitelerine yönlendiren bağlantılar içerir. Bu
              harici sitelerin içerik ve gizlilik uygulamalarından COMMUNIFY
              sorumlu değildir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">4. İletişim</h2>
            <p>
              Gizlilik politikamızla ilgili sorularınız veya veri/bağlantı
              kaldırma talepleriniz için{" "}
              <Link href="/iletisim" className="text-amber-300 hover:underline">
                İletişim
              </Link>{" "}
              sayfamızdan bize ulaşabilirsiniz.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
