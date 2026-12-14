import type { PlaceWithVisits } from "../../db/types";
import { resolvePhotoSrc } from "../../lib/photo";

export type CardAspect = "9:16" | "4:5";
export type CardTheme = "cream" | "forest" | "kraft";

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
    surface: "#F1E9DC",
    ink: "#231A15",
    muted: "#6E5D52",
    pillBg: "#1E3F32",
    pillText: "#FAF7F0",
    accent: "#B84A39",
    border: "#DED2C0",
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
    ink: "#231A15",
    muted: "#5E4C40",
    pillBg: "#231A15",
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
}): Promise<{ blob: Blob; dataUrl: string; filename: string }> {
  const { place, serialNumber, aspect, theme } = options;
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

  // 1. Canvas Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative contour lines
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.moveTo(0, height * 0.12);
  ctx.bezierCurveTo(width * 0.3, height * 0.08, width * 0.65, height * 0.16, width, height * 0.1);
  ctx.stroke();
  ctx.restore();

  const pad = 76;
  const cardX = pad;
  const cardY = aspect === "9:16" ? 140 : 68;
  const cardW = width - pad * 2;
  const cardH = height - cardY * 2;

  // 2. Outer Card Container
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.border;
  ctx.stroke();
  ctx.restore();

  // 3. Photo Frame
  const photoPad = 42;
  const photoX = cardX + photoPad;
  const photoY = cardY + 72;
  const photoW = cardW - photoPad * 2;
  const photoH = aspect === "9:16" ? 840 : 540;

  const latest = place.latestVisit;
  const coffeeSrc = await resolvePhotoSrc(latest?.coffeePhotoPath);
  const interiorSrc = await resolvePhotoSrc(latest?.interiorPhotoPath);
  const coffeeImg = coffeeSrc ? await loadImage(coffeeSrc) : null;
  const interiorImg = interiorSrc ? await loadImage(interiorSrc) : null;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 34);
  ctx.clip();

  if (coffeeImg) {
    drawCoverImage(ctx, coffeeImg, photoX, photoY, photoW, photoH);
  } else {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.fillStyle = palette.muted;
    ctx.font = "600 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("CoffeStalks Memory", photoX + photoW / 2, photoY + photoH / 2);
  }

  // Interior tilted polaroid inset if available
  if (interiorImg) {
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
    drawCoverImage(ctx, interiorImg, -insetW / 2, -insetH / 2, insetW, insetH);
    ctx.restore();
  }
  ctx.restore();

  // Photo border
  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 34);
  ctx.lineWidth = 4;
  ctx.strokeStyle = palette.bg;
  ctx.stroke();
  ctx.restore();

  // 4. Top Notched Pill (Serial & Status)
  const serialText = `COFFESTALKS · #${String(serialNumber).padStart(3, "0")} · ${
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
  ctx.font = "600 22px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(serialText, topPillX + topPillW / 2, topPillY + topPillH / 2 + 1);
  ctx.restore();

  // 5. Bottom Notched Pill (Overall Rating)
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
  ctx.font = "700 26px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(scoreLabel, botPillX + botPillW / 2, botPillY + botPillH / 2 + 1);
  ctx.restore();

  // 6. Editorial Content Block
  let cursorY = photoY + photoH + 86;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = palette.ink;
  ctx.font = "700 54px Georgia, serif";
  const displayName = place.name.length > 26 ? `${place.name.slice(0, 25)}…` : place.name;
  ctx.fillText(displayName, photoX, cursorY);

  cursorY += 46;
  ctx.fillStyle = palette.muted;
  ctx.font = "500 26px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    `${place.area}  ·  ${place.latitude.toFixed(3)}, ${place.longitude.toFixed(3)}`,
    photoX,
    cursorY
  );

  if (latest?.menuOrdered) {
    cursorY += 56;
    ctx.fillStyle = palette.ink;
    ctx.font = "italic 30px Georgia, serif";
    ctx.fillText(`“${latest.menuOrdered}”`, photoX, cursorY);
  }

  // 7. Dual Rating 2-Column Stats Box
  const statsY = cursorY + 42;
  const statsH = 128;
  ctx.save();
  drawRoundedRect(ctx, photoX, statsY, photoW, statsH, 24);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Vertical divider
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
  ctx.font = "600 20px ui-monospace, Menlo, monospace";
  ctx.fillText("COFFEE RATING", photoX + photoW * 0.25, statsY + 46);
  ctx.fillText("PLACE & VIBE", photoX + photoW * 0.75, statsY + 46);

  ctx.fillStyle = palette.ink;
  ctx.font = "700 40px ui-monospace, Menlo, monospace";
  ctx.fillText(coffeeScore, photoX + photoW * 0.25, statsY + 98);
  ctx.fillText(placeScore, photoX + photoW * 0.75, statsY + 98);
  ctx.restore();

  // 8. Brand Signature Bar at Bottom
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

  // Mini CoffeStalks mark
  drawRoundedRect(ctx, photoX, footerY - 20, 40, 40, 10);
  ctx.fillStyle = palette.pillBg;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(photoX + 20, footerY, 9, 0, Math.PI * 2);
  ctx.fillStyle = palette.pillText;
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = palette.ink;
  ctx.font = "700 28px Georgia, serif";
  ctx.fillText("CoffeStalks", photoX + 54, footerY + 9);

  ctx.textAlign = "right";
  ctx.fillStyle = palette.muted;
  ctx.font = "500 22px ui-monospace, Menlo, monospace";
  ctx.fillText(
    formatCardDate(latest?.visitedAt ?? place.createdAt),
    photoX + photoW,
    footerY + 8
  );
  ctx.restore();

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
  const filename = `coffestalks-${slug || "card"}-${aspect.replace(":", "x")}.png`;

  return { blob, dataUrl, filename };
}
