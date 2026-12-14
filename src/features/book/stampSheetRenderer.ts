import type { BookSettings, PlaceWithVisits } from "../../db/types";

function formatShortStampDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "2026";
  return d
    .toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    })
    .toUpperCase();
}

export async function renderStampSheetPng(
  settings: BookSettings,
  places: PlaceWithVisits[]
): Promise<{ blob: Blob; dataUrl: string; filename: string }> {
  const visited = places.filter((p) => p.status === "visited");
  const width = 1080;
  const height = 1350;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia.");

  // Warm cream passport sheet
  ctx.fillStyle = "#FAF7F0";
  ctx.fillRect(0, 0, width, height);

  // Outer editorial frame
  ctx.strokeStyle = "#DDD0BC";
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Header
  ctx.fillStyle = "#6B5A4E";
  ctx.font = "600 22px IBM Plex Mono, ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText("COFFESTALKS · LEMBAR STEMPEL PASPOR", 86, 114);

  ctx.textAlign = "right";
  ctx.fillText(`${visited.length} STEMPEL`, width - 86, 114);

  ctx.textAlign = "left";
  ctx.fillStyle = "#1E1612";
  ctx.font = "700 56px Fraunces, Georgia, serif";
  ctx.fillText(settings.volumeTitle.slice(0, 34), 86, 188);

  ctx.fillStyle = "#6B5A4E";
  ctx.font = "italic 34px Instrument Serif, Georgia, serif";
  ctx.fillText(`Milik ${settings.ownerName}`, 86, 236);

  ctx.strokeStyle = "#DDD0BC";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, 268);
  ctx.lineTo(width - 86, 268);
  ctx.stroke();

  // Stamp collage grid (3 columns x up to 4 rows)
  const cols = 3;
  const startX = 110;
  const startY = 330;
  const cellW = (width - 220) / cols;
  const cellH = 220;

  const palette = ["#B84A39", "#1E3F32", "#8A5A1A"];

  visited.slice(0, 12).forEach((place, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = startX + col * cellW + cellW / 2;
    const cy = startY + row * cellH + 88;
    const angle = ((idx % 5) - 2) * 0.06;
    const color = palette[idx % palette.length] ?? "#B84A39";
    const dateStr = formatShortStampDate(place.latestVisit?.visitedAt ?? place.createdAt);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    if (place.stampStyle === "double-rect") {
      ctx.lineWidth = 4;
      ctx.strokeRect(-110, -68, 220, 136);
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(-98, -56, 196, 112);
      ctx.setLineDash([]);
    } else if (place.stampStyle === "roastery-oval") {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 116, 72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 98, 56, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.font = "700 20px Fraunces, Georgia, serif";
    const shortName =
      place.name.length > 16 ? `${place.name.slice(0, 15)}…` : place.name;
    ctx.fillText(shortName, 0, -6);

    ctx.font = "600 16px IBM Plex Mono, ui-monospace, monospace";
    ctx.fillText(dateStr, 0, 22);

    ctx.font = "500 14px Plus Jakarta Sans, sans-serif";
    const city = place.chapter || place.area.split(",").pop()?.trim() || "";
    ctx.fillText(city.slice(0, 18).toUpperCase(), 0, 44);
    ctx.restore();
  });

  // Footer
  ctx.strokeStyle = "#DDD0BC";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, height - 120);
  ctx.lineTo(width - 86, height - 120);
  ctx.stroke();

  ctx.fillStyle = "#1E1612";
  ctx.font = "700 28px Fraunces, Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("CoffeStalks Field Album", 86, height - 74);

  ctx.fillStyle = "#6B5A4E";
  ctx.font = "500 20px IBM Plex Mono, ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText("OFFLINE COLLECTOR SHEET", width - 86, height - 74);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Gagal membuat PNG Lembar Stempel."));
    }, "image/png");
  });

  return {
    blob,
    dataUrl,
    filename: "coffestalks-stamp-sheet.png",
  };
}
