use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

const PNG_MAGIC: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
const MAX_PNG_BYTES: usize = 16 * 1024 * 1024;
const MAX_BACKUP_BYTES: usize = 25 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AlbumStorageStats {
    pub photo_count: u64,
    pub export_count: u64,
    pub backup_count: u64,
    pub total_bytes: u64,
    pub app_data_dir: String,
    pub platform: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedArtifactResult {
    pub file_path: String,
    pub file_name: String,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupBookSettings {
    pub owner_name: String,
    pub volume_title: String,
    pub cover_theme: String,
    pub emblem: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupVisitRecord {
    pub id: String,
    pub place_id: String,
    pub visited_at: String,
    pub menu_ordered: Option<String>,
    pub brew_method: Option<String>,
    #[serde(default)]
    pub flavor_notes: Vec<String>,
    pub price_idr: Option<i64>,
    pub rating: Option<i64>,
    pub coffee_rating: Option<i64>,
    pub place_rating: Option<i64>,
    pub notes: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub best_for: Vec<String>,
    pub return_verdict: Option<String>,
    pub next_order_note: Option<String>,
    pub coffee_photo_path: Option<String>,
    pub interior_photo_path: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupPlaceRecord {
    pub id: String,
    pub name: String,
    pub area: String,
    pub chapter: Option<String>,
    pub latitude: f64,
    pub longitude: f64,
    pub status: String,
    pub stamp_style: String,
    pub created_at: String,
    pub updated_at: String,
    #[serde(default)]
    pub visits: Vec<BackupVisitRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AlbumBackupPayload {
    pub schema_version: u32,
    pub exported_at: String,
    pub book_settings: BackupBookSettings,
    pub places: Vec<BackupPlaceRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupValidationSummary {
    pub valid: bool,
    pub schema_version: u32,
    pub place_count: usize,
    pub visit_count: usize,
    pub owner_name: String,
}

pub fn sanitize_filename(raw: &str, expected_ext: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Nama file tidak boleh kosong.".to_string());
    }
    if trimmed.contains("..") || trimmed.contains('/') || trimmed.contains('\\') {
        return Err("Nama file tidak boleh mengandung karakter path traversal.".to_string());
    }

    let cleaned: String = trimmed
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' {
                c
            } else {
                '-'
            }
        })
        .collect();

    let safe = cleaned.trim_matches('.').trim_matches('-').to_string();
    if safe.is_empty() || safe.contains("..") {
        return Err("Nama file tidak valid.".to_string());
    }

    let suffix = format!(".{}", expected_ext.trim_start_matches('.'));
    if safe.to_lowercase().ends_with(&suffix.to_lowercase()) {
        Ok(safe)
    } else {
        Ok(format!("{safe}{suffix}"))
    }
}

pub fn validate_png_bytes(bytes: &[u8]) -> Result<(), String> {
    if bytes.len() < PNG_MAGIC.len() {
        return Err("Data PNG terlalu kecil atau rusak.".to_string());
    }
    if bytes.len() > MAX_PNG_BYTES {
        return Err("Ukuran PNG melebihi batas 16MB.".to_string());
    }
    if bytes[..8] != PNG_MAGIC {
        return Err("Header file bukan PNG yang valid.".to_string());
    }
    Ok(())
}

pub fn validate_backup_json(raw_json: &str) -> Result<AlbumBackupPayload, String> {
    if raw_json.len() > MAX_BACKUP_BYTES {
        return Err("Ukuran file backup melebihi 25MB.".to_string());
    }

    let payload: AlbumBackupPayload = serde_json::from_str(raw_json)
        .map_err(|e| format!("Format JSON backup CoffeStalks tidak valid: {e}"))?;

    if payload.schema_version == 0 || payload.schema_version > 10 {
        return Err("Versi skema backup tidak dikenali.".to_string());
    }

    for place in &payload.places {
        if place.name.trim().is_empty() || place.area.trim().is_empty() {
            return Err(format!("Data tempat '{}' tidak lengkap.", place.id));
        }
        if !place.latitude.is_finite()
            || !(-90.0..=90.0).contains(&place.latitude)
            || !place.longitude.is_finite()
            || !(-180.0..=180.0).contains(&place.longitude)
        {
            return Err(format!("Koordinat tempat '{}' di luar batas valid.", place.name));
        }
        if place.status != "visited" && place.status != "wishlist" {
            return Err(format!("Status tempat '{}' tidak valid.", place.name));
        }
        for visit in &place.visits {
            for r in [visit.rating, visit.coffee_rating, visit.place_rating]
                .into_iter()
                .flatten()
            {
                if !(1..=5).contains(&r) {
                    return Err(format!("Rating pada '{}' harus 1..5.", place.name));
                }
            }
            if let Some(price) = visit.price_idr {
                if !(0..=10_000_000).contains(&price) {
                    return Err(format!("Harga pada '{}' tidak valid.", place.name));
                }
            }
        }
    }

    Ok(payload)
}

pub fn build_google_maps_uri(
    latitude: f64,
    longitude: f64,
    label: Option<&str>,
    is_android: bool,
) -> Result<String, String> {
    if !latitude.is_finite() || !(-90.0..=90.0).contains(&latitude) {
        return Err("Latitude tidak valid.".to_string());
    }
    if !longitude.is_finite() || !(-180.0..=180.0).contains(&longitude) {
        return Err("Longitude tidak valid.".to_string());
    }

    let encoded_label = label
        .map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .map(percent_encode_query);

    if is_android {
        if let Some(lbl) = encoded_label {
            Ok(format!(
                "geo:{latitude:.6},{longitude:.6}?q={latitude:.6},{longitude:.6}({lbl})"
            ))
        } else {
            Ok(format!(
                "geo:{latitude:.6},{longitude:.6}?q={latitude:.6},{longitude:.6}"
            ))
        }
    } else {
        let scheme = "https";
        let host = "www.google.com";
        Ok(format!(
            "{scheme}://{host}/maps/search/?api=1&query={latitude:.6},{longitude:.6}"
        ))
    }
}

fn percent_encode_query(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' => {
                out.push(b as char);
            }
            b' ' => out.push_str("%20"),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

fn scan_dir_stats(dir: &Path) -> (u64, u64) {
    let mut count = 0u64;
    let mut bytes = 0u64;
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                if let Ok(meta) = entry.metadata() {
                    count += 1;
                    bytes += meta.len();
                }
            } else if path.is_dir() {
                let (c, b) = scan_dir_stats(&path);
                count += c;
                bytes += b;
            }
        }
    }
    (count, bytes)
}

fn ensure_subdir(app: &AppHandle, sub: &str) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal membaca direktori aplikasi: {e}"))?;
    let target = base.join(sub);
    fs::create_dir_all(&target)
        .map_err(|e| format!("Gagal membuat folder '{sub}': {e}"))?;
    Ok(target)
}

#[tauri::command]
pub fn get_album_storage_stats(app: AppHandle) -> Result<AlbumStorageStats, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal membaca direktori aplikasi: {e}"))?;

    let (photo_count, photo_bytes) = scan_dir_stats(&base.join("photos"));
    let (export_count, export_bytes) = scan_dir_stats(&base.join("exports"));
    let (backup_count, backup_bytes) = scan_dir_stats(&base.join("backups"));

    let platform = if cfg!(target_os = "android") {
        "android"
    } else if cfg!(target_os = "ios") {
        "ios"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "desktop"
    }
    .to_string();

    Ok(AlbumStorageStats {
        photo_count,
        export_count,
        backup_count,
        total_bytes: photo_bytes + export_bytes + backup_bytes,
        app_data_dir: base.to_string_lossy().into_owned(),
        platform,
    })
}

#[tauri::command]
pub fn save_png_artifact(
    app: AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<SavedArtifactResult, String> {
    validate_png_bytes(&bytes)?;
    let safe_name = sanitize_filename(&filename, "png")?;
    let exports_dir = ensure_subdir(&app, "exports")?;
    let file_path = exports_dir.join(&safe_name);

    fs::write(&file_path, &bytes)
        .map_err(|e| format!("Gagal menyimpan file PNG ke perangkat: {e}"))?;

    Ok(SavedArtifactResult {
        file_path: file_path.to_string_lossy().into_owned(),
        file_name: safe_name,
        size_bytes: bytes.len() as u64,
    })
}

#[tauri::command]
pub fn write_album_backup(
    app: AppHandle,
    raw_json: String,
) -> Result<SavedArtifactResult, String> {
    let parsed = validate_backup_json(&raw_json)?;
    let pretty = serde_json::to_string_pretty(&parsed)
        .map_err(|e| format!("Gagal memformat JSON backup: {e}"))?;

    let backups_dir = ensure_subdir(&app, "backups")?;
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let file_name = format!("coffestalks-album-backup-{ts}.json");
    let final_path = backups_dir.join(&file_name);
    let tmp_path = backups_dir.join(format!(".{file_name}.tmp"));

    fs::write(&tmp_path, pretty.as_bytes())
        .map_err(|e| format!("Gagal menulis file backup sementara: {e}"))?;
    fs::rename(&tmp_path, &final_path)
        .map_err(|e| format!("Gagal memfinalisasi file backup: {e}"))?;

    Ok(SavedArtifactResult {
        file_path: final_path.to_string_lossy().into_owned(),
        file_name,
        size_bytes: pretty.len() as u64,
    })
}

#[tauri::command]
pub fn validate_album_backup(raw_json: String) -> Result<BackupValidationSummary, String> {
    let payload = validate_backup_json(&raw_json)?;
    let visit_count: usize = payload.places.iter().map(|p| p.visits.len()).sum();
    Ok(BackupValidationSummary {
        valid: true,
        schema_version: payload.schema_version,
        place_count: payload.places.len(),
        visit_count,
        owner_name: payload.book_settings.owner_name,
    })
}

#[tauri::command]
pub fn open_maps_location(
    app: AppHandle,
    latitude: f64,
    longitude: f64,
    label: Option<String>,
) -> Result<String, String> {
    let uri = build_google_maps_uri(
        latitude,
        longitude,
        label.as_deref(),
        cfg!(target_os = "android"),
    )?;

    app.opener()
        .open_url(&uri, None::<&str>)
        .map_err(|e| format!("Gagal membuka aplikasi peta: {e}"))?;

    Ok(uri)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_filenames_and_blocks_traversal() {
        assert_eq!(
            sanitize_filename("coffestalks card #1", "png").unwrap(),
            "coffestalks-card--1.png"
        );
        assert_eq!(
            sanitize_filename("stamp-sheet.png", "png").unwrap(),
            "stamp-sheet.png"
        );
        assert!(sanitize_filename("../evil", "png").is_err());
        assert!(sanitize_filename("   ", "png").is_err());
    }

    #[test]
    fn validates_png_magic_bytes() {
        let mut valid = PNG_MAGIC.to_vec();
        valid.extend_from_slice(&[0u8; 32]);
        assert!(validate_png_bytes(&valid).is_ok());
        assert!(validate_png_bytes(b"not a png").is_err());
    }

    #[test]
    fn builds_android_geo_and_web_maps_uris() {
        let android_uri =
            build_google_maps_uri(-7.5755, 110.8243, Some("Kopi Nalar"), true).unwrap();
        assert_eq!(
            android_uri,
            "geo:-7.575500,110.824300?q=-7.575500,110.824300(Kopi%20Nalar)"
        );

        let web_uri =
            build_google_maps_uri(-7.5755, 110.8243, Some("Kopi Nalar"), false).unwrap();
        assert!(web_uri.ends_with("/maps/search/?api=1&query=-7.575500,110.824300"));
        assert!(build_google_maps_uri(120.0, 110.0, None, true).is_err());
    }

    #[test]
    fn validates_album_backup_payload() {
        let ok_json = r#"{
          "schemaVersion": 4,
          "exportedAt": "2026-12-14T10:00:00.000Z",
          "bookSettings": {
            "ownerName": "Revan",
            "volumeTitle": "Vol. 01 — Jejak Kopi",
            "coverTheme": "forest-cloth",
            "emblem": "coffee-seal"
          },
          "places": [
            {
              "id": "plc_1",
              "name": "Kopi Nalar",
              "area": "Surakarta",
              "chapter": "Surakarta",
              "latitude": -7.5755,
              "longitude": 110.8243,
              "status": "visited",
              "stampStyle": "classic-round",
              "createdAt": "2026-12-14T10:00:00.000Z",
              "updatedAt": "2026-12-14T10:00:00.000Z",
              "visits": []
            }
          ]
        }"#;
        let parsed = validate_backup_json(ok_json).unwrap();
        assert_eq!(parsed.places.len(), 1);

        let bad_json = r#"{"schemaVersion": 4, "exportedAt": "2026", "bookSettings": {"ownerName":"A","volumeTitle":"B","coverTheme":"forest-cloth","emblem":"seal"}, "places": [{"id":"1","name":"X","area":"Y","latitude":999,"longitude":0,"status":"visited","stampStyle":"classic-round","createdAt":"2026","updatedAt":"2026","visits":[]}]}"#;
        assert!(validate_backup_json(bad_json).is_err());
    }
}
