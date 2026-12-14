import { describe, expect, it } from "vitest";
import { formatNominatimArea, mapPhotonFeatures } from "./geocoding";

describe("Geocoding helpers (Nominatim & Photon)", () => {
  it("formats Nominatim Indonesian address cleanly", () => {
    const area = formatNominatimArea({
      address: {
        suburb: "Pasar Kliwon",
        city: "Surakarta",
        state: "Jawa Tengah",
      },
    });
    expect(area).toBe("Pasar Kliwon, Surakarta");
  });

  it("falls back to display_name when structured address is absent", () => {
    const area = formatNominatimArea({
      display_name: "Laweyan, Surakarta, Jawa Tengah, Indonesia",
    });
    expect(area).toBe("Laweyan, Surakarta");
  });

  it("maps Photon GeoJSON features to typed PlaceSearchResult list", () => {
    const results = mapPhotonFeatures({
      features: [
        {
          geometry: { coordinates: [110.8243, -7.5755] },
          properties: {
            osm_id: 101,
            name: "Kopi Nalar",
            district: "Pasar Kliwon",
            city: "Surakarta",
          },
        },
        {
          // Invalid feature without coordinates should be skipped
          geometry: {},
          properties: { name: "Invalid" },
        },
      ],
    });

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      name: "Kopi Nalar",
      area: "Pasar Kliwon, Surakarta",
      latitude: -7.5755,
      longitude: 110.8243,
    });
  });
});
