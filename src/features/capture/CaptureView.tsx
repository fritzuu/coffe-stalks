import { MapPin, Stamp } from "lucide-react";
import { useState } from "react";
import { DEFAULT_MAP_CENTER, formatCoordinates } from "../map/mapUtils";
import { LocationPicker, type PickedLocation } from "./LocationPicker";

export function CaptureView() {
  const [placeName, setPlaceName] = useState("");
  const [location, setLocation] = useState<PickedLocation>({
    latitude: DEFAULT_MAP_CENTER.latitude,
    longitude: DEFAULT_MAP_CENTER.longitude,
    area: "Pasar Kliwon, Surakarta",
  });

  const handleLocationChange = (next: PickedLocation) => {
    setLocation(next);
    if (next.suggestedName && placeName.trim().length === 0) {
      setPlaceName(next.suggestedName);
    }
  };

  return (
    <section className="px-4 pt-5 pb-28">
      <header className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <p className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
          CAP PASSPORT BARU
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold text-[var(--ink-primary)]">
          Tandai Lokasi Kopi
        </h1>
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
          Gunakan GPS saat sedang di tempat, atau geser peta untuk menentukan titik
          secara manual.
        </p>
      </header>

      <div className="mt-4 space-y-4">
        <label className="block">
          <span className="text-xs font-semibold text-[var(--ink-primary)]">
            Nama Coffee Shop
          </span>
          <input
            type="text"
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            placeholder="Contoh: Kopi Nalar Slow Bar"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:border-[var(--accent-visited)] focus:outline-none"
          />
        </label>

        <LocationPicker value={location} onChange={handleLocationChange} />

        {/* Coordinates summary pill */}
        <div className="flex items-center justify-between rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
            <MapPin className="h-3.5 w-3.5 text-[var(--accent-visited)]" />
            Titik terpilih
          </span>
          <span className="font-mono-meta text-[11px] text-[var(--ink-primary)]">
            {formatCoordinates(location.latitude, location.longitude)}
          </span>
        </div>

        {/* Phase 4 readiness notice */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
          <Stamp className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-visited)]" />
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            Slot upload <strong>Foto Kopi &amp; Interior</strong>, rating, tag
            cepat, serta tombol <strong>Stempel Sekarang</strong> ke SQLite akan
            dihubungkan pada Fase 4 (T4.1).
          </p>
        </div>
      </div>
    </section>
  );
}
