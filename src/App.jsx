import React, { useEffect, useMemo, useState } from "react";

const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Icy fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Light freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunder + light hail",
  99: "Thunder + heavy hail",
};

const formatTemp = (value) => `${Math.round(value)}\u00b0`;

const dayLabel = (isoDate) =>
  new Date(isoDate).toLocaleDateString("en-US", { weekday: "short" });

const WeatherStat = ({ label, value, subtext, icon }) => (
  <div className="flex flex-col gap-1 rounded-2xl border border-white/20 bg-white/10 p-4 text-slate-900 shadow-lg backdrop-blur-xl">
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800/80">
      <span className="text-xs font-bold tracking-wide text-sky-700">{icon}</span>
      {label}
    </div>
    <div className="text-2xl font-bold text-slate-900 drop-shadow-sm">{value}</div>
    {subtext ? <div className="text-xs text-slate-800/80">{subtext}</div> : null}
  </div>
);

async function fetchWeather(city) {
  if (!city) {
    throw new Error("Please enter a city");
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city,
  )}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl);
  const geo = await geoRes.json();
  if (!geoRes.ok || !geo.results?.length) {
    throw new Error("Location not found");
  }

  const { latitude, longitude, name, country, timezone } = geo.results[0];
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(
    timezone || "auto",
  )}`;
  const weatherRes = await fetch(forecastUrl);
  const weather = await weatherRes.json();
  if (!weatherRes.ok || !weather.current) {
    throw new Error("Weather data unavailable");
  }

  return {
    location: `${name}${country ? `, ${country}` : ""}`,
    timezone: weather.timezone,
    current: {
      temperature: weather.current.temperature_2m,
      apparent: weather.current.apparent_temperature,
      humidity: weather.current.relative_humidity_2m,
      wind: weather.current.wind_speed_10m,
      code: weather.current.weather_code,
      time: weather.current.time,
    },
    daily:
      weather.daily?.time?.map((time, idx) => ({
        time,
        max: weather.daily.temperature_2m_max?.[idx],
        min: weather.daily.temperature_2m_min?.[idx],
        code: weather.daily.weather_code?.[idx],
      })) || [],
  };
}

const App = () => {
  const [query, setQuery] = useState("New York");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    handleSearch("New York");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = async (city = query) => {
    setError("");
    setLoading(true);
    try {
      const data = await fetchWeather(city.trim());
      setWeather(data);
    } catch (err) {
      setError(err.message || "Failed to fetch weather");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  const forecast = useMemo(
    () => (weather?.daily || []).slice(0, 5),
    [weather?.daily],
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-sky-100 via-sky-200 to-sky-400 text-slate-900">
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-white/40 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-40 h-80 w-80 rounded-full bg-sky-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-10 left-20 h-72 w-72 rounded-full bg-white/30 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
        <header className="mb-8 flex flex-col gap-4 text-center sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-800/70">
              SkyLens
            </p>
            <h1 className="text-3xl font-black text-slate-900 sm:text-4xl">
              Weather at a glance
            </h1>
            <p className="text-slate-800/80">
              Real-time conditions powered by Open-Meteo.
            </p>
          </div>
          <form
            onSubmit={onSubmit}
            className="flex w-full max-w-md items-center gap-3 rounded-full border border-white/30 bg-white/20 px-4 py-2 shadow-lg backdrop-blur-2xl"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city or place"
              className="w-full bg-transparent text-base font-medium text-slate-900 placeholder:text-slate-700/70 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Loading..." : "Search"}
            </button>
          </form>
        </header>

        <main className="grid gap-6">
          <section className="rounded-3xl border border-white/30 bg-white/20 p-6 shadow-2xl backdrop-blur-3xl sm:p-8">
            {error ? (
              <div className="rounded-2xl border border-red-200/70 bg-red-50/80 px-4 py-3 text-red-700">
                {error}
              </div>
            ) : null}

            {!weather && !loading ? (
              <div className="text-center text-slate-800/80">
                Search for a city to see the weather.
              </div>
            ) : null}

            {weather ? (
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3 text-slate-800/80">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/50 bg-white/30 text-xs font-bold text-sky-700">
                        WX
                      </div>
                      <div>
                        <p className="text-sm uppercase tracking-wide text-slate-700/70">
                          {weather.location}
                        </p>
                        <p className="text-3xl font-black text-slate-900">
                          {WEATHER_CODES[weather.current.code] || "Weather"}
                        </p>
                        <p className="text-sm text-slate-700/80">
                          Local time:{" "}
                          {new Date(weather.current.time).toLocaleString(
                            "en-US",
                            {
                              hour: "numeric",
                              minute: "2-digit",
                              weekday: "short",
                              timeZone: weather.timezone,
                            },
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-end gap-6">
                      <div className="text-7xl font-black leading-none text-slate-900 drop-shadow-sm sm:text-8xl">
                        {formatTemp(weather.current.temperature)}
                      </div>
                      <div className="space-y-1 text-slate-800/80">
                        <div className="text-lg font-semibold">
                          Feels like {formatTemp(weather.current.apparent)}
                        </div>
                        <div className="text-sm">
                          High{" "}
                          {forecast?.[0]?.max ? formatTemp(forecast[0].max) : "--"}{" "}
                          / Low {forecast?.[0]?.min ? formatTemp(forecast[0].min) : "--"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                  <WeatherStat
                    label="Humidity"
                    value={`${Math.round(weather.current.humidity)}%`}
                    subtext="Comfort feels"
                    icon="H2O"
                  />
                  <WeatherStat
                    label="Wind"
                    value={`${Math.round(weather.current.wind)} km/h`}
                    subtext="Air flow"
                    icon="WND"
                  />
                  <WeatherStat
                    label="Sky"
                    value={WEATHER_CODES[weather.current.code] || "--"}
                    subtext="Condition"
                    icon="SKY"
                  />
                </div>
              </div>
            ) : null}
          </section>

          {weather ? (
            <section className="rounded-3xl border border-white/25 bg-white/15 p-6 shadow-2xl backdrop-blur-3xl sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-700/70">
                    Forecast
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Next few days
                  </h2>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {forecast.map((day) => (
                  <div
                    key={day.time}
                    className="rounded-2xl border border-white/20 bg-white/20 p-4 text-slate-900 shadow-lg backdrop-blur-2xl"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-800/80">
                      <span>{dayLabel(day.time)}</span>
                      <span className="text-xs font-bold tracking-wide text-sky-700">
                        WX
                      </span>
                    </div>
                    <div className="mt-3 text-xl font-bold">
                      {WEATHER_CODES[day.code] || "--"}
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-800/80">
                      <span className="font-semibold">
                        {day.max ? formatTemp(day.max) : "--"}
                      </span>
                      <span className="text-slate-700/70">/</span>
                      <span>{day.min ? formatTemp(day.min) : "--"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
};

export default App;
