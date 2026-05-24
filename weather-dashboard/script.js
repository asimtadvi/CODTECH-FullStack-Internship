const apiKey = "cf6d397f61f4a722706ec9d2a2009b9d";


/* DOM ELEMENTS */
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");

const greeting = document.getElementById("greeting");
const dateElement = document.getElementById("date");

const temperature = document.getElementById("temperature");
const weatherCondition = document.getElementById("weather-condition");
const cityName = document.getElementById("city-name");

const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const pressure = document.getElementById("pressure");
const feelsLike = document.getElementById("feels-like");

const forecastList = document.getElementById("forecast-list");

let weatherChart;

/* DATE */
function updateDate() {
    const now = new Date();
    dateElement.innerText = now.toDateString();
}

/* GREETING */
function updateGreeting() {
    const hour = new Date().getHours();

    if (hour < 12) {
        greeting.innerText = "Good Morning";
    } else if (hour < 18) {
        greeting.innerText = "Good Afternoon";
    } else {
        greeting.innerText = "Good Evening";
    }
}

/* WEATHER ICON */
function updateWeatherIcon(condition) {
    const icon = document.querySelector(".hero-right i");

    if (condition.includes("Cloud")) {
        icon.className = "fas fa-cloud";
    } else if (condition.includes("Rain")) {
        icon.className = "fas fa-cloud-rain";
    } else if (condition.includes("Clear")) {
        icon.className = "fas fa-sun";
    } else if (condition.includes("Snow")) {
        icon.className = "fas fa-snowflake";
    } else if (condition.includes("Thunderstorm")) {
        icon.className = "fas fa-bolt";
    } else {
        icon.className = "fas fa-smog";
    }
}

/* CURRENT WEATHER */
async function getWeather(city) {
    try {
        const weatherURL = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

        const response = await fetch(weatherURL);
        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Weather data not found!");
            return;
        }

        temperature.innerText = `${Math.round(data.main.temp)}°C`;
        weatherCondition.innerText = data.weather[0].description;
        cityName.innerText = `${data.name}, ${data.sys.country}`;

        humidity.innerText = `${data.main.humidity}%`;
        wind.innerText = `${Math.round(data.wind.speed * 3.6)} km/h`;
        pressure.innerText = `${data.main.pressure} hPa`;
        feelsLike.innerText = `${Math.round(data.main.feels_like)}°C`;

        updateWeatherIcon(data.weather[0].main);

        getForecast(city);

    } catch (error) {
        console.error(error);
        alert("Error fetching weather data!");
    }
}

/* FORECAST */
async function getForecast(city) {
    try {
        const forecastURL = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`;

        const response = await fetch(forecastURL);
        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Forecast data not found!");
            return;
        }

        forecastList.innerHTML = "";

        const labels = [];
        const temps = [];

        for (let i = 0; i < data.list.length; i += 8) {
            const item = data.list[i];

            const date = new Date(item.dt_txt);
            const day = date.toLocaleDateString("en-US", {
                weekday: "short"
            });

            const temp = Math.round(item.main.temp);
            const condition = item.weather[0].main;

            labels.push(day);
            temps.push(temp);

            forecastList.innerHTML += `
                <div class="forecast-card">
                    <h4>${day}</h4>
                    <p>${temp}°C</p>
                    <p>${condition}</p>
                </div>
            `;
        }

        updateChart(labels, temps);

    } catch (error) {
        console.error(error);
        alert("Error fetching forecast data!");
    }
}

/* CHART */
function updateChart(labels, temps) {
    const canvas = document.getElementById("weatherChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (weatherChart) {
        weatherChart.destroy();
    }

    weatherChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Temperature °C",
                data: temps,
                borderColor: "#38bdf8",
                backgroundColor: "rgba(56,189,248,0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: "white"
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: "white"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                },
                y: {
                    ticks: {
                        color: "white"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                }
            }
        }
    });
}

/* SEARCH */
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();

    if (!city) {
        alert("Please enter a city name!");
        return;
    }

    getWeather(city);
});

/* ENTER KEY */
cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        searchBtn.click();
    }
});

/* DEFAULT LOAD */
updateDate();
updateGreeting();
getWeather("Nagpur");