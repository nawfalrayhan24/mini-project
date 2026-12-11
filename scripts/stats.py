import csv
import json
import os
import sys
from datetime import datetime

base_dir = os.path.expanduser("~/mini-project")
weather_csv = sys.argv[1] if len(sys.argv) > 1 else os.path.join(base_dir, "data", "clean", "weather_clean.csv")
access_csv = sys.argv[2] if len(sys.argv) > 2 else os.path.join(base_dir, "data", "clean", "access_clean.csv")
summary_json = sys.argv[3] if len(sys.argv) > 3 else os.path.join(base_dir, "data", "clean", "summary.json")

os.makedirs(os.path.dirname(os.path.abspath(summary_json)), exist_ok=True)

suhu_values = []
kelembaban_values = []
angin_values = []

if os.path.isfile(weather_csv):
    with open(weather_csv, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row.get("suhu"):
                suhu_values.append(float(row["suhu"]))
            if row.get("kelembaban"):
                kelembaban_values.append(float(row["kelembaban"]))
            if row.get("angin"):
                angin_values.append(float(row["angin"]))

total_hits = 0
http_200_count = 0

if os.path.isfile(access_csv):
    with open(access_csv, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            total_hits += 1
            if row.get("status") == "200":
                http_200_count += 1

hasil_statistik = {
    "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S WIB"),
    "jumlah_data_cuaca": len(suhu_values),
    "rata_rata_suhu": round(sum(suhu_values) / len(suhu_values), 2) if suhu_values else 0,
    "min_suhu": min(suhu_values) if suhu_values else 0,
    "max_suhu": max(suhu_values) if suhu_values else 0,
    "rata_rata_kelembaban": round(sum(kelembaban_values) / len(kelembaban_values), 1) if kelembaban_values else 0,
    "rata_rata_angin": round(sum(angin_values) / len(angin_values), 2) if angin_values else 0,
    "total_hits": total_hits,
    "http_200": http_200_count
}

with open(summary_json, "w", encoding="utf-8") as f:
    json.dump(hasil_statistik, f, indent=2)

print(f"[OK] Ringkasan statistik tersimpan di {summary_json}")
