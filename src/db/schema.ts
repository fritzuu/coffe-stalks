export const DB_URL = "sqlite:kopi_passport.db";

export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  chapter TEXT,
  latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  status TEXT NOT NULL CHECK (status IN ('visited', 'wishlist')),
  stamp_style TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  visited_at TEXT NOT NULL,
  menu_ordered TEXT,
  brew_method TEXT,
  flavor_notes_json TEXT NOT NULL DEFAULT '[]',
  price_idr INTEGER CHECK (price_idr >= 0),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  coffee_rating INTEGER CHECK (coffee_rating BETWEEN 1 AND 5),
  place_rating INTEGER CHECK (place_rating BETWEEN 1 AND 5),
  notes TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  best_for_json TEXT NOT NULL DEFAULT '[]',
  return_verdict TEXT CHECK (return_verdict IN ('must-return', 'occasional', 'once-enough')),
  next_order_note TEXT,
  coffee_photo_path TEXT,
  interior_photo_path TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS book_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  owner_name TEXT NOT NULL DEFAULT 'Penjelajah Kopi',
  volume_title TEXT NOT NULL DEFAULT 'Vol. 01 — Jejak Kopi 2026',
  cover_theme TEXT NOT NULL DEFAULT 'forest-cloth',
  emblem TEXT NOT NULL DEFAULT 'coffee-seal',
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO book_settings (id, owner_name, volume_title, cover_theme, emblem, updated_at)
VALUES (1, 'Penjelajah Kopi', 'Vol. 01 — Jejak Kopi 2026', 'forest-cloth', 'coffee-seal', '2026-12-14T00:00:00.000Z');

CREATE INDEX IF NOT EXISTS idx_visits_place_id ON visits(place_id);
CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
`;
