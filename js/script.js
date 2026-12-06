// URLs das APIs da Open-Meteo
const GEO_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";

// Elementos do DOM
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const resultsSection = document.getElementById("resultsSection");
const loadingSpinner = document.getElementById("loadingSpinner");
const noResults = document.getElementById("noResults");
const alertContainer = document.getElementById("alertContainer");
const paginationContainer = document.getElementById("paginationContainer");
const prevPageBtn = document.getElementById("prevPage");
const nextPageBtn = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");

// Gerenciamento de Tema Dark / Light
const themeToggleBtn = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const htmlElement = document.documentElement;

function setTheme(theme) {
    htmlElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
    if (theme === "dark") {
        themeIcon.className = "bi bi-sun-fill";
    } else {
        themeIcon.className = "bi bi-moon-fill";
    }
}

const savedTheme = localStorage.getItem("theme") || "dark";
setTheme(savedTheme);

themeToggleBtn.addEventListener("click", () => {
    const currentTheme = htmlElement.getAttribute("data-bs-theme");
    setTheme(currentTheme === "dark" ? "light" : "dark");
});

// Lista de capitais/cidades reais para a tela inicial (evita homônimos estranhos na abertura)
const FEATURED_CITIES = [
    { name: "São Paulo", country_code: "BR" },
    { name: "Tóquio", country_code: "JP" },
    { name: "Lisboa", country_code: "PT" },
    { name: "Nova York", country_code: "US" },
    { name: "Londres", country_code: "GB" },
    { name: "Paris", country_code: "FR" },
    { name: "São Tomé", country_code: "ST" },
    { name: "Praia", country_code: "CV" },
    { name: "Sydney", country_code: "AU" }
];

// Estado da aplicação
let currentState = {
    query: "", // Vazio na abertura para carregar as cidades reais em destaque
    page: 1,
    totalPages: 1,
    resultsPerPage: 12
};

// Mapeia o continente exato a partir do timezone ou country_code
function resolveContinent(city) {
    const tz = (city.timezone || "").split("/")[0];
    const cc = (city.country_code || "").toUpperCase();

    const southAmericaCodes = ["BR", "AR", "CL", "CO", "PE", "VE", "EC", "BO", "PY", "UY", "GY", "SR", "GF"];
    const centralAmericaCodes = ["MX", "GT", "BZ", "SV", "HN", "NI", "CR", "PA", "CU", "DO", "HT", "JM", "PR"];

    if (southAmericaCodes.includes(cc)) return "América do Sul";
    if (centralAmericaCodes.includes(cc)) return "América Central";
    if (tz === "America") return "América do Norte";
    if (tz === "Europe") return "Europa";
    if (tz === "Africa" || (tz === "Atlantic" && cc === "CV") || cc === "ST") return "África";
    if (tz === "Asia") return "Ásia";
    if (tz === "Australia" || tz === "Pacific") return "Oceania";
    if (tz === "Antarctica") return "Antártida";

    return "Global";
}

// Sanitiza e organiza os nomes locais sem jamais deixar "São Paulo" aparecer em outros países (como Japão, São Tomé e Príncipe, Portugal, Cabo Verde)
function resolveLocationHierarchy(city) {
    const continent = resolveContinent(city);
    const country = city.country || "Global";
    const cc = (city.country_code || "").toUpperCase();

    let placeName = city.name || "";
    const admin2 = city.admin2 || "";
    const admin1 = city.admin1 || "";

    // Se o país NÃO for Brasil (BR) e o nome do povoado/roça vier como "São Paulo",
    // substituímos pelo nome real do distrito/município/região daquele país!
    const isHomonymSaoPauloAbroad = cc !== "BR" && /s[aã]o\s*paulo/i.test(placeName);

    let mainTitle = placeName;
    let subLocation = "";

    if (isHomonymSaoPauloAbroad) {
        mainTitle = admin2 || admin1 || country;
        subLocation = (admin2 && admin1 && admin2.toLowerCase() !== admin1.toLowerCase())
            ? admin1
            : country;
    } else if (admin2 && admin2.toLowerCase() !== placeName.toLowerCase()) {
        mainTitle = placeName;
        subLocation = `${admin2}${admin1 && admin1.toLowerCase() !== admin2.toLowerCase() ? ' • ' + admin1 : ''}`;
    } else if (admin1 && admin1.toLowerCase() !== placeName.toLowerCase()) {
        mainTitle = placeName;
        subLocation = admin1;
    } else {
        mainTitle = placeName;
        subLocation = admin1 || country;
    }

    return {
        continent: continent,
        coordsText: `${Number(city.latitude).toFixed(4)}, ${Number(city.longitude).toFixed(4)}`,
        cityAndNeighborhood: mainTitle,
        subLocation: subLocation,
        country: country,
        regionDetail: subLocation || country
    };
}

// Mapeia o clima real da cidade para as paletas CSS
function mapWeatherToTheme(currentWeather, latitude) {
    if (!currentWeather) {
        return { theme: "sunny", label: "Ver Clima", icon: "bi-sun-fill" };
    }

    const code = currentWeather.weather_code;
    const temp = currentWeather.temperature_2m;
    const isDay = currentWeather.is_day;

    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86) || temp <= 2) {
        return { theme: "snow", label: `${Math.round(temp)}°C • Neve / Frio`, icon: "bi-snow" };
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) {
        return { theme: "rainy", label: `${Math.round(temp)}°C • Chuva`, icon: "bi-cloud-rain-fill" };
    }
    if (code === 45 || code === 48) {
        return { theme: "smog", label: `${Math.round(temp)}°C • Nevoeiro`, icon: "bi-cloud-haze2-fill" };
    }
    if (temp >= 34) {
        return { theme: "heatwave", label: `${Math.round(temp)}°C • Calor Intenso`, icon: "bi-thermometer-sun" };
    }
    if (code === 2 || code === 3) {
        return { theme: "cloudy", label: `${Math.round(temp)}°C • Nublado`, icon: "bi-cloud-fill" };
    }
    if (isDay === 0) {
        if (Math.abs(latitude) >= 60) {
            return { theme: "aurora", label: `${Math.round(temp)}°C • Noite Polar`, icon: "bi-stars" };
        }
        return { theme: "clear-night", label: `${Math.round(temp)}°C • Noite Limpa`, icon: "bi-moon-stars-fill" };
    }
    return { theme: "sunny", label: `${Math.round(temp)}°C • Céu Limpo`, icon: "bi-sun-fill" };
}

function showAlert(message, type = "danger") {
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show shadow-sm" role="alert">
            <i class="bi bi-exclamation-triangle-fill me-2"></i> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fechar"></button>
        </div>
    `;
}

function clearAlert() {
    alertContainer.innerHTML = "";
}

async function enrichCitiesWithWeather(cities) {
    if (!cities.length) return [];
    const lats = cities.map(c => c.latitude).join(",");
    const lons = cities.map(c => c.longitude).join(",");

    try {
        const res = await fetch(`${FORECAST_API_URL}?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,is_day`);
        if (!res.ok) return cities;

        const weatherData = await res.json();
        const weatherArray = Array.isArray(weatherData) ? weatherData : [weatherData];

        return cities.map((city, idx) => ({
            ...city,
            currentWeather: weatherArray[idx]?.current || null
        }));
    } catch (e) {
        return cities;
    }
}

// Carrega cidades principais reais na tela inicial
async function loadFeaturedCities() {
    clearAlert();
    loadingSpinner.classList.remove("d-none");
    resultsSection.innerHTML = "";
    noResults.classList.add("d-none");
    paginationContainer.classList.add("d-none");

    try {
        const promises = FEATURED_CITIES.map(async (item) => {
            const res = await fetch(`${GEO_API_URL}?name=${encodeURIComponent(item.name)}&count=5&language=pt&format=json`);
            if (!res.ok) return null;
            const data = await res.json();
            if (!data.results || !data.results.length) return null;
            return data.results.find(r => (r.country_code || "").toUpperCase() === item.country_code) || data.results[0];
        });

        const rawCities = (await Promise.all(promises)).filter(Boolean);
        const enrichedCities = await enrichCitiesWithWeather(rawCities);

        loadingSpinner.classList.add("d-none");
        renderResults(enrichedCities);
    } catch (error) {
        loadingSpinner.classList.add("d-none");
        showAlert("Falha de conexão com a API Open-Meteo. Verifique sua rede e tente novamente.");
    }
}

// Busca por termo digitado pelo usuário
async function fetchCities(cityName, page = 1) {
    if (!cityName) {
        loadFeaturedCities();
        return;
    }

    clearAlert();
    loadingSpinner.classList.remove("d-none");
    resultsSection.innerHTML = "";
    noResults.classList.add("d-none");
    paginationContainer.classList.add("d-none");

    try {
        const response = await fetch(`${GEO_API_URL}?name=${encodeURIComponent(cityName)}&count=50&language=pt&format=json`);
        
        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            loadingSpinner.classList.add("d-none");
            noResults.classList.remove("d-none");
            return;
        }

        // Filtra resultados para priorizar cidades reais e evitar duplicatas de povoados homônimos
        const seenKeys = new Set();
        const filteredResults = data.results.filter(city => {
            const loc = resolveLocationHierarchy(city);
            const uniqueKey = `${loc.cityAndNeighborhood.toLowerCase()}-${(city.country_code || "").toLowerCase()}`;
            if (seenKeys.has(uniqueKey)) return false;
            seenKeys.add(uniqueKey);
            return true;
        });

        currentState.totalPages = Math.ceil(filteredResults.length / currentState.resultsPerPage);
        currentState.page = page;

        const startIndex = (page - 1) * currentState.resultsPerPage;
        const endIndex = startIndex + currentState.resultsPerPage;
        const paginatedResults = filteredResults.slice(startIndex, endIndex);

        const enrichedCities = await enrichCitiesWithWeather(paginatedResults);

        loadingSpinner.classList.add("d-none");
        renderResults(enrichedCities);
        renderPagination();

    } catch (error) {
        loadingSpinner.classList.add("d-none");
        console.error("Erro na requisição:", error);
        showAlert("Falha de conexão com a API Open-Meteo. Verifique sua rede e tente novamente.");
    }
}

function renderResults(cities) {
    resultsSection.innerHTML = "";
    
    cities.forEach((city, index) => {
        const col = document.createElement("div");
        col.className = "col-md-4 col-sm-6 fade-in";
        col.style.animationDelay = `${index * 0.05}s`;

        const weatherInfo = mapWeatherToTheme(city.currentWeather, city.latitude);
        const loc = resolveLocationHierarchy(city);

        const detailUrl = `detalhes.html?id=${city.id}&continent=${encodeURIComponent(loc.continent)}&name=${encodeURIComponent(loc.cityAndNeighborhood)}&sub=${encodeURIComponent(loc.subLocation)}&country=${encodeURIComponent(loc.country)}&lat=${city.latitude}&lon=${city.longitude}&timezone=${encodeURIComponent(city.timezone || '')}&elevation=${city.elevation ?? ''}`;

        col.innerHTML = `
            <div class="card weather-card h-100 rounded-4 p-3" role="button" tabindex="0">
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <!-- 1. Continente e 2. Coordenadas Reais (clicáveis) -->
                        <div class="d-flex justify-content-between align-items-center mb-3 gap-2">
                            <a href="${detailUrl}" class="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle px-2 py-1 fw-semibold clickable-meta-pill">
                                <i class="bi bi-globe-americas"></i>
                                <span>${loc.continent}</span>
                            </a>
                            <a href="${detailUrl}" class="badge bg-secondary-subtle text-secondary-emphasis border px-2 py-1 font-monospace clickable-meta-pill">
                                <i class="bi bi-geo-alt-fill text-danger"></i>
                                <span>${loc.coordsText}</span>
                            </a>
                        </div>

                        <!-- 3. Cidade / Local principal -->
                        <h3 class="card-title fw-bold fs-4 mb-1">
                            <a href="${detailUrl}" class="text-decoration-none text-reset stretched-link">${loc.cityAndNeighborhood}</a>
                        </h3>

                        <!-- Sub-local / Região e 4. País -->
                        <p class="card-text text-muted small mb-1">${loc.subLocation}</p>
                        <p class="card-text text-primary fw-medium small mb-2">
                            <i class="bi bi-flag-fill me-1"></i>${loc.country}
                        </p>
                    </div>

                    <!-- Botão Principal com Papel de Parede Climático Animado -->
                    <div class="card-action-footer position-relative" style="z-index: 2;">
                        <a href="${detailUrl}" data-weather="${weatherInfo.theme}" class="btn btn-weather w-100 rounded-pill d-flex align-items-center justify-content-between px-4">
                            <span class="d-flex align-items-center gap-2">
                                <i class="bi ${weatherInfo.icon} fs-5"></i>
                                <span>${weatherInfo.label}</span>
                            </span>
                            <i class="bi bi-arrow-right-circle-fill fs-5"></i>
                        </a>
                    </div>
                </div>
            </div>
        `;
        resultsSection.appendChild(col);
    });
}

function renderPagination() {
    if (currentState.totalPages > 1) {
        paginationContainer.classList.remove("d-none");
        pageInfo.textContent = `Página ${currentState.page} de ${currentState.totalPages}`;

        if (currentState.page <= 1) {
            prevPageBtn.classList.add("disabled");
        } else {
            prevPageBtn.classList.remove("disabled");
        }

        if (currentState.page >= currentState.totalPages) {
            nextPageBtn.classList.add("disabled");
        } else {
            nextPageBtn.classList.remove("disabled");
        }
    } else {
        paginationContainer.classList.add("d-none");
    }
}

prevPageBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (currentState.page > 1) {
        currentState.page--;
        fetchCities(currentState.query, currentState.page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

nextPageBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (currentState.page < currentState.totalPages) {
        currentState.page++;
        fetchCities(currentState.query, currentState.page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
        currentState.query = searchTerm;
        currentState.page = 1;
        fetchCities(currentState.query, currentState.page);
    }
});

// Carga inicial com capitais e cidades reais do mundo
loadFeaturedCities();
