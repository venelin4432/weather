
// Взимаме елементите от HTML
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const weatherFilter = document.getElementById("weatherFilter");
const weatherCards = document.getElementById("weatherCards");
const statusText = document.getElementById("status");

// Тук ще пазим получените данни
let prognoza = [];

// Описания на времето
function vremeOpisanie(code) {
    if (code === 0) return "Слънчево ";
    if (code === 1) return "Предимно слънчево ";
    if (code === 2) return "Променлива облачност ";
    if (code === 3) return "Облачно ";

    if (code === 45 || code === 48) {
        return "Мъгливо ";
    }

    if (code >= 51 && code <= 67) {
        return "Дъждовно ";
    }

    if (code >= 71 && code <= 77) {
        return "Сняг ";
    }

    if (code >= 80 && code <= 82) {
        return "Валежи ";
    }

    if (code >= 95) {
        return "Гръмотевична буря ";
    }

    return "Променливо време ";
}

// Определяме категорията за филтъра
function vremeTip(code) {
    if (code <= 1) return "sunny";

    if (code >= 51 && code <= 67) return "rainy";
    if (code >= 80) return "rainy";

    return "cloudy";
}

// Функция за показване на картите
function pokazhi(spisak) {

    // Изчистваме старите карти
    weatherCards.textContent = "";

    // Проверяваме дали има резултати
    if (spisak.length === 0) {
        statusText.textContent = "Няма резултати за този филтър.";
        return;
    }

    statusText.textContent = "Прогнозата е заредена успешно!";

    // Създаваме карта за всеки ден
    spisak.forEach(function (den) {

        const karta = document.createElement("div");
        karta.className = "weather-card";

        const data = document.createElement("h2");
        data.textContent = den.data;

        const vreme = document.createElement("p");
        vreme.textContent = den.opisanie;

        const temperatura = document.createElement("p");
        temperatura.className = "temperature";
        temperatura.textContent =
            den.max + "°C / " + den.min + "°C";

        const veroyatnost = document.createElement("p");
        veroyatnost.textContent =
            "Вероятност за валежи: " +
            (den.valezhi ?? "Няма данни") + "%";

        karta.appendChild(data);
        karta.appendChild(vreme);
        karta.appendChild(temperatura);
        karta.appendChild(veroyatnost);

        weatherCards.appendChild(karta);
    });
}

// Функция за търсене на град
async function tyrsiGrad(grad) {

    try {

        // Показваме съобщение за зареждане
        statusText.textContent = "Зарежда се...";
        weatherCards.textContent = "";
        prognoza = [];

        // Първа заявка: намираме координатите
        const urlGrad =
            "https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(grad) +
            "&count=1&language=bg&format=json";

        const otgovorGrad = await fetch(urlGrad);

        if (!otgovorGrad.ok) {
            throw new Error("Проблем при търсенето на града.");
        }

        const danniGrad = await otgovorGrad.json();

        // Проверяваме дали градът съществува
        if (!danniGrad.results || danniGrad.results.length === 0) {
            statusText.textContent = "Не е намерен такъв град.";
            return;
        }

        const gradInfo = danniGrad.results[0];

        const latitude = gradInfo.latitude;
        const longitude = gradInfo.longitude;

        // Втора заявка: получаваме прогнозата
        const urlVreme =
            "https://api.open-meteo.com/v1/forecast" +
            "?latitude=" + latitude +
            "&longitude=" + longitude +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
            "&forecast_days=7" +
            "&timezone=auto";

        const otgovorVreme = await fetch(urlVreme);

        if (!otgovorVreme.ok) {
            throw new Error("Проблем при зареждането на прогнозата.");
        }

        const danniVreme = await otgovorVreme.json();

        const daily = danniVreme.daily;

        if (!daily || !daily.time || daily.time.length === 0) {
            throw new Error("Няма налични данни за прогнозата.");
        }

        // Превръщаме данните в удобен списък
        prognoza = daily.time.map(function (data, index) {

            const code = daily.weather_code?.[index];

            return {
                data: data,
                opisanie: vremeOpisanie(code),
                tip: vremeTip(code),
                max: daily.temperature_2m_max?.[index] ?? "Няма данни",
                min: daily.temperature_2m_min?.[index] ?? "Няма данни",
                valezhi:
                    daily.precipitation_probability_max?.[index] ?? "Няма данни"
            };
        });

        statusText.textContent =
            "Прогноза за " + gradInfo.name +
            (gradInfo.country ? ", " + gradInfo.country : "");

        // Показваме картите
        filtrirai();

    } catch (greshka) {

        // Съобщение при грешка
        console.error(greshka);

        statusText.textContent =
            "Възникна грешка. Провери интернет връзката и опитай отново.";

        weatherCards.textContent = "";
    }
}

// Функция за филтриране
function filtrirai() {

    const izbranTip = weatherFilter.value;

    let filtrirani = prognoza;

    if (izbranTip !== "all") {
        filtrirani = prognoza.filter(function (den) {
            return den.tip === izbranTip;
        });
    }

    pokazhi(filtrirani);
}

// Обработка на формата за търсене
searchForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const grad = cityInput.value.trim();

    if (grad === "") {
        statusText.textContent = "Моля, въведи име на град.";
        return;
    }

    tyrsiGrad(grad);
});

// Обработка на филтъра
weatherFilter.addEventListener("change", function () {
    filtrirai();
});
