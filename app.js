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

function renderHearts(lives) {
  return "❤️".repeat(lives) + "🖤".repeat(Math.max(0, 3 - lives));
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

// 3. WENWARE — HANSI DAHA ƏVVƏL OLUB? (18 SUAL + 3 CAN)
const WEN_PAIRS = [
  { a: { text: "Oksford Universitetinin qurulması", year: 1096 }, b: { text: "Aztek İmperiyasının yaranması", year: 1428 } },
  { a: { text: "Titanic gəmisinin batması", year: 1912 }, b: { text: "İlk insanın Aya enişi", year: 1969 } },
  { a: { text: "Azərbaycan Xalq Cümhuriyyətinin elanı", year: 1918 }, b: { text: "Türkiyə Cümhuriyyətinin elanı", year: 1923 } },
  { a: { text: "Bakı metrosunun açılışı", year: 1967 }, b: { text: "İlk insanın Aya enişi", year: 1969 } },
  { a: { text: "İlk futbol Dünya Çempionatı", year: 1930 }, b: { text: "İkinci Dünya Müharibəsinin başlanması", year: 1939 } },
  { a: { text: "YouTube-un yaranması", year: 2005 }, b: { text: "İlk iPhone-un təqdimatı", year: 2007 } },
  { a: { text: "İlk e-poçtun göndərilməsi", year: 1971 }, b: { text: "Berlin divarının yıxılması", year: 1989 } },
  { a: { text: "Bakıda ilk neft quyusunun qazılması (Bibiheybət)", year: 1848 }, b: { text: "İlk telefonun ixtirası (A. Bell)", year: 1876 } },
  { a: { text: "Azərbaycanın Eurovision-da qələbəsi", year: 2011 }, b: { text: "Instagram-ın yaranması", year: 2010 } },
  { a: { text: "Mona Liza tablosunun çəkilməsi", year: 1503 }, b: { text: "Şah İsmayıl Xətainin Səfəvilər dövlətini qurması", year: 1501 } },
  { a: { text: "Qız Qalasının tikilməsi (XII əsr)", year: 1150 }, b: { text: "Nizami Gəncəvinin 'Xəmsə'sini tamamlaması", year: 1200 } },
  { a: { text: "Azərbaycanın müstəqilliyini bərpa etməsi", year: 1991 }, b: { text: "İlk Google axtarış sisteminin açılması", year: 1998 } },
  { a: { text: "Faks aparatının ixtirası", year: 1843 }, b: { text: "İlk avtomobilin (Benz) yaradılması", year: 1886 } },
  { a: { text: "Çernobıl faciəsi", year: 1986 }, b: { text: "İnternetin (WWW) ictimaiyyətə açılması", year: 1991 } },
  { a: { text: "Braziliyada Pele ilə ilk Dünya Çempionluğu", year: 1958 }, b: { text: "İlk insanın kosmosa uçuşu (Y. Qaqarin)", year: 1961 } },
  { a: { text: "Microsoft şirkətinin yaranması", year: 1975 }, b: { text: "Apple şirkətinin yaranması", year: 1976 } },
  { a: { text: "Qalileo Qalileyin teleskopla Ayı müşahidə etməsi", year: 1609 }, b: { text: "İsaak Nyutonun 'Qravitasiya' qanununu dərc etməsi", year: 1687 } },
  { a: { text: "İlk 'Titanic' filminin (J. Cameron) çıxışı", year: 1997 }, b: { text: "PlayStation 2-nin satışa çıxması", year: 2000 } }
];

let wenScore = Number(localStorage.getItem("wen_score") || 0);
let wenLives = 3;
let wenStreak = 0;
let wenRound = 1;
let wenPool = [];

function shuffleWenPool() {
  wenPool = [...WEN_PAIRS].sort(() => Math.random() - 0.5);
}

function renderWenWareGame() {
  if (wenLives <= 0) {
    openModal(
      "WenWare — Tarix və Zaman",
      `
        <div class="wen-stage">
          <div class="border-flag-card">
            <div class="border-flag">⏳</div>
            <div>
              <strong>Oyun başa çatdı</strong>
              <div style="font-size:12px;color:#94a3b8">Canların bitdi • Ümumi xal: <b>${wenScore}</b></div>
            </div>
          </div>
          <button type="button" id="wen-restart" class="btn-primary" style="width:100%">Yenidən başla (3 can)</button>
        </div>
      `
    );
    modalContent.querySelector("#wen-restart")?.addEventListener("click", () => {
      wenLives = 3;
      wenStreak = 0;
      wenRound = 1;
      shuffleWenPool();
      renderWenWareGame();
    });
    return;
  }

  if (wenPool.length === 0) shuffleWenPool();
  const pair = wenPool.pop();
  const swap = Math.random() > 0.5;
  const first = swap ? pair.b : pair.a;
  const second = swap ? pair.a : pair.b;
  const earlierKey = first.year < second.year ? "first" : "second";

  openModal(
    "WenWare — Tarix və Zaman",
    `
      <div class="wen-stage">
        <div class="border-hud">
          <span>Raund <b>#${wenRound}</b> • Xal: <b>${wenScore}</b> ${wenStreak >= 2 ? `• 🔥${wenStreak}` : ""}</span>
          <span class="border-lives">${renderHearts(wenLives)}</span>
        </div>
        <p class="wen-question">Hansı hadisə <b>daha əvvəl</b> olub?</p>
        <div class="wen-vs-grid">
          <button type="button" class="wen-card" data-choice="first">
            <span class="wen-card-title">${first.text}</span>
            <span class="wen-card-year" id="wen-year-first">İl: ???</span>
          </button>
          <div class="wen-vs-badge">YOXSA</div>
          <button type="button" class="wen-card" data-choice="second">
            <span class="wen-card-title">${second.text}</span>
            <span class="wen-card-year" id="wen-year-second">İl: ???</span>
          </button>
        </div>
        <button type="button" id="wen-next" class="btn-primary hidden" style="width:100%">Növbəti sual</button>
        <p id="wen-result" class="border-result">İki hadisədən daha köhnə olanına toxun.</p>
      </div>
    `
  );

  const cards = Array.from(modalContent.querySelectorAll(".wen-card"));
  const nextBtn = modalContent.querySelector("#wen-next");
  const resultEl = modalContent.querySelector("#wen-result");

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      if (card.disabled) return;
      const choice = card.dataset.choice;
      const isCorrect = choice === earlierKey;

      cards.forEach((c) => {
        c.disabled = true;
        if (c.dataset.choice === earlierKey) c.classList.add("hit");
        else if (c.dataset.choice === choice && !isCorrect) c.classList.add("miss");
      });

      modalContent.querySelector("#wen-year-first").textContent = `İl: ${first.year}`;
      modalContent.querySelector("#wen-year-second").textContent = `İl: ${second.year}`;

      if (isCorrect) {
        wenStreak += 1;
        const gained = 100 + Math.min(wenStreak, 5) * 20;
        wenScore += gained;
        resultEl.innerHTML = `✅ Doğru! (+${gained} xal${wenStreak >= 2 ? `, seriya 🔥${wenStreak}` : ""}) • Fərq: <b>${Math.abs(first.year - second.year)} il</b>`;
      } else {
        wenStreak = 0;
        wenLives = Math.max(0, wenLives - 1);
        resultEl.innerHTML = `💔 Səhv! Can itirdin • Fərq: <b>${Math.abs(first.year - second.year)} il</b>`;
      }

      localStorage.setItem("wen_score", String(wenScore));
      const hudLives = modalContent.querySelector(".border-lives");
      if (hudLives) hudLives.textContent = renderHearts(wenLives);

      nextBtn?.classList.remove("hidden");
      nextBtn.textContent = wenLives <= 0 ? "Nəticəyə bax" : "Növbəti sual";
    });
  });

  nextBtn?.addEventListener("click", () => {
    wenRound += 1;
    renderWenWareGame();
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
    if (game === "wenware") {
      wenLives = 3;
      wenStreak = 0;
      wenRound = 1;
      shuffleWenPool();
      return renderWenWareGame();
    }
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