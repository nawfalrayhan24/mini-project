#!/bin/bash
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

TANGGAL=$(date +%F)
BASE_DIR="$HOME/mini-project"
RAW_LOG="${1:-$BASE_DIR/data/raw/$TANGGAL/access_raw.log}"
CLEAN_CSV="${2:-$BASE_DIR/data/clean/access_clean.csv}"

# Pastikan folder tujuan selalu tersedia sebelum menulis CSV
mkdir -p "$(dirname "$CLEAN_CSV")"

echo "ip,method,endpoint,status" > "$CLEAN_CSV"

if [ -f "$RAW_LOG" ] && [ -s "$RAW_LOG" ]; then
    grep -v '^[[:space:]]*$' "$RAW_LOG" | awk 'NF >= 9 && $9 ~ /^[0-9]{3}$/ {
        gsub(/"/, "", $6);
        gsub(/"/, "", $7);
        gsub(/,/, "%2C", $7);
        print $1 "," $6 "," $7 "," $9
    }' >> "$CLEAN_CSV"
    BARIS=$(($(wc -l < "$CLEAN_CSV") - 1))
    echo "[OK] Log Apache bersih tersimpan di $CLEAN_CSV ($BARIS baris)"
else
    echo "[INFO] File $RAW_LOG kosong/belum ada; header CSV tetap dibuat di $CLEAN_CSV"
fi
