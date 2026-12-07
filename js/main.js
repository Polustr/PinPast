// === СТИЛИ КАРТ ===
const MAP_STYLES = {
    stadia_alidade: {
        name: 'Stadia Alidade Smooth',
        url: 'https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png',
        attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://stadiamaps.com/">Stadia Maps</a>'
    },
    osm: {
        name: 'OpenStreetMap Standard',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    },
    dark: {
        name: 'Esri Dark Gray',
        layers: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
        ],
        attr: '&copy; <a href="https://www.esri.com/">Esri</a>'
    },
    opentopomap: {
        name: 'OpenTopoMap',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attr: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
    },
    esri: {
        name: 'Esri World Street Map',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        attr: '&copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics'
    },
    sat: {
        name: 'Esri Спутник',
        layers: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'
        ],
        attr: '&copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics'
    }
};
let currentStyle = 'osm';
let currentTileLayer = null;

// === ЗВУК ВКЛ/ВЫКЛ ===
let soundEnabled = true;
function syncSoundUI() {
    const cb = document.getElementById('sound-toggle-checkbox');
    if (cb) cb.checked = soundEnabled;
    syncThemeIcons(document.body.classList.contains('theme-retro'));
}
function toggleSound() {
    soundEnabled = !soundEnabled;
    syncSoundUI();
    try { localStorage.setItem('soundEnabled', soundEnabled); } catch(e) {}
}

// Модифицируем playSfx
function playSfx(name) {
    if (!sfxReady || !SFX[name] || !soundEnabled) return;
    try { SFX[name].currentTime = 0; SFX[name].play().catch(() => {}); } catch(e) {}
}
let drawTileLayer = null;

// === ЗВУКИ ===
const SFX = {};
const SFX_LIST = ['click','hint','bad','good','great','next','round-bad','round-great','fanfare']; // фанфары Золотого Пина
let sfxReady = false;
function initSfx() {
    SFX_LIST.forEach(name => {
        SFX[name] = new Audio('sounds/' + name + '.mp3');
        SFX[name].preload = 'auto';
        SFX[name].volume = 0.6;
    });
    sfxReady = true;
}
initSfx();

// === ЛОГОТИП ПОД ТЕМУ (ретро — синий) ===
function syncBrandLogo() {
    const logo = document.querySelector('.brand-logo');
    if (!logo) return;
    const retro = document.body.classList.contains('theme-retro');
    const want = retro ? 'images/pinpast-logo-blue.png' : 'images/pinpast-logo.png';
    if (!logo.src.endsWith(retro ? 'pinpast-logo-blue.png' : 'pinpast-logo.png')) logo.src = want;
    syncThemeIcons(retro);
}

// === ИКОНКИ ПОД ТЕМУ (ретро — отдельные файлы) ===
function themeIcon(name) {
    const retro = document.body.classList.contains('theme-retro');
    return `images/${name}${retro ? '-retro' : ''}.png`;
}
function syncThemeIcons(retro) {
    const snd = document.getElementById('sound-img');
    if (snd) snd.src = retro
        ? (soundEnabled ? 'images/sound-on-retro.png' : 'images/sound-off-retro.png')
        : (soundEnabled ? 'images/sound-on.png' : 'images/sound-off.png');
    const mask = document.getElementById('theme-img');
    if (mask) mask.src = retro ? 'images/mask-retro.png' : 'images/mask.png';
    const pm = document.getElementById('photo-mode-img');
    if (pm) pm.src = retro ? 'images/camera-retro.png' : 'images/camera.png';
    const pt = document.getElementById('paint-mode-img');
    if (pt) pt.src = retro ? 'images/pallette-retro.png' : 'images/pallette-gray.png';
    const poly = document.getElementById('draw-area-img');
    if (poly) poly.src = retro ? 'images/poligon-retro.png' : 'images/poligon.png';
    const pencil = document.getElementById('draw-title-img');
    if (pencil) pencil.src = retro ? 'images/pencil-retro.png' : 'images/pencil.png';
    const cal = document.querySelector('#photo-info .meta-icon');
    if (cal) cal.src = retro ? 'images/calandar-retro.png' : 'images/calandar.png';
}

// === ПЕРЕОПРЕДЕЛЕНИЕ: пунктирная обводка районов без заливки ===
function showDistrictBoundary(mapObj, names) {
    const list = names.includes('all') ? ['all'] : names;
    const isRetro = document.body.classList.contains('theme-retro');
    list.forEach(dName => {
        if (!DISTRICTS[dName]) return;
        const coords = DISTRICTS[dName].polygon.map(c => [c[1], c[0]]);
        const col = isRetro ? '#4d84f5' : '#38bdf8';
        const b = L.polygon(coords, {
            color: col, weight: 4, opacity: 0.9,
            fillColor: col, fillOpacity: 0.07,
            dashArray: '10, 7'
        }).addTo(mapObj);
        districtBoundaries.push(b);
    });
}

// === ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ===
let currentPhoto = null;
let map = null;
let score = 0;
let correctMarker = null;
let mapInfoMarker = null;
let mapInfoAllowed = false;
let mapInfoBound = false;
let playerMarker = null;
let photoModal = null;
let minYearInput = null;
let maxYearInput = null;
let districtModal = null;
let openModalBtn = null;
let selectedDistricts = ['all']; // Массив выбранных районов, по умолчанию "Весь город"
let districtBoundaries = []; // Для хранения границ районов

// Переменные для защиты от устаревших ответов (Race Condition)
let currentRoundId = 0;

// === ПЕРЕМЕННЫЕ ДЛЯ РИСОВАНИЯ ОБЛАСТИ ===
let drawMap = null;           // Вторая карта для рисования
let drawnPoints = [];          // Точки полигона пользователя

// === ПЕРЕМЕННЫЕ ТУРНИРА И ПОПЫТОК ===
let gameMode = 'single';     // 'single' (1 попытка) или 'double' (2 попытки)
let roundCount = 1;          // 1, 5 или 10
// === ВЕРНИСАЖ: раунд-сюрприз с картиной в турнире x10 ===
let vernisazhRound = 0;      // номер фото-сюрприза (2..10), 0 = нет сюрприза
let isVernisazh = false;     // текущий раунд — сюрприз с удвоением
let photoType = 'photo';     // режим: 'photo' | 'painting'
let roundIsPainting = false; // текущий раунд — картина (сюприз или полнорежим)
function pickVernisazh() {
    vernisazhRound = (roundCount === 10) ? (2 + Math.floor(Math.random() * 9)) : 0;
}
let currentRoundPhoto = 0;   // Текущий номер фото в турнире
let totalRoundScore = 0;     // Сумма очков за текущий турнир
let roundPhotoResults = [];  // Результаты каждого фото
let currentAttempt = 1;      // Номер текущей попытки (1 или 2)
let hintCircle = null;       // Круг-подсказка для 2-й попытки
let isRoundLocked = false;   // Блокировка кликов после ответа
let drawnMarkers = [];         // Маркеры точек (визуальные)
let drawnPoly = null;          // Сам полигон (линии)
let customPolygonCoords = null; // Сохраненные координаты [lon, lat] для игры
const MAX_DRAW_POINTS = 32;     // Предел вершин при рисовании области

// === ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ===

// Клон getRandomPhoto, который принимает точку центра снаружи (для кастомных полигонов)
// Ретраи и на сетевых ошибках (холодный старт), с паузами и расширением лет
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function getRandomPhotoWithCenter(center, tries = 0, roundId = -1, wantPainting = false) {
    document.getElementById('loading').style.display = 'block';
    try {
        // Центр обязан быть парой чисел, иначе API вернёт пустоту навсегда
        if (!center || !isFinite(center[0]) || !isFinite(center[1])) {
            console.warn('[API] Битый центр, беру центр города');
            center = [59.9388, 30.3150];
        }
        let minYear = parseInt(minYearInput.value);
        let maxYear = parseInt(maxYearInput.value);
        // Вернисаж: годы как на ресурсе, тип — картины
        const wantPaint = wantPainting === true;
        let reqType = 'photo';
        if (wantPaint) { minYear = -100; maxYear = 1980; reqType = 'painting'; }
        // После нескольких пустых выдач расширяем годы до полных (иначе вечное висение)
        if (tries >= 4 && !wantPaint) { minYear = 1826; maxYear = 2000; }
        // Если играем на кастомной карте, радиус поиска меньше, чтобы не вылетать за её пределы
        const distance = customPolygonCoords ? 2000 : 3000;

        const params = {
            geo: center,
            year: minYear,
            year2: maxYear,
            limit: 30,
            distance: distance,
            type: reqType,
            fields: ['r', 'cam', 'lens', 'focal', 'dir', 'year', 'title', 'file', 'geo']
        };

        const url = `https://api.pastvu.com/api2?method=photo.giveNearestPhotos&params=${encodeURIComponent(JSON.stringify(params))}`;
        let data = null;
        try {
            const res = await fetch(url);
            data = await res.json();
        } catch (e) {
            // Сетевая ошибка (холодный старт, обрыв) — тоже повтор, а не падение
            console.warn(`[API] Сеть упала, повтор ${tries + 1}`);
        }
        if (!data?.result?.photos?.length) {
            if (tries >= 7) throw new Error('PastVu: пусто для этих фильтров');
            console.warn(`[API] Пустая выдача, повтор ${tries + 1}`);
            await sleep(400 + tries * 300);
            return getRandomPhotoWithCenter(center, tries + 1, roundId, wantPainting);
        }

        return data.result.photos[Math.floor(Math.random() * data.result.photos.length)];
    } finally {
        // Прячем спиннер только своего раунда, чужой не трогаем
        if (roundId < 0 || roundId === currentRoundId) {
            document.getElementById('loading').style.display = 'none';
        }
    }
}

// === ФУНКЦИЯ: получить случайное фото ===
async function getRandomPhoto() {
    document.getElementById('loading').style.display = 'block';
    try {
        const center = getRandomCityPoint();
        console.log('[API] Данные из первого запроса (r - регион):', center.r); // center будет объектом здесь, если getRandomCityPoint вернет полный ответ? Нет, center это координаты.
        
        // Логика getRandomCityPoint реализована в districts.js, она просто возвращает [lat, lon]
        // Запрос к API делаем здесь
        const minYear = parseInt(minYearInput.value);
        const maxYear = parseInt(maxYearInput.value);
        const distance = selectedDistricts.includes('all') ? 5000 : 3000;
        
        const params = {
            geo: center,
            year: minYear,
            year2: maxYear,
            limit: 30,
            distance: distance,
            fields: ['r', 'cam', 'lens', 'focal', 'dir', 'year', 'title', 'file', 'geo']
        };
        
        const url = `https://api.pastvu.com/api2?method=photo.giveNearestPhotos&params=${encodeURIComponent(JSON.stringify(params))}`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (!data.result?.photos?.length) {
            console.warn('Нет фото — пробую ещё раз...');
            return getRandomPhoto(); // рекурсия
        }
        
        const photos = data.result.photos;
        return photos[Math.floor(Math.random() * photos.length)];
        
    } finally {
        document.getElementById('loading').style.display = 'none';
    }
}

// === ФУНКЦИЯ: URL изображения ===
function getPhotoUrl(file) {
    const clean = file?.startsWith('/') ? file.slice(1) : file;
    return clean ? `https://pastvu.com/_p/a/${clean}` : 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27400%27 height=%27300%27%3E%3Crect width=%27400%27 height=%27300%27 fill=%27%231e293b%27/%3E%3Ctext x=%27200%27 y=%27155%27 font-family=%27sans-serif%27 font-size=%2718%27 fill=%27%2394a3b8%27 text-anchor=%27middle%27%3E%D0%97%D0%B0%D0%B3%D1%80%D1%83%D0%B7%D0%BA%D0%B0...%3C/text%3E%3C/svg%3E';
}

// === ФУНКЦИЯ: Получить название района по координатам (OpenStreetMap) ===
async function getDistrictName(lat, lon) {
    console.log(`>>> ЗАПУСК ФУНКЦИИ getDistrictName (${lat}, ${lon})`);
    
    async function tryZoom(zoomLevel) {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=${zoomLevel}&accept-language=ru`;
        console.log(`>>> Попытка zoom=${zoomLevel}`);
        
        try {
            const res = await fetch(url);
            if (!res.ok) return null;
            const data = await res.json();

            if (!data || !data.address) return null;
            
            // Ищем район
            let district = data.address.city_district 
                         || data.address.suburb 
                         || data.address.town;

            if (district) {
                // Название пишется как пришло из OSM, без чистки слов
                console.log(`>>> НАЙДЕНО (zoom ${zoomLevel}): ${district}`);
                return district;
            }
            return null;
        } catch (e) {
            return null;
        }
    }

    // Стратегия: Сначала 12 (уровень района), потом 13 (локация)
    let result = await tryZoom(12);
    if (!result) {
        result = await tryZoom(13);
    }

    return result || "Неизвестно";
}

// === ИНИЦИАЛИЗАЦИЯ КАРТЫ ===
// === ИНИЦИАЛИЗАЦИЯ КАРТЫ: стили из нескольких слоёв ===
function createTileLayer(styleKey) {
    const s = MAP_STYLES[styleKey] || MAP_STYLES.esri;
    const urls = s.layers || [s.url];
    const layers = urls.map(u => L.tileLayer(u, { attribution: s.attr, opacity: 1 }));
    return layers.length > 1 ? L.layerGroup(layers) : layers[0];
}

function switchMapStyle(styleKey) {
    if (!MAP_STYLES[styleKey]) return;
    currentStyle = styleKey;
    // Основная карта
    if (map && currentTileLayer) {
        map.removeLayer(currentTileLayer);
        currentTileLayer = createTileLayer(styleKey).addTo(map);
    }
    // Карта рисования (если создана)
    if (drawMap && drawTileLayer) {
        drawMap.removeLayer(drawTileLayer);
        drawTileLayer = createTileLayer(styleKey).addTo(drawMap);
    }
    // Сохраняем выбор
    try { localStorage.setItem('mapStyle', styleKey); } catch(e) {}
}

function initMap() {
    map = L.map('map').setView([59.9388, 30.3150], 12);

    // Восстанавливаем сохранённый стиль или Esri по умолчанию
    try {
        currentStyle = localStorage.getItem('mapStyle');
        const VISIBLE_STYLES = ['osm', 'esri', 'dark', 'opentopomap', 'sat'];
        if (!VISIBLE_STYLES.includes(currentStyle)) currentStyle = 'osm';
    } catch(e) { currentStyle = 'osm'; }
    currentTileLayer = createTileLayer(currentStyle).addTo(map);

    initMarkers();
    map.on('click', e => onMapClick(e.latlng));
    // пока открыт попап, выпадайка стиля карты уступает ему место (если они пересеклись)
    map.on('popupopen', () => {
        const sec = document.querySelector('.map-section');
        const sel = document.getElementById('map-style-select');
        if (!sec || !sel) return;
        requestAnimationFrame(() => {
            const pop = map.getContainer().querySelector('.leaflet-popup');
            if (!pop) return;
            const a = pop.getBoundingClientRect();
            const b = sel.getBoundingClientRect();
            const hit = !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
            sec.classList.toggle('popup-open', hit);
        });
    });
    map.on('popupclose', () => {
        const sec = document.querySelector('.map-section');
        if (sec) sec.classList.remove('popup-open');
    });
}

// === ИНИЦИАЛИЗАЦИЯ МАРКЕРОВ ===
function initMarkers() {
    const correctIcon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        shadowSize: [41, 41]
    });
    
    correctMarker = L.marker([0,0], { icon: correctIcon });
    
    const playerIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
        shadowAnchor: [13, 41]
    });
    
    playerMarker = L.marker([0, 0], {
        icon: playerIcon,
        draggable: true
    });
}

// === ФУНКЦИЯ: инициализация модального окна фото ===
function initPhotoModal() {
    photoModal = document.getElementById('photo-modal');
    const closeBtn = document.querySelector('.close-btn');
    const modalPhoto = document.getElementById('modal-photo');
    const modalZoomWrap = document.getElementById('modal-zoom-wrap');
    
    modalPhoto.style.cursor = 'grab';
    if (modalZoomWrap) modalZoomWrap.style.transition = 'transform 0.1s';
    modalPhoto.style.transformOrigin = 'center';
    
    let isDragging = false;
    let startX, startY;
    let translateX = 0, translateY = 0;
    let scale = 1;
    let dragSpeed = 0.5;
    
    closeBtn.onclick = closePhotoModal;
    
    photoModal.onclick = function(e) {
        if (e.target === photoModal) closePhotoModal();
    };
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && photoModal.style.display === 'flex') {
            resetModal();
            closePhotoModal();
        }
    });
    
    modalPhoto.addEventListener('wheel', function(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        scale = Math.max(1, Math.min(scale * delta, 5));
        if (scale === 1) resetModal();
        else if (modalZoomWrap) modalZoomWrap.style.transform = `scale(${scale}) translate(${translateX}px, ${translateY}px)`;
    });
    
    modalPhoto.addEventListener('mousedown', e => {
        if (scale > 1) {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            modalPhoto.style.cursor = 'grabbing';
            e.preventDefault();
        }
    });
    
    document.addEventListener('mousemove', e => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        translateX += dx * dragSpeed;
        translateY += dy * dragSpeed;
        if (modalZoomWrap) modalZoomWrap.style.transform = `scale(${scale}) translate(${translateX}px, ${translateY}px)`;
        startX = e.clientX;
        startY = e.clientY;
    });
    
    document.addEventListener('mouseup', () => {
        isDragging = false;
        if (scale > 1) modalPhoto.style.cursor = 'grab';
    });
    
    function resetModal() {
        scale = 1;
        translateX = 0;
        translateY = 0;
        if (modalZoomWrap) modalZoomWrap.style.transform = 'scale(1)';
        modalPhoto.style.cursor = 'grab';
    }
    
    closeBtn.onclick = function() {
        resetModal();
        closePhotoModal();
    };
}

function openPhotoModal(src) {
    document.getElementById('modal-photo').src = src;
    photoModal.style.display = 'flex';
    setTimeout(() => { photoModal.style.opacity = '1'; }, 10);
}

function closePhotoModal() {
    photoModal.style.opacity = '0';
    setTimeout(() => { photoModal.style.display = 'none'; }, 300);
}

// === ФУНКЦИЯ: инициализация модального окна выбора районов ===
function initDistrictModal() {
    districtModal = document.getElementById('district-modal');
    openModalBtn = document.getElementById('open-district-modal');
    const closeModalBtn = document.querySelector('.close-modal');
    const applyBtn = document.getElementById('apply-districts');
    const selectAllBtn = document.getElementById('select-all-districts');
    const deselectAllBtn = document.getElementById('deselect-all-districts');
    const selectedCountEl = document.getElementById('selected-count');
    
    openModalBtn.addEventListener('click', function() {
        districtModal.style.display = 'flex';
        setTimeout(() => { districtModal.style.opacity = '1'; }, 10);
        document.querySelectorAll('input[name="district"]').forEach(checkbox => {
            checkbox.checked = selectedDistricts.includes(checkbox.value);
        });
        updateSelectedCount();
    });
    
    closeModalBtn.addEventListener('click', closeDistrictModal);
    districtModal.addEventListener('click', function(e) {
        if (e.target === districtModal) closeDistrictModal();
    });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && districtModal.style.display === 'flex') closeDistrictModal();
    });
    
    selectAllBtn.addEventListener('click', function() {
        document.querySelectorAll('input[name="district"]').forEach(checkbox => {
            checkbox.checked = true;
        });
        updateSelectedCount();
    });
    
    deselectAllBtn.addEventListener('click', function() {
        document.querySelectorAll('input[name="district"]').forEach(checkbox => {
            checkbox.checked = false;
        });
        document.querySelector('input[name="district"][value="all"]').checked = true;
        updateSelectedCount();
    });
    
    applyBtn.addEventListener('click', function() {
        const checkedCheckboxes = document.querySelectorAll('input[name="district"]:checked');
        if (document.querySelector('input[name="district"][value="all"]:checked')) {
            selectedDistricts = ['all'];
            // При выборе "Весь город" сбрасываем кастомный полигон
            customPolygonCoords = null;
        } else {
            selectedDistricts = Array.from(checkedCheckboxes).map(cb => cb.value).filter(value => value !== 'all');
            if (selectedDistricts.length === 0) {
                selectedDistricts = ['all'];
                document.querySelector('input[name="district"][value="all"]').checked = true;
            }
            customPolygonCoords = null;
        }
        closeDistrictModal();
        startRound();
    });
    
    document.querySelectorAll('input[name="district"]').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            if (this.value === 'all') {
                if (this.checked) {
                    document.querySelectorAll('input[name="district"]').forEach(cb => { if (cb.value !== 'all') cb.checked = false; });
                } else {
                    document.querySelector('input[name="district"][value="petrogradka"]').checked = true;
                }
            } else {
                if (this.checked) document.querySelector('input[name="district"][value="all"]').checked = false;
                const otherChecked = document.querySelectorAll('input[name="district"]:checked').length;
                if (otherChecked === 0) document.querySelector('input[name="district"][value="all"]').checked = true;
            }
            updateSelectedCount();
        });
    });
    
    function updateSelectedCount() {
        const count = document.querySelectorAll('input[name="district"]:checked').length;
        selectedCountEl.textContent = count;
    }
}

function closeDistrictModal() {
    districtModal.style.opacity = '0';
    setTimeout(() => { districtModal.style.display = 'none'; }, 300);
}

// === ПОДСЧЁТ ОЧКОВ (мягкая шкала, промах = +10 утешительных) ===
function calculatePoints(dist, attemptNum) {
    let pts;
    if (dist <= 100) pts = 1000;
    else if (dist <= 250) pts = 800;
    else if (dist <= 500) pts = 600;
    else if (dist <= 1000) pts = 400;
    else if (dist <= 2000) pts = 200;
    else if (dist <= 5000) pts = 100;
    else pts = 10; // утешительные вместо штрафа

    let bonus = 0;
    let bonusLabel = '';

    // Надбавка за точность 1-й попытки (Любитель); верхняя ступень — Золотой Пин
    if (gameMode === 'double' && attemptNum === 1) {
        if (dist <= 10) { bonus = 2000; bonusLabel = 'Золотой Пин'; }
        else if (dist <= 150) { bonus = 200; bonusLabel = 'Снайпер!'; }
        else if (dist <= 500) { bonus = 100; bonusLabel = 'Метко!'; }
        else if (dist <= 1000) { bonus = 50; bonusLabel = 'Неплохо!'; }
    }

    // Золотой Пин на 2-й попытке Любителя — только за ≤1 м
    if (gameMode === 'double' && attemptNum === 2 && dist <= 1) {
        bonus = 2000; bonusLabel = 'Золотой Пин';
    }

    // Бонусы Знатока: одна попытка — ювелирная точность
    if (gameMode === 'single') {
        if (dist <= 10) { bonus = 2000; bonusLabel = 'Золотой Пин'; }
        else if (dist <= 25) { bonus = 700; bonusLabel = 'Ювелирно!'; }
        else if (dist <= 50) { bonus = 300; bonusLabel = 'Блестяще!'; }
    }

    // Вторая попытка без штрафа — полные очки
    return { pts, bonus, bonusLabel };
}

// === ОЦЕНКА ЗА КЛИК (слова вместо тишины) ===
const CLICK_GRADES = [
    { max: 150, text: 'Отлично!', color: '#21b55a' },
    { max: 500, text: 'Хорошо', color: '#38bdf8' },
    { max: 2000, text: 'Неплохо', color: '#7dd3fc' },
    { max: Infinity, text: 'Бывает!', color: '#94a3b8' }
];
function clickGrade(dist) {
    return CLICK_GRADES.find(g => dist <= g.max) || CLICK_GRADES[CLICK_GRADES.length - 1];
}

// === ПОЯСНЕНИЯ К БОНУСАМ ===
const BONUS_HINTS = {
    'Снайпер!': 'Бонус за точность: первая попытка, дистанция до 150 м',
    'Метко!': 'Бонус за точность: первая попытка, дистанция до 500 м',
    'Неплохо!': 'Бонус за точность: первая попытка, дистанция до 1000 м',
    'Золотой Пин': 'Супер-бонус за точность: Знаток — до 10 м, Любитель — до 10 м на 1-й или до 1 м на 2-й попытке',
    'Ювелирно!': 'Бонус Знатока: одна попытка, дистанция до 25 м',
    'Блестяще!': 'Бонус Знатока: одна попытка, дистанция до 50 м'
};
function bonusTitle(label) {
    return BONUS_HINTS[label] || 'Бонус за точность первой попытки';
}

// === ВЕРНИСАЖ: рама, бейдж, сплэш ===
let vernisazhTimer = null;
function applyVernisazhLook() {
    const frame = document.querySelector('.photo-frame-inner');
    if (frame) frame.classList.toggle('vernisazh-frame', roundIsPainting);
    const badge = document.getElementById('x2-badge');
    if (badge) badge.style.display = isVernisazh ? 'inline' : 'none';
    const splash = document.getElementById('vernisazh-splash');
    if (vernisazhTimer) { clearTimeout(vernisazhTimer); vernisazhTimer = null; }
    if (!splash) return;
    if (isVernisazh) {
        splash.style.display = 'block';
        vernisazhTimer = setTimeout(() => { splash.style.display = 'none'; }, 4000);
    } else {
        splash.style.display = 'none';
    }
}

// === ЗОЛОТОЙ ПИН: фанфары и приз ===
let goldTimer = null;
function showGoldPin() {
    const modal = document.getElementById('gold-modal');
    if (!modal) return;
    closeAllModals('gold-modal');
    modal.style.display = 'flex';
    setTimeout(() => { modal.style.opacity = '1'; }, 10);
    playSfx('fanfare');
}
function hideGoldPin() {
    if (goldTimer) { clearTimeout(goldTimer); goldTimer = null; }
    const modal = document.getElementById('gold-modal');
    if (!modal || modal.style.display === 'none') return;
    modal.style.opacity = '0';
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}

// === ЧИП РАУНДА ===
function updateRoundChip(completed, total) {
    const chip = document.getElementById('round-chip');
    if (!chip) return;
    const cur = total > 1 ? Math.min(completed + 1, total) : 1;
    const tot = total > 1 ? total : 1;
    chip.innerHTML = `РАУНД<span class="chip-nums">${cur}/${tot}</span>`; // отступ между словом и цифрами — .chip-nums
}

// === ДИНАМИЧЕСКИЙ ФИТ КАРТЫ ===
// Замеряем ЖИВУЮ высоту окна (window.innerHeight — это уже чистая видимая
// высота: без панелей браузера, в F11 — полная, при зуме — меньше в CSS-px)
// и высоту левой колонки. Карте ставим МАКСИМАЛЬНУЮ высоту, при которой
// кнопки под ней вровень с низом левого контейнера и страница без скролла.
// Пересчёт: старт, ресайз окна (F11/панели/зум — браузер сам шлёт resize),
// смена DPR, загрузка каждого фото, смена темы.
// Крутилки: FIT_MIN_PX (карту ниже не опускаем) и FIT_EXTRA_PX (запас).
const FIT_MIN_PX = 260;
const FIT_EXTRA_PX = 24;
let fitTimer2 = 0;

// === ГЛОБАЛЬНЫЙ ФИТ ПО ВЫСОТЕ ОКНА ===
// Если левая колонка выше видимой области, уменьшаем весь интерфейс
// через CSS zoom — как уменьшение масштаба браузера.
// Ширина при этом остаётся прежней: zoom пересчитывает layout.
let uiZoom = 1;
let fitLockUntil = 0; // пока идёт наша же перестройка — ResizeObserver не дёргаем
function fitUiScale() {
    const cont = document.querySelector('.container');
    if (!cont) return;
    if (!window.matchMedia || !window.matchMedia('(min-width: 1000px)').matches) { cont.style.zoom = ''; cont.style.maxWidth = ''; uiZoom = 1; return; } // мобильная версия — отдельно
    const canZoom = (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '0.9'));
    if (!canZoom) { uiZoom = 1; return; }
    const cs = getComputedStyle(document.body);
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const avail = window.innerHeight - pad - 2; // 2px запас от пиксельного округления (иначе 1px скролл)
    if (avail < 200) return;
    const z = parseFloat(getComputedStyle(cont).zoom) || 1;
    const h = cont.getBoundingClientRect().height;
    if (!h) return;
    // Масштаб считается сразу от натуральной (незумированной) высоты.
    // Один расчёт — одно значение: итеративного подбора нет, дрожания нет.
    const natural = h / z;
    const nz = Math.max(0.65, Math.min(1, avail / natural));
    const newH = natural * nz;
    // мёртвая зона: сжимаем, только если не влезаем больше 2px;
    // растягиваем, только если освободилось больше 12px
    if (h - newH <= 2 && newH - h <= 12) { uiZoom = z; return; }
    // масштаб уже практически тот же — не трогаем вёрстку
    if (Math.abs(nz - z) < 0.005) { uiZoom = z; return; }
    cont.style.zoom = nz.toFixed(3);
    cont.style.maxWidth = (1580 / nz).toFixed(1) + 'px'; // ширина не «худеет» вместе с зумом
    uiZoom = nz;
    fitLockUntil = Date.now() + 250;
}

function fitMapHeight() {
    const mapEl = document.getElementById('map');
    if (!mapEl) return;
    if (!window.matchMedia || !window.matchMedia('(min-width: 1000px)').matches) { mapEl.style.height = ''; return; } // мобильная версия — CSS-колонка
    const photoCol = document.querySelector('.photo-section');
    const mapCol = document.querySelector('.map-section');
    if (!photoCol || !mapCol) return;
    // offsetHeight — в layout-пикселях (без зума), rect — с зумом.
    // Считаем всё в layout-пикселях, иначе при zoom<1 единицы смешиваются.
    const z = uiZoom || 1;
    const others = mapCol.offsetHeight - mapEl.offsetHeight; // селект+подписи+кнопки+гэпы
    const photoH = photoCol.offsetHeight;
    const target = photoH - others; // кнопки вровень с низом левого контейнера
    // при зуме <1 колонка уже вписана в окно — запас не нужен, иначе карта короче левой
    const extra = z < 0.995 ? 0 : FIT_EXTRA_PX;
    const cap = (window.innerHeight - 40) / z - others - extra; // 40 = паддинги body (вне зума)
    const h = Math.max(FIT_MIN_PX, Math.min(target, cap));
    const rounded = Math.round(h);
    // та же высота — не трогаем карту, иначе ResizeObserver заводит качели
    const cur = parseFloat(mapEl.style.height) || 0;
    if (Math.abs(rounded - cur) < 2) return;
    mapEl.style.height = rounded + 'px';
    if (typeof map !== 'undefined' && map && map.invalidateSize) { try { map.invalidateSize(); } catch(e){} }
}
// Два прохода «масштаб → карта»: карта может оказаться выше левой колонки
// и сама диктовать высоту контейнера.
// Доборного сжатия по scrollHeight здесь нет: оно спорило с fitUiScale
// (сжали → масштаб вернул рост → снова скролл) и на телефонах уменьшало
// всю вёрстку до минимума.
function fitLayout() {
    fitUiScale();
    fitMapHeight();
    fitUiScale();
    fitMapHeight();
}
// setTimeout, а не rAF: rAF душится в фоне.
function fitMapHeightSoon() {
    clearTimeout(fitTimer2);
    fitTimer2 = setTimeout(fitLayout, 30);
}

// Только высота карты. Масштаб здесь не трогаем: ResizeObserver видит
// и наши собственные изменения, и совместный пересчёт уходит в качели.
function fitMapOnlySoon() {
    clearTimeout(fitTimer2);
    fitTimer2 = setTimeout(function() {
        if (Date.now() < fitLockUntil) return;
        fitMapHeight();
    }, 30);
}

// === ФОТО-ПОДСКАЗКИ (макс. 3 по очереди, −50 очков каждая) ===
const HINT_MAX = 3;
const HINT_COST = 50;
const HINT_PRICES = [0, 50, 100]; // прогрессивная цена за 1-ю/2-ю/3-ю
const HINT_NEAR_M = 500;
const HINT_MID_M = 1000;
const HINT_FAR_M = 5000;
let hintTiers = { near: [], mid: [], far: [] };
let currentBelt = null;
let currentHint = null;
let hintGallery = [];
let hintsUsed = 0;
let hintsLoaded = false;

function hintDirName(dir) {
    const dirMap = { 'n': 1, 'ne': 2, 'e': 3, 'se': 4, 's': 5, 'sw': 6, 'w': 7, 'nw': 8 };
    const names = ['Север', 'Северо-восток', 'Восток', 'Юго-восток', 'Юг', 'Юго-запад', 'Запад', 'Северо-запад'];
    let d = dir;
    if (typeof d === 'string') d = dirMap[d.toLowerCase()] || 0;
    return (typeof d === 'number' && d >= 1 && d <= 8) ? names[d - 1] : '—';
}

function resetHints() {
    hintTiers = { near: [], mid: [], far: [] };
    currentBelt = null;
    currentHint = null;
    hintGallery = [];
    hintsUsed = 0;
    hintsLoaded = false;
    const btn = document.getElementById('btn-hint');
    if (btn) btn.classList.remove('disabled');
    const gal = document.getElementById('hint-gallery');
    if (gal) { gal.innerHTML = ''; gal.style.display = 'none'; }
}

async function loadHintPhotos() {
    hintsLoaded = true;
    hintTiers = { near: [], mid: [], far: [] };
    if (!currentPhoto) return;
    let minYear = parseInt(minYearInput.value);
    let maxYear = parseInt(maxYearInput.value);
    let hintType = 'photo';
    if (roundIsPainting) { minYear = -100; maxYear = 1980; hintType = 'painting'; }
    const center = L.latLng(currentPhoto.geo[0], currentPhoto.geo[1]);
    // Картины: giveNearestPhotos тип не фильтрует — берём через getByBounds
    if (roundIsPainting) {
        const list = await getPaintingsByBounds(currentPhoto.geo, minYear, maxYear);
        // без дедупликации по координате: в центре города она съедает список
        const sorted = list
            .filter(p => p.file && p.geo && p.cid !== currentPhoto.cid)
            .map(p => { p._d = L.latLng(p.geo[0], p.geo[1]).distanceTo(center); return p; })
            .sort((a, b) => a._d - b._d);
        for (const p of sorted) {
            hintTiers[p._d <= HINT_NEAR_M ? 'near' : (p._d <= HINT_MID_M ? 'mid' : 'far')].push(p);
        }
        return;
    }
    try {
        // Лимит 30 — максимум API. Дедупликации по координате нет:
        // в центре города десятки фото попадают в одну ячейку ~100 м,
        // и пояса показывали бы «(1)» и «(0)». Загадка отсекается по cid.
        const params = {
            geo: currentPhoto.geo,
            except: currentPhoto.cid,
            year: minYear,
            year2: maxYear,
            limit: 30,
            distance: HINT_FAR_M,
            type: hintType
        };
        const url = `https://api.pastvu.com/api2?method=photo.giveNearestPhotos&params=${encodeURIComponent(JSON.stringify(params))}`;
        const res = await fetch(url);
        const data = await res.json();
        for (const p of (data.result?.photos || [])) {
            if (!p.file || !p.geo || p.cid === currentPhoto.cid) continue;
            p._d = L.latLng(p.geo[0], p.geo[1]).distanceTo(center);
            hintTiers[p._d <= HINT_NEAR_M ? 'near' : (p._d <= HINT_MID_M ? 'mid' : 'far')].push(p);
        }
    } catch (e) { console.warn('Подсказки: запрос не удался', e); }
}

function hintDistText(m) {
    if (m < 1000) return `≈${Math.round(m)} м от загаданного места`;
    return `≈${(m / 1000).toFixed(1).replace('.', ',')} км от загаданного места`;
}

function hintHasMore() {
    // смотрим все пояса, иначе тупик «Всё показано» при живых фото
    if (hintsUsed >= HINT_MAX) return false;
    return hintTotalLeft() > 0;
}

function hintTotalCap() {
    return Math.min(HINT_MAX,
        hintsUsed + hintTiers.near.length + hintTiers.mid.length + hintTiers.far.length);
}

function chargeHint() {
    const cost = HINT_PRICES[Math.min(hintsUsed, HINT_PRICES.length - 1)];
    if (roundCount > 1) totalRoundScore -= cost;
    else score -= cost;
    document.getElementById('total-score').textContent = roundCount > 1 ? totalRoundScore : score;
}

// === ЭКРАН ВЫБОРА ПОЯСА ===
function hintTotalLeft() {
    return hintTiers.near.length + hintTiers.mid.length + hintTiers.far.length;
}

function showBelts() {
    // Если смотреть больше нечего, а фото уже показано — остаёмся на нём
    if (hintTotalLeft() === 0 && currentHint) { refreshHintView(); return; }
    currentBelt = null;
    document.getElementById('hint-loading').style.display = 'none';
    document.getElementById('hint-photo').style.display = 'none';
    document.getElementById('hint-photo-wrap').style.display = 'none';
    document.getElementById('hint-meta').style.display = 'none';
    document.getElementById('hint-dist').style.display = 'none';
    document.getElementById('hint-gallery').style.display = 'none';
    document.getElementById('hint-empty').style.display = 'none';
    document.getElementById('hint-main-buttons').style.display = 'none';
    for (const b of ['near', 'mid', 'far']) {
        const n = hintTiers[b].length;
        document.getElementById('belt-count-' + b).textContent = n ? `(${n})` : '';
        const btn = document.querySelector(`.belt-btn[data-belt="${b}"]`);
        if (btn) btn.disabled = (n === 0);
    }
    document.getElementById('hint-free-note').style.display = hintsUsed === 0 ? 'block' : 'none';
    document.getElementById('hint-belts').style.display = 'block';
}

function hideBelts() {
    document.getElementById('hint-belts').style.display = 'none';
}

function showHintPhoto(p) {
    // Первая показанная подсказка раунда — бесплатно
    if (hintsUsed > 0) chargeHint();
    hintsUsed++;
    playSfx('hint');
    currentHint = p;
    hintGallery.push(p);
    refreshHintView();
}

// Пересмотр уже показанной подсказки из галереи — бесплатно
function viewGalleryPhoto(i) {
    if (i < 0 || i >= hintGallery.length) return;
    currentHint = hintGallery[i];
    hideBelts();
    refreshHintView();
}

function renderGallery() {
    const gal = document.getElementById('hint-gallery');
    if (!gal) return;
    gal.innerHTML = '';
    if (hintGallery.length < 2) { gal.style.display = 'none'; return; }
    hintGallery.forEach((p, i) => {
        const t = document.createElement('img');
        t.src = getPhotoUrl(p.file);
        t.alt = `Подсказка ${i + 1}`;
        t.title = `Смотреть подсказку ${i + 1} (бесплатно)`;
        t.className = 'hint-thumb' + (p === currentHint ? ' active' : '');
        t.addEventListener('click', () => viewGalleryPhoto(i));
        gal.appendChild(t);
    });
    gal.style.display = 'flex';
}

function nextHint() {
    // выбор пояса — на каждом шаге
    if (hintsUsed >= HINT_MAX) { refreshHintView(); return; }
    if (hintTotalLeft() > 0) showBelts();
    else refreshHintView();
}

function refreshHintView() {
    const img = document.getElementById('hint-photo');
    const meta = document.getElementById('hint-meta');
    const dist = document.getElementById('hint-dist');
    const loading = document.getElementById('hint-loading');
    const empty = document.getElementById('hint-empty');
    const count = document.getElementById('hint-count');
    const moreBtn = document.getElementById('btn-more-hints');
    loading.style.display = 'none';
    hideBelts();
    document.getElementById('hint-main-buttons').style.display = 'flex';
    const cap = hintTotalCap();
    if (!currentHint) {
        // Фото не выбрано, а показать нечего — пусто даже в 5 км
        img.style.display = 'none';
        document.getElementById('hint-photo-wrap').style.display = 'none';
        meta.style.display = 'none';
        dist.style.display = 'none';
        document.getElementById('hint-gallery').style.display = 'none';
        empty.textContent = 'Подходящих фото нет даже в радиусе 5 км.';
        empty.style.display = 'block';
        count.textContent = '0 из 3';
        moreBtn.disabled = true;
        return;
    }
    empty.style.display = 'none';
    img.src = getPhotoUrl(currentHint.file);
    img.style.display = 'block';
    document.getElementById('hint-photo-wrap').style.display = 'inline-block';
    meta.textContent = `Год: ${paintYear(currentHint)} · Направление: ${hintDirName(currentHint.dir)}`;
    meta.style.display = 'block';
    dist.textContent = hintDistText(currentHint._d || 0);
    dist.style.display = 'block';
    renderGallery();
    count.textContent = `${hintsUsed} из ${cap}`;
    if (!hintHasMore()) {
        moreBtn.disabled = true;
        moreBtn.textContent = 'Всё показано';
    } else {
        moreBtn.disabled = false;
        const nextCost = HINT_PRICES[Math.min(hintsUsed, HINT_PRICES.length - 1)];
        moreBtn.textContent = nextCost === 0 ? 'Ещё (бесплатно)' : `Ещё (−${nextCost})`;
    }
}

async function openHintModal() {
    const hb = document.getElementById('btn-hint');
    if (!currentPhoto || isRoundLocked || (hb && hb.classList.contains('disabled'))) return;
    dbgLog('клик: ? Подсказка');
    closeAllModals('hint-modal');
    const modal = document.getElementById('hint-modal');
    modal.style.display = 'flex';
    setTimeout(() => {
        modal.style.opacity = '1';
        setTimeout(() => {
            const cs = getComputedStyle(modal);
            const r = modal.getBoundingClientRect();
            const ok = cs.display !== 'none' && parseFloat(cs.opacity) > 0.5 && r.width > 0;
            dbgLog('Подсказка: ' + (ok ? 'окно видно' : 'ОКНО НЕ ВИДНО!'));
        }, 450);
    }, 10);
    if (!hintsLoaded) {
        document.getElementById('hint-loading').style.display = 'block';
    document.getElementById('hint-photo').style.display = 'none';
    document.getElementById('hint-photo-wrap').style.display = 'none';
    document.getElementById('hint-meta').style.display = 'none';
    document.getElementById('hint-dist').style.display = 'none';
    document.getElementById('hint-gallery').style.display = 'none';
    document.getElementById('hint-empty').style.display = 'none';
        hideBelts();
        await loadHintPhotos();
    }
    // Первый показ — экран выбора пояса (или «пусто»); повторное открытие —
    // возврат к галерее без списаний
    if (!currentHint && hintsUsed === 0) {
        if (hintTotalLeft() > 0) showBelts();
        else refreshHintView();
    }
    else refreshHintView();
}

function closeHintModal() {
    dbgLog('подсказка закрыта');
    const modal = document.getElementById('hint-modal');
    modal.style.opacity = '0';
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}

function initHintModal() {
    const modal = document.getElementById('hint-modal');
    const btnHint = document.getElementById('btn-hint');
    if (btnHint) {
        btnHint.addEventListener('click', openHintModal);
        btnHint.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHintModal(); }
        });
    }
    const moreBtn = document.getElementById('btn-more-hints');
    if (moreBtn) moreBtn.addEventListener('click', nextHint);
    const closeBtn = document.getElementById('btn-close-hint');
    if (closeBtn) closeBtn.addEventListener('click', closeHintModal);
    // клик по фото-подсказке — увеличение как у основной фотографии
    const hintImg = document.getElementById('hint-photo');
    if (hintImg) hintImg.addEventListener('click', function() { openPhotoModal(this.src); });
    document.querySelectorAll('.belt-btn').forEach(b => b.addEventListener('click', () => {
        if (hintsUsed >= HINT_MAX) return;
        currentBelt = b.dataset.belt;
        dbgLog('пояс: ' + currentBelt);
        hideBelts();
        const q = hintTiers[currentBelt];
        if (q.length) showHintPhoto(q.shift());
        else showBelts();
    }));
    const xBtn = document.querySelector('.hint-close');
    if (xBtn) xBtn.addEventListener('click', closeHintModal);
    modal.addEventListener('click', function(e) { if (e.target === modal) closeHintModal(); });
}

// === МОДАЛКИ: одновременно видна только одна ===
function closeAllModals(exceptId) {
    ['hint-modal', 'about-modal', 'gold-modal', 'district-modal', 'draw-modal', 'round-result-modal'].forEach(id => {
        if (id === exceptId) return;
        const m = document.getElementById(id);
        if (m) { m.style.opacity = '0'; m.style.display = 'none'; }
    });
}

// === ЦВЕТ КРУГА-ПОДСКАЗКИ: за картой, не за темой ===
const HINT_STYLE_COLORS = {
    osm: '#2980d9',
    esri: '#2980d9',
    dark: '#ff5252',
    opentopomap: '#ff2d2d',
    sat: '#ff5252'
};
let hintCircleHalo = null;

// === КРУГ-ПОДСКАЗКА (2-я попытка) ===
function showHintCircle(trueCenter) {
    const metersPerDegreeLat = 111000;
    const metersPerDegreeLon = metersPerDegreeLat * Math.cos(trueCenter.lat * Math.PI / 180);
    const maxOffset = 500;
    const randomAngle = Math.random() * 2 * Math.PI;
    const randomDistance = Math.random() * maxOffset;
    const dx = Math.cos(randomAngle) * randomDistance;
    const dy = Math.sin(randomAngle) * randomDistance;
    const latOffset = dy / metersPerDegreeLat;
    const lonOffset = dx / metersPerDegreeLon;
    const randomCenter = L.latLng(trueCenter.lat + latOffset, trueCenter.lng + lonOffset);
    hintCircleHalo = L.circle(randomCenter, {
        radius: 3000,
        color: '#ffffff',
        weight: 7,
        opacity: 0.85,
        fill: false,
        interactive: false
    }).addTo(map);
    hintCircle = L.circle(randomCenter, {
        radius: 3000,
        color: HINT_STYLE_COLORS[currentStyle] || '#3498db',
        fillColor: HINT_STYLE_COLORS[currentStyle] || '#3498db',
        fillOpacity: 0.15,
        weight: 3,
        className: 'hint-pulse'
    }).addTo(map);
    // Камера — только в пределах двух точек: метка игрока и истинное место
    map.flyToBounds(L.latLngBounds([playerMarker.getLatLng(), trueCenter]).pad(0.4), { duration: 1.0 });
    // Сужение — ТОЛЬКО после конца перелёта: перерисовка круга во время
    // CSS-анимации зума даёт паразитный прыжок (двойное масштабирование)
    let shrinkStarted = false;
    const startShrink = () => {
        if (shrinkStarted || !hintCircle) return;
        shrinkStarted = true;
    let shrinkR = 3000;
    const shrinkStep = () => {
        if (!hintCircle) return;
        shrinkR -= 40;
        if (shrinkR <= 1000) {
            hintCircle.setRadius(1000);
            if (hintCircleHalo) hintCircleHalo.setRadius(1000);
            return;
        }
        hintCircle.setRadius(shrinkR);
        if (hintCircleHalo) hintCircleHalo.setRadius(shrinkR);
        setTimeout(shrinkStep, 60);
    };
    shrinkStep();
    };
    map.once('moveend', startShrink);
    setTimeout(startShrink, 1300); // на случай, если moveend уже прошёл
}

// === ОБРАБОТЧИК КЛИКА ПО КАРТЕ ===
function onMapClick(latlng) {
    if (!currentPhoto || isRoundLocked) return;

    playerMarker.setLatLng(latlng);
    if (!map.hasLayer(playerMarker)) playerMarker.addTo(map);

    // Звук: клик по карте (всегда)
    playSfx('click');

    const correct = L.latLng(currentPhoto.geo[0], currentPhoto.geo[1]);
    const dist = latlng.distanceTo(correct);

    // Режим 2 попыток: если 1-я попытка >1км — показываем подсказку
    if (gameMode === 'double' && currentAttempt === 1 && dist > 1000) {
        showHintCircle(correct);
        currentAttempt = 2;
        document.querySelector('.hint').innerHTML =
            'Вторая попытка! Кликните внутри синего круга — точное место где-то внутри.';
        playSfx('hint');
        return;
    }

    // Показываем подсказку после ответа (текст про круг 1 км — только в double-режиме)
    document.getElementById('hint-single').style.display = gameMode === 'double' ? 'none' : 'block';
    document.getElementById('hint-double').style.display = gameMode === 'double' ? 'block' : 'none';

    // Звуки результата (только 1-я попытка)
    if (currentAttempt === 1) {
        if (dist > 2000) playSfx('bad');
        else if (dist <= 150) playSfx('great');
        else if (dist <= 500) playSfx('good');
        // 500 < dist <= 2000 — тишина
    }

    // Подсчёт очков
    const result = calculatePoints(dist, currentAttempt);
    finishRound(result.pts, dist, result.bonus, result.bonusLabel);
}

// === ЗАВЕРШЕНИЕ РАУНДА (очки, показ ответа, логика турнира) ===
function finishRound(pts, dist, bonus, bonusLabel) {
    isRoundLocked = true;
    // Вернисаж: все очки раунда удваиваются
    if (isVernisazh) { pts *= 2; bonus *= 2; }
    document.getElementById('btn-hint').classList.add('disabled');

    // Убираем круг-подсказку (+ белое гало)
    if (hintCircle && map.hasLayer(hintCircle)) {
        map.removeLayer(hintCircle);
        hintCircle = null;
    }
    if (hintCircleHalo && map.hasLayer(hintCircleHalo)) {
        map.removeLayer(hintCircleHalo);
        hintCircleHalo = null;
    }

    // Показываем правильный ответ
    if (currentPhoto) showAnswer();

    // Обновляем подсказку (в видимом блоке)
    const doneHint = document.getElementById(gameMode === 'double' ? 'hint-double' : 'hint-single');
    doneHint.innerHTML =
        roundCount > 1 && currentRoundPhoto < roundCount - 1
            ? 'Раунд завершён. Нажмите «Новое фото» для следующего.'
            : 'Раунд завершён.';

    // Турнир: начисляем очки в турнирный счёт
    if (roundCount > 1) {
        totalRoundScore += pts + bonus;
        currentRoundPhoto++;
        roundPhotoResults.push({ distance: dist, points: pts, bonus: bonus });

        // Обновляем чип раунда
        updateRoundChip(currentRoundPhoto, roundCount);
        document.getElementById('total-score').textContent = totalRoundScore;
    } else {
        score += pts + bonus;
        document.getElementById('total-score').textContent = score;
    }

    // Отображаем результат
    document.getElementById('round-result').style.display = 'flex';
    setTimeout(fitMapHeightSoon, 50); // строка результата меняет высоту шапки
    const pointsEl = document.querySelector('#round-result .points');
    const gradeEl = document.getElementById('round-grade');
    const distEl = document.querySelector('#round-result .distance');
    const bonusEl = document.getElementById('round-bonus');

    if (dist !== null) {
        pointsEl.textContent = `${pts >= 0 ? '+' : ''}${pts} очков`;
        const grade = clickGrade(dist);
        gradeEl.textContent = grade.text;
        gradeEl.style.color = grade.color;
        gradeEl.style.display = 'inline';
        distEl.textContent = `${Math.round(dist)} м`;
        if (bonus > 0) {
            bonusEl.textContent = `+${bonus} · ${bonusLabel}`;
            bonusEl.title = bonusTitle(bonusLabel);
            bonusEl.style.display = 'inline';
        } else {
            bonusEl.style.display = 'none';
        }
    } else {
        pointsEl.textContent = 'Пропущено';
        pointsEl.style.color = '#94a3b8';
        gradeEl.style.display = 'none';
        distEl.textContent = '';
        bonusEl.style.display = 'none';
    }

    // Мигание
    pointsEl.classList.add('blink');
    distEl.classList.add('blink');
    setTimeout(() => {
        pointsEl.classList.remove('blink');
        distEl.classList.remove('blink');
        pointsEl.style.color = '';
    }, 1200);

    // Сброс попытки
    currentAttempt = 1;

    // Золотой Пин — с задержкой, чтобы сначала было видно метку
    if (bonusLabel === 'Золотой Пин' && dist !== null) {
        const tokenPhoto = currentPhoto;
        if (goldTimer) clearTimeout(goldTimer);
        goldTimer = setTimeout(() => {
            if (currentPhoto === tokenPhoto) showGoldPin();
        }, 1500);
    }

    // Турнир: если последний раунд — показать итоги через 2 сек
    if (roundCount > 1 && currentRoundPhoto >= roundCount) {
        setTimeout(showRoundResults, 2200);
    }
}

// === ОБРАБОТКА КНОПКИ «НОВОЕ ФОТО» ===
function handleNewRound() {
    playSfx('next');
    hideGoldPin(); // праздник кончился
    // Если в турнире и раунд не завершён — пропуск (0 очков)
    if (roundCount > 1 && !isRoundLocked && currentPhoto) {
        finishRound(0, null, 0, '');
    }
    // Если турнир завершён — показать итоги
    if (roundCount > 1 && currentRoundPhoto >= roundCount) {
        showRoundResults();
        return;
    }
    startRound();
}

// === ИТОГИ ТУРНИРА (добрые звания) ===
// Цвета здесь же — легенда в итогах строится из этого списка, чтобы не расходились.
const TOURNAMENT_GRADES = [
    { max: 300, grade: 'Гость города', message: 'Спасибо за прогулку! Петербург рад новым лицам.', color: '#38bdf8' },
    { max: 500, grade: 'Любитель прогулок', message: 'Вы уже чувствуете город!', color: '#22c55e' },
    { max: 700, grade: 'Знаток', message: 'Приличное знание Петербурга!', color: '#a855f7' },
    { max: 900, grade: 'Старожил', message: 'Вы настоящий знаток Петербурга!', color: '#f59e0b' },
    { max: Infinity, grade: 'Легенда Петербурга', message: 'Город знает вас как свои пять пальцев!', color: '#eab308' }
];

function renderGradeLegend() {
    const box = document.getElementById('grade-legend-items');
    if (!box) return;
    let prev = 0;
    box.innerHTML = TOURNAMENT_GRADES.map((g, i) => {
        const range = i === 0 ? '&lt;' + g.max
            : g.max === Infinity ? prev + '+'
            : prev + '-' + (g.max - 1);
        const item = `<span style="color: ${g.color}">${g.grade} (${range})</span>`;
        prev = g.max;
        return item;
    }).join(' · ');
}

function showRoundResults() {
    hideGoldPin(); // итоги поверх праздника
    const averageScore = totalRoundScore / currentRoundPhoto;
    const g = TOURNAMENT_GRADES.find(x => averageScore < x.max) || TOURNAMENT_GRADES[TOURNAMENT_GRADES.length - 1];

    document.getElementById('total-round-score').textContent = totalRoundScore;
    document.getElementById('average-score').textContent = Math.round(averageScore);
    const gradeEl = document.getElementById('result-grade');
    gradeEl.textContent = g.grade;
    gradeEl.style.color = g.color;
    document.getElementById('result-message').textContent = g.message;

    // Звуки итогов турнира
    if (averageScore < 200) playSfx('round-bad');
    else if (averageScore >= 800) playSfx('round-great');

    const modal = document.getElementById('round-result-modal');
    modal.style.display = 'flex';
    setTimeout(() => { modal.style.opacity = '1'; }, 10);
}

// === ИНИЦИАЛИЗАЦИЯ КОНТРОЛЕЙ ИГРЫ ===
function initGameControls() {
    // Кнопки попыток
    document.querySelectorAll('.ctrl-btn[data-attempts]').forEach(btn => {
        btn.addEventListener('click', function() {
            const val = this.dataset.attempts;
            gameMode = val === '2' ? 'double' : 'single';
            document.querySelectorAll('.ctrl-btn[data-attempts]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            try { localStorage.setItem('gameAttempts', val); } catch(e) {}
            // Сброс активного турнира
            if (roundCount > 1 && currentRoundPhoto > 0) resetTournament();
        });
    });

    // Кнопки раундов
    document.querySelectorAll('.ctrl-btn[data-rounds]').forEach(btn => {
        btn.addEventListener('click', function() {
            const val = parseInt(this.dataset.rounds);
            roundCount = val;
            document.querySelectorAll('.ctrl-btn[data-rounds]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            try { localStorage.setItem('gameRounds', val); } catch(e) {}

            updateRoundChip(0, val);
            // Сброс и старт
            resetTournament();
            startRound();
        });
    });

    // что ищем — фото или картины
    document.querySelectorAll('.ctrl-btn[data-ptype]').forEach(btn => {
        btn.addEventListener('click', function() {
            photoType = this.dataset.ptype;
            document.querySelectorAll('.ctrl-btn[data-ptype]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            try { localStorage.setItem('photoType', photoType); } catch(e) {}
            applyYearBounds();
            if (roundCount > 1 && currentRoundPhoto > 0) resetTournament();
            startRound();
        });
    });

    // Восстановление из localStorage
    try {
        const savedAttempts = localStorage.getItem('gameAttempts');
        const savedRounds = localStorage.getItem('gameRounds');
        if (savedAttempts) {
            gameMode = savedAttempts === '2' ? 'double' : 'single';
            document.querySelectorAll('.ctrl-btn[data-attempts]').forEach(b => {
                b.classList.toggle('active', b.dataset.attempts === savedAttempts);
            });
        }
        if (savedRounds) {
            roundCount = parseInt(savedRounds);
            document.querySelectorAll('.ctrl-btn[data-rounds]').forEach(b => {
                b.classList.toggle('active', b.dataset.rounds === savedRounds);
            });
            updateRoundChip(0, roundCount);
        }
        // режим фото/картины и сюрприз при восстановлении
        try {
            const savedType = localStorage.getItem('photoType');
            if (savedType === 'painting' || savedType === 'photo') {
                photoType = savedType;
                document.querySelectorAll('.ctrl-btn[data-ptype]').forEach(b => {
                    b.classList.toggle('active', b.dataset.ptype === savedType);
                });
            }
        } catch(e) {}
        applyYearBounds();
        pickVernisazh();
    } catch(e) {}

    // Кнопки модалки турнира
    document.getElementById('new-tournament').addEventListener('click', function() {
        const modal = document.getElementById('round-result-modal');
        modal.style.opacity = '0';
        setTimeout(() => { modal.style.display = 'none'; resetTournament(); startRound(); }, 300);
    });
    document.getElementById('back-to-single').addEventListener('click', function() {
        const modal = document.getElementById('round-result-modal');
        modal.style.opacity = '0';
        setTimeout(() => {
            modal.style.display = 'none';
            // Переключаем на 1 раунд
            roundCount = 1;
            document.querySelectorAll('.ctrl-btn[data-rounds]').forEach(b => {
                b.classList.toggle('active', b.dataset.rounds === '1');
            });
            updateRoundChip(0, 1);
            try { localStorage.setItem('gameRounds', '1'); } catch(e) {}
            resetTournament();
            startRound();
        }, 300);
    });
    document.getElementById('close-tournament-modal').addEventListener('click', function() {
        const modal = document.getElementById('round-result-modal');
        modal.style.opacity = '0';
        setTimeout(() => { modal.style.display = 'none'; }, 300);
    });
}

function resetTournament() {
    currentRoundPhoto = 0;
    totalRoundScore = 0;
    roundPhotoResults = [];
    pickVernisazh();
    updateRoundChip(0, roundCount);
}

// === ИНФО О ФОТО НА КАРТЕ (узкие экраны) ===
// Вместо авто-попапа — кружок «?» прямо над пином; по нажатию открывает попап.
function showMapInfoButton() {
    if (!map || mapInfoMarker || !correctMarker) return;
    const icon = L.divIcon({
        className: 'map-info-marker',
        html: '<button type="button" class="map-info-btn" title="Информация о фото">?</button>',
        iconSize: [44, 44],
        iconAnchor: [22, 93]
    });
    mapInfoMarker = L.marker(correctMarker.getLatLng(), {
        icon: icon,
        zIndexOffset: 1000,
        bubblingMouseEvents: false,
        title: 'Информация о фото'
    }).addTo(map);
    mapInfoMarker.on('click', function() {
        if (correctMarker) correctMarker.openPopup();
    });
}

function hideMapInfoButton() {
    if (mapInfoMarker && map) map.removeLayer(mapInfoMarker);
    mapInfoMarker = null;
}

// === ПОКАЗ ОТВЕТА ===
function showAnswer() {
    if (!currentPhoto) return;
    
    const [lat, lon] = currentPhoto.geo;
    correctMarker.setLatLng([lat, lon]);
    
    if (!map.hasLayer(correctMarker)) correctMarker.addTo(map);
    map.setView([lat, lon], 16);
    
    const yandexUrl = `https://yandex.ru/maps/2/saint-petersburg/?l=stv&ll=${lon},${lat}&z=17`;
    const googleUrl = `https://www.google.com/maps/@${lat},${lon},17z/data=!3m1!1e3`;
    const pastvuUrl = `https://pastvu.com/p/${currentPhoto.cid}`;
    
    correctMarker.bindPopup(`
        <div style="font-family: 'Georgia', serif; max-width: 280px;">
            <b class="popup-title">${currentPhoto.title || 'Без названия'}</b><br>
            <span class="popup-year">${paintYear(currentPhoto)}</span><br><br>
            <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 1px;">
                <a href="${yandexUrl}" target="_blank">Посмотреть на Яндекс Картах</a>
                <a href="${googleUrl}" target="_blank">Посмотреть на Google Maps</a>
                <a href="${pastvuUrl}" target="_blank">Источник на PastVu</a>
                <button class="copy-coords-btn" onclick="copyCoordinates(${lat}, ${lon})">📋 Копировать координаты</button>
                <button class="ai-ask-btn" onclick="openAskAI()">💡 Узнать об этом месте</button>
            </div>
        </div>
    `, { maxWidth: 300 });
    if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
        mapInfoAllowed = true;
        if (!mapInfoBound) {
            mapInfoBound = true;
            correctMarker.on('popupopen', hideMapInfoButton);
            correctMarker.on('popupclose', function() {
                if (mapInfoAllowed && window.matchMedia('(max-width: 760px)').matches) showMapInfoButton();
            });
        }
        showMapInfoButton();
    } else {
        correctMarker.openPopup();
    }
}

// === НОВЫЙ РАУНД ===
async function startRound() {
    currentRoundId++;
    const localRoundId = currentRoundId;
    
    // Сброс состояния раунда
    isRoundLocked = false;
    currentAttempt = 1;
    document.getElementById('loading').textContent = 'Загрузка фото...';
    if (hintCircle && map.hasLayer(hintCircle)) {
        map.removeLayer(hintCircle);
        hintCircle = null;
    }
    if (hintCircleHalo && map.hasLayer(hintCircleHalo)) {
        map.removeLayer(hintCircleHalo);
        hintCircleHalo = null;
    }
    document.querySelector('.hint').innerHTML =
        'Кликните по карте там, где, по вашему мнению, сделан этот снимок.';
    document.getElementById('hint-single').style.display = 'block';
    document.getElementById('hint-double').style.display = 'none';

    document.getElementById('round-result').style.display = 'none';
    setTimeout(fitMapHeightSoon, 50); // вернуть масштаб после скрытия результата
    document.getElementById('round-bonus').style.display = 'none';
    updateRoundChip(currentRoundPhoto, roundCount);
    resetHints();
    // Вернисаж: сюрприз только в турнире x10, никогда не первый.
    // Страховка: если турнир x10, а сюрприз не выбран (восстановление из памяти) — выбрать сейчас
    if (roundCount === 10 && vernisazhRound <= 0) pickVernisazh();
    isVernisazh = (roundCount === 10 && vernisazhRound > 0 && (currentRoundPhoto + 1) === vernisazhRound);
    roundIsPainting = isVernisazh || photoType === 'painting';
    applyVernisazhLook();
    
    try {
        let photo;
        let center;
        let polygonToUse = null;

        // Годы для картин: вернисаж −100..1980, полнорежим — со слайдера
        let paintYears = null;
        if (roundIsPainting) {
            paintYears = isVernisazh ? [-100, 1980] : [parseInt(minYearInput.value), parseInt(maxYearInput.value)];
        }

        // === ЛОГИКА: Сначала проверяем кастомный полигон ===
        // строго внутри нарисованного, за пределы не выходим:
        // пусто внутри — бросаем empty-in-polygon (честное «нарисуйте покрупнее»).
        if (customPolygonCoords) {
            console.log(">>> Используется кастомная область игрока.");
            polygonToUse = customPolygonCoords;
            center = getRandomPointInPolygon(polygonToUse, 100);
            drawCustomAreaOnMap(); // область видна сразу, ещё до загрузки снимка
            if (roundIsPainting) {
                const list = await getPaintingsByBounds(center, paintYears[0], paintYears[1], 0, 2);
                const inside = list.filter(p => p.geo && pointInCustomPolygon(p.geo[0], p.geo[1]));
                if (!inside.length) throw new Error('empty-in-polygon');
                photo = pickRandomPainting(inside);
            } else {
                photo = await getPhotoInPolygon(localRoundId);
            }
        } else {
            // === ИНАЧЕ: Используем стандартные районы ===
            if (selectedDistricts.includes('all') || selectedDistricts.length === 0) {
                if (DISTRICTS.all) {
                    polygonToUse = DISTRICTS.all.polygon;
                    center = getRandomPointInPolygon(polygonToUse, 100);
                }
            } else {
                let attempts = 0;
                const maxAttempts = 100;
                while (attempts < maxAttempts) {
                    const randomDistrict = selectedDistricts[Math.floor(Math.random() * selectedDistricts.length)];
                    if (DISTRICTS[randomDistrict]) {
                        polygonToUse = DISTRICTS[randomDistrict].polygon;
                        center = getRandomPointInPolygon(polygonToUse, 100);
                        break;
                    }
                    attempts++;
                }
            }
            
            // === ИСПРАВЛЕНИЕ ЗДЕСЬ ===
            // Используем getRandomPhotoWithCenter, так как центр уже найден выше
            photo = roundIsPainting
                ? pickRandomPainting(await getPaintingsByBounds(center, paintYears[0], paintYears[1]))
                : await getRandomPhotoWithCenter(center, 0, localRoundId, roundIsPainting);
        }
        
        if (!center) center = [59.9388, 30.3150];
        currentPhoto = photo;
        
        document.getElementById('current-photo').src = getPhotoUrl(photo.file);
        document.getElementById('photo-info').innerHTML = `<img src="${themeIcon('calandar')}" class="meta-icon" alt=""><span class="meta-year-num">${paintYear(photo)}</span>`;
        setTimeout(fitMapHeightSoon, 100); // новое фото = новая высота колонки
        
        // === ПОЛУЧЕНИЕ РАЙОНА (OSM) ===
        const [lat, lon] = photo.geo;
        document.getElementById('info-district').textContent = "...";
        getDistrictName(lat, lon).then(name => {
            if (localRoundId === currentRoundId) {
                document.getElementById('info-district').textContent = name === "Неизвестно" ? "Не определено" : name;
                console.log(`>>> Район записан: ${document.getElementById('info-district').textContent}`);
            } else {
                console.log(`>>> Устаревший ответ района проигнорирован: ${name}`);
            }
        });
        document.getElementById('info-box').style.display = 'none';
        
        // === ЛОГИКА КОМПАСА ===
        const dirMap = { 'n': 1, 'ne': 2, 'e': 3, 'se': 4, 's': 5, 'sw': 6, 'w': 7, 'nw': 8 };
        let finalDir = photo.dir;
        if (typeof finalDir === 'string') finalDir = dirMap[finalDir.toLowerCase()] || 1;
        if (typeof finalDir !== 'number' || finalDir < 1 || finalDir > 8) finalDir = 1; 
        updateCompassDirection(finalDir);
        
        document.getElementById('current-photo').onclick = function() { openPhotoModal(this.src); };
        
        // Очистка карты
        mapInfoAllowed = false;
        hideMapInfoButton();
        if (map.hasLayer(correctMarker)) map.removeLayer(correctMarker);
        if (map.hasLayer(playerMarker)) map.removeLayer(playerMarker);
        districtBoundaries.forEach(boundary => { if (map.hasLayer(boundary)) map.removeLayer(boundary); });
        districtBoundaries = [];
        
        // === ГРАНИЦЫ И ЦЕНТРИРОВАНИЕ ===
        if (customPolygonCoords) {
            drawCustomAreaOnMap();
        } else {
            fitMapToSelectedDistricts();
            if (!selectedDistricts.includes('all') && selectedDistricts.length > 0) {
                showDistrictBoundary(map, selectedDistricts);
            } else {
                if (selectedDistricts.includes('all')) showDistrictBoundary(map, ['all']);
            }
        }
        
    } catch (e) {
        console.error('Ошибка раунда:', e);
        if (localRoundId !== currentRoundId) return; // чужой (устаревший) раунд — молчим
        // Область игрока показываем и при неудаче: иначе кажется, что она не применилась
        if (customPolygonCoords) {
            districtBoundaries.forEach(b => { if (map.hasLayer(b)) map.removeLayer(b); });
            districtBoundaries = [];
            drawCustomAreaOnMap();
        }
        const loadingEl = document.getElementById('loading');
        loadingEl.textContent = (e && e.message === 'empty-in-polygon')
            ? 'В ЭТОЙ ОБЛАСТИ НЕ НАШЛОСЬ СНИМКОВ — НАРИСУЙТЕ ДРУГУЮ ОБЛАСТЬ ИЛИ НАЖМИТЕ «НОВОЕ ФОТО»'
            : 'ФОТО НЕ МОЖЕТ ЗАГРУЗИТЬСЯ — НАЖМИТЕ «НОВОЕ ФОТО»';
        loadingEl.style.display = 'block';
    }
}

// Граница нарисованной области на большой карте + подгонка вида под неё
function drawCustomAreaOnMap() {
    if (!customPolygonCoords || !map) return;
    const polyCoords = customPolygonCoords.map(coord => [coord[1], coord[0]]);
    const isRetro = document.body.classList.contains('theme-retro');
    const boundary = L.polygon(polyCoords, {
        color: isRetro ? '#4d84f5' : '#e67e22',
        weight: 4, opacity: 0.9,
        fillColor: isRetro ? '#5d4037' : '#e67e22', fillOpacity: 0.07,
        dashArray: '10, 7'
    }).addTo(map);
    districtBoundaries.push(boundary);
    map.fitBounds(L.latLngBounds(polyCoords), { padding: [50, 50], maxZoom: 14 });
}

// === ПОДДЕРЖКА РИСОВАНИЯ ОБЛАСТИ ===
function initDrawMap() {
    if (drawMap) return; 

    drawMap = L.map('draw-map').setView([59.9388, 30.3150], 11);
    drawTileLayer = createTileLayer(currentStyle).addTo(drawMap);

    drawMap.on('click', function(e) {
        if (drawnPoints.length >= MAX_DRAW_POINTS) {
            alert('Максимум ' + MAX_DRAW_POINTS + ' точек.');
            return;
        }
        addDrawPoint(e.latlng);
    });

    document.getElementById('btn-clear-draw').addEventListener('click', clearDraw);
    document.getElementById('btn-apply-draw').addEventListener('click', applyDraw);
}

// Точка полигона: маркер можно перетаскивать — граница обновляется на ходу
function addDrawPoint(latlng) {
    if (drawnPoints.length >= MAX_DRAW_POINTS) return;
    drawnPoints.push(latlng);
    const icon = L.divIcon({
        className: 'draw-point',
        html: '<span class="draw-point-dot"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
    });
    const marker = L.marker(latlng, {
        icon: icon,
        draggable: true,
        bubblingMouseEvents: false,
        keyboard: false,
        title: 'Перетащите точку'
    }).addTo(drawMap);
    marker._drawIndex = drawnPoints.length - 1;
    marker.on('drag', function() {
        drawnPoints[marker._drawIndex] = marker.getLatLng();
        redrawPoly();
    });
    drawnMarkers.push(marker);
    redrawPoly();
    updatePointsCount();
}

function redrawPoly() {
    if (drawnPoly) { drawMap.removeLayer(drawnPoly); }
    if (drawnPoints.length < 2) return;
    const polyPoints = [...drawnPoints, drawnPoints[0]];
    drawnPoly = L.polyline(polyPoints, { color: '#68a0d0', weight: 3, dashArray: '5, 10', opacity: 0.8 }).addTo(drawMap);
}

function clearDraw() {
    drawnPoints = [];
    drawnMarkers.forEach(m => drawMap.removeLayer(m));
    drawnMarkers = [];
    if (drawnPoly) { drawMap.removeLayer(drawnPoly); drawnPoly = null; }
    updatePointsCount();
}

function updatePointsCount() {
    const count = drawnPoints.length;
    const countEl = document.getElementById('points-count');

    countEl.textContent = `Точек: ${count} / ${MAX_DRAW_POINTS}`;

    if (count >= MAX_DRAW_POINTS) {
        countEl.style.color = '#e74c3c'; // предел
    } else if (count > 2) {
        countEl.style.color = '#2ecc71'; // можно замыкать
    } else {
        countEl.style.color = 'var(--text)';
    }
}

function applyDraw() {
    if (drawnPoints.length < 3) { alert("Нужно минимум 3 точки!"); return; }
    customPolygonCoords = drawnPoints.map(pt => [pt.lng, pt.lat]);
    console.log("Кастомная область сохранена:", customPolygonCoords);
    document.getElementById('draw-modal').style.display = 'none';
    document.getElementById('draw-modal').style.opacity = '0';
    startRound();
}

// === ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ===

// === ЖУРНАЛ НАМЕРЕНИЙ (что нажимал игрок и что открылось) ===
function dbgLog(msg) {
    const line = '[UI] ' + msg;
    try { console.log(line); } catch (e) {}
    try {
        window.PinPastDebug = window.PinPastDebug || { events: [] };
        window.PinPastDebug.events.push(new Date().toLocaleTimeString('ru-RU') + ' ' + line);
        if (window.PinPastDebug.events.length > 100) window.PinPastDebug.events.shift();
    } catch (e) {}
}

// === САМОПРОВЕРКА КНОПОК (кнопка в «Об игре») ===
async function testButtons() {
    const out = document.getElementById('selftest-result');
    const vis = id => document.getElementById(id).style.display;
    const rows = [];
    if (!currentPhoto || isRoundLocked) {
        out.textContent = 'Нужен активный раунд: дождитесь фото или нажмите «Новое фото».';
        return;
    }
    closeAllModals();
    document.getElementById('btn-about-header').click();
    await sleep(300);
    rows.push(['«Об игре» открывается', vis('about-modal') === 'flex']);
    document.getElementById('btn-hint').click();
    await sleep(1200);
    rows.push(['«Подсказка» открывается', vis('hint-modal') === 'flex']);
    rows.push(['Одновременно открыта только одна', vis('about-modal') !== 'flex']);
    closeHintModal();
    await sleep(500);
    rows.push(['Окна закрываются', vis('hint-modal') === 'none']);
    const pass = rows.every(r => r[1]);
    out.innerHTML = rows.map(r => `${r[1] ? '✅' : '❌'} ${r[0]}`).join('<br>') +
        `<br><b>${pass ? 'Всё в порядке.' : 'Есть проблема — покажите этот экран.'}</b>`;
    dbgLog('самопроверка: ' + (pass ? 'PASS' : 'FAIL'));
}

function updateCompassDirection(direction) {
    const arrow = document.getElementById('compass-arrow');
    const directionText = document.getElementById('compass-direction');
    const directions = ['Север', 'Северо-восток', 'Восток', 'Юго-восток', 'Юг', 'Юго-запад', 'Запад', 'Северо-запад'];
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const safeDirection = Math.max(1, Math.min(direction, 8));
    const angle = angles[safeDirection - 1] || 0;
    if (arrow) { arrow.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`; }
    if (directionText) { directionText.textContent = directions[safeDirection - 1] || 'Неизвестно'; }
    console.log('Компас обновлён. Направление:', safeDirection, 'Угол:', angle);
}

function copyCoordinates(lat, lon) {
    const text = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => showPopupMessage('✅ Координаты скопированы!', 2000)).catch(() => showPopupMessage('⚠️ Невозможно скопировать', 2000));
    } else {
        const textArea = document.createElement('textarea');
        textArea.value = text; textArea.style.position = 'fixed'; textArea.style.opacity = '0';
        document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); showPopupMessage('✅ Координаты скопированы!', 2000); } catch (err) { showPopupMessage('⚠️ Невозможно скопировать', 2000); }
        document.body.removeChild(textArea);
    }
}

// === СПРОСИТЬ О МЕСТЕ В GOOGLE ===
const AI_DEFAULT_QUESTION = 'Что это за место и чем оно известно?';

// Встроенный промпт задаёт роль, рамку и тон ответа; игрок его не видит
function buildAiPrompt(question) {
    const p = currentPhoto || {};
    const title = (p.title || '').trim() || 'без названия';
    const year = paintYear(p);
    const geo = Array.isArray(p.geo) ? p.geo : null;
    const coords = geo ? `${geo[0]}, ${geo[1]}` : 'неизвестны';
    // Вопрос — в начало: Google лучше держит нить, когда запрос стоит первым.
    const ask = 'Игрок спрашивает: «' + question + '». ';
    const intro = roundIsPainting
        ? 'Ты искусствовед-рассказчик в игре о старых фотографиях и картинах. Перед тобой картина из PastVu: «' + title + '», ' + year + ', координаты ' + coords + '. ' +
          'Определи, что изображено и что это за место, кто автор и что о нём известно, к какому стилю и эпохе относится работа. ' +
          'Расскажи то, что зацепит думающего человека, без пересказа музейной таблички. '
        : 'Ты краевед-рассказчик в игре о старых фотографиях. Снимок с PastVu: «' + title + '», ' + year + ', координаты ' + coords + '. ' +
          'Определи, что это за место и о каком городе или местности идёт речь. ' +
          'Расскажи то, что зацепит думающего человека: что здесь было до снимка и что стало потом, почему место так выглядит, кто здесь жил, бывал, что уцелело. ' +
          'Не пересказывай бытовую обвязку — ближайшие кафе, банки, магазины не нужны. ' +
          'Если место тихое и неприметное, не выдумывай сенсацию: расширь рамку — улица, квартал, район, что стояло здесь до застройки, что рядом действительно значительно. ';
    return ask + intro +
        'Только проверяемые факты; где не уверен — скажи прямо. Отвечай по-русски, живо, коротко. ' +
        'Ответь текстом — рассказом о месте, а не списком похожих снимков. ' +
        'Не ограничивайся Википедией и общими пересказами. Основой ответа всегда служат первичные и авторитетные источники — не соцсети и не пресса: архивные документы, справочники, энциклопедии, книги, научные, музейные и профильные публикации, материалы изучаемой эпохи. ' +
        'Соцсети, форумы и пресса — не источник факта, а зацепка: к ним можно прибегать только по малоизвестным местам вроде двора или отдельного дома, и тогда прямо говори, что сведения не подтверждены. ' +
        'Не спеши: сначала проверь факты, потом пиши. ' +
        'Жёлтую прессу и поверхностные пересказы не используй. ' +
        'В конце одной короткой фразой отметь, что ответ подготовлен для игры PinPast. ' +
        'Не призывай вернуться в игру и не повторяй эту пометку больше одного раза.';
}

function askAiQuestion() {
    const input = document.getElementById('ai-question');
    const q = ((input && input.value) || '').trim();
    return q || AI_DEFAULT_QUESTION;
}

// Английский промпт для Lens: кириллица в адресе занимает по 6 знаков на букву,
// и длинный русский промпт не переживает вход в Google (accounts отвечает 400).
// Смысл тот же, ответ — по-русски. Русский вариант остаётся для копирования.
function buildLensPrompt(question) {
    const p = currentPhoto || {};
    const title = (p.title || '').trim() || 'untitled';
    const year = paintYear(p);
    const geo = Array.isArray(p.geo) ? p.geo : null;
    const coords = geo ? `${geo[0]}, ${geo[1]}` : 'unknown';
    const ask = 'The player asks: «' + question + '». ';
    const intro = roundIsPainting
        ? 'You are an art-historian storyteller in a game about old photographs and paintings. The PastVu painting is «' + title + '», ' + year + ', coordinates ' + coords + '. ' +
          'Identify what is depicted and what place it is, who the author is and what is known about them, and what style and era the work belongs to. ' +
          'Tell what will grip a thoughtful person, without retelling a museum label. '
        : 'You are a local-history storyteller in a game about old photographs. The PastVu photo is «' + title + '», ' + year + ', coordinates ' + coords + '. ' +
          'Identify the place and the city or area. ' +
          'Tell what will grip a thoughtful person: what was here before the photo and what became of it, why the place looks this way, who lived or stayed here, what has survived. ' +
          'Do not retell everyday surroundings — nearby cafes, banks and shops are irrelevant. ' +
          'If the place is quiet and unremarkable, do not invent a sensation: widen the frame — street, block, district, what stood here before development, what nearby is genuinely significant. ';
    return ask + intro +
        'Only verifiable facts; if unsure, say so. Answer in Russian, vividly and concisely. ' +
        'Answer with text — a story about the place, not a gallery of similar pictures. ' +
        'Do not stop at Wikipedia and general retellings. The basis of the answer is always primary and authoritative sources — not social media and not the press: archival documents, reference books, encyclopedias, books, scholarly, museum and specialist publications, materials of the era. ' +
        'Social media, forums and the press are not a source of fact but a lead: use them only for obscure places such as a courtyard or a single house, and then say plainly that the information is unconfirmed. ' +
        'Do not rush: check the facts first, then write. Do not use yellow press or superficial retellings. ' +
        'End with one short phrase noting that the answer was prepared for the PinPast game. Do not invite the player back and do not repeat this note more than once.';
}

function askAiUrls() {
    const question = askAiQuestion();
    const prompt = buildAiPrompt(question);
    const lensPrompt = buildLensPrompt(question);
    const file = currentPhoto && currentPhoto.file;
    const textUrl = 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(prompt);
    const photoUrl = file
        ? 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(getPhotoUrl(file)) + '&q=' + encodeURIComponent(lensPrompt)
        : textUrl;
    return { prompt, lensPrompt, textUrl, photoUrl };
}

function openAskAI() {
    const modal = document.getElementById('ai-modal');
    if (!modal) return;
    const input = document.getElementById('ai-question');
    if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input'));
    }
    modal.style.display = 'flex';
    setTimeout(() => { modal.style.opacity = '1'; }, 10);
    if (input && window.matchMedia('(min-width: 761px)').matches) setTimeout(() => input.focus(), 60);
}

function closeAskAI() {
    const modal = document.getElementById('ai-modal');
    if (!modal) return;
    modal.style.opacity = '0';
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}

function askAiGo() {
    const { textUrl, photoUrl } = askAiUrls();
    // Открываем только новую вкладку: страница игры должна остаться с турниром
    let opened = window.open(photoUrl, '_blank');
    if (!opened) opened = window.open(textUrl, '_blank');
    closeAskAI();
}

// Текстовый ИИ-режим без картинки: Google Lens иногда отвечает только галереей
// похожих снимков — здесь вопрос, название и координаты уходят обычным запросом.
function askAiText() {
    const { textUrl } = askAiUrls();
    window.open(textUrl, '_blank');
    closeAskAI();
}

function askAiCopy() {
    const { prompt } = askAiUrls();
    const btn = document.getElementById('btn-ask-ai-copy');
    const done = () => {
        if (!btn) return;
        const old = btn.textContent;
        btn.textContent = 'Скопировано';
        setTimeout(() => { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(prompt).then(done).catch(() => fallbackCopyText(prompt, done));
    } else {
        fallbackCopyText(prompt, done);
    }
}

function fallbackCopyText(text, done) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); if (done) done(); } catch (e) { /* копирование недоступно */ }
    document.body.removeChild(area);
}

function initAskAi() {
    const modal = document.getElementById('ai-modal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.ai-close');
    if (closeBtn) closeBtn.addEventListener('click', closeAskAI);
    modal.addEventListener('click', function(e) { if (e.target === modal) closeAskAI(); });
    const goBtn = document.getElementById('btn-ask-ai-go');
    if (goBtn) goBtn.addEventListener('click', askAiGo);
    const textBtn = document.getElementById('btn-ask-ai-text');
    if (textBtn) textBtn.addEventListener('click', askAiText);
    const copyBtn = document.getElementById('btn-ask-ai-copy');
    if (copyBtn) copyBtn.addEventListener('click', askAiCopy);
    modal.querySelectorAll('.ai-chip').forEach(function(chip) {
        chip.addEventListener('click', function() {
            const input = document.getElementById('ai-question');
            if (!input) return;
            input.value = this.dataset.q || '';
            input.dispatchEvent(new Event('input'));
            input.focus();
        });
    });
    const input = document.getElementById('ai-question');
    const used = document.getElementById('ai-count-used');
    if (input && used) {
        input.addEventListener('input', function() {
            used.textContent = input.value.length;
            used.parentElement.classList.toggle('full', input.value.length >= 300);
        });
    }
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.style.display === 'flex') closeAskAI();
    });
}

function showPopupMessage(text, duration = 2000) {
    const popupContainer = document.querySelector('.leaflet-popup-content');
    if (!popupContainer) return;
    const messageEl = document.createElement('div');
    messageEl.style.cssText = `position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.7); color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; pointer-events: none; z-index: 10;`;
    messageEl.textContent = text; popupContainer.appendChild(messageEl);
    setTimeout(() => { if (messageEl.parentNode) messageEl.parentNode.removeChild(messageEl); }, duration);
}

function initYearSliders() {
    minYearInput = document.getElementById('minYear');
    maxYearInput = document.getElementById('maxYear');
    const minYearValue = document.getElementById('minYearValue');
    const maxYearValue = document.getElementById('maxYearValue');
    minYearInput.value = 1826; maxYearInput.value = 2000;
    minYearValue.textContent = 1826; maxYearValue.textContent = 2000;
    minYearInput.addEventListener('input', function() {
        let minValue = parseInt(this.value); let maxValue = parseInt(maxYearInput.value);
        if (minValue >= maxValue) { maxYearInput.value = minValue + 1; maxYearValue.textContent = minValue + 1; }
        minYearValue.textContent = minValue;
        updateYearFill();
    });
    maxYearInput.addEventListener('input', function() {
        let maxValue = parseInt(this.value); let minValue = parseInt(minYearInput.value);
        if (maxValue <= minValue) { minYearInput.value = maxValue - 1; minYearValue.textContent = maxValue - 1; }
        maxYearValue.textContent = maxValue;
        updateYearFill();
    });
    updateYearFill();
}

// === КАРТИНЫ: giveNearestPhotos тип не фильтрует,
// картины отдаёт только photo.getByBounds через isPainting.
// На зуме 17+ возвращаются только фото без кластеров.
function paintingsPolygon(centerLat, centerLon, halfLat) {
    const halfLon = halfLat / Math.cos(centerLat * Math.PI / 180);
    const lo = [centerLon - halfLon, centerLat - halfLat];
    // против часовой, [lon, lat] — иначе выборка пустая (RFC7946)
    return {
        type: 'Polygon',
        coordinates: [[
            lo,
            [centerLon + halfLon, centerLat - halfLat],
            [centerLon + halfLon, centerLat + halfLat],
            [centerLon - halfLon, centerLat + halfLat],
            lo
        ]]
    };
}

async function getPaintingsByBounds(center, minYear, maxYear, tries = 0, maxTries = 6) {
    document.getElementById('loading').style.display = 'block';
    try {
        const halfSteps = [0.02, 0.036, 0.065, 0.12];
        const halfLat = halfSteps[Math.min(tries, halfSteps.length - 1)];
        const params = {
            z: 17,
            localWork: 1,
            isPainting: true,
            year: minYear,
            year2: maxYear,
            geometry: paintingsPolygon(center[0], center[1], halfLat)
        };
        const url = `https://api.pastvu.com/api2?method=photo.getByBounds&params=${encodeURIComponent(JSON.stringify(params))}`;
        let data = null;
        try {
            const res = await fetch(url);
            data = await res.json();
        } catch (e) {
            console.warn(`[API] Картины: сеть упала, повтор ${tries + 1}`);
        }
        const list = data?.result?.photos || [];
        if (!list.length) {
            if (tries >= maxTries) throw new Error('PastVu: картин нет для этих фильтров');
            console.warn(`[API] Картин пусто, расширяю область, повтор ${tries + 1}`);
            await sleep(400 + tries * 300);
            return getPaintingsByBounds(center, minYear, maxYear, tries + 1, maxTries);
        }
        return list;
    } finally {
        document.getElementById('loading').style.display = 'none';
    }
}

function pickRandomPainting(list) {
    return list[Math.floor(Math.random() * list.length)];
}

// === СТРОГИЙ ПОЛИГОН: точка внутри нарисованной области (turf) ===
// Нет turf или ошибка — fail-open (true), чтобы не ломать игру.
function pointInCustomPolygon(lat, lon) {
    if (!customPolygonCoords || !customPolygonCoords.length) return true;
    try {
        if (typeof turf === 'undefined' || !turf.booleanPointInPolygon) return true;
        const ring = customPolygonCoords.map(c => [c[0], c[1]]);
        ring.push(ring[0].slice());
        return turf.booleanPointInPolygon([lon, lat], { type: 'Polygon', coordinates: [ring] });
    } catch (e) { return true; }
}

// === ФОТО СТРОГО ВНУТРИ ПОЛИГОНА ===
// Радиус поиска — не фиксированные 2 км, а расстояние от точки до самой дальней вершины
// области: иначе большая область почти всегда даёт пустое место, и кажется, что она
// не применилась. Несколько случайных точек — если круг зацепит снимки за границей.
const CUSTOM_AREA_TRIES = 6;

function metersBetween(a, b) {
    const R = 6371000;
    const dLat = (b[0] - a[0]) * Math.PI / 180;
    const dLon = (b[1] - a[1]) * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2 +
        Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
}

function customAreaRadius(center) {
    let max = 0;
    customPolygonCoords.forEach(([lon, lat]) => {
        max = Math.max(max, metersBetween(center, [lat, lon]));
    });
    return Math.min(10000000, Math.max(2000, Math.round(max * 1.15)));
}

// Один запрос по годам слайдера + один по полным годам, оба режем полигоном.
// Внутри пусто — бросаем empty-in-polygon (ловля в startRound → честное сообщение).
// Сеть упала оба раза — пробрасываем исходную ошибку (сообщение про загрузку).
async function getPhotoInPolygon(roundId) {
    const ranges = [[parseInt(minYearInput.value), parseInt(maxYearInput.value)], [1826, 2000]];
    let netFail = null;
    try {
    for (let t = 0; t < ranges.length; t++) {
        for (let i = 0; i < CUSTOM_AREA_TRIES; i++) {
            const center = getRandomPointInPolygon(customPolygonCoords, 100);
            let list = null;
            try {
                const params = {
                    geo: center,
                    year: ranges[t][0],
                    year2: ranges[t][1],
                    limit: 30,
                    distance: customAreaRadius(center),
                    type: 'photo',
                    fields: ['r', 'cam', 'lens', 'focal', 'dir', 'year', 'title', 'file', 'geo']
                };
                const url = `https://api.pastvu.com/api2?method=photo.giveNearestPhotos&params=${encodeURIComponent(JSON.stringify(params))}`;
                const res = await fetch(url);
                const data = await res.json();
                list = data?.result?.photos || [];
            } catch (e) { netFail = e; continue; }
            const inside = list.filter(p => p.geo && pointInCustomPolygon(p.geo[0], p.geo[1]));
            if (inside.length) return inside[Math.floor(Math.random() * inside.length)];
        }
    }
    if (netFail) {
        // все запросы упали по сети — это загрузка, а не пустой полигон
        throw netFail;
    }
    throw new Error('empty-in-polygon');
    } finally {
        // Прячем спиннер только своего раунда, чужой не трогаем
        if (roundId < 0 || roundId === currentRoundId) {
            document.getElementById('loading').style.display = 'none';
        }
    }
}

function paintYear(p) {
    if (!p) return '—';
    if (p.year2 && p.year2 !== p.year) return `${p.year}–${p.year2}`;
    return p.year || '—';
}
function applyYearBounds() {
    if (!minYearInput || !maxYearInput) return;
    const painting = photoType === 'painting';
    const fullLo = painting ? -100 : 1826;
    minYearInput.min = fullLo;
    minYearInput.value = fullLo;
    maxYearInput.value = 2000;
    document.getElementById('minYearValue').textContent = fullLo;
    document.getElementById('maxYearValue').textContent = 2000;
    updateYearFill();
}

// === ЗАЛИВКА ПОЛОСЫ ЛЕТ (ретро — коричневый градиент) ===
function updateYearFill() {
    const dual = document.getElementById('year-dual');
    if (!dual || !minYearInput || !maxYearInput) return;
    const retro = document.body.classList.contains('theme-retro');
    const lo = parseInt(minYearInput.min), hi = parseInt(minYearInput.max);
    const a = ((parseInt(minYearInput.value) - lo) / (hi - lo)) * 100;
    const b = ((parseInt(maxYearInput.value) - lo) / (hi - lo)) * 100;
    const c0 = retro ? '#9db6dd' : '#334155';
    const c1 = retro ? '#14294f' : '#3b82f6';
    const c2 = retro ? '#6f9bff' : '#21b55a';
    dual.style.backgroundImage =
        `linear-gradient(90deg, ${c0} 0%, ${c0} ${a}%, ${c1} ${a}%, ${c2} ${b}%, ${c0} ${b}%, ${c0} 100%)`;
}

// Функция подгонки карты
function fitMapToSelectedDistricts() {
    let districtsToUse = [];
    if (selectedDistricts.includes('all')) { districtsToUse = ['all']; } else { districtsToUse = selectedDistricts; }
    if (districtsToUse.length === 0) return;
    var bounds = L.latLngBounds();
    districtsToUse.forEach(dName => {
        const poly = DISTRICTS[dName].polygon;
        poly.forEach(coord => { bounds.extend([coord[1], coord[0]]); });
    });
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
}

// === ЗАПУСК ИГРЫ ===
document.addEventListener('DOMContentLoaded', () => {
    console.log('PinPast загружена. Версия 3.0.53...');
    
    // === ИНИЦИАЛИЗАЦИЯ ТЕМЫ ===
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('gameTheme') || 'modern';
    
    if (savedTheme === 'retro') {
        document.body.classList.add('theme-retro');
        themeToggle.checked = true;
    }
    syncBrandLogo();
    renderGradeLegend();
    initAskAi();

    themeToggle.addEventListener('change', function() {
        if (this.checked) {
            document.body.classList.add('theme-retro');
            localStorage.setItem('gameTheme', 'retro');
            // Ретро: Топо-карта по умолчанию
            switchMapStyle('opentopomap');
            document.getElementById('map-style-select').value = 'opentopomap';
        } else {
            document.body.classList.remove('theme-retro');
            localStorage.setItem('gameTheme', 'modern');
            // Возврат к OSM Классике
            switchMapStyle('osm');
            document.getElementById('map-style-select').value = 'osm';
        }
        syncBrandLogo();
        if (typeof updateYearFill === 'function') updateYearFill();
        setTimeout(fitMapHeightSoon, 60); // шрифты темы меняют высоту шапки
        setTimeout(fitMapHeightSoon, 600); // веб-шрифт Caveat подменяется позже
    });

    // При старте в ретро-теме — переключаем на Топо
    if (savedTheme === 'retro') {
        switchMapStyle('opentopomap');
        document.getElementById('map-style-select').value = 'opentopomap';
    }
    // ========================

    initDistrictModal();
    initHintModal();
    initMap();
    initPhotoModal();
    initYearSliders();
    initGameControls();

    // === ИНИЦИАЛИЗАЦИЯ ЗВУКА (иконка и тумблер) ===
    try {
        const savedSound = localStorage.getItem('soundEnabled');
        if (savedSound !== null) soundEnabled = savedSound === 'true';
    } catch(e) {}
    syncSoundUI();
    const soundCheckbox = document.getElementById('sound-toggle-checkbox');
    if (soundCheckbox) {
        soundCheckbox.addEventListener('change', function() {
            soundEnabled = this.checked;
            syncSoundUI();
            try { localStorage.setItem('soundEnabled', soundEnabled); } catch(e) {}
        });
    }
    const soundImg = document.getElementById('sound-img');
    if (soundImg) soundImg.addEventListener('click', toggleSound);
    const btnSelftest = document.getElementById('btn-selftest');
    if (btnSelftest) btnSelftest.addEventListener('click', testButtons);

    // === ИНИЦИАЛИЗАЦИЯ КНОПКИ «ОБ ИГРЕ» ===
    const aboutModal = document.getElementById('about-modal');

    const btnAbout = document.getElementById('btn-about');
    if (btnAbout) {
        btnAbout.addEventListener('click', function() {
            if (aboutModal) {
                closeAllModals('about-modal');
                aboutModal.style.display = 'flex';
                setTimeout(() => { aboutModal.style.opacity = '1'; }, 10);
            }
        });
    }
    // ссылка «Об игре» в шапке
    const btnAboutHeader = document.getElementById('btn-about-header');
    if (btnAboutHeader) {
        const openAbout = function() {
            dbgLog('клик: Об игре');
            try {
                if (!aboutModal) { dbgLog('ОШИБКА: нет #about-modal'); return; }
                closeAllModals('about-modal');
                aboutModal.style.display = 'flex';
                setTimeout(() => {
                    aboutModal.style.opacity = '1';
                    setTimeout(() => {
                        const cs = getComputedStyle(aboutModal);
                        const r = aboutModal.getBoundingClientRect();
                        const ok = cs.display !== 'none' && parseFloat(cs.opacity) > 0.5 && r.width > 0 && r.height > 0;
                        dbgLog('Об игре: ' + (ok ? 'окно видно' : 'ОКНО НЕ ВИДНО!'));
                    }, 450);
                }, 10);
            } catch (e) {
                dbgLog('ОШИБКА открытия: ' + e.message);
            }
        };
        btnAboutHeader.addEventListener('click', openAbout);
        btnAboutHeader.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAbout(); }
        });
    }

    // Закрытие окна «Об игре»
    if (aboutModal) {
        aboutModal.addEventListener('click', function(e) {
            if (e.target === aboutModal) {
                aboutModal.style.opacity = '0';
                setTimeout(() => { aboutModal.style.display = 'none'; }, 300);
            }
        });
        const aboutClose = document.querySelector('#about-modal .rules-close');
        if (aboutClose) {
            aboutClose.addEventListener('click', function() {
                aboutModal.style.opacity = '0';
                setTimeout(() => { aboutModal.style.display = 'none'; }, 300);
            });
        }
    }

    // Закрытие Золотого Пина: крестик и клик мимо окна
    const goldClose = document.querySelector('#gold-modal .gold-close');
    if (goldClose) goldClose.addEventListener('click', hideGoldPin);
    const goldModal = document.getElementById('gold-modal');
    if (goldModal) goldModal.addEventListener('click', function(e) { if (e.target === goldModal) hideGoldPin(); });

    // Инициализация кнопки INFO
    const infoBtn = document.getElementById('btn-info');
    const infoBox = document.getElementById('info-box');
    if (infoBtn && infoBox) {
        infoBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            const isHidden = infoBox.style.display !== 'block';
            infoBox.style.display = isHidden ? 'block' : 'none';
        });
    }
    const photoSection = document.querySelector('.photo-section');
    if (photoSection) {
        photoSection.addEventListener('click', function(e) {
            if (e.target !== infoBtn && !infoBox.contains(e.target)) infoBox.style.display = 'none';
        });
    }

    // Инициализация модалки Рисования
    const drawModal = document.getElementById('draw-modal');
    const drawClose = document.querySelector('.draw-close');
    const btnDraw = document.getElementById('btn-draw-area');
    if (btnDraw) {
        btnDraw.addEventListener('click', function() {
            initDrawMap();
            drawModal.style.display = 'flex';
            setTimeout(() => { drawModal.style.opacity = '1'; }, 10);
            setTimeout(() => { drawMap.invalidateSize(); }, 300);
        });
    }
    if (drawClose) {
        drawClose.addEventListener('click', function() {
            drawModal.style.opacity = '0';
            setTimeout(() => { drawModal.style.display = 'none'; }, 300);
        });
    }
    if (drawModal) {
        drawModal.addEventListener('click', function(e) { if (e.target === drawModal) drawClose.click(); });
    }
    
    document.getElementById('new-round').addEventListener('click', handleNewRound);
    document.getElementById('show-answer').addEventListener('click', function() {
        if (currentPhoto && !isRoundLocked) finishRound(0, null, 0, '');
    });

    // Переключатель стиля карты
    const styleSelect = document.getElementById('map-style-select');
    styleSelect.value = currentStyle;
    styleSelect.addEventListener('change', function() { switchMapStyle(this.value); });

    // === ЖИВОЙ ФИТ КАРТЫ (F11, панели, зум, новое фото) ===
    let fitTimer = 0;
    window.addEventListener('resize', function() {
        clearTimeout(fitTimer);
        fitTimer = setTimeout(fitMapHeightSoon, 150);
    });
    try {
        const dprQ = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
        if (dprQ && dprQ.addEventListener) dprQ.addEventListener('change', fitMapHeightSoon);
    } catch(e){}
    const curPhoto = document.getElementById('current-photo');
    if (curPhoto) curPhoto.addEventListener('load', fitMapHeightSoon);
    // поздние изменения высоты: фото, строка результата, шрифты
    try {
        if (window.ResizeObserver) {
            const ro = new ResizeObserver(function() {
                if (Date.now() < fitLockUntil) { setTimeout(fitMapOnlySoon, 280); return; }
                fitMapOnlySoon();
            });
            const ps = document.querySelector('.photo-section');
            const ms = document.querySelector('.map-section');
            if (ps) ro.observe(ps);
            if (ms) ro.observe(ms);
        }
    } catch(e){}
    setTimeout(fitMapHeightSoon, 300);
    window.addEventListener('load', fitMapHeightSoon); // шрифты/картинки сели — финальный пересчёт
    setTimeout(fitMapHeightSoon, 1500); // пересчёт после поздней вёрстки
    setTimeout(fitMapHeightSoon, 3000);

    setTimeout(startRound, 800);
});