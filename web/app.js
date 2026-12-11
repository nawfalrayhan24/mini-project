const state = {
    weatherRaw: [],
    weatherPage: 1,
    logRaw: [],
    logPage: 1,
    activeTab: "weather"
};

function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",");
    return lines.slice(1).map((line) => {
        const values = line.split(",");
        const obj = {};
        headers.forEach((h, i) => {
            obj[h.trim()] = (values[i] || "").trim();
        });
        return obj;
    });
}

function getStatusClass(code) {
    const num = parseInt(code, 10);
    if (num >= 200 && num < 300) return "c-2xx";
    if (num >= 300 && num < 400) return "c-3xx";
    if (num >= 400 && num < 500) return "c-4xx";
    return "c-5xx";
}

function getTempCategory(temp) {
    if (temp >= 31) return { label: "Panas", cls: "c-hot", key: "hot" };
    if (temp >= 27) return { label: "Hangat", cls: "c-warm", key: "warm" };
    return { label: "Sejuk", cls: "c-cool", key: "cool" };
}

function switchTab(tab) {
    state.activeTab = tab;
    document.getElementById("tabWeather").classList.toggle("active", tab === "weather");
    document.getElementById("tabLog").classList.toggle("active", tab === "log");
    document.getElementById("paneWeather").classList.toggle("active", tab === "weather");
    document.getElementById("paneLog").classList.toggle("active", tab === "log");
}

function scrollToExplorer(tab) {
    switchTab(tab);
    document.getElementById("explorer").scrollIntoView({ behavior: "smooth" });
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
}

// 1. Load summary.json & update KPI + Donut Ring
async function loadSummary(cb) {
    const res = await fetch(`data/summary.json?t=${cb}`);
    if (!res.ok) throw new Error("summary.json belum tersedia");
    const s = await res.json();

    const shortTime = (s.last_updated || "-").split(" ").slice(1).join(" ") || s.last_updated || "-";
    document.getElementById("lastUpdated").textContent = shortTime;
    document.getElementById("avgTemp").innerHTML = `${s.rata_rata_suhu} &deg;C`;
    document.getElementById("tempRangeMeta").innerHTML = `Min ${s.min_suhu}&deg; / Max ${s.max_suhu}&deg;`;
    document.getElementById("avgHumidity").textContent = `${s.rata_rata_kelembaban}%`;
    document.getElementById("avgWindSub").textContent = `Angin ${s.rata_rata_angin ?? "-"} km/h`;
    document.getElementById("totalHits").textContent = s.total_hits;
    document.getElementById("weatherRecordsSub").textContent = `${s.jumlah_data_cuaca ?? "-"} Baris Cuaca`;
    document.getElementById("http200").textContent = s.http_200;
    document.getElementById("heroPeakTag").innerHTML = `Peak: ${s.max_suhu} &deg;C`;

    const rate = s.total_hits > 0 ? (s.http_200 / s.total_hits) * 100 : 0;
    const rateTxt = rate.toFixed(0);
    document.getElementById("successMiniMeta").textContent = `Rasio ${rate.toFixed(1)}%`;
    document.getElementById("donutPct").textContent = `${rateTxt}%`;
    document.getElementById("donutLabel").textContent = rate >= 90 ? "Optimal" : rate >= 70 ? "Stabil" : "Perlu Cek";

    // Update SVG Circle Stroke Dashoffset (circumference = 2 * pi * 54 = 339.292)
    const circ = 339.292;
    const offset = circ * (1 - Math.min(100, Math.max(0, rate)) / 100);
    document.getElementById("donutArc").style.strokeDashoffset = offset.toFixed(2);

    const hum = parseFloat(s.rata_rata_kelembaban);
    const humDesc = hum >= 80 ? "Sangat Lembab (Tropis)" : hum >= 60 ? "Lembab Normal" : "Relatif Kering";
    document.getElementById("humidityStatusBadge").textContent = `Udara Surabaya: ${humDesc} (${s.rata_rata_kelembaban}%)`;
}

// 2. Load weather_clean.csv + Insights + Hero Sparkline + 24h Bars + Table
async function loadWeather(cb) {
    const res = await fetch(`data/weather_clean.csv?t=${cb}`);
    if (!res.ok) throw new Error("weather_clean.csv belum tersedia");
    state.weatherRaw = parseCSV(await res.text());
    state.weatherPage = 1;
    document.getElementById("countWeather").textContent = state.weatherRaw.length;

    renderWeatherInsights();
    renderHeroSparkline();
    renderWeatherChart();
    renderWeatherTable();
}

function renderWeatherInsights() {
    if (!state.weatherRaw.length) return;
    let maxRow = state.weatherRaw[0];
    let minRow = state.weatherRaw[0];

    state.weatherRaw.forEach((r) => {
        if (parseFloat(r.suhu) > parseFloat(maxRow.suhu)) maxRow = r;
        if (parseFloat(r.suhu) < parseFloat(minRow.suhu)) minRow = r;
    });

    const spread = (parseFloat(maxRow.suhu) - parseFloat(minRow.suhu)).toFixed(1);
    const peakJam = (maxRow.waktu.split(" ")[1] || maxRow.waktu).slice(0, 5);
    document.getElementById("weatherHeadline").innerHTML = `Suhu Maksimum ${maxRow.suhu}&deg;C`;
    document.getElementById("weatherInsightSub").innerHTML = `Puncak ${peakJam} WIB &middot; Min ${minRow.suhu}&deg;C &middot; &Delta; ${spread}&deg;C`;
    document.getElementById("tempSpreadText").innerHTML = `Fluktuasi: ${minRow.suhu}&deg;C &ndash; ${maxRow.suhu}&deg;C`;
}

function renderHeroSparkline() {
    const sample = state.weatherRaw.slice(0, 24);
    if (sample.length < 2) return;
    const temps = sample.map((r) => parseFloat(r.suhu));
    const maxT = Math.max(...temps) + 1;
    const minT = Math.min(...temps) - 1;
    const span = Math.max(maxT - minT, 3);

    const pts = temps.map((t, i) => {
        const x = (i / (temps.length - 1)) * 760;
        const y = 204 - ((t - minT) / span) * 92;
        return [x.toFixed(1), y.toFixed(1)];
    });

    const lineD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]} ${p[1]}`).join(" ");
    const areaD = `${lineD} L760 220 L0 220 Z`;
    document.getElementById("heroLinePath").setAttribute("d", lineD);
    document.getElementById("heroAreaPath").setAttribute("d", areaD);
}

function renderWeatherChart() {
    const sample = state.weatherRaw.slice(0, 24);
    const chart = document.getElementById("tempChart");
    if (!sample.length) {
        chart.innerHTML = `<p class="empty-row">Belum ada data cuaca.</p>`;
        return;
    }

    const temps = sample.map((r) => parseFloat(r.suhu));
    const maxT = Math.max(...temps, 35);
    const minT = Math.min(...temps, 20) - 2;
    const span = Math.max(maxT - minT, 4);

    chart.innerHTML = sample.map((r) => {
        const pct = Math.max(14, Math.round(((parseFloat(r.suhu) - minT) / span) * 100));
        const jam = (r.waktu.split(" ")[1] || r.waktu).slice(0, 5);
        return `
            <div class="c-bar" title="${r.waktu} | Suhu ${r.suhu}°C | Lembab ${r.kelembaban}%">
                <span class="c-val">${r.suhu}°</span>
                <div class="c-fill" style="height:${pct}%"></div>
                <span class="c-lbl">${jam}</span>
            </div>
        `;
    }).join("");
}

function renderWeatherTable() {
    const q = (document.getElementById("weatherSearch").value || "").toLowerCase().trim();
    const flt = document.getElementById("weatherFilter").value;
    const sortBy = document.getElementById("weatherSort").value;
    const pageSize = parseInt(document.getElementById("weatherPageSize").value, 10) || 10;

    let rows = state.weatherRaw.filter((r) => {
        const cat = getTempCategory(parseFloat(r.suhu)).key;
        const okFilter = flt === "all" || cat === flt;
        const okQuery = !q ||
            r.waktu.toLowerCase().includes(q) ||
            String(r.suhu).includes(q) ||
            String(r.kelembaban).includes(q);
        return okFilter && okQuery;
    });

    rows = [...rows];
    if (sortBy === "time_desc") rows.reverse();
    else if (sortBy === "temp_desc") rows.sort((a, b) => parseFloat(b.suhu) - parseFloat(a.suhu));
    else if (sortBy === "temp_asc") rows.sort((a, b) => parseFloat(a.suhu) - parseFloat(b.suhu));
    else if (sortBy === "hum_desc") rows.sort((a, b) => parseFloat(b.kelembaban) - parseFloat(a.kelembaban));

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    state.weatherPage = Math.min(Math.max(1, state.weatherPage), totalPages);
    const start = (state.weatherPage - 1) * pageSize;
    const slice = rows.slice(start, start + pageSize);

    document.getElementById("weatherTableBody").innerHTML = !slice.length
        ? `<tr><td colspan="6" class="empty-row">Tidak ada data cuaca yang cocok.</td></tr>`
        : slice.map((r, i) => {
            const cat = getTempCategory(parseFloat(r.suhu));
            return `
                <tr>
                    <td>${start + i + 1}</td>
                    <td><code>${r.waktu}</code></td>
                    <td><strong>${r.suhu} &deg;C</strong></td>
                    <td><span class="chip ${cat.cls}">${cat.label}</span></td>
                    <td>${r.kelembaban}%</td>
                    <td>${r.angin} km/h</td>
                </tr>
            `;
        }).join("");

    const s1 = total === 0 ? 0 : start + 1;
    const s2 = Math.min(start + pageSize, total);
    document.getElementById("weatherPageInfo").textContent = `Menampilkan ${s1}–${s2} dari ${total} data cuaca`;
    document.getElementById("weatherPageNum").textContent = `${state.weatherPage} / ${totalPages}`;
    document.getElementById("weatherPrev").disabled = state.weatherPage <= 1;
    document.getElementById("weatherNext").disabled = state.weatherPage >= totalPages;
}

function changeWeatherPage(delta) {
    state.weatherPage += delta;
    renderWeatherTable();
}

// 3. Load access_clean.csv + Insights + Filter & Pagination
async function loadAccessLog(cb) {
    const res = await fetch(`data/access_clean.csv?t=${cb}`);
    if (!res.ok) throw new Error("access_clean.csv belum tersedia");
    state.logRaw = parseCSV(await res.text());
    state.logPage = 1;
    document.getElementById("countLog").textContent = state.logRaw.length;

    renderLogInsights();
    renderLogTable();
}

function renderLogInsights() {
    const ips = new Set();
    const endpoints = {};
    let c2xx = 0, c3xx = 0, cErr = 0;

    state.logRaw.forEach((r) => {
        if (r.ip) ips.add(r.ip);
        if (r.endpoint) endpoints[r.endpoint] = (endpoints[r.endpoint] || 0) + 1;
        const code = parseInt(r.status, 10);
        if (code >= 200 && code < 300) c2xx++;
        else if (code >= 300 && code < 400) c3xx++;
        else if (code >= 400) cErr++;
    });

    const topEp = Object.entries(endpoints).sort((a, b) => b[1] - a[1])[0];
    const epLabel = topEp ? topEp[0] : "/";
    document.getElementById("logHeadline").textContent = `Top: ${epLabel}`;
    document.getElementById("logInsightSub").innerHTML = `${ips.size} IP Unik &middot; ${topEp ? topEp[1] : 0}x hit &middot; ${cErr} error`;
    document.getElementById("leg2xx").textContent = c2xx;
    document.getElementById("leg3xx").textContent = c3xx;
    document.getElementById("legErr").textContent = cErr;
}

function renderLogTable() {
    const q = (document.getElementById("logSearch").value || "").toLowerCase().trim();
    const stFlt = document.getElementById("logStatusFilter").value;
    const metFlt = document.getElementById("logMethodFilter").value;
    const sortBy = document.getElementById("logSort").value;
    const pageSize = parseInt(document.getElementById("logPageSize").value, 10) || 10;

    const base = sortBy === "newest" ? [...state.logRaw].reverse() : [...state.logRaw];
    const filtered = base.filter((r) => {
        const code = parseInt(r.status, 10);
        let okStatus = true;
        if (stFlt === "200") okStatus = r.status === "200";
        else if (stFlt === "3xx") okStatus = code >= 300 && code < 400;
        else if (stFlt === "4xx") okStatus = code >= 400 && code < 500;
        else if (stFlt === "5xx") okStatus = code >= 500;
        else if (stFlt === "err") okStatus = code >= 400;

        const okMethod = metFlt === "all" || r.method === metFlt;
        const okQuery = !q ||
            (r.ip || "").toLowerCase().includes(q) ||
            (r.endpoint || "").toLowerCase().includes(q) ||
            (r.status || "").includes(q);
        return okStatus && okMethod && okQuery;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    state.logPage = Math.min(Math.max(1, state.logPage), totalPages);
    const start = (state.logPage - 1) * pageSize;
    const slice = filtered.slice(start, start + pageSize);

    document.getElementById("accessTableBody").innerHTML = !slice.length
        ? `<tr><td colspan="5" class="empty-row">Tidak ada log akses yang cocok.</td></tr>`
        : slice.map((r, i) => `
            <tr>
                <td>${start + i + 1}</td>
                <td><code>${r.ip}</code></td>
                <td><strong>${r.method}</strong></td>
                <td><code>${r.endpoint}</code></td>
                <td><span class="chip ${getStatusClass(r.status)}">${r.status}</span></td>
            </tr>
        `).join("");

    const s1 = total === 0 ? 0 : start + 1;
    const s2 = Math.min(start + pageSize, total);
    document.getElementById("logPageInfo").textContent = `Menampilkan ${s1}–${s2} dari ${total} catatan log`;
    document.getElementById("logPageNum").textContent = `${state.logPage} / ${totalPages}`;
    document.getElementById("logPrev").disabled = state.logPage <= 1;
    document.getElementById("logNext").disabled = state.logPage >= totalPages;
}

function changeLogPage(delta) {
    state.logPage += delta;
    renderLogTable();
}

function quickFilterHotWeather() {
    document.getElementById("weatherFilter").value = "hot";
    document.getElementById("weatherSort").value = "temp_desc";
    state.weatherPage = 1;
    renderWeatherTable();
    scrollToExplorer("weather");
}

function quickFilterErrorLogs() {
    document.getElementById("logStatusFilter").value = "err";
    state.logPage = 1;
    renderLogTable();
    scrollToExplorer("log");
}

function bindControls() {
    ["weatherSearch", "weatherFilter", "weatherSort", "weatherPageSize"].forEach((id) => {
        const el = document.getElementById(id);
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
            state.weatherPage = 1;
            renderWeatherTable();
        });
    });

    ["logSearch", "logStatusFilter", "logMethodFilter", "logSort", "logPageSize"].forEach((id) => {
        const el = document.getElementById(id);
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
            state.logPage = 1;
            renderLogTable();
        });
    });

    document.getElementById("globalSearchInput").addEventListener("input", (e) => {
        const val = e.target.value;
        document.getElementById("weatherSearch").value = val;
        document.getElementById("logSearch").value = val;
        state.weatherPage = 1;
        state.logPage = 1;
        renderWeatherTable();
        renderLogTable();
    });
}

async function loadAllData() {
    const cb = Date.now();
    try {
        await Promise.all([loadSummary(cb), loadWeather(cb), loadAccessLog(cb)]);
    } catch (err) {
        console.warn("Menunggu data pipeline:", err.message);
        document.getElementById("lastUpdated").textContent = "Menunggu sync";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    bindControls();
    loadAllData();
});
