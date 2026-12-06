// URL base da Weather Forecast API da Open-Meteo
const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";

const loadingSpinner = document.getElementById("loadingSpinner");
const detailsCard = document.getElementById("detailsCard");
const alertContainer = document.getElementById("alertContainer");

const cityContinentEl = document.getElementById("cityContinent");
const cityNameEl = document.getElementById("cityName");
const cityCountryEl = document.getElementById("cityCountry");
const cityRegionEl = document.getElementById("cityRegion");
const currentTempEl = document.getElementById("currentTemp");
const weatherDescriptionEl = document.getElementById("weatherDescription");
const observationTimeEl = document.getElementById("observationTime");
const windSpeedEl = document.getElementById("windSpeed");
const windDirectionEl = document.getElementById("windDirection");
const cityCoordsEl = document.getElementById("cityCoords");
const cityTimezoneEl = document.getElementById("cityTimezone");
const cityElevationEl = document.getElementById("cityElevation");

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

function showAlert(message, type = "danger") {
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show shadow-sm" role="alert">
            <i class="bi bi-exclamation-triangle-fill me-2"></i> ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fechar"></button>
        </div>
    `;
}

function getWeatherDescription(code) {
    const weatherMap = {
        0: "Céu limpo",
        1: "Principalmente limpo",
        2: "Parcialmente nublado",
        3: "Nublado",
        45: "Nevoeiro",
        48: "Nevoeiro com depósito de geada",
        51: "Garoa leve",
        53: "Garoa moderada",
        55: "Garoa intensa",
        61: "Chuva leve",
        63: "Chuva moderada",
        65: "Chuva forte",
        71: "Neve leve",
        73: "Neve moderada",
        75: "Neve forte",
        80: "Pancadas de chuva leves",
        81: "Pancadas de chuva moderadas",
        82: "Pancadas de chuva fortes",
        95: "Trovoada"
    };
    return weatherMap[code] || "Condição estável";
}

function getWindCardinal(deg) {
    if (deg === undefined || deg === null) return "";
    const directions = ["Norte (N)", "Nordeste (NE)", "Leste (L)", "Sudeste (SE)", "Sul (S)", "Sudoeste (SO)", "Oeste (O)", "Noroeste (NO)"];
    const index = Math.round(deg / 45) % 8;
    return `Direção: ${directions[index]} (${deg}°)`;
}

async function loadCityDetails() {
    const params = new URLSearchParams(window.location.search);
    
    const id = params.get("id");
    const continent = params.get("continent");
    const name = params.get("name");
    const sub = params.get("sub");
    const country = params.get("country");
    const lat = params.get("lat");
    const lon = params.get("lon");
    const timezone = params.get("timezone");
    const elevationParam = params.get("elevation");

    if (!id || !lat || !lon) {
        showAlert("Identificador ou coordenadas inválidas fornecidas na URL. Retorne à página de listagem.");
        return;
    }

    loadingSpinner.classList.remove("d-none");

    try {
        const response = await fetch(`${FORECAST_API_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto`);

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();
        loadingSpinner.classList.add("d-none");
        detailsCard.classList.remove("d-none");
        detailsCard.classList.add("fade-in");

        cityContinentEl.textContent = continent || "Global";
        cityCountryEl.textContent = country || "País";
        cityNameEl.textContent = name || "Localidade";
        cityRegionEl.textContent = sub || "Região";
        
        if (data.current) {
            currentTempEl.textContent = `${Math.round(data.current.temperature_2m)}°C`;
            weatherDescriptionEl.textContent = getWeatherDescription(data.current.weather_code);
            windSpeedEl.textContent = `${data.current.wind_speed_10m} km/h`;
            windDirectionEl.textContent = getWindCardinal(data.current.wind_direction_10m);
            
            if (data.current.time) {
                const timePart = data.current.time.split("T")[1] || "";
                observationTimeEl.textContent = `Medição local: ${timePart}`;
            }
        }

        const realLat = data.latitude !== undefined ? Number(data.latitude).toFixed(4) : Number(lat).toFixed(4);
        const realLon = data.longitude !== undefined ? Number(data.longitude).toFixed(4) : Number(lon).toFixed(4);
        cityCoordsEl.textContent = `${realLat}, ${realLon}`;
        
        cityTimezoneEl.textContent = data.timezone || timezone || "UTC";

        const finalElevation = (data.elevation !== undefined && data.elevation !== null)
            ? data.elevation
            : (elevationParam !== "" && elevationParam !== null ? elevationParam : 0);
        cityElevationEl.textContent = `${Math.round(Number(finalElevation))} m`;

    } catch (error) {
        loadingSpinner.classList.add("d-none");
        console.error("Erro ao buscar detalhes:", error);
        showAlert("Falha ao carregar os dados meteorológicos detalhados da API. Tente novamente mais tarde.");
    }
}

loadCityDetails();
