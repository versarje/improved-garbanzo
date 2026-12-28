import Link from "next/link";
import AboutDynamicContent from "./AboutDynamicContent";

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
        <AboutDynamicContent />
      </main>
    </div>
  );
}
