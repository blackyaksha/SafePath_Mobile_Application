import React, { useState, useRef, useEffect } from 'react';
import { 
    View, Text, Image, ScrollView, StatusBar, TouchableOpacity, Animated, TextInput, Keyboard, ImageBackground,
    FlatList, StyleSheet, ActivityIndicator, Linking, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { images, icons } from '../../constants';
import * as Location from 'expo-location';
import { useActivityLog } from '../../context/ActivityContext'; // Import the hook
import { WebView } from 'react-native-webview'; // Import WebView

// Helper function to get day name
const getDayName = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', { weekday: 'short' }); // e.g., 'Mon'
};

// Helper function to process forecast data into daily summary
const processForecastData = (list) => {
    if (!list) return [];

    const dailyData = {};
    // Get today's date in YYYY-MM-DD format for comparison
    const today = new Date().toISOString().split('T')[0];

    list.forEach((item) => {
        const date = new Date(item.dt * 1000);
        const dayKey = date.toISOString().split('T')[0]; // YYYY-MM-DD

        // Only process data for days *after* today
        if (dayKey > today) {
            if (!dailyData[dayKey]) {
                dailyData[dayKey] = {
                    temps: [],
                    icons: {},
                    dt: item.dt, // Keep timestamp for sorting/day name
                };
            }

            dailyData[dayKey].temps.push(item.main.temp);
            const icon = item.weather[0].icon;
            dailyData[dayKey].icons[icon] = (dailyData[dayKey].icons[icon] || 0) + 1;
        }
    });

    // The rest of the function remains the same, operating on the filtered data
    return Object.values(dailyData).map((day) => {
        const high = Math.max(...day.temps);
        const low = Math.min(...day.temps);
        const icon = Object.keys(day.icons).reduce((a, b) => day.icons[a] > day.icons[b] ? a : b);
        return {
            day: getDayName(day.dt),
            high: high.toFixed(0),
            low: low.toFixed(0),
            icon: icon,
            key: day.dt
        };
    }).slice(0, 7); // Change 5 to 7 here
};

// Helper function to get weather color based on conditions
const getWeatherColor = (weatherCode) => {
    const weatherColors = {
        '01d': '#87CEEB', // Clear sky (day)
        '01n': '#1A237E', // Clear sky (night)
        '02d': '#B0C4DE', // Few clouds (day)
        '02n': '#283593', // Few clouds (night)
        '03d': '#A9A9A9', // Scattered clouds
        '03n': '#A9A9A9', // Scattered clouds
        '04d': '#778899', // Broken clouds
        '04n': '#778899', // Broken clouds
        '09d': '#4682B4', // Shower rain
        '09n': '#4682B4', // Shower rain
        '10d': '#4169E1', // Rain (day)
        '10n': '#191970', // Rain (night)
        '11d': '#4B0082', // Thunderstorm
        '11n': '#4B0082', // Thunderstorm
        '13d': '#E0FFFF', // Snow
        '13n': '#E0FFFF', // Snow
        '50d': '#D3D3D3', // Mist
        '50n': '#D3D3D3', // Mist
    };
    return weatherColors[weatherCode] || '#E4E4E4'; // Default color if no match
};

const Home = () => {
    const [userName, setUserName] = useState();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState(''); // Search input state
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false); // Detect keyboard visibility
    const [weatherData, setWeatherData] = useState(null);
    const [loadingWeather, setLoadingWeather] = useState(true);
    const [weatherError, setWeatherError] = useState(null);
    const [forecastData, setForecastData] = useState([]);
    const [loadingForecast, setLoadingForecast] = useState(true);
    const [forecastError, setForecastError] = useState(null);
    const [location, setLocation] = useState(null);
    const [locationErrorMsg, setLocationErrorMsg] = useState(null);
    const [loadingLocation, setLoadingLocation] = useState(true);
    const { recentActivity, logActivity, clearAllActivities } = useActivityLog();
    const [isEmergencyModalVisible, setEmergencyModalVisible] = useState(false);
    const [isGuideModalVisible, setGuideModalVisible] = useState(false);

    const sidebarAnim = useRef(new Animated.Value(-250)).current; // Sidebar animation
    const overlayAnim = useRef(new Animated.Value(0)).current; // Overlay animation

    useEffect(() => {
        const apiKey = 'cef1b2dcd9b7b2a10f0a1d00a680a4b8';

        const loadLocationAndWeather = async () => {
            setLoadingLocation(true);
            setLocationErrorMsg(null);

            // --- 1. Get Location ---
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocationErrorMsg('Permission to access location was denied');
                setLoadingLocation(false);
                setLoadingWeather(false); // Stop weather loading if location fails
                setLoadingForecast(false);
                return;
            }

            try {
                let currentPosition = await Location.getCurrentPositionAsync({});
                const userLocation = {
                    latitude: currentPosition.coords.latitude,
                    longitude: currentPosition.coords.longitude,
                };
                setLocation(userLocation);
                setLoadingLocation(false);

                // --- 2. Fetch Weather Data (using fetched location) ---
                if (userLocation) {
                    const lat = userLocation.latitude;
                    const lon = userLocation.longitude;
                    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
                    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

                    setLoadingWeather(true);
                    setLoadingForecast(true);
                    setWeatherError(null);
                    setForecastError(null);

                    try {
                        const [weatherResponse, forecastResponse] = await Promise.all([
                            fetch(weatherUrl),
                            fetch(forecastUrl)
                        ]);

                        // Process Current Weather
                        if (!weatherResponse.ok) {
                            throw new Error(`HTTP error! Weather status: ${weatherResponse.status}`);
                        }
                        const currentData = await weatherResponse.json();
                        setWeatherData(currentData);

                        // Process Forecast
                        if (!forecastResponse.ok) {
                            throw new Error(`HTTP error! Forecast status: ${forecastResponse.status}`);
                        }
                        const forecastResult = await forecastResponse.json();
                        const processedForecast = processForecastData(forecastResult.list);
                        setForecastData(processedForecast);

                    } catch (error) {
                        console.error("Error fetching weather data:", error);
                        setWeatherError('Failed to fetch weather.');
                        setForecastError('Failed to fetch forecast.');
                    } finally {
                        setLoadingWeather(false);
                        setLoadingForecast(false);
                    }
                }
            } catch (error) {
                 console.error("Error getting location:", error);
                 setLocationErrorMsg('Failed to get location.');
                 setLoadingLocation(false);
                 setLoadingWeather(false); // Also stop weather loading on location error
                 setLoadingForecast(false);
            }
        };

        loadLocationAndWeather();

    }, []); // Empty dependency array ensures this runs once on mount

    const toggleSidebar = () => {
        const toValue = isSidebarOpen ? -250 : 0;
        setIsSidebarOpen(!isSidebarOpen);
        
        Animated.timing(sidebarAnim, {
            toValue,
            duration: 300,
            useNativeDriver: true,
        }).start();

        Animated.timing(overlayAnim, {
            toValue: isSidebarOpen ? 0 : 1,
            duration: 300,
            useNativeDriver: true,
        }).start();
    };

    // Define a default region in case location is not available yet
    const defaultRegion = {
        latitude: 37.78825,
        longitude: -122.4324,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
    };

    // Render function for each forecast item
    const renderForecastItem = ({ item }) => (
        <View className="bg-gray-100 p-3 rounded-lg border border-gray-200 items-center mr-3 shadow" style={{ minWidth: 95 }}>
            <Text className="text-base font-semibold text-gray-800 mb-1">{item.day}</Text>
            <Image
                source={{ uri: `https://openweathermap.org/img/wn/${item.icon}@2x.png` }}
                style={{ width: 50, height: 50, marginVertical: 2 }} // Adjusted size/margin
            />
            <View className="flex-row mt-1 items-center">
                 {/* Added °C symbol and adjusted text styles */}
                 <Text className="text-sm font-medium text-gray-900">{item.high}°C</Text>
                 <Text className="text-sm text-gray-500 mx-1">/</Text>
                 <Text className="text-sm text-gray-500">{item.low}°C</Text>
            </View>
        </View>
    );

    // Render function for Recent Activity items
    const renderActivityItem = ({ item }) => (
        <View className="bg-gray-100 p-4 mt-2 rounded-lg border border-gray-200">
            <Text className="font-semibold text-base text-gray-800">{item.title}</Text>
            {/* Conditionally display details if they exist */}
            {item.details && (
                <Text className="text-sm text-gray-600 mt-1">{item.details}</Text>
            )}
             {/* Optionally display timestamp */}
             {item.timestamp && (
                 <Text className="text-xs text-gray-500 mt-1">
                     {new Date(item.timestamp).toLocaleString()}
                 </Text>
             )}
        </View>
    );

    return (
        <SafeAreaView className="flex-1">
            {/* White Background Wrapper */}
            <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}> 

                {/* Status Bar */}
                <StatusBar backgroundColor="#000" barStyle="light-content" />

                {/* Background Image Removed */}
                {/* <ImageBackground ... /> */}

                {/* Sidebar Overlay */}
                {isSidebarOpen && (
                    <Animated.View 
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: 'rgba(0,0,0,0.5)', // Dark overlay effect
                            opacity: overlayAnim,
                            zIndex: 100, // Ensure overlay is above other components
                        }}
                    >
                        {/* Close Sidebar when tapping outside */}
                        <TouchableOpacity 
                            style={{ flex: 1 }} 
                            activeOpacity={1} 
                            onPress={toggleSidebar} 
                        />
                    </Animated.View>
                )}

                {/* Sidebar Menu */}
                <Animated.View 
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: 250,
                        backgroundColor: 'white',
                        padding: 20,
                        shadowColor: '#000',
                        shadowOffset: { width: 2, height: 0 },
                        shadowOpacity: 0.2,
                        shadowRadius: 5,
                        elevation: 200,
                        zIndex: 200, // Ensure sidebar is above all other components
                        transform: [{ translateX: sidebarAnim }],
                    }}
                >
                    <Text className="text-lg font-bold">Menu</Text>
                    {/* Close Sidebar Button */}
                    <TouchableOpacity onPress={toggleSidebar} className="mt-4">
                        <Text className="text-red-500">Close Menu</Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* Header Section */}
                <View className="flex-row items-center justify-between px-4 mt-2">
                    <TouchableOpacity onPress={toggleSidebar}>
                        <Image source={icons.menu} className="w-10 h-10" resizeMode="contain" />
                    </TouchableOpacity>
                </View>

                {/* Main Content */}
                <ScrollView 
                    contentContainerStyle={{ paddingBottom: 100 }} 
                    showsVerticalScrollIndicator={false}
                >

                    {/* Weather Section */}
                    <View className="px-4 mt-6">
                        {/* Handle location loading/error for title */}
                        {loadingLocation ? (
                            <ActivityIndicator size="small" color="#302F2D" className="mb-2" />
                        ) : locationErrorMsg ? (
                            <Text className="text-red-500 text-center mb-1">{locationErrorMsg}</Text>
                        ) : loadingWeather ? (
                            <ActivityIndicator size="small" color="#302F2D" className="mb-2" />
                        ) : weatherData?.name ? (
                            <Text className="text-xl font-bold text-black text-center mb-1 uppercase tracking-wider">
                                {weatherData.name}
                            </Text>
                        ) : (
                            <Text className="text-xl font-bold text-black text-center mb-1 uppercase tracking-wider">
                                Current Location
                            </Text> // Fallback title
                        )}
                        <Text className="text-sm text-gray-600 text-center mb-3">WEATHER</Text>

                        {/* Current Weather Box */}
                        <View className="border border-[#787776] shadow-md p-4 mt-2 rounded-lg items-center min-h-[150px]" 
                            style={{ backgroundColor: weatherData?.weather?.[0]?.icon ? getWeatherColor(weatherData.weather[0].icon) : '#E4E4E4' }}>
                            {loadingWeather ? (
                                <ActivityIndicator size="large" color="#302F2D" />
                            ) : weatherError ? (
                                <Text className="text-red-500 text-center">{weatherError}</Text>
                            ) : weatherData ? (
                                <View className="items-center">
                                    {weatherData.weather && weatherData.weather[0] && (
                                        <Image
                                            source={{ uri: `https://openweathermap.org/img/wn/${weatherData.weather[0].icon}@2x.png` }}
                                            style={{ width: 100, height: 100, marginTop: -15 }} // Larger icon
                                        />
                                    )}
                                    <Text className="text-4xl font-bold text-[#302F2D] mt-[-10]">
                                        {weatherData.main?.temp?.toFixed(0)}°C
                                    </Text>
                                    <Text className="text-lg text-[#302F2D] capitalize mt-1">
                                        {weatherData.weather && weatherData.weather[0] ? weatherData.weather[0].description : 'N/A'}
                                    </Text>
                                </View>
                            ) : locationErrorMsg ? ( // Show location error if weather couldn't load due to it
                                 <Text className="text-red-500 text-center">{locationErrorMsg}</Text>
                             ) : (
                                <Text className="text-gray-500 text-center">Weather data unavailable.</Text>
                            )}
                        </View>

                        {/* Daily Forecast Section - Replaced with Horizontal FlatList */}
                        <View className="mt-6">
                             {loadingForecast ? (
                                 <ActivityIndicator size="large" color="#302F2D" />
                             ) : forecastError ? (
                                 <Text className="text-red-500 text-center">{forecastError}</Text>
                             ) : forecastData.length > 0 ? (
                                 <FlatList
                                     data={forecastData}
                                     renderItem={renderForecastItem}
                                     keyExtractor={(item) => item.key.toString()}
                                     horizontal={true}
                                     showsHorizontalScrollIndicator={false}
                                     contentContainerStyle={{ paddingLeft: 0, paddingRight: 10 }} // Add padding if needed
                                 />
                             ) : locationErrorMsg ? (
                                  <Text className="text-red-500 text-center">{locationErrorMsg}</Text>
                             ) : (
                                 <Text className="text-gray-500 text-center">Forecast unavailable.</Text>
                             )}
                         </View>
                    </View>

                    {/* Quick Actions */}
                    <View className="px-4 mt-6">
                        <Text className="text-lg font-bold text-black mb-4">Quick Actions</Text>
                        <View style={styles.quickActionsContainer}>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#6F42C1' }]} // Purple
                                onPress={() => Linking.openURL('https://app.iriseup.ph/')} // Open iRiseUp in full screen
                            >
                                <Image source={icons.iriseup} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>iRiseUp</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#FF4500' }]} // Orange
                                onPress={() => Linking.openURL('https://www.windy.com/')} // Open Windy in full screen
                            >
                                <Image source={icons.zoomearth} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>Weather Radar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#4267B2' }]} // Facebook Blue
                                onPress={() => Linking.openURL('https://www.facebook.com/QCGov')} // Open QC Gov Facebook page
                            >
                                <Image source={icons.qcgov} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>QC Gov</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#28A745' }]} // Green
                                onPress={() => Linking.openURL('https://www.facebook.com/PAGASA.DOST.GOV.PH/')} // Open PAGASA Facebook page
                            >
                                <Image source={icons.pagasa} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>PAGASA</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#DC3545' }]} // Red for Emergency
                                onPress={() => setEmergencyModalVisible(true)} // Open Emergency Hotline Modal
                            >
                                <Image source={icons.hotline} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>Emergency Hotline</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.quickActionButton, { backgroundColor: '#17A2B8' }]} // Teal
                                onPress={() => setGuideModalVisible(true)} // Open Guide Modal
                            >
                                <Image source={icons.guide} style={styles.quickActionIcon} resizeMode="contain" />
                                <Text style={styles.quickActionText}>Safety Tips</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Emergency Hotline Modal */}
                    <Modal
                        visible={isEmergencyModalVisible}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => setEmergencyModalVisible(false)} // Close modal on back press
                    >
                        <View style={styles.modalContainer}>
                            <View style={styles.modalContent}>
                                <Image
                                    source={require('../../assets/images/emergency_hotline.jpg')} // Corrected path to your image
                                    style={styles.emergencyImage}
                                    resizeMode="contain"
                                />
                                <TouchableOpacity
                                    style={styles.closeButton}
                                    onPress={() => setEmergencyModalVisible(false)} // Close modal
                                >
                                    <Text style={styles.closeButtonText}>Close</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {/* Guide Modal */}
                    <Modal
                        visible={isGuideModalVisible}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => setGuideModalVisible(false)}
                    >
                        <View style={styles.modalContainer}>
                            <View style={styles.modalContent}>
                                <View style={{ width: '100%', height: 400 }}>
                                    <ScrollView 
                                        horizontal={true} 
                                        showsHorizontalScrollIndicator={false}
                                        pagingEnabled={true}
                                    >
                                        <View style={{ width: '100%', height: '100%', padding: 10 }}>
                                            <Image
                                                source={require('../../assets/images/guide1.jpg')}
                                                style={styles.guideImage}
                                                resizeMode="contain"
                                            />
                                        </View>
                                        <View style={{ width: '100%', height: '100%', padding: 10 }}>
                                            <Image
                                                source={require('../../assets/images/guide2.jpg')}
                                                style={styles.guideImage}
                                                resizeMode="contain"
                                            />
                                        </View>
                                        <View style={{ width: '100%', height: '100%', padding: 10 }}>
                                            <Image
                                                source={require('../../assets/images/guide3.jpg')}
                                                style={styles.guideImage}
                                                resizeMode="contain"
                                            />
                                        </View>
                                    </ScrollView>
                                </View>
                                <TouchableOpacity
                                    style={styles.closeButton}
                                    onPress={() => setGuideModalVisible(false)}
                                >
                                    <Text style={styles.closeButtonText}>Close</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>

                    {/* Recent Activity Section */}
                    <View className="px-4 mt-6">
                        <View className="flex-row justify-between items-center mb-2">
                            <Text className="text-lg font-bold text-black">Recent Activity</Text>
                            {recentActivity.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => clearAllActivities()}
                                    className="bg-red-500 px-3 py-1 rounded"
                                >
                                    <Text className="text-white">Clear All</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        {recentActivity.length > 0 ? (
                            <FlatList
                                data={recentActivity}
                                keyExtractor={(item) => item.id.toString()}
                                renderItem={renderActivityItem}
                                style={{ marginTop: 0 }}
                                scrollEnabled={false}
                            />
                        ) : (
                            <View className="bg-gray-100 p-4 mt-2 rounded-lg border border-gray-200">
                                <Text className="text-sm text-gray-500 text-center">No recent activity logged yet.</Text>
                            </View>
                        )}
                    </View>

                </ScrollView>

                {/* Bottom Navigation Removed - Handled by (tabs)/_layout.jsx */}
                {/* {!isSidebarOpen && !isKeyboardVisible && ( ... existing bottom nav code ... )} */}
            </View>
        </SafeAreaView>
    );
};

// Add StyleSheet for the map
const styles = StyleSheet.create({
    mapContainer: {
        height: 400, // Increased height for better visibility
        marginTop: 10,
        borderRadius: 10,
        overflow: 'hidden', // Ensures the map respects the border radius
        borderWidth: 1,
        borderColor: '#ccc',
    },
    map: {
        ...StyleSheet.absoluteFillObject, // Makes the map fill the container
    },
    webViewContainer: {
        height: 400, // Adjust height as needed
        marginTop: 10,
        borderRadius: 10,
        overflow: 'hidden', // Ensures the WebView respects the border radius
        borderWidth: 1,
        borderColor: '#ccc',
    },
    webView: {
        ...StyleSheet.absoluteFillObject, // Makes the WebView fill the container
    },
    fullScreenButton: {
        marginTop: 10,
        alignSelf: 'center',
        backgroundColor: '#007BFF',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
    },
    fullScreenButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    quickActionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap', // Allow wrapping if there are too many buttons
    },
    quickActionButton: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        borderRadius: 15, // Rounded corners for a modern look
        width: 100, // Consistent button width
        height: 100, // Consistent button height
        marginBottom: 10, // Add spacing between rows
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5, // Add shadow for Android
    },
    quickActionIcon: {
        width: 40,
        height: 40,
        marginBottom: 5,
        tintColor: '#FFFFFF', // Ensure icons are white
    },
    quickActionText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: 20,
        width: '90%',
        maxHeight: '90%',
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollViewContent: {
        flexGrow: 1,
        paddingHorizontal: 0, // Removed horizontal padding
        alignItems: 'stretch', // Stretch content to full width
    },
    emergencyImage: {
        width: '100%',
        height: 300, // Adjust height as needed
    },
    closeButton: {
        marginTop: 20,
        backgroundColor: '#DC3545',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
        alignSelf: 'center', // Center the button horizontally
    },
    closeButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    guideTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
        color: '#000',
    },
    guideSubtitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 12,
        color: '#333',
        textAlign: 'left', // Align subtitles to the left
        paddingLeft: 0, // Remove any left padding
    },
    guideText: {
        fontSize: 16,
        marginBottom: 8,
        color: '#555',
        lineHeight: 24, // Increase line height for better readability
        textAlign: 'left', // Align text to the left
        paddingLeft: 0, // Remove any left padding
        marginLeft: 0, // Remove any left margin
        width: '100%', // Ensure full width
    },
    scrollViewContent: {
        flexGrow: 1,
        justifyContent: 'center', // Center content inside the ScrollView
        alignItems: 'center', // Align content horizontally
    },
    guideScrollContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 10,
    },
    guideImage: {
        width: '100%',
        height: 300,
        resizeMode: 'contain',
        marginHorizontal: 5,
    },
});

export default Home;
