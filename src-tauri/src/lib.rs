use tauri_plugin_sql::{Migration, MigrationKind};

fn sqlite_migrations() -> Vec<Migration> {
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
        .run(tauri::generate_context!())
        .expect("error while running CoffeStalks");
}
