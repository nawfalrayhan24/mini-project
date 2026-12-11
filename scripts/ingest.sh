#!/bin/bash
set -o pipefail

TANGGAL=$(date +%F)
BASE_DIR="$HOME/mini-project"
RAW_DIR="$BASE_DIR/data/raw/$TANGGAL"
API_HOST="api.open-meteo.com"
API_URL="https://api.open-meteo.com/v1/forecast?latitude=-7.2575&longitude=112.7521&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=Asia/Jakarta"
APACHE_LOG="/var/log/apache2/access.log"

mkdir -p "$RAW_DIR"

# [1] Pengecekan Konektivitas Jaringan & DNS (Network Check)
echo "[INFO] Mengecek resolusi DNS untuk $API_HOST..."
if ! getent hosts "$API_HOST" > /dev/null 2>&1; then
    echo "[ERROR] Resolusi DNS gagal untuk $API_HOST. Periksa koneksi internet/DNS VM."
    exit 1
fi

echo "[INFO] Mengecek konektivitas jaringan ke $API_HOST..."
if ping -c 2 -W 3 "$API_HOST" > /dev/null 2>&1; then
    echo "[OK] Konektivitas ICMP (ping) ke $API_HOST berhasil."
else
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "https://$API_HOST/v1/forecast?latitude=-7.2575&longitude=112.7521")
    if [ "$HTTP_CODE" = "200" ]; then
        echo "[OK] Konektivitas HTTPS ke endpoint $API_HOST berhasil (HTTP $HTTP_CODE)."
    else
        echo "[ERROR] Host $API_HOST tidak dapat dijangkau (HTTP $HTTP_CODE)."
        exit 1
    fi
fi

# [2] Penarikan Data Mentah dari Public API (Open-Meteo Surabaya)
if curl -sf --max-time 15 "$API_URL" -o "$RAW_DIR/weather_raw.json"; then
    echo "[OK] Data cuaca tersimpan di $RAW_DIR/weather_raw.json"
else
    echo "[ERROR] Gagal terhubung atau mengunduh dari API Open-Meteo"
    exit 1
fi

# [3] Pengambilan Access Log Web Server Lokal (Apache)
if [ -r "$APACHE_LOG" ]; then
    cp "$APACHE_LOG" "$RAW_DIR/access_raw.log"
    echo "[OK] Log Apache tersimpan di $RAW_DIR/access_raw.log"
else
    echo "[PERINGATAN] File $APACHE_LOG tidak bisa dibaca. Pastikan user berada di grup 'adm'."
    touch "$RAW_DIR/access_raw.log"
fi

