import React, { useState, useEffect } from 'react';
import { Icons } from './Icons';

interface WeatherData {
  temperature: number;
  weatherCode: number;
  locationName: string;
}

export const WeatherWidget: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Time update
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchWeather = async (latitude: number, longitude: number, locationOverride?: string) => {
    try {
      // 1. Fetch Weather (Open-Meteo)
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
      );
      if (!weatherRes.ok) throw new Error("Weather API failed");
      const weatherJson = await weatherRes.json();
      
      let locationName = locationOverride;

      // 2. Fetch Location Name (Nominatim Reverse Geocoding) only if override not provided
      if (!locationName) {
        try {
          const locRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=14&addressdetails=1&accept-language=ko`
          );
          const locJson = await locRes.json();
          const address = locJson.address;
          locationName = address.borough || address.quarter || address.city || address.town || "현 위치";
        } catch (e) {
          locationName = "위치 확인 불가";
        }
      }

      setWeather({
        temperature: weatherJson.current_weather.temperature,
        weatherCode: weatherJson.current_weather.weathercode,
        locationName: locationName || "서울"
      });
      setError(null);
    } catch (err) {
      console.error("Failed to fetch weather info", err);
      // Even if fetch fails, show error string, not object
      setError("날씨 정보 없음");
    } finally {
      setLoading(false);
    }
  };

  // Weather & Location fetch
  useEffect(() => {
    if (!navigator.geolocation) {
      // Fallback to Seoul if geolocation is not supported
      fetchWeather(37.5665, 126.9780, "서울 (기본)");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchWeather(latitude, longitude);
      },
      (err) => {
        console.warn("Geolocation error or denied:", err.message);
        // Fallback to Seoul on error/deny
        fetchWeather(37.5665, 126.9780, "서울 (기본)");
      }
    );
  }, []);

  const getWeatherIcon = (code: number) => {
    if (code === 0) return <Icons.Sun className="text-orange-500" size={20} />;
    if (code >= 1 && code <= 3) return <Icons.Cloud className="text-gray-400 dark:text-gray-300" size={20} />;
    if (code >= 51 && code <= 67) return <Icons.CloudRain className="text-blue-400" size={20} />;
    if (code >= 71 && code <= 77) return <Icons.CloudSnow className="text-sky-200" size={20} />;
    if (code >= 80 && code <= 82) return <Icons.CloudRain className="text-blue-500" size={20} />;
    if (code >= 85 && code <= 86) return <Icons.CloudSnow className="text-sky-300" size={20} />;
    if (code >= 95) return <Icons.CloudLightning className="text-purple-500" size={20} />;
    
    return <Icons.Cloud className="text-gray-400" size={20} />;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  return (
    <div className="flex flex-col items-center justify-center animate-in fade-in slide-in-from-top-2 duration-500">
      {/* Time */}
      <div className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white tracking-tight tabular-nums mb-0.5 leading-none">
        {formatTime(time)}
      </div>

      {/* Weather Row */}
      <div className="flex items-center gap-2 h-6">
        {loading ? (
          <Icons.Loader2 className="animate-spin text-gray-400" size={14} />
        ) : error ? (
          <span className="text-[10px] text-gray-400">{error}</span>
        ) : weather ? (
          <>
            {getWeatherIcon(weather.weatherCode)}
            <span className="text-base font-medium text-gray-600 dark:text-zinc-300 leading-none">
              {Math.round(weather.temperature)}°
            </span>
            <div className="w-px h-3 bg-gray-300 dark:bg-zinc-700 mx-0.5"></div>
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-zinc-400 font-medium leading-none">
              <Icons.MapPin size={10} />
              {weather.locationName}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
