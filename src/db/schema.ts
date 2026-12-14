export const DB_URL = "sqlite:kopi_passport.db";

export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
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
  coffee_photo_path TEXT,
  interior_photo_path TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_visits_place_id ON visits(place_id);
CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
`;
