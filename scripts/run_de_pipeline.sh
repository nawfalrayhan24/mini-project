#!/bin/bash
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
set -e

TANGGAL=$(date +%F)
BASE_DIR="$HOME/mini-project"
RAW_DIR="$BASE_DIR/data/raw/$TANGGAL"
CLEAN_DIR="$BASE_DIR/data/clean"
ARCHIVE_DIR="$BASE_DIR/data/archive/$TANGGAL"

mkdir -p "$RAW_DIR" "$CLEAN_DIR" "$ARCHIVE_DIR"

echo "=== [1] Menjalankan Ingestion Data Mentah ==="
bash "$BASE_DIR/scripts/ingest.sh"

echo "=== [2] Membersihkan Data ke Format CSV ==="
python3 "$BASE_DIR/scripts/clean_weather.py" "$RAW_DIR/weather_raw.json" "$CLEAN_DIR/weather_clean.csv"
bash "$BASE_DIR/scripts/clean_log.sh" "$RAW_DIR/access_raw.log" "$CLEAN_DIR/access_clean.csv"

echo "=== [3] Menghitung Ringkasan Statistik ==="
python3 "$BASE_DIR/scripts/stats.py" "$CLEAN_DIR/weather_clean.csv" "$CLEAN_DIR/access_clean.csv" "$CLEAN_DIR/summary.json"

echo "=== [4] Menyimpan Arsip Terstruktur Per Tanggal ==="
cp "$CLEAN_DIR/weather_clean.csv" "$ARCHIVE_DIR/weather_${TANGGAL}.csv"
cp "$CLEAN_DIR/access_clean.csv" "$ARCHIVE_DIR/access_${TANGGAL}.csv"
cp "$CLEAN_DIR/summary.json" "$ARCHIVE_DIR/summary_${TANGGAL}.json"

echo "=== Selesai! Hasil tersimpan di $CLEAN_DIR dan $ARCHIVE_DIR ==="
