#!/bin/bash
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export LC_ALL=C

BASE_DIR="$HOME/mini-project"
LOG_DIR="$BASE_DIR/logs"
CLEAN_DIR="$BASE_DIR/data/clean"
WEB_DATA_DIR="/var/www/html/data-portal/data"
PIPELINE_LOG="$LOG_DIR/pipeline.log"
RESOURCE_LOG="$LOG_DIR/resource.log"

mkdir -p "$LOG_DIR" "$CLEAN_DIR"
[ -w "/var/www/html/data-portal" ] && mkdir -p "$WEB_DATA_DIR"

START_TIME=$(date +%s)
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
DE_STATUS=0

{
    echo "============================================================"
    echo "[$TIMESTAMP] Memulai Eksekusi Full Data Pipeline (SysAdmin)"
    echo "============================================================"

    if bash "$BASE_DIR/scripts/run_de_pipeline.sh"; then
        if [ -d "$WEB_DATA_DIR" ] && [ -w "$WEB_DATA_DIR" ]; then
            cp "$CLEAN_DIR/weather_clean.csv" "$WEB_DATA_DIR/weather_clean.csv"
            cp "$CLEAN_DIR/access_clean.csv" "$WEB_DATA_DIR/access_clean.csv"
            cp "$CLEAN_DIR/summary.json" "$WEB_DATA_DIR/summary.json"
            chmod 644 "$WEB_DATA_DIR"/*.csv "$WEB_DATA_DIR"/*.json
            echo "[OK] Data bersih tersinkron ke $WEB_DATA_DIR (siap tampil di Web Portal)"
        else
            echo "[ERROR] Folder $WEB_DATA_DIR belum ada/tidak writable. Cek chown \$USER:www-data /var/www/html/data-portal"
            DE_STATUS=2
        fi
    else
        DE_STATUS=$?
        echo "[ERROR] Pipeline Data Engineer gagal dengan exit code $DE_STATUS"
    fi

    END_NOW=$(date +%s)
    DUR_NOW=$((END_NOW - START_TIME))
    echo "[INFO] Selesai dalam ${DUR_NOW} detik pada $(date '+%Y-%m-%d %H:%M:%S') (exit=$DE_STATUS)"
} >> "$PIPELINE_LOG" 2>&1

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

# Mencatat penggunaan resource sistem (LC_ALL=C menjamin format seragam di semua locale Debian 13)
CPU_LOAD=$(uptime | awk -F'load average:' '{print $2}' | xargs)
RAM_INFO=$(free -m | awk 'NR==2{printf "%sMB/%sMB (%.1f%%)", $3, $2, $3*100/$2}')
DISK_INFO=$(df -h "$BASE_DIR" | awk 'NR==2{printf "%s/%s (%s)", $3, $2, $5}')

echo "[$TIMESTAMP] status=$DE_STATUS | durasi=${DURATION}s | load_avg=[$CPU_LOAD] | ram=$RAM_INFO | disk=$DISK_INFO" >> "$RESOURCE_LOG"
exit $DE_STATUS
