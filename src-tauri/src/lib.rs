mod commands;

use tauri_plugin_sql::{Migration, MigrationKind};

pub fn sqlite_migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create_places_and_visits_tables",
            sql: r#"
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
                  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
                  notes TEXT,
                  tags_json TEXT NOT NULL DEFAULT '[]',
                  coffee_photo_path TEXT,
                  interior_photo_path TEXT,
                  created_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_visits_place_id ON visits(place_id);
                CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "add_dual_ratings_to_visits",
            sql: r#"
                ALTER TABLE visits ADD COLUMN coffee_rating INTEGER CHECK (coffee_rating BETWEEN 1 AND 5);
                ALTER TABLE visits ADD COLUMN place_rating INTEGER CHECK (place_rating BETWEEN 1 AND 5);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add_brew_method_flavor_notes_and_price",
            sql: r#"
                ALTER TABLE visits ADD COLUMN brew_method TEXT;
                ALTER TABLE visits ADD COLUMN flavor_notes_json TEXT NOT NULL DEFAULT '[]';
                ALTER TABLE visits ADD COLUMN price_idr INTEGER CHECK (price_idr >= 0);
            "#,
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "add_book_album_settings_chapters_and_verdict_fields",
            sql: r#"
                ALTER TABLE places ADD COLUMN chapter TEXT;
                ALTER TABLE visits ADD COLUMN best_for_json TEXT NOT NULL DEFAULT '[]';
                ALTER TABLE visits ADD COLUMN return_verdict TEXT CHECK (return_verdict IN ('must-return', 'occasional', 'once-enough'));
                ALTER TABLE visits ADD COLUMN next_order_note TEXT;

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
            "#,
            kind: MigrationKind::Up,
        },
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:kopi_passport.db", sqlite_migrations())
                .build(),
        )
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_geolocation::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::get_album_storage_stats,
            commands::save_png_artifact,
            commands::write_album_backup,
            commands::validate_album_backup,
            commands::open_maps_location,
        ])
        .run(tauri::generate_context!())
        .expect("error while running CoffeStalks");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sqlite_migrations_are_strictly_ordered() {
        let migrations = sqlite_migrations();
        assert_eq!(migrations.len(), 4);
        for (idx, m) in migrations.iter().enumerate() {
            assert_eq!(m.version, (idx + 1) as i64);
            assert!(!m.sql.trim().is_empty());
        }
    }
}
