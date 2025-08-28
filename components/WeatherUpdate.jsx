import React, { useState, useEffect } from "react";
import { View, Text, Image, TouchableOpacity, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const WeatherUpdate = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const apiKey = 'YOUR_API_KEY'; // Replace with your OpenWeatherMap API key

  const fetchWeather = async (latitude, longitude) => {
    try {
      const apiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setWeather({
        condition: data.weather[0].description,
        temperatureC: Math.round(data.main.temp),
        high: Math.round(data.main.temp_max),
        low: Math.round(data.main.temp_min),
        rainfall: data.rain ? data.rain['1h'] : 0,
        wind: data.wind.speed,8888x
      });
    } catch (error) {
      console.error("Error fetching weather data:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const quezonCityCoordinates = { latitude: 14.6760, longitude: 121.0437 };
    fetchWeather(quezonCityCoordinates.latitude, quezonCityCoordinates.longitude);
  }, []);

  if (loading) {
    return (
      <View className="flex items-center justify-center py-8">
        <ActivityIndicator size="large" color="#0000ff" />
        <Text className="text-sm text-gray-500 mt-2">Fetching weather data...</Text>
      </View>
    );
  }

  return (
    <View className="absolute inset-0 flex-row justify-between items-center px-4">
      <LinearGradient
        colors={["rgba(76, 104, 215, 0.8)", "rgba(135, 206, 235, 0.8)"]}
        className="rounded-lg py-4 flex-row justify-between items-center shadow-lg w-full"
      >
        <View className="flex-row items-center">
          <Image
            source={{
              uri: `https://openweathermap.org/img/wn/${weather?.condition.includes("Rain") ? "10d" : "01d"}@2x.png`,
            }}
            style={{ width: 60, height: 60 }}
          />
          <View className="ml-4">
            <Text className="text-white text-lg font-bold">{weather?.condition}</Text>
            <Text className="text-white text-base">High {weather?.high}°C | Low {weather?.low}°C</Text>
            <Text className="text-white text-base">Temperature: {weather?.temperatureC}°C</Text>
            <Text className="text-white text-base">Rainfall: {weather?.rainfall} mm</Text>
            <Text className="text-white text-base">Wind: {weather?.wind} m/s</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => fetchWeather(14.6760, 121.0437)} className="ml-4">
          <Text className="text-white text-xs underline">Refresh</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
};

export default WeatherUpdate;
