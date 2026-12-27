export default function AdBanner({
  slot = "Sponsorlu Alan",
  active = false,
  imageUrl = "",
  linkUrl = "",
  alt = "COMMUNIFY Sponsorlu Reklam",
}) {
  if (!active || !imageUrl) {
    return (
      <div className="relative my-8 rounded-2xl border-2 border-purple-400/70 bg-[#0B0F1A] p-5 pt-6 text-center shadow-[0_0_22px_rgba(192,132,252,0.22)]">
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-gradient-to-r from-purple-400 to-fuchsia-400 text-slate-950 border border-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.55)] whitespace-nowrap">
          💎 {slot.toUpperCase()}
        </span>
        <p className="text-xs text-slate-300">
          Bu alanda markanız veya topluluğunuz yer alabilir.
        </p>
        <a
          href="/reklam"
          className="inline-block mt-2.5 px-4 py-1.5 rounded-xl bg-purple-500/20 border border-purple-400/40 text-[11px] font-bold text-purple-200 hover:bg-purple-500/30 transition"
        >
          Reklam &amp; Vitrin Paketlerini İncele →
        </a>
      </div>
    );
  }

  return (
    <div className="relative my-8 rounded-2xl border-2 border-purple-400 bg-[#0B0F1A] p-2 pt-3 shadow-[0_0_26px_rgba(192,132,252,0.35)]">
      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-gradient-to-r from-purple-400 to-fuchsia-400 text-slate-950 border border-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.55)] whitespace-nowrap z-10">
        💎 SPONSORLU • {slot.toUpperCase()}
      </span>
      <a
        href={linkUrl || "#"}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="block overflow-hidden rounded-xl"
      >
        <img
          src={imageUrl}
          alt={alt}
          className="w-full h-auto max-h-32 sm:max-h-40 object-cover rounded-xl"
        />
      </a>
    </div>
  );
}
