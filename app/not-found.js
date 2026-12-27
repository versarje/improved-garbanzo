import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#07090F] text-white flex flex-col">
      {/* Üst Menü */}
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
        </div>
      </header>

      {/* 404 İçerik */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="glass-card w-full max-w-lg rounded-3xl p-8 sm:p-10 text-center border-white/10">
          <div className="text-7xl sm:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-emerald-300 leading-none">
            404
          </div>
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-white">
            Sayfa Bulunamadı
          </h1>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            Aradığınız topluluk kaldırılmış, adresi değiştirilmiş veya böyle bir
            sayfa hiç var olmamış olabilir.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-bold text-sm hover:opacity-90 transition shadow-lg shadow-amber-500/20"
            >
              ← Ana Sayfaya Dön
            </Link>
            <Link
              href="/topluluk/telegram"
              className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-medium text-sm hover:bg-white/10 transition"
            >
              Telegram Kanalları
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
