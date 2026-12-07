# Mini Project
cat > README.md << 'EOF'
# Linux Data Pipeline

Mini Project Linux: pipeline data otomatis dari ingestion sampai deployment.

## Alur
1. Data Ingestion & Network Check
2. Data Cleaning & Transformation
3. Otomatisasi, Keamanan & Backup
4. Data Serving (Nginx)
5. Version Control & Auto-Deploy (Git Hook)

## Aturan Branching
- `main`: versi stabil, jangan commit langsung
- `dev`: integrasi semua pekerjaan
- `feature/*`: pekerjaan per fitur, dibuat dari `dev`

## Tim
- Data Engineer: Sifa
- SysAdmin: Hilmi
- DevOps: Nawfal
EOF

git add README.md
git commit -m "Update README: deskripsi proyek dan aturan branching"
git push
