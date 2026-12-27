import Link from "next/link";

export const metadata = {
  title: "İletişim — COMMUNIFY",
  description:
    "COMMUNIFY ekibiyle sponsorluk, reklam, iş birliği veya destek talepleriniz için iletişime geçin.",
};

export default function ContactPage() {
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
        <h1 className="text-3xl font-extrabold">İletişim</h1>
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-300 leading-relaxed">
          <p>
            Vitrin/sponsorlu ilan talepleri, iş birlikleri, kırık link
            bildirimleri veya içerik kaldırma istekleriniz için bizimle
            aşağıdaki e-posta adresi üzerinden iletişime geçebilirsiniz.
          </p>
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <div className="text-xs text-slate-400">E-posta</div>
            <div className="text-base font-bold text-amber-300 mt-1">
              iletisim@domainadresin.com
            </div>
          </div>
          <p className="text-xs text-slate-400">
            * Bu sayfadaki e-posta adresini kendi iletişim adresinizle
            değiştirmeyi unutmayın. Mesajlara genellikle 24-48 saat içinde dönüş
            yapılır.
          </p>
        </div>
      </main>
    </div>
  );
}
