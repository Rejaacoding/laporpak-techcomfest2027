export interface AuditProofCardInput {
  code: string;
  title: string;
  categoryLabel: string;
  statusLabel: string;
  tier: string;
  departmentLabel: string;
  regionLabel: string;
  reporterAlias: string;
  supportCount: number;
  photoUrl?: string | null;
  verifiedChain?: boolean | null;
  totalEntries: number;
  latestHash: string;
  generatedAtLabel: string;
}

export function wrapCanvasLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxCharsPerLine) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines) {
    const usedWordCount = lines.join(" ").split(/\s+/).length;
    if (usedWordCount < words.length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,…]+$/, "")}…`;
    }
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImageSafe(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export async function downloadAuditProofPng(input: AuditProofCardInput): Promise<void> {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  // Background warm cream
  ctx.fillStyle = "#FBF7EF";
  ctx.fillRect(0, 0, width, height);

  // Top header band (deep civic teal)
  ctx.fillStyle = "#0F766E";
  ctx.fillRect(0, 0, width, 96);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("LaporPAK!", 48, 52);

  ctx.fillStyle = "#CCFBF1";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("KARTU BUKTI AUDIT PUBLIK · SURABAYA & SIDOARJO", 48, 76);

  // Ticket code badge top-right
  drawRoundedRect(ctx, width - 290, 26, 242, 44, 12);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 18px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(input.code, width - 169, 54);
  ctx.textAlign = "left";

  // Left photo card
  const photoX = 48;
  const photoY = 128;
  const photoW = 510;
  const photoH = 360;
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
  ctx.fillStyle = "#EFE6D7";
  ctx.fill();

  const img = await loadImageSafe(input.photoUrl);
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
    ctx.clip();
    const scale = Math.max(photoW / img.naturalWidth, photoH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = photoX + (photoW - drawW) / 2;
    const dy = photoY + (photoH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = "#64748B";
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Foto bukti lapangan tersimpan aman di server", photoX + photoW / 2, photoY + photoH / 2);
    ctx.textAlign = "left";
  }

  // Border around photo
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
  ctx.strokeStyle = "#E5DAC8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Status badge on top-left of photo
  drawRoundedRect(ctx, photoX + 16, photoY + 16, 208, 34, 17);
  ctx.fillStyle = "#1C1917";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillText(input.statusLabel.slice(0, 24), photoX + 30, photoY + 38);

  // Right column content
  const rightX = 592;
  const rightW = width - rightX - 48;

  // Region & tier pills
  drawRoundedRect(ctx, rightX, 128, 170, 32, 16);
  ctx.fillStyle = "#E6F4F1";
  ctx.fill();
  ctx.fillStyle = "#0F766E";
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillText(input.regionLabel, rightX + 16, 149);

  drawRoundedRect(ctx, rightX + 182, 128, 126, 32, 16);
  ctx.fillStyle = "#FEF3C7";
  ctx.fill();
  ctx.fillStyle = "#92400E";
  ctx.fillText(input.tier, rightX + 198, 149);

  // Title (wrapped up to 3 lines)
  ctx.fillStyle = "#1C1917";
  ctx.font = "700 32px system-ui, -apple-system, sans-serif";
  const titleLines = wrapCanvasLines(input.title, 28, 3);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, rightX, 208 + idx * 40);
  });

  // Metadata box
  const metaY = 342;
  drawRoundedRect(ctx, rightX, metaY, rightW, 146, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E5DAC8";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const metaRows = [
    ["Instansi", input.departmentLabel],
    ["Kategori", input.categoryLabel],
    ["Pelapor (Samaran)", `${input.reporterAlias} · ${input.supportCount} warga mengawal`],
  ];
  metaRows.forEach(([label, val], idx) => {
    const rowY = metaY + 34 + idx * 42;
    ctx.fillStyle = "#78716C";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText(label, rightX + 20, rowY);
    ctx.fillStyle = "#1C1917";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(String(val).slice(0, 46), rightX + 175, rowY);
  });

  // Bottom SHA-256 Integrity Seal Banner
  const sealY = 520;
  drawRoundedRect(ctx, 48, sealY, width - 96, 114, 20);
  ctx.fillStyle = input.verifiedChain === false ? "#FEF2F2" : "#ECFDF5";
  ctx.fill();
  ctx.strokeStyle = input.verifiedChain === false ? "#FECACA" : "#A7F3D0";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = input.verifiedChain === false ? "#991B1B" : "#065F46";
  ctx.font = "700 19px system-ui, sans-serif";
  const sealHeadline =
    input.verifiedChain === false
      ? `PERINGATAN SEGEL AUDIT · TERDETEKSI PERUBAHAN (${input.totalEntries} CATATAN)`
      : `SEGEL RANTAI AUDIT SHA-256 · ${input.totalEntries} TAHAP TERCATAT (UTUH & ANTI-REKAYASA)`;
  ctx.fillText(sealHeadline, 76, sealY + 42);

  ctx.fillStyle = "#334155";
  ctx.font = "600 14px ui-monospace, monospace";
  const hashPreview = input.latestHash ? input.latestHash.slice(0, 44) : "TERSEGEL-DI-SERVER";
  ctx.fillText(`SHA-256 HEAD: ${hashPreview}`, 76, sealY + 72);

  ctx.fillStyle = "#64748B";
  ctx.font = "500 13px system-ui, sans-serif";
  ctx.fillText(
    `Dicetak ${input.generatedAtLabel} · Verifikasi publik di laporpak-techcomfest2027.vercel.app`,
    76,
    sealY + 96
  );

  // Trigger download
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `bukti-audit-${input.code || "laporpak"}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
