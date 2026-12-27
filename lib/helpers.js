export const ALLOWED_DOMAINS = [
  "t.me",
  "telegram.me",
  "chat.whatsapp.com",
  "whatsapp.com",
  "discord.gg",
  "discord.com",
  "reddit.com",
  "join.slack.com",
  "slack.com",
  "linkedin.com",
  "facebook.com",
  "twitch.tv",
  "threads.net",
  "signal.group",
];

export const RULE_BADGES = [
  "18+ Yok",
  "Reklamsız",
  "Günlük Sohbet",
  "Sadece Duyuru",
  "Aktif Admin",
  "Ücretsiz",
];

export const TIER_STYLES = {
  normal: "border border-white/10",
  vitrin:
    "relative border-2 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.35)]",
  kurucu:
    "relative border-2 border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.35)]",
  sponsor:
    "relative border-2 border-purple-400 shadow-[0_0_30px_rgba(192,132,252,0.5)]",
};

export const TIER_META = {
  vitrin: {
    label: "★ Altın Vitrin",
    badgeClass: "bg-amber-400/15 text-amber-300 border-amber-400/40",
  },
  kurucu: {
    label: "◇ Zümrüt Elmas / Kurucu",
    badgeClass: "bg-emerald-400/15 text-emerald-300 border-emerald-400/40",
  },
  sponsor: {
    label: "◆ Mor Sponsor",
    badgeClass: "bg-purple-400/15 text-purple-300 border-purple-400/40",
  },
};

export function resolveTier(item = {}) {
  const raw = String(item?.tier || item?.frame || item?.package || "")
    .trim()
    .toLowerCase();

  if (raw === "sponsor" || raw === "mor" || raw === "purple") return "sponsor";
  if (
    raw === "kurucu" ||
    raw === "elmas" ||
    raw === "diamond" ||
    raw === "zumrut" ||
    raw === "zümrüt" ||
    raw === "emerald"
  ) {
    return "kurucu";
  }
  if (
    raw === "vitrin" ||
    raw === "altin" ||
    raw === "altın" ||
    raw === "gold" ||
    raw === "featured"
  ) {
    return "vitrin";
  }
  if (item?.featured) return "vitrin";
  return "normal";
}

export function getTierFrameClass(item = {}) {
  if (!isVitrinActive(item)) return TIER_STYLES.normal;
  const tier = resolveTier(item);
  return TIER_STYLES[tier] || TIER_STYLES.normal;
}

export function getTierMeta(item = {}) {
  if (!isVitrinActive(item)) return null;
  const tier = resolveTier(item);
  return TIER_META[tier] || null;
}

export function isLinkSafe(url = "") {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return ALLOWED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function isNewCommunity(item) {
  if (!item?.id) return false;
  const ageMs = Date.now() - Number(item.id);
  return ageMs >= 0 && ageMs < 48 * 60 * 60 * 1000;
}

export function isVitrinActive(item) {
  const tier = resolveTier(item);
  if (tier === "normal" && !item?.featured) return false;
  if (!item?.vitrinUntil) return true;
  return new Date(item.vitrinUntil).getTime() > Date.now();
}

export async function sendTelegramAlert(message) {
  const token = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      }),
    });
  } catch {
    // Sessiz geç
  }
}
