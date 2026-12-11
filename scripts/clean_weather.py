import csv
import json
import sys

raw_json_path = sys.argv[1]
clean_csv_path = sys.argv[2]

with open(raw_json_path, "r", encoding="utf-8") as f:
    raw_data = json.load(f)

hourly = raw_data.get("hourly", {})
waktu_list = hourly.get("time", [])
suhu_list = hourly.get("temperature_2m", [])
kelembaban_list = hourly.get("relative_humidity_2m", [])
angin_list = hourly.get("wind_speed_10m", [])

with open(clean_csv_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["waktu", "suhu", "kelembaban", "angin"])
    for w, s, k, a in zip(waktu_list, suhu_list, kelembaban_list, angin_list):
        if s is not None and k is not None:
            waktu_rapi = w.replace("T", " ")
            writer.writerow([waktu_rapi, s, k, a])

