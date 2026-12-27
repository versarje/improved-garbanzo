"use client";

export default function AdBanner({
  slot = "Orta Banner",
  active = false,
  imageUrl = "",
  linkUrl = "",
  alt = "Reklam",
  label = "SPONSORLU",
}) {
  if (!active || (!imageUrl && !linkUrl)) {
    return (
      <div className="w-full my-6">
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-6 text-center flex flex-col items-center justify-center gap-1.5">
          <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
            REKLAM ALANI • {slot}
          </span>
          <p className="text-xs text-slate-400">
            Bu alana Google AdSense veya sponsorlu banner ekleyebilirsiniz
            (Önerilen: 728x90 / 970x90 / Mobil 320x100)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full my-6">
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0B0F1A]">
        <span className="absolute top-2 right-2 z-10 text-[9px] font-bold tracking-wider px-2 py-0.5 rounded bg-black/70 text-slate-300 border border-white/10">
          {label}
        </span>
        <a
          href={linkUrl || "#"}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block w-full"
        >
          <img
            src={imageUrl}
            alt={alt}
            className="w-full h-auto max-h-36 object-cover hover:opacity-95 transition"
          />
        </a>
      </div>
    </div>
  );
}
