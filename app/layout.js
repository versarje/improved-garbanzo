import "./globals.css";

export const metadata = {
  title: "COMMUNIFY — En Büyük Topluluk, Grup ve Kanal Keşif Merkezi",
  description:
    "WhatsApp, Telegram, Discord, Slack, Reddit, LinkedIn, Facebook, Signal, Twitch ve Threads dahil 12+ platformda doğrulanmış toplulukları keşfedin.",
  keywords: [
    "whatsapp grupları",
    "telegram kanalları",
    "discord sunucuları",
    "slack toplulukları",
    "reddit türkiye",
    "topluluk rehberi",
  ],
  openGraph: {
    title: "COMMUNIFY — Global Topluluk & Kanal Keşif Platformu",
    description:
      "Binlerce aktif WhatsApp, Telegram, Discord ve daha fazla platform topluluğunu tek adreste keşfet.",
    type: "website",
    locale: "tr_TR",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body className="antialiased selection:bg-amber-400/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
