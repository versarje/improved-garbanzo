import Link from "next/link";

export const metadata = {
  title: "Hakkımızda — COMMUNIFY",
  description:
    "COMMUNIFY, WhatsApp, Telegram, Discord, Slack ve diğer platformlardaki aktif toplulukları güvenle keşfetmenizi sağlayan modern bir dizin platformudur.",
};

export default function AboutPage() {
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
        <h1 className="text-3xl font-extrabold">Hakkımızda</h1>
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-white">COMMUNIFY</strong>; WhatsApp, Telegram,
            Discord, Slack, Reddit, LinkedIn, Twitch, Threads ve Signal dahil
            birçok farklı platformdaki kaliteli grup, kanal ve toplulukları tek
            bir merkezde toplayan bağımsız bir keşif platformudur.
          </p>
          <p>
            Amacımız; internet kullanıcılarının ilgi alanlarına uygun, aktif ve
            güvenilir topluluklara hızlıca ulaşmasını sağlarken, topluluk
            yöneticilerine de kitlelerini organik olarak büyütme imkânı
            sunmaktır.
          </p>
          <p>
            Dizinimize gönderilen tüm topluluklar yayınlanmadan önce inceleme
            sürecinden geçirilir. Çalışmayan davet bağlantıları kullanıcı
            bildirimleri sayesinde düzenli olarak güncellenir veya kaldırılır.
          </p>
        </div>
      </main>
    </div>
  );
}
