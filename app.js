const state = JSON.parse(localStorage.getItem("menu_state") || "{}");
let volume = state.volume ?? 70;
let account = state.account || "Qonaq";

const volRange = document.getElementById("vol-range");
const volValue = document.getElementById("vol-value");
const accStatus = document.getElementById("account-status");
const avatarBadge = document.getElementById("avatar-badge");
const modal = document.getElementById("game-modal");
const modalTitle = document.getElementById("modal-title");
const modalContent = document.getElementById("modal-content");

function saveState() {
  localStorage.setItem("menu_state", JSON.stringify({ volume, account }));
}

function syncUI() {
  if (volRange) volRange.value = volume;
  if (volValue) volValue.textContent = volume;
  if (accStatus) accStatus.textContent = `Hesab: ${account}`;
  if (avatarBadge) avatarBadge.textContent = "NA";
}

document.getElementById("toggle-settings")?.addEventListener("click", () => {
  const body = document.getElementById("settings-body");
  const arrow = document.querySelector("#toggle-settings span:last-child");
  body?.classList.toggle("hidden");
  if (arrow) arrow.textContent = body?.classList.contains("hidden") ? "▸" : "⌄";
});

volRange?.addEventListener("input", (e) => {
  volume = Number(e.target.value);
  if (volValue) volValue.textContent = volume;
  saveState();
});

let activeMap = null;

function destroyMap() {
  if (activeMap) {
    activeMap.remove();
    activeMap = null;
  }
}

function openModal(title, html) {
  if (!modal || !modalTitle || !modalContent) return;
  destroyMap();
  modalTitle.textContent = title;
  modalContent.innerHTML = html;
  modal.classList.remove("hidden");
}

// 1. BAYRAQ VƏ SƏRHƏDLƏR (15 ÖLKƏ + 3 CAN)
const BORDER_DATA = [
  { name: "Azərbaycan", flag: "🇦🇿", borders: ["Rusiya", "Gürcüstan", "İran", "Ermənistan", "Türkiyə"] },
  { name: "Türkiyə", flag: "🇹🇷", borders: ["Yunanıstan", "Bolqarıstan", "Gürcüstan", "Ermənistan", "Azərbaycan", "İran", "İraq", "Suriya"] },
  { name: "Gürcüstan", flag: "🇬🇪", borders: ["Rusiya", "Türkiyə", "Ermənistan", "Azərbaycan"] },
  { name: "İran", flag: "🇮🇷", borders: ["Türkiyə", "İraq", "Azərbaycan", "Ermənistan", "Türkmənistan", "Əfqanıstan", "Pakistan"] },
  { name: "Rusiya", flag: "🇷🇺", borders: ["Norveç", "Finlandiya", "Estoniya", "Latviya", "Belarus", "Ukrayna", "Gürcüstan", "Azərbaycan", "Qazaxıstan", "Çin", "Monqolustan", "Şimali Koreya"] },
  { name: "Almaniya", flag: "🇩🇪", borders: ["Danimarka", "Polşa", "Çexiya", "Avstriya", "İsveçrə", "Fransa", "Lüksemburq", "Belçika", "Niderland"] },
  { name: "Fransa", flag: "🇫🇷", borders: ["Belçika", "Lüksemburq", "Almaniya", "İsveçrə", "İtaliya", "Monako", "İspaniya", "Andorra"] },
  { name: "İtaliya", flag: "🇮🇹", borders: ["Fransa", "İsveçrə", "Avstriya", "Sloveniya", "San-Marino", "Vatikan"] },
  { name: "İspaniya", flag: "🇪🇸", borders: ["Portuqaliya", "Fransa", "Andorra", "Mərakeş"] },
  { name: "Ukrayna", flag: "🇺🇦", borders: ["Belarus", "Polşa", "Slovakiya", "Macarıstan", "Rumıniya", "Moldova", "Rusiya"] },
  { name: "Polşa", flag: "🇵🇱", borders: ["Almaniya", "Çexiya", "Slovakiya", "Ukrayna", "Belarus", "Litva", "Rusiya"] },
  { name: "Yunanıstan", flag: "🇬🇷", borders: ["Albaniya", "Şimali Makedoniya", "Bolqarıstan", "Türkiyə"] },
  { name: "Misir", flag: "🇪🇬", borders: ["Liviya", "Sudan", "Fələstin", "İsrail"] },
  { name: "Yaponiya", flag: "🇯🇵", borders: [] },
  { name: "Braziliya", flag: "🇧🇷", borders: ["Fransa Qvianası", "Surinam", "Qayana", "Venesuela", "Kolumbiya", "Peru", "Boliviya", "Paraqvay", "Argentina", "Uruqvay"] }
];
const BORDER_POOL = [
  "Rusiya", "Gürcüstan", "İran", "Ermənistan", "Türkiyə", "İraq", "Yunanıstan",
  "Polşa", "İtaliya", "İspaniya", "Ukrayna", "Rumıniya", "Belarus", "Avstriya",
  "Portuqaliya", "Bolqarıstan", "Argentina", "Sudan", "Liviya", "Norveç"
];

let borderScore = Number(localStorage.getItem("border_score") || 0);
let borderLives = 3;
let borderRound = 1;

function renderHearts(lives) {
  return "❤️".repeat(lives) + "🖤".repeat(Math.max(0, 3 - lives));
}

function renderBordersGame() {
  if (borderLives <= 0) {
    openModal(
      "Bayraq və Sərhədlər",
      `
        <div class="border-stage">
          <div class="border-flag-card">
            <div class="border-flag">🏁</div>
            <div>
              <strong>Raund başa çatdı</strong>
              <div style="font-size:12px;color:#94a3b8">Canların bitdi • Yekun xal: <b>${borderScore}</b></div>
            </div>
          </div>
          <button type="button" id="b-restart" class="btn-primary" style="width:100%">Yenidən başla (3 can)</button>
        </div>
      `
    );
    modalContent.querySelector("#b-restart")?.addEventListener("click", () => {
      borderLives = 3;
      borderRound = 1;
      renderBordersGame();
    });
    return;
  }

  const country = BORDER_DATA[Math.floor(Math.random() * BORDER_DATA.length)];
  const realBorders = country.borders;
  const pickCount = Math.min(3, realBorders.length);
  const shuffledReal = [...realBorders].sort(() => Math.random() - 0.5).slice(0, pickCount);
  const distractors = BORDER_POOL
    .filter((x) => !realBorders.includes(x) && x !== country.name)
    .sort(() => Math.random() - 0.5)
    .slice(0, 6 - pickCount);
  const options = [...shuffledReal, ...distractors].sort(() => Math.random() - 0.5);

  openModal(
    "Bayraq və Sərhədlər",
    `
      <div class="border-stage">
        <div class="border-hud">
          <span>Raund <b>#${borderRound}</b> • Xal: <b>${borderScore}</b></span>
          <span class="border-lives">${renderHearts(borderLives)}</span>
        </div>
        <div class="border-flag-card">
          <div class="border-flag">${country.flag}</div>
          <div>
            <strong>${country.name}</strong>
            <div style="font-size:12px;color:#94a3b8">
              ${realBorders.length === 0 ? "Ada ölkəsidir — quru sərhədi varmı?" : "Quru sərhədi olanları seç"}
            </div>
          </div>
        </div>
        <div class="border-grid">
          ${options.map((o) => `<button type="button" class="b-opt" data-val="${o}">${o}</button>`).join("")}
        </div>
        <button type="button" id="b-check" class="btn-primary" style="width:100%">Yoxla</button>
        <p id="b-result" class="border-result">Seçimini et və <b>Yoxla</b> bas (səhv seçim 1 can aparır).</p>
      </div>
    `
  );

  const chosen = new Set();
  const optBtns = Array.from(modalContent.querySelectorAll(".b-opt"));
  optBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      const val = btn.dataset.val;
      if (chosen.has(val)) {
        chosen.delete(val);
        btn.classList.remove("selected");
      } else {
        chosen.add(val);
        btn.classList.add("selected");
      }
    });
  });

  const checkBtn = modalContent.querySelector("#b-check");
  checkBtn?.addEventListener("click", () => {
    if (checkBtn.dataset.done === "1") {
      borderRound += 1;
      renderBordersGame();
      return;
    }

    const real = new Set(realBorders);
    let hits = 0;
    let wrong = 0;

    chosen.forEach((x) => (real.has(x) ? hits++ : wrong++));
    if (realBorders.length === 0 && chosen.size === 0) hits = 1;

    optBtns.forEach((btn) => {
      btn.disabled = true;
      const val = btn.dataset.val;
      if (chosen.has(val) && real.has(val)) btn.classList.add("hit");
      else if (chosen.has(val) && !real.has(val)) btn.classList.add("miss");
    });

    const lostLife = wrong > 0 || (realBorders.length > 0 && hits === 0);
    if (lostLife) borderLives = Math.max(0, borderLives - 1);

    const gained = Math.max(0, hits * 15 - wrong * 5);
    borderScore += gained;
    localStorage.setItem("border_score", String(borderScore));

    const hudLives = modalContent.querySelector(".border-lives");
    if (hudLives) hudLives.textContent = renderHearts(borderLives);

    const summary = realBorders.length ? realBorders.join(", ") : "Yoxdur (ada ölkəsi)";
    modalContent.querySelector("#b-result").innerHTML =
      `${lostLife ? "💔 Can itirdin!" : "✅ Əla!"} Doğru: <b>${hits}</b>, səhv: <b>${wrong}</b> (+${gained} xal) • Ümumi: <b>${borderScore}</b><br><small style="color:#94a3b8">Sərhədlər: ${summary}</small>`;

    checkBtn.dataset.done = "1";
    checkBtn.textContent = borderLives <= 0 ? "Nəticəyə bax" : "Növbəti sual";
  });
}

// 2. WORLDGUESSR (ANCAQ PEYK XƏRİTƏSİ)
const GEO_TARGETS = [
  { name: "Bakı, Azərbaycan", lat: 40.4093, lon: 49.8671 },
  { name: "İstanbul, Türkiyə", lat: 41.0082, lon: 28.9784 },
  { name: "Paris, Fransa", lat: 48.8566, lon: 2.3522 },
  { name: "Tokio, Yaponiya", lat: 35.6762, lon: 139.6503 },
  { name: "Nyu-York, ABŞ", lat: 40.7128, lon: -74.006 },
  { name: "Roma, İtaliya", lat: 41.9028, lon: 12.4964 },
  { name: "Qahirə, Misir", lat: 30.0444, lon: 31.2357 }
];
let geoScore = Number(localStorage.getItem("geo_score") || 0);

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function renderWorldGuessrGame() {
  const target = GEO_TARGETS[Math.floor(Math.random() * GEO_TARGETS.length)];
  let guess = null;
  let guessMarker = null;
  let resultLayer = null;

  openModal(
    "WorldGuessr — Peyk",
    `
      <p style="margin:0 0 8px;font-size:13px">Hədəf: <b>${target.name}</b> • Rejim: <b>Peyk</b></p>
      <div id="geo-board" style="height:260px;border-radius:12px;border:1px solid #2c3f63;background:#071324;overflow:hidden;margin-bottom:10px"></div>
      <button type="button" id="geo-submit" class="btn-primary" style="width:100%">Təxmin et</button>
      <p id="geo-result" style="margin:10px 0 0;font-size:13px">Peyk xəritəsində bir nöqtə seç • Ümumi xal: <b>${geoScore}</b></p>
    `
  );

  const board = modalContent.querySelector("#geo-board");
  const btn = modalContent.querySelector("#geo-submit");

  if (!window.L || !board) {
    if (board) {
      board.innerHTML = `<div style="padding:16px;font-size:12px;color:#94a3b8">Leaflet yüklənmədi. İnternet bağlantısını yoxla.</div>`;
    }
    return;
  }

  activeMap = L.map(board, { worldCopyJump: true, minZoom: 1, maxZoom: 15 }).setView([28, 22], 2);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    attribution: "&copy; Esri",
    maxZoom: 18
  }).addTo(activeMap);

  setTimeout(() => activeMap?.invalidateSize(), 150);

  activeMap.on("click", (e) => {
    if (btn?.dataset.done === "1") return;
    guess = { lat: e.latlng.lat, lon: e.latlng.lng };
    if (guessMarker) {
      guessMarker.setLatLng(e.latlng);
    } else {
      guessMarker = L.circleMarker(e.latlng, {
        radius: 8,
        color: "#fff",
        weight: 2.5,
        fillColor: "#38bdf8",
        fillOpacity: 1
      }).addTo(activeMap);
    }
  });

  btn?.addEventListener("click", () => {
    if (btn.dataset.done === "1") return renderWorldGuessrGame();
    if (!guess) {
      modalContent.querySelector("#geo-result").textContent = "Əvvəl peyk xəritəsində bir nöqtə seç.";
      return;
    }

    const km = haversineKm(guess.lat, guess.lon, target.lat, target.lon);
    const gained = Math.max(50, Math.round(1000 - km / 20));
    geoScore += gained;
    localStorage.setItem("geo_score", String(geoScore));

    if (activeMap) {
      if (resultLayer) activeMap.removeLayer(resultLayer);
      const targetMarker = L.circleMarker([target.lat, target.lon], {
        radius: 8,
        color: "#fff",
        weight: 2.5,
        fillColor: "#10b981",
        fillOpacity: 1
      }).bindPopup(target.name);
      const line = L.polyline([[guess.lat, guess.lon], [target.lat, target.lon]], {
        color: "#f59e0b",
        weight: 3,
        dashArray: "7 6"
      });
      resultLayer = L.layerGroup([targetMarker, line]).addTo(activeMap);
      targetMarker.openPopup();
      activeMap.fitBounds(line.getBounds().pad(0.35));
    }

    modalContent.querySelector("#geo-result").innerHTML =
      `Məsafə: <b>${km} km</b> (+${gained} xal) • Ümumi: <b>${geoScore}</b>`;
    btn.dataset.done = "1";
    btn.textContent = "Növbəti raund";
  });
}

// 3. WENWARE (TARİX VƏ ZAMAN)
const WEN_DATA = [
  { event: "İlk insanın Aya enişi", year: 1969 },
  { event: "Azərbaycan Xalq Cümhuriyyətinin elanı", year: 1918 },
  { event: "Berlin divarının yıxılması", year: 1989 },
  { event: "Titanic-in batması", year: 1912 }
];
let wenScore = Number(localStorage.getItem("wen_score") || 0);

function renderWenWareGame() {
  const item = WEN_DATA[Math.floor(Math.random() * WEN_DATA.length)];

  openModal(
    "WenWare",
    `
      <p style="margin:0 0 8px">Hadisə: <b>${item.event}</b></p>
      <input id="wen-year" type="number" min="1" max="2026" placeholder="İli yaz (məs: 1969)" style="width:100%;padding:10px;border-radius:8px;border:1px solid #2c3f63;background:#0f172a;color:#f1f5f9;margin-bottom:10px" />
      <button type="button" id="wen-check" class="btn-primary" style="width:100%">Yoxla</button>
      <p id="wen-result" style="margin:10px 0 0;font-size:13px">Ümumi xal: <b>${wenScore}</b></p>
    `
  );

  const btn = modalContent.querySelector("#wen-check");
  btn?.addEventListener("click", () => {
    if (btn.dataset.done === "1") return renderWenWareGame();
    const val = Number(modalContent.querySelector("#wen-year")?.value);
    if (!val) {
      modalContent.querySelector("#wen-result").textContent = "Əvvəl il daxil et.";
      return;
    }
    const diff = Math.abs(val - item.year);
    const gained = Math.max(0, 500 - diff * 10);
    wenScore += gained;
    localStorage.setItem("wen_score", String(wenScore));
    modalContent.querySelector("#wen-result").innerHTML =
      `Düzgün il: <b>${item.year}</b> (fərq: ${diff} il, +${gained} xal) • Ümumi: <b>${wenScore}</b>`;
    btn.dataset.done = "1";
    btn.textContent = "Növbəti sual";
  });
}

document.querySelectorAll(".game-card").forEach((card) => {
  card.addEventListener("click", () => {
    const game = card.dataset.game;
    if (game === "borders") {
      borderLives = 3;
      borderRound = 1;
      return renderBordersGame();
    }
    if (game === "worldguessr") return renderWorldGuessrGame();
    if (game === "wenware") return renderWenWareGame();
  });
});

document.getElementById("quick-play")?.addEventListener("click", () => {
  renderWorldGuessrGame();
});

document.getElementById("btn-about")?.addEventListener("click", () => {
  openModal(
    "Haqqımızda",
    `<p>ƏSAS MENYU — WorldGuessr, WenWare və Bayraq və Sərhədlər mini-oyunları.</p><p style="font-size:12px;color:#94a3b8">Xallar: Xəritə <b>${geoScore}</b> • Tarix <b>${wenScore}</b> • Sərhəd <b>${borderScore}</b></p>`
  );
});

document.getElementById("close-modal")?.addEventListener("click", () => {
  destroyMap();
  modal?.classList.add("hidden");
});

syncUI();