export interface MascotBubbleProps {
  variant: "desktop" | "mobile";
}

export function MascotBubble({ variant }: MascotBubbleProps) {
  const isMobile = variant === "mobile";
  const imgSize = isMobile ? 112 : 150;
  const slotClass = `lp-mascot-slot ${isMobile ? "lp-mascot-slot--mobile" : "lp-mascot-slot--desktop"}`;
  const imgVariantClass = isMobile ? "lp-mascot-img--mobile" : "lp-mascot-img--desktop";

  return (
    <div className={isMobile ? "lp-mobile-mascots" : "lp-overlay-mascots"}>
      <div className={slotClass}>
        <div className={`lp-bubble lp-bubble--pipit${isMobile ? " lp-bubble--mobile" : ""}`}>
          Laporkan Sekarang
          <span className="lp-bubble-tail" aria-hidden="true" />
        </div>
        <img
          src="/mascots/pipit.webp"
          alt="Pipit, maskot warga"
          width={imgSize}
          height={imgSize}
          fetchPriority="high"
          className={`lp-mascot-img ${imgVariantClass}`}
        />
        <span className="lp-mascot-pill">Pipit · Warga</span>
      </div>

      <div className={slotClass}>
        <div className={`lp-bubble lp-bubble--bero${isMobile ? " lp-bubble--mobile" : ""}`}>
          Sedang Diperbaiki
          <span className="lp-bubble-tail" aria-hidden="true" />
        </div>
        <img
          src="/mascots/bero.webp"
          alt="Bero, maskot dinas"
          width={imgSize}
          height={imgSize}
          fetchPriority="high"
          className={`lp-mascot-img lp-mascot-img--bero ${imgVariantClass}`}
        />
        <span className="lp-mascot-pill">Bero · Dinas</span>
      </div>
    </div>
  );
}
