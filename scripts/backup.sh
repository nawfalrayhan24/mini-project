#!/bin/bash
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export LC_ALL=C

BASE_DIR="$HOME/mini-project"
BACKUP_DIR="$BASE_DIR/backups"
LOG_FILE="$BASE_DIR/logs/backup.log"
TIMESTAMP=$(date "+%Y-%m-%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.tar.gz"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR" "$BASE_DIR/logs" "$BASE_DIR/scripts" "$BASE_DIR/web" "$BASE_DIR/data/clean" "$BASE_DIR/data/archive"
chmod 700 "$BACKUP_DIR"

{
    echo "------------------------------------------------------------"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Memulai Backup Otomatis..."

    if tar -czf "$BACKUP_FILE" -C "$BASE_DIR" scripts web data/clean data/archive; then
        chmod 600 "$BACKUP_FILE"
        sha256sum "$BACKUP_FILE" > "${BACKUP_FILE}.sha256"
        chmod 600 "${BACKUP_FILE}.sha256"
        FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
        echo "[OK] Backup berhasil dibuat: $BACKUP_FILE (Ukuran: $FILE_SIZE)"
        echo "[OK] Checksum integritas: ${BACKUP_FILE}.sha256"

        # Kebijakan retensi: hapus arsip backup lebih tua dari 7 hari
        DELETED=$(find "$BACKUP_DIR" -name "backup_*.tar.gz*" -type f -mtime +$RETENTION_DAYS -print -delete | wc -l)
        echo "[INFO] Retensi (> ${RETENTION_DAYS} hari): ${DELETED} file lama dihapus."
    else
        echo "[ERROR] Proses kompresi backup gagal!"
        exit 1
    fi
} >> "$LOG_FILE" 2>&1
