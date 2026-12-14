import type { PassportStats, PlaceWithVisits } from "../../db/types";

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COFFEE_ART_1 = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#E6D8C3"/>
  <rect x="0" y="195" width="400" height="105" fill="#C9B296"/>
  <ellipse cx="200" cy="215" rx="92" ry="22" fill="#B59B7C"/>
  <circle cx="200" cy="150" r="72" fill="#FAF6EE" stroke="#241A15" stroke-width="3"/>
  <circle cx="200" cy="150" r="56" fill="#6F4329"/>
  <path d="M175 150 C185 128, 215 128, 225 150 C212 162, 188 162, 175 150 Z" fill="#EDE4D3"/>
  <path d="M200 120 C196 142, 204 158, 200 176" stroke="#8A5738" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M268 134 C290 134, 290 168, 268 168" stroke="#FAF6EE" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M268 134 C290 134, 290 168, 268 168" stroke="#241A15" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>
`);

const INTERIOR_ART_1 = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#DFD2BE"/>
  <rect x="28" y="34" width="150" height="130" rx="6" fill="#F6F1E7" stroke="#6B584C" stroke-width="3"/>
  <line x1="103" y1="34" x2="103" y2="164" stroke="#6B584C" stroke-width="2"/>
  <line x1="28" y1="99" x2="178" y2="99" stroke="#6B584C" stroke-width="2"/>
  <rect x="215" y="45" width="155" height="90" rx="4" fill="#C9B296" stroke="#241A15" stroke-width="2"/>
  <line x1="230" y1="88" x2="355" y2="88" stroke="#241A15" stroke-width="3"/>
  <rect x="242" y="64" width="18" height="24" rx="2" fill="#B84A39"/>
  <rect x="268" y="60" width="18" height="28" rx="2" fill="#4F6D4F"/>
  <rect x="294" y="66" width="20" height="22" rx="2" fill="#C88A3B"/>
  <rect x="0" y="210" width="400" height="90" fill="#8C6B50"/>
  <rect x="52" y="182" width="296" height="34" rx="4" fill="#5A3E2B"/>
</svg>
`);

const COFFEE_ART_2 = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#ECE3D2"/>
  <rect x="0" y="210" width="400" height="90" fill="#D4C2A8"/>
  <path d="M148 92 L252 92 L236 226 L164 226 Z" fill="#FAF6EE" stroke="#241A15" stroke-width="3"/>
  <path d="M156 126 L244 126 L234 218 L166 218 Z" fill="#3B2316"/>
  <rect x="172" y="136" width="24" height="24" rx="4" fill="#EFE8DC" opacity="0.7" transform="rotate(-10 184 148)"/>
  <rect x="204" y="148" width="22" height="22" rx="4" fill="#EFE8DC" opacity="0.65" transform="rotate(12 215 159)"/>
  <line x1="215" y1="54" x2="195" y2="195" stroke="#B84A39" stroke-width="6" stroke-linecap="round"/>
</svg>
`);

const INTERIOR_ART_2 = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#E2D8C7"/>
  <circle cx="115" cy="70" r="24" fill="#C88A3B" opacity="0.85"/>
  <line x1="115" y1="0" x2="115" y2="46" stroke="#241A15" stroke-width="3"/>
  <circle cx="285" cy="70" r="24" fill="#C88A3B" opacity="0.85"/>
  <line x1="285" y1="0" x2="285" y2="46" stroke="#241A15" stroke-width="3"/>
  <rect x="44" y="160" width="312" height="110" rx="8" fill="#4F6D4F" opacity="0.22" stroke="#4F6D4F" stroke-width="2"/>
  <rect x="70" y="198" width="260" height="20" rx="4" fill="#6B584C"/>
</svg>
`);

export const SNAPSHOT_PLACES: PlaceWithVisits[] = [
  {
    id: "plc_demo_1",
    name: "Kopi Nalar Slow Bar",
    area: "Pasar Kliwon, Surakarta",
    latitude: -7.5755,
    longitude: 110.8243,
    status: "visited",
    stampStyle: "classic-round",
    createdAt: "2026-12-02T09:15:00.000Z",
    updatedAt: "2026-12-12T10:30:00.000Z",
    visitCount: 2,
    averageRating: 5,
    latestVisit: {
      id: "vst_demo_1b",
      placeId: "plc_demo_1",
      visitedAt: "2026-12-12T10:30:00.000Z",
      menuOrdered: "V60 Flores Bajawa Honey",
      rating: 5,
      notes:
        "Aroma floral lembut, aftertaste manis gula aren. Duduk di dekat jendela kayu pagi hari tenang banget.",
      tags: ["Slow Bar", "Manual Brew", "Cozy"],
      coffeePhotoPath: COFFEE_ART_1,
      interiorPhotoPath: INTERIOR_ART_1,
      createdAt: "2026-12-12T10:35:00.000Z",
    },
    visits: [
      {
        id: "vst_demo_1b",
        placeId: "plc_demo_1",
        visitedAt: "2026-12-12T10:30:00.000Z",
        menuOrdered: "V60 Flores Bajawa Honey",
        rating: 5,
        notes:
          "Aroma floral lembut, aftertaste manis gula aren. Duduk di dekat jendela kayu pagi hari tenang banget.",
        tags: ["Slow Bar", "Manual Brew", "Cozy"],
        coffeePhotoPath: COFFEE_ART_1,
        interiorPhotoPath: INTERIOR_ART_1,
        createdAt: "2026-12-12T10:35:00.000Z",
      },
      {
        id: "vst_demo_1a",
        placeId: "plc_demo_1",
        visitedAt: "2026-12-02T09:15:00.000Z",
        menuOrdered: "Flat White Oat",
        rating: 5,
        notes: "Body tebal dan microfoam halus. Cocok buat baca buku.",
        tags: ["Cozy"],
        coffeePhotoPath: COFFEE_ART_1,
        interiorPhotoPath: null,
        createdAt: "2026-12-02T09:20:00.000Z",
      },
    ],
  },
  {
    id: "plc_demo_2",
    name: "Ruang Seduh Roastery",
    area: "Laweyan, Surakarta",
    latitude: -7.5689,
    longitude: 110.7958,
    status: "visited",
    stampStyle: "double-rect",
    createdAt: "2026-12-06T14:00:00.000Z",
    updatedAt: "2026-12-06T14:20:00.000Z",
    visitCount: 1,
    averageRating: 4,
    latestVisit: {
      id: "vst_demo_2a",
      placeId: "plc_demo_2",
      visitedAt: "2026-12-06T14:00:00.000Z",
      menuOrdered: "Japanese Iced Gayo Wine",
      rating: 4,
      notes: "Segar banget buat siang terik, colokan banyak dan Wi-Fi stabil.",
      tags: ["Roastery", "WFH-Friendly"],
      coffeePhotoPath: COFFEE_ART_2,
      interiorPhotoPath: INTERIOR_ART_2,
      createdAt: "2026-12-06T14:20:00.000Z",
    },
    visits: [
      {
        id: "vst_demo_2a",
        placeId: "plc_demo_2",
        visitedAt: "2026-12-06T14:00:00.000Z",
        menuOrdered: "Japanese Iced Gayo Wine",
        rating: 4,
        notes: "Segar banget buat siang terik, colokan banyak dan Wi-Fi stabil.",
        tags: ["Roastery", "WFH-Friendly"],
        coffeePhotoPath: COFFEE_ART_2,
        interiorPhotoPath: INTERIOR_ART_2,
        createdAt: "2026-12-06T14:20:00.000Z",
      },
    ],
  },
  {
    id: "plc_demo_3",
    name: "Kedai Halaman Belakang",
    area: "Kotabaru, Yogyakarta",
    latitude: -7.7864,
    longitude: 110.3753,
    status: "visited",
    stampStyle: "roastery-oval",
    createdAt: "2026-11-28T16:40:00.000Z",
    updatedAt: "2026-11-28T17:00:00.000Z",
    visitCount: 1,
    averageRating: 5,
    latestVisit: {
      id: "vst_demo_3a",
      placeId: "plc_demo_3",
      visitedAt: "2026-11-28T16:40:00.000Z",
      menuOrdered: "Magic & Butter Croissant",
      rating: 5,
      notes: "Taman rindang sore hari, musik vinyl pelan. Salah satu spot favorit.",
      tags: ["Outdoor", "Cozy"],
      coffeePhotoPath: COFFEE_ART_1,
      interiorPhotoPath: INTERIOR_ART_2,
      createdAt: "2026-11-28T17:00:00.000Z",
    },
    visits: [
      {
        id: "vst_demo_3a",
        placeId: "plc_demo_3",
        visitedAt: "2026-11-28T16:40:00.000Z",
        menuOrdered: "Magic & Butter Croissant",
        rating: 5,
        notes: "Taman rindang sore hari, musik vinyl pelan. Salah satu spot favorit.",
        tags: ["Outdoor", "Cozy"],
        coffeePhotoPath: COFFEE_ART_1,
        interiorPhotoPath: INTERIOR_ART_2,
        createdAt: "2026-11-28T17:00:00.000Z",
      },
    ],
  },
  {
    id: "plc_demo_4",
    name: "Kopi Pagi Gang Kecil",
    area: "Braga, Bandung",
    latitude: -6.9175,
    longitude: 107.6094,
    status: "wishlist",
    stampStyle: "classic-round",
    createdAt: "2026-12-13T08:00:00.000Z",
    updatedAt: "2026-12-13T08:00:00.000Z",
    visitCount: 0,
    averageRating: null,
    latestVisit: null,
    visits: [],
  },
];

export function computeStats(places: PlaceWithVisits[]): PassportStats {
  const visited = places.filter((p) => p.status === "visited");
  const wishlist = places.filter((p) => p.status === "wishlist");
  const uniqueAreas = new Set(visited.map((p) => p.area.trim().toLowerCase())).size;
  const totalStamps = visited.reduce((sum, p) => sum + Math.max(1, p.visitCount), 0);

  return {
    totalPlaces: places.length,
    visitedPlaces: visited.length,
    wishlistPlaces: wishlist.length,
    uniqueAreas,
    totalStamps,
  };
}
