
const API_KEY = "8eb527962456e8ffd56d3c3fb00f509d";

let currentCity = "";
let forecastDataGlobal = null;

const tabToday = document.getElementById('tabToday');
const tabForecast = document.getElementById('tabForecast');
const contentToday = document.getElementById('contentToday');
const contentForecast = document.getElementById('contentForecast');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const errorBlock = document.getElementById('errorBlock');

// Навігація вкладок (SPA)
tabToday.addEventListener('click', () => {
    tabToday.classList.add('active');
    tabForecast.classList.remove('active');
    if (!errorBlock.style.display || errorBlock.style.display === 'none') {
        contentToday.style.display = 'block';
    }
    contentForecast.style.display = 'none';
});

tabForecast.addEventListener('click', () => {
    tabForecast.classList.add('active');
    tabToday.classList.remove('active');
    contentToday.style.display = 'none';
    if (!errorBlock.style.display || errorBlock.style.display === 'none') {
        contentForecast.style.display = 'block';
    }
});

searchBtn.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) loadWeatherData(city);
});
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = searchInput.value.trim();
        if (city) loadWeatherData(city);
    }
});

window.addEventListener('DOMContentLoaded', () => {
    loadWeatherData("Kyiv");
});

// Запити до API сервера погоди
async function loadWeatherData(cityName) {
    toggleErrorScreen(false);
    try {
        const [currentRes, forecastRes] = await Promise.all([
            fetch(`https://api.openweathermap.org/data/2.5/weather?q=${cityName}&units=metric&appid=${API_KEY}`),
            fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${cityName}&units=metric&appid=${API_KEY}`)
        ]);

        if (!currentRes.ok || !forecastRes.ok) throw new Error();

        const currentData = await currentRes.json();
        const forecastData = await forecastRes.json();

        currentCity = currentData.name;
        searchInput.value = `${currentData.name}, ${currentData.sys.country}`;
        forecastDataGlobal = forecastData;

        renderTodayTab(currentData, forecastData);
        renderForecastTab(forecastData);
        loadNearbyCities(currentData.coord.lat, currentData.coord.lon);

    } catch (err) {
        document.getElementById('errorCityName').textContent = `${cityName} could not be found.`;
        toggleErrorScreen(true);
    }
}


function toggleErrorScreen(show) {
    if (show) {
        errorBlock.style.display = "block";
        contentToday.style.display = "none";
        contentForecast.style.display = "none";
    } else {
        errorBlock.style.display = "none";
        if (tabToday.classList.contains('active')) contentToday.style.display = "block";
        else contentForecast.style.display = "block";
    }
}

function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    let hours = date.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes} ${ampm}`;
}

function formatDate(timestamp) {
    const date = new Date(timestamp * 1000);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}.${date.getFullYear()}`;
}

function getWindDirection(deg) {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const idx = Math.floor(((deg + 11.25) % 360) / 22.5);
    return directions[idx];
}

function renderTodayTab(current, forecast) {
    const view = document.getElementById('currentWeatherView');
    const sr = formatTime(current.sys.sunrise);
    const ss = formatTime(current.sys.sunset);

    const diffSec = current.sys.sunset - current.sys.sunrise;
    const durHours = Math.floor(diffSec / 3600);
    const durMins = Math.floor((diffSec % 3600) / 60);

    view.innerHTML = `
        <div class="cw-date">${formatDate(current.dt)}</div>
        <div class="cw-main">
            <img class="cw-icon" src="https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png" alt="icon">
            <div class="cw-desc">${current.weather[0].description}</div>
        </div>
        <div class="cw-temp-block">
            <div class="cw-temp">${Math.round(current.main.temp)}&deg;C</div>
            <div class="cw-feel">Real Feel ${Math.round(current.main.feels_like)}&deg;</div>
        </div>
        <div class="cw-sun">
            <div>Sunrise: ${sr}</div>
            <div>Sunset: ${ss}</div>
            <div>Duration: ${durHours}:${durMins} hr</div>
        </div>
    `;

    const table = document.getElementById('hourlyTableToday');
    const slicedList = forecast.list.slice(0, 6);

    let rowHead = '<tr><th>TODAY</th>';
    let rowIcon = '<tr><td>Forecast</td>';
    let rowTemp = '<tr><td>Temp (&deg;C)</td>';
    let rowFeel = '<tr><td>RealFeel</td>';
    let rowWind = '<tr><td>Wind (km/h)</td>';

    slicedList.forEach(item => {
        const dateObj = new Date(item.dt * 1000);
        let h = dateObj.getHours();
        const ampm = h >= 12 ? 'pm' : 'am';
        h = h % 12; h = h ? h : 12;
        const timeStr = (dateObj.getHours() === 0) ? '12am' : `${h}${ampm}`;

        rowHead += `<th>${timeStr}</th>`;
        rowIcon += `<td><img class="hourly-icon" src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png"></td>`;
        rowTemp += `<td>${Math.round(item.main.temp)}&deg;</td>`;
        rowFeel += `<td>${Math.round(item.main.feels_like)}&deg;</td>`;
        rowWind += `<td>${Math.round(item.wind.speed * 3.6)} ${getWindDirection(item.wind.deg)}</td>`;
    });

    table.innerHTML = rowHead + '</tr>' + rowIcon + '</tr>' + rowTemp + '</tr>' + rowFeel + '</tr>' + rowWind + '</tr>';
}

// Малювання 5-day
function renderForecastTab(forecast) {
    const container = document.getElementById('forecastDaysContainer');
    container.innerHTML = '';

    const daysData = [];
    const seenDates = new Set();

    forecast.list.forEach(item => {
        const dStr = new Date(item.dt * 1000).toDateString();
        if (!seenDates.has(dStr) && daysData.length < 5) {
            seenDates.add(dStr);
            daysData.push(item);
        }
    });

    const weekdayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const months = ["JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "JAN", "FEB", "MAR", "APR", "MAY"];

    daysData.forEach((day, index) => {
        const dObj = new Date(day.dt * 1000);
        let dayName = weekdayNames[dObj.getDay()];
        if (index === 0) dayName = "TONIGHT";

        const datestr = `${months[dObj.getMonth()]} ${String(dObj.getDate()).padStart(2, '0')}`;

        const card = document.createElement('div');
        card.className = `forecast-day-card ${index === 0 ? 'active' : ''}`;
        card.innerHTML = `
            <div class="fd-name">${dayName}</div>
            <div class="fd-date">${datestr}</div>
            <img class="fd-icon" src="https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png">
            <div class="fd-temp">${Math.round(day.main.temp)}&deg;C</div>
            <div class="fd-desc">${day.weather[0].main}</div>
        `;

        card.addEventListener('click', () => {
            document.querySelectorAll('.forecast-day-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            renderHourlyForSelectedDay(dObj.toDateString());
        });

        container.appendChild(card);
    });

    renderHourlyForSelectedDay(new Date(daysData[0].dt * 1000).toDateString());
}

function renderHourlyForSelectedDay(dateString) {
    const table = document.getElementById('hourlyTableForecast');
    const filteredList = forecastDataGlobal.list.filter(item => {
        return new Date(item.dt * 1000).toDateString() === dateString;
    }).slice(0, 6);

    const targetDate = new Date(dateString);
    const weekdayNames = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

    let rowHead = `<tr><th>${weekdayNames[targetDate.getDay()]}</th>`;
    let rowIcon = '<tr><td>Forecast</td>';
    let rowTemp = '<tr><td>Temp (&deg;C)</td>';
    let rowFeel = '<tr><td>RealFeel</td>';
    let rowWind = '<tr><td>Wind (km/h)</td>';

    filteredList.forEach(item => {
        const dateObj = new Date(item.dt * 1000);
        let h = dateObj.getHours();
        const ampm = h >= 12 ? 'pm' : 'am';
        h = h % 12; h = h ? h : 12;
        const timeStr = (dateObj.getHours() === 0) ? '12am' : `${h}${ampm}`;

        rowHead += `<th>${timeStr}</th>`;
        rowIcon += `<td><img class="hourly-icon" src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png"></td>`;
        rowTemp += `<td>${Math.round(item.main.temp)}&deg;</td>`;
        rowFeel += `<td>${Math.round(item.main.feels_like)}&deg;</td>`;
        rowWind += `<td>${Math.round(item.wind.speed * 3.6)} ${getWindDirection(item.wind.deg)}</td>`;
    });

    table.innerHTML = rowHead + '</tr>' + rowIcon + '</tr>' + rowTemp + '</tr>' + rowFeel + '</tr>' + rowWind + '</tr>';
}

async function loadNearbyCities(lat, lon) {
    const container = document.getElementById('nearbyCitiesContainer');
    container.innerHTML = '';
    try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/find?lat=${lat}&lon=${lon}&cnt=5&units=metric&appid=${API_KEY}`);
        if (!res.ok) return;
        const data = await res.json();

        const citiesList = data.list.filter(item => item.name.toLowerCase() !== currentCity.toLowerCase()).slice(0, 4);

        citiesList.forEach(city => {
            const card = document.createElement('div');
            card.className = 'nearby-card';
            card.innerHTML = `
                <div class="nearby-name">${city.name}</div>
                <img class="nearby-icon" src="https://openweathermap.org/img/wn/${city.weather[0].icon}.png">
                <div class="nearby-temp">${Math.round(city.main.temp)}&deg;C</div>
            `;
            card.addEventListener('click', () => { loadWeatherData(city.name); });
            container.appendChild(card);
        });
    } catch (e) {
        console.log("Error fetching nearby cities");
    }
}
