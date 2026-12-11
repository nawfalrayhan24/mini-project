#!/bin/bash
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

BASE_DIR="$HOME/mini-project"
WEB_SRC="$BASE_DIR/web"
CLEAN_SRC="$BASE_DIR/data/clean"
WEB_DEST="/var/www/html/data-portal"
LOG_FILE="$BASE_DIR/logs/deploy.log"
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
BRANCH=$(git -C "$BASE_DIR" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "unknown")
COMMIT_HASH=$(git -C "$BASE_DIR" rev-parse --short HEAD 2>/dev/null || echo "none")
COMMIT_MSG=$(git -C "$BASE_DIR" log -1 --pretty=%s 2>/dev/null || echo "-")

mkdir -p "$BASE_DIR/logs" "$WEB_SRC" "$WEB_DEST/data"

{
    echo "============================================================"
    echo "[$TIMESTAMP] Memulai Auto-Deploy ke Apache Web Server"
    echo "Branch: $BRANCH | Commit: $COMMIT_HASH ($COMMIT_MSG)"

    # Sinkronisasi file tampilan web (HTML, CSS, JS) tanpa menghapus folder data/
    if command -v rsync > /dev/null 2>&1; then
        rsync -av --delete --exclude='data/' "$WEB_SRC/" "$WEB_DEST/"
    else
        cp -rf "$WEB_SRC/"* "$WEB_DEST/"
    fi

    # Sinkronisasi data bersih terbaru jika sudah tersedia
    if [ -f "$CLEAN_SRC/summary.json" ]; then
        cp "$CLEAN_SRC"/*.csv "$CLEAN_SRC/summary.json" "$WEB_DEST/data/" 2>/dev/null || true
    fi

    # Pastikan izin baca aman untuk Apache (www-data)
    chmod 755 "$WEB_DEST" "$WEB_DEST/data"
    find "$WEB_DEST" -type f -exec chmod 644 {} \;

    echo "[OK] Auto-Deploy selesai pada $(date '+%Y-%m-%d %H:%M:%S') -> $WEB_DEST"
} >> "$LOG_FILE" 2>&1

echo "[AUTO-DEPLOY] Selesai! Web portal di $WEB_DEST diperbarui (commit $COMMIT_HASH)."
