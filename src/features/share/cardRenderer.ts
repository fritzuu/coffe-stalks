import type { PlaceWithVisits } from "../../db/types";
import { resolvePhotoSrc } from "../../lib/photo";

export type CardAspect = "9:16" | "4:5";
export type CardTheme = "cream" | "forest" | "kraft";
export type CardTemplate = "collector" | "magazine" | "ticket";

export interface CardThemePalette {
  id: CardTheme;
  label: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  pillBg: string;
  pillText: string;
  accent: string;
  border: string;
}

export const CARD_THEMES: Record<CardTheme, CardThemePalette> = {
  cream: {
    id: "cream",
    label: "Milk Cream",
    bg: "#FAF7F0",
    surface: "#F2EADC",
    ink: "#1E1612",
    muted: "#6B5A4E",
    pillBg: "#1E3F32",
    pillText: "#FAF7F0",
    accent: "#B84A39",
    border: "#DFD3C1",
  },
  forest: {
    id: "forest",
    label: "Forest Editorial",
    bg: "#1E3F32",
    surface: "#285141",
    ink: "#FAF7F0",
    muted: "#C8D7CE",
    pillBg: "#FAF7F0",
    pillText: "#1E3F32",
    accent: "#C98A3A",
    border: "#3B6A57",
  },
  kraft: {
    id: "kraft",
    label: "Warm Kraft",
    bg: "#EBDCC6",
    surface: "#E0CEB3",
    ink: "#1E1612",
    muted: "#5E4C40",
    pillBg: "#1E1612",
    pillText: "#FAF7F0",
    accent: "#B84A39",
    border: "#CBB698",
  },
};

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

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function formatCardDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "2026";
  return d
    .toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

export async function renderCollectorCardPng(options: {
  place: PlaceWithVisits;
  serialNumber: number;
  aspect: CardAspect;
  theme: CardTheme;
  template: CardTemplate;
  primaryPhoto?: "coffee" | "interior";
}): Promise<{ blob: Blob; dataUrl: string; filename: string }> {
  const {
    place,
    serialNumber,
    aspect,
    theme,
    template,
    primaryPhoto = "coffee",
  } = options;
  const palette = CARD_THEMES[theme];
  const width = 1080;
  const height = aspect === "9:16" ? 1920 : 1350;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D tidak tersedia untuk export kartu.");
  }

  const latest = place.latestVisit;
  const coffeeSrc = await resolvePhotoSrc(latest?.coffeePhotoPath);
  const interiorSrc = await resolvePhotoSrc(latest?.interiorPhotoPath);
  const mainSrc = primaryPhoto === "coffee" ? coffeeSrc ?? interiorSrc : interiorSrc ?? coffeeSrc;
  const subSrc = primaryPhoto === "coffee" ? interiorSrc : coffeeSrc;

  const mainImg = mainSrc ? await loadImage(mainSrc) : null;
  const subImg = subSrc && subSrc !== mainSrc ? await loadImage(subSrc) : null;

  const serialCode = `#${String(serialNumber).padStart(3, "0")}`;
  const dateLabel = formatCardDate(latest?.visitedAt ?? place.createdAt);

  // Fill background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  if (template === "magazine") {
    // Full-bleed editorial photo with soft fade into palette.bg
    const photoH = aspect === "9:16" ? Math.round(height * 0.62) : Math.round(height * 0.58);
    if (mainImg) {
      drawCoverImage(ctx, mainImg, 0, 0, width, photoH);
    } else {
      ctx.fillStyle = palette.surface;
      ctx.fillRect(0, 0, width, photoH);
    }

    // Soft gradient scrim at bottom of photo
    const grad = ctx.createLinearGradient(0, photoH - 320, 0, photoH + 10);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, photoH - 320, width, 330);

    // Top colophon bar
    ctx.save();
    drawRoundedRect(ctx, 64, 64, 340, 56, 28);
    ctx.fillStyle = "rgba(30, 22, 18, 0.72)";
    ctx.fill();
    ctx.fillStyle = "#FAF7F0";
    ctx.font = "600 22px IBM Plex Mono, ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`COFFESTALKS · ${serialCode}`, 64 + 170, 64 + 28);
    ctx.restore();

    // Editorial Typography Body
    let y = photoH + 36;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = palette.accent;
    ctx.font = "600 24px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(
      `${(latest?.brewMethod ?? "COFFEE JOURNAL").toUpperCase()}  ·  ${dateLabel}`,
      76,
      y
    );

    y += 82;
    ctx.fillStyle = palette.ink;
    ctx.font = "700 72px Fraunces, Georgia, serif";
    const title = place.name.length > 22 ? `${place.name.slice(0, 21)}…` : place.name;
    ctx.fillText(title, 76, y);

    y += 50;
    ctx.fillStyle = palette.muted;
    ctx.font = "500 28px Plus Jakarta Sans, sans-serif";
    ctx.fillText(`${place.area}`, 76, y);

    if (latest?.menuOrdered) {
      y += 74;
      ctx.fillStyle = palette.ink;
      ctx.font = "italic 44px Instrument Serif, Georgia, serif";
      ctx.fillText(`“${latest.menuOrdered}”`, 76, y);
    }

    // Bottom signature + dual rating
    const footerY = height - 92;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(76, footerY - 64);
    ctx.lineTo(width - 76, footerY - 64);
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = "700 32px Fraunces, Georgia, serif";
    ctx.fillText("CoffeStalks", 76, footerY);

    ctx.textAlign = "right";
    ctx.fillStyle = palette.muted;
    ctx.font = "600 26px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(
      `KOPI ${place.averageCoffeeRating?.toFixed(1) ?? "—"}  ·  TEMPAT ${place.averagePlaceRating?.toFixed(1) ?? "—"}`,
      width - 76,
      footerY
    );
  } else if (template === "ticket") {
    // Roastery Boarding Pass / Coffee Receipt
    const pad = 84;
    const cardX = pad;
    const cardY = aspect === "9:16" ? 160 : 84;
    const cardW = width - pad * 2;
    const cardH = height - cardY * 2;

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.border;
    ctx.stroke();
    ctx.restore();

    // Ticket Header
    let y = cardY + 78;
    ctx.fillStyle = palette.muted;
    ctx.font = "600 22px IBM Plex Mono, ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("COFFESTALKS BOARDING PASS", cardX + 54, y);
    ctx.textAlign = "right";
    ctx.fillStyle = palette.accent;
    ctx.fillText(`NO. ${serialCode}`, cardX + cardW - 54, y);

    // Dotted perforation line
    y += 38;
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cardX + 40, y);
    ctx.lineTo(cardX + cardW - 40, y);
    ctx.stroke();
    ctx.restore();

    // Photo Strip inside ticket
    const photoY = y + 36;
    const photoH = aspect === "9:16" ? 680 : 420;
    ctx.save();
    drawRoundedRect(ctx, cardX + 48, photoY, cardW - 96, photoH, 24);
    ctx.clip();
    if (mainImg) {
      drawCoverImage(ctx, mainImg, cardX + 48, photoY, cardW - 96, photoH);
    } else {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(cardX + 48, photoY, cardW - 96, photoH);
    }
    ctx.restore();

    // Ticket Metadata
    y = photoY + photoH + 74;
    ctx.textAlign = "left";
    ctx.fillStyle = palette.ink;
    ctx.font = "700 54px Fraunces, Georgia, serif";
    const nameTxt = place.name.length > 24 ? `${place.name.slice(0, 23)}…` : place.name;
    ctx.fillText(nameTxt, cardX + 54, y);

    y += 46;
    ctx.fillStyle = palette.muted;
    ctx.font = "500 24px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(
      `${place.area.toUpperCase()} · ${place.latitude.toFixed(3)}, ${place.longitude.toFixed(3)}`,
      cardX + 54,
      y
    );

    y += 58;
    ctx.fillStyle = palette.ink;
    ctx.font = "600 28px Plus Jakarta Sans, sans-serif";
    ctx.fillText(
      `MENU: ${latest?.menuOrdered ?? "House Specialty"} (${latest?.brewMethod ?? "Brew"})`,
      cardX + 54,
      y
    );

    // Score Grid + Barcode
    const barY = cardY + cardH - 180;
    ctx.save();
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 48, barY - 30);
    ctx.lineTo(cardX + cardW - 48, barY - 30);
    ctx.stroke();
    ctx.restore();

    // Decorative vector barcode
    let bx = cardX + 54;
    const widths = [6, 3, 10, 4, 8, 3, 5, 11, 4, 6, 3, 9, 5, 4, 10, 3, 7, 4, 8, 3, 6];
    ctx.fillStyle = palette.ink;
    for (let i = 0; i < widths.length; i += 1) {
      const w = widths[i] ?? 4;
      ctx.fillRect(bx, barY + 10, w, 72);
      bx += w + 8;
    }

    ctx.textAlign = "right";
    ctx.fillStyle = palette.ink;
    ctx.font = "700 38px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(
      `★ ${place.averageRating?.toFixed(1) ?? "5.0"}`,
      cardX + cardW - 54,
      barY + 50
    );
    ctx.fillStyle = palette.muted;
    ctx.font = "500 22px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(dateLabel, cardX + cardW - 54, barY + 84);
  } else {
    // DEFAULT: Notched Collector Card
    const pad = 76;
    const cardX = pad;
    const cardY = aspect === "9:16" ? 140 : 68;
    const cardW = width - pad * 2;
    const cardH = height - cardY * 2;

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.border;
    ctx.stroke();
    ctx.restore();

    const photoPad = 42;
    const photoX = cardX + photoPad;
    const photoY = cardY + 72;
    const photoW = cardW - photoPad * 2;
    const photoH = aspect === "9:16" ? 840 : 540;

    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 34);
    ctx.clip();
    if (mainImg) {
      drawCoverImage(ctx, mainImg, photoX, photoY, photoW, photoH);
    } else {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(photoX, photoY, photoW, photoH);
    }

    if (subImg) {
      const insetW = Math.round(photoW * 0.34);
      const insetH = Math.round(insetW * 0.82);
      const insetX = photoX + photoW - insetW - 34;
      const insetY = photoY + photoH - insetH - 54;

      ctx.save();
      ctx.translate(insetX + insetW / 2, insetY + insetH / 2);
      ctx.rotate((2.5 * Math.PI) / 180);
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;

      drawRoundedRect(ctx, -insetW / 2 - 12, -insetH / 2 - 12, insetW + 24, insetH + 40, 18);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.shadowColor = "transparent";

      drawRoundedRect(ctx, -insetW / 2, -insetH / 2, insetW, insetH, 12);
      ctx.clip();
      drawCoverImage(ctx, subImg, -insetW / 2, -insetH / 2, insetW, insetH);
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 34);
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.bg;
    ctx.stroke();
    ctx.restore();

    // Top Notched Pill
    const serialText = `COFFESTALKS · ${serialCode} · ${
      place.status === "wishlist" ? "WISHLIST" : "VISITED"
    }`;
    const topPillW = 470;
    const topPillH = 58;
    const topPillX = cardX + (cardW - topPillW) / 2;
    const topPillY = photoY - topPillH / 2;

    ctx.save();
    drawRoundedRect(ctx, topPillX, topPillY, topPillW, topPillH, 29);
    ctx.fillStyle = palette.pillBg;
    ctx.fill();
    ctx.fillStyle = palette.pillText;
    ctx.font = "600 22px IBM Plex Mono, ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(serialText, topPillX + topPillW / 2, topPillY + topPillH / 2 + 1);
    ctx.restore();

    // Bottom Notched Pill
    const scoreLabel =
      place.averageRating !== null
        ? `★ ${place.averageRating.toFixed(1)} / 5.0`
        : "★ NEXT STOP";
    const botPillW = 280;
    const botPillH = 58;
    const botPillX = cardX + (cardW - botPillW) / 2;
    const botPillY = photoY + photoH - botPillH / 2;

    ctx.save();
    drawRoundedRect(ctx, botPillX, botPillY, botPillW, botPillH, 29);
    ctx.fillStyle = palette.accent;
    ctx.fill();
    ctx.fillStyle = "#FAF7F0";
    ctx.font = "700 26px IBM Plex Mono, ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(scoreLabel, botPillX + botPillW / 2, botPillY + botPillH / 2 + 1);
    ctx.restore();

    let cursorY = photoY + photoH + 86;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = palette.ink;
    ctx.font = "700 54px Fraunces, Georgia, serif";
    const displayName = place.name.length > 26 ? `${place.name.slice(0, 25)}…` : place.name;
    ctx.fillText(displayName, photoX, cursorY);

    cursorY += 46;
    ctx.fillStyle = palette.muted;
    ctx.font = "500 26px Plus Jakarta Sans, sans-serif";
    ctx.fillText(
      `${place.area}  ·  ${place.latitude.toFixed(3)}, ${place.longitude.toFixed(3)}`,
      photoX,
      cursorY
    );

    if (latest?.menuOrdered) {
      cursorY += 56;
      ctx.fillStyle = palette.ink;
      ctx.font = "italic 34px Instrument Serif, Georgia, serif";
      ctx.fillText(`“${latest.menuOrdered}”`, photoX, cursorY);
    }

    const statsY = cursorY + 42;
    const statsH = 128;
    ctx.save();
    drawRoundedRect(ctx, photoX, statsY, photoW, statsH, 24);
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(photoX + photoW / 2, statsY + 24);
    ctx.lineTo(photoX + photoW / 2, statsY + statsH - 24);
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    const coffeeScore =
      place.averageCoffeeRating !== null
        ? `${place.averageCoffeeRating.toFixed(1)} / 5`
        : "—";
    const placeScore =
      place.averagePlaceRating !== null
        ? `${place.averagePlaceRating.toFixed(1)} / 5`
        : "—";

    ctx.textAlign = "center";
    ctx.fillStyle = palette.muted;
    ctx.font = "600 20px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText("COFFEE RATING", photoX + photoW * 0.25, statsY + 46);
    ctx.fillText("PLACE & VIBE", photoX + photoW * 0.75, statsY + 46);

    ctx.fillStyle = palette.ink;
    ctx.font = "700 40px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(coffeeScore, photoX + photoW * 0.25, statsY + 98);
    ctx.fillText(placeScore, photoX + photoW * 0.75, statsY + 98);
    ctx.restore();

    const footerY = cardY + cardH - 64;
    ctx.save();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(photoX, footerY - 38);
    ctx.lineTo(photoX + photoW, footerY - 38);
    ctx.stroke();
    ctx.setLineDash([]);

    drawRoundedRect(ctx, photoX, footerY - 20, 40, 40, 10);
    ctx.fillStyle = palette.pillBg;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(photoX + 20, footerY, 9, 0, Math.PI * 2);
    ctx.fillStyle = palette.pillText;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = palette.ink;
    ctx.font = "700 28px Fraunces, Georgia, serif";
    ctx.fillText("CoffeStalks", photoX + 54, footerY + 9);

    ctx.textAlign = "right";
    ctx.fillStyle = palette.muted;
    ctx.font = "500 22px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(dateLabel, photoX + photoW, footerY + 8);
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Gagal membuat file PNG Collector Card."));
    }, "image/png");
  });

  const slug = place.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  const filename = `coffestalks-${slug || "card"}-${template}-${aspect.replace(":", "x")}.png`;

  return { blob, dataUrl, filename };
}
