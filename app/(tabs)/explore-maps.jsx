import {
  View,
  Text,
  Image,
  StatusBar,
  ImageBackground,
  TouchableOpacity,
  TextInput,
  Switch,
  SafeAreaView,
  Animated,
  ActivityIndicator,
  PanResponder,
  StyleSheet,
  FlatList,
  ScrollView,
  Alert,
  Platform,
  Dimensions,
} from "react-native";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { images, icons } from "../../constants";
import MapboxGL from "@rnmapbox/maps";
import * as Location from "expo-location";
import { useLocalSearchParams } from "expo-router";
import Icon from "react-native-vector-icons/MaterialIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useActivityLog } from "../../context/ActivityContext";
import { supabase } from "../../utils/client";

const { width, height } = Dimensions.get("window");

// Mapbox configuration
const MAPBOX_TOKEN =
  "pk.eyJ1IjoiZW10YWNzYXk3IiwiYSI6ImNtOXQ2dGdrdzA4cHYya3I5MjB1ZGp2cjMifQ.iIl_8WTF8GLdpGtpcSjFuA";

const streetfloodSensorLocations = [
  {
    name: "N.S. Amoranto Street",
    lat: 14.63559186578589,
    lon: 121.0081000074452,
  },
  { name: "New Greenland", lat: 14.700767513181207, lon: 121.1159461907311 },
  { name: "Kalantiaw Street", lat: 14.6191769, lon: 121.068252 },
  {
    name: "F. Calderon Street",
    lat: 14.7084683570545,
    lon: 121.04810055319089,
  },
  {
    name: "Christine Street",
    lat: 14.650162106610242,
    lon: 121.01147413437955,
  },
  {
    name: "Ramon Magsaysay Brgy Hall",
    lat: 14.659152430769959,
    lon: 121.02188283176864,
  },
  { name: "Phil-Am", lat: 14.64852649078562, lon: 121.03110197159769 },
  { name: "Holy Spirit", lat: 14.683750536396918, lon: 121.07628398218428 },
  { name: "Libis", lat: 14.615697486834684, lon: 121.0750335591855 },
  { name: "South Triangle", lat: 14.637119372511387, lon: 121.02641468052553 },
  {
    name: "Nagkaisang Nayon",
    lat: 14.719332140062093,
    lon: 121.02888218537234,
  },
  { name: "Tandang Sora", lat: 14.6818637, lon: 121.0322006 },
  { name: "Talipapa", lat: 14.690215772387946, lon: 121.02782905845723 },
];

const waterwayfloodSensorLocations = [
  { name: "North Fairview", lat: 14.705586083344288, lon: 121.05887390190463 },
  { name: "Batasan-San Mateo", lat: 14.6797553, lon: 121.1094325 },
  { name: "Bahay Toro", lat: 14.661408312453277, lon: 121.0200054969958 },
  { name: "Sta Cruz", lat: 14.629846368678633, lon: 121.01500119153002 },
  { name: "San Bartolome", lat: 14.712423745639178, lon: 121.02088308641669 },
];

const ExploreMaps = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showEvacuationPoints, setShowEvacuationPoints] = useState(false);
  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false); // Panel is closed by default
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [sharedRoutes, setSharedRoutes] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const mapRef = useRef(null);
  const cameraRef = useRef(null); // Add cameraRef
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [isOffline, setIsOffline] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [useOfflineMap, setUseOfflineMap] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [heading, setHeading] = useState(0); // State to hold the heading
  const headingSubscription = useRef(null);
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [dropdownHeight] = useState(new Animated.Value(0));
  const locationSubscription = useRef(null);
  const [isCompassEnabled, setIsCompassEnabled] = useState(false); // Add state for compass
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [isMapInitialized, setIsMapInitialized] = useState(false);
  const [mapKey, setMapKey] = useState(0); // Add key for forcing map re-render
  const [hiddenRoutes, setHiddenRoutes] = useState(new Set());
  const [gpsLocationDetails, setGpsLocationDetails] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [specificLocation, setSpecificLocation] = useState("");
  const [searchedMarker, setSearchedMarker] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedMarkerDetails, setSelectedMarkerDetails] = useState(null);
  const [isGpsMode, setIsGpsMode] = useState(false);
  const [showRoutes, setShowRoutes] = useState(false);
  const [nearbySensors, setNearbySensors] = useState([]);
  const searchTimeoutRef = useRef(null);
  const [selectedMode, setSelectedMode] = useState("driving");
  const [activeTab, setActiveTab] = useState("best"); // Track the active tab
  const [routeModes, setRouteModes] = useState([]);
  const [tabOrder, setTabOrder] = useState(["driving", "walking", "cycling"]);
  const [navigationInstructions, setNavigationInstructions] = useState([]);
  // Add offline map states
  const [offlineRegion, setOfflineRegion] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const { logRouteViewed, logRouteDeleted, logLocationSearched, logMapViewed } =
    useActivityLog();
  const [currentZoomLevel, setCurrentZoomLevel] = useState(12);
  const [isNavigationMode, setIsNavigationMode] = useState(false); // Add this with other state declarations
  const [isNavigating, setIsNavigating] = useState(false); // Add this with other state declarations
  // Add new state for mode-specific dropdowns
  const [modeDropdowns, setModeDropdowns] = useState({
    driving: false,
    walking: false,
    cycling: false,
    motorcycle: false,
    best: false,
  });
  const [modeDropdownHeights] = useState({
    driving: new Animated.Value(0),
    walking: new Animated.Value(0),
    cycling: new Animated.Value(0),
    motorcycle: new Animated.Value(0),
    best: new Animated.Value(0),
  });
  // Add this near the top of the component with other state declarations
  const [routeColors, setRouteColors] = useState({});
  // Add these new state variables near the top with other state declarations
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  // Add this near the top with other state declarations
  const [connectingRouteCoords, setConnectingRouteCoords] = useState(null);
  // Add new state variables for navigation
  const [nextInstruction, setNextInstruction] = useState("");
  const [distanceToNextTurn, setDistanceToNextTurn] = useState(null);
  const [currentProgress, setCurrentProgress] = useState(0);
  // Add this with other state declarations at the top of the component
  const [connectingRouteCoordinates, setConnectingRouteCoordinates] =
    useState(null);
  // Add this with other state declarations at the top of the component
  const [currentInstruction, setCurrentInstruction] = useState("");
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentRouteMode, setCurrentRouteMode] = useState("");
  const [nextStepIndex, setNextStepIndex] = useState(0);
  const [remainingDistance, setRemainingDistance] = useState(0);
  const [remainingDuration, setRemainingDuration] = useState(0);
  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);

  // Add useEffect to initialize colors when routes change
  useEffect(() => {
    if (displayedRoutes.length > 0) {
      const initialColors = {};
      displayedRoutes.forEach((route, index) => {
        initialColors[route.route_id] = index === 0 ? "#4CAF50" : "#2C2C2C";
      });
      setRouteColors(initialColors);
      // Set the first route as selected by default
      setSelectedRouteId(displayedRoutes[0].route_id);
    }
  }, [displayedRoutes]);

  // Add function to toggle mode-specific dropdowns
  const toggleModeDropdown = (mode) => {
    setModeDropdowns((prev) => ({
      ...prev,
      [mode]: !prev[mode],
    }));

    Animated.spring(modeDropdownHeights[mode], {
      toValue: modeDropdowns[mode] ? 0 : 1,
      useNativeDriver: false,
      tension: 65,
      friction: 15,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 0.01,
    }).start();
  };

  // Add function to get routes for specific mode
  const getRoutesForMode = (mode) => {
    return routes.filter((route) => {
      const profile = (route.profile || "").toLowerCase();
      if (mode === "driving") return profile === "driving" || profile === "car";
      if (mode === "walking")
        return profile === "walking" || profile === "foot";
      if (mode === "cycling")
        return profile === "cycling" || profile === "bicycle";
      if (mode === "motorcycle")
        return profile === "motorcycle" || profile === "bike";
      return false;
    });
  };

  // Get navigation params
  const params = useLocalSearchParams();

  // Helper function to find closest point on route
  const getClosestRouteIndex = (routeCoords, currentLocation) => {
    if (!routeCoords || !routeCoords.length || !currentLocation) return 0;

    let minDistance = Infinity;
    let closestIndex = 0;

    routeCoords.forEach((coord, index) => {
      const distance = Math.sqrt(
        Math.pow(coord[0] - currentLocation.longitude, 2) +
          Math.pow(coord[1] - currentLocation.latitude, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });

    return closestIndex;
  };

  // Handle shared route and action from navigation params
  useEffect(() => {
    if (params?.selectedRoute && params?.action === "view") {
      try {
        console.log("=== EXPLORE MAPS HANDLING ===");
        console.log("Params timestamp:", params.timestamp);

        // Parse route data safely with type conversion
        let initialRoute;
        try {
          const routeString =
            typeof params.selectedRoute === "string"
              ? params.selectedRoute
              : JSON.stringify(params.selectedRoute);

          initialRoute = JSON.parse(routeString);

          // Ensure all numeric fields are properly converted
          if (initialRoute) {
            if (
              initialRoute.distance &&
              typeof initialRoute.distance === "string"
            ) {
              initialRoute.distance = parseFloat(initialRoute.distance);
            }
            if (
              initialRoute.duration &&
              typeof initialRoute.duration === "string"
            ) {
              initialRoute.duration = parseFloat(initialRoute.duration);
            }

            if (initialRoute.geometry && initialRoute.geometry.coordinates) {
              initialRoute.geometry.coordinates =
                initialRoute.geometry.coordinates.map((coord) => {
                  if (Array.isArray(coord) && coord.length === 2) {
                    return [parseFloat(coord[0]), parseFloat(coord[1])];
                  }
                  return coord;
                });
            }
          }
        } catch (parseError) {
          console.error("Error parsing route data:", parseError);
          console.error("Raw route data:", params.selectedRoute);
          return;
        }

        console.log("Initial route from notification:", {
          route_id: initialRoute.route_id,
          optimization_id: initialRoute.optimization_id,
        });

        // Only fetch routes if we have a valid optimization ID
        if (initialRoute?.optimization_id) {
          // Clear previous state
          setShowRoutes(false);
          setSelectedRouteId(null);
          setRoutes([]);
          setSharedRoutes([]);

          // Fetch routes for the optimization ID
          fetchOptimizationRoutes(initialRoute.optimization_id);
        }
      } catch (error) {
        console.error("Error handling route:", error);
        if (params?.selectedRoute) {
          console.error("Route data type:", typeof params.selectedRoute);
          if (typeof params.selectedRoute === "string") {
            console.error(
              "Route data first 100 chars:",
              params.selectedRoute.substring(0, 100)
            );
          }
        }
      }
    }
  }, [params?.selectedRoute, params?.action, params?.timestamp]);

  // Add console log when routes are displayed
  useEffect(() => {
    if (selectedRouteId) {
      const currentRoute = [...sharedRoutes, ...routes].find(
        (r) => r.route_id === selectedRouteId
      );
      if (currentRoute) {
        console.log("Currently displaying - Route ID:", currentRoute.route_id);
        console.log(
          "Currently displaying - Optimization ID:",
          currentRoute.optimization_id
        );
        console.log(
          "Route coordinates count:",
          currentRoute.geometry.coordinates.length
        );
      }
    }
  }, [selectedRouteId, sharedRoutes, routes]);

  // Function to fetch routes for a specific optimization ID
  const fetchOptimizationRoutes = async (optimizationId) => {
    try {
      if (!optimizationId) {
        console.error("No optimization_id provided");
        return;
      }

      console.log("Fetching routes for optimization ID:", optimizationId);
      const { data: routesData, error } = await supabase
        .from("Routes")
        .select("*, Route_Optimizations!inner(*)")
        .eq("route_optimization_id", optimizationId);

      if (error) throw error;

      if (routesData && routesData.length > 0) {
        // Process all routes without limiting to 3
        const processedRoutes = routesData.map((r) => {
          let waypoints = [];
          try {
            if (typeof r.waypoints === "string") {
              const cleanWaypoints = r.waypoints.replace(/^"|"$/g, "");
              waypoints = JSON.parse(cleanWaypoints);
            } else if (Array.isArray(r.waypoints)) {
              waypoints = r.waypoints;
            }

            if (!Array.isArray(waypoints)) {
              console.error("Invalid waypoints format:", waypoints);
              waypoints = [];
            } else {
              waypoints = waypoints.filter((coord) => {
                return (
                  Array.isArray(coord) &&
                  coord.length === 2 &&
                  typeof coord[0] === "number" &&
                  typeof coord[1] === "number"
                );
              });
            }
          } catch (parseError) {
            console.error(
              "Error parsing waypoints for route ID:",
              r.id,
              parseError
            );
            console.error("Waypoints content:", r.waypoints);
            waypoints = [];
          }

          return {
            route_id: r.id,
            optimization_id: r.route_optimization_id,
            geometry: { coordinates: waypoints },
            profile: r.profile,
            distance: r.distance,
            duration: parseFloat(r.eta || 0),
            startLocation: r.Route_Optimizations?.start_location,
            endLocation: r.Route_Optimizations?.destination,
          };
        });

        // Set the routes and selected route ID if there are valid routes
        if (processedRoutes.length > 0) {
          // Store all routes
          setRoutes(processedRoutes);

          // Always select the first route (Best Route) initially
          setSelectedRouteId(processedRoutes[0].route_id);
          setShowRoutes(true);

          // Log the selected route details
          console.log("Selected route details:", {
            route_id: processedRoutes[0].route_id,
            optimization_id: processedRoutes[0].optimization_id,
            eta: processedRoutes[0].duration,
            waypoints_count: processedRoutes[0].geometry.coordinates.length,
          });

          // Zoom to the selected route
          setTimeout(() => {
            zoomToRouteBounds(processedRoutes[0], true);
          }, 300);
        }
      }
    } catch (error) {
      console.error("Error fetching optimization routes:", error);
    }
  };

  // Auto-pan to selected route
  useEffect(() => {
    if (selectedRouteId) {
      const selectedRoute = [...sharedRoutes, ...routes].find(
        (route) => route.route_id === selectedRouteId
      );
      if (selectedRoute) {
        zoomToRouteBounds(selectedRoute);
      }
    }
  }, [selectedRouteId]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentCity, setCurrentCity] = useState("Quezon City");
  const [hasFetchedRoutes, setHasFetchedRoutes] = useState(false);

  // Function to check if a route is hidden
  const isRouteHidden = (routeId) => {
    return hiddenRoutes.has(routeId);
  };

  // Update removeCurrentRoute function
  const removeCurrentRoute = async () => {
    if (!selectedRouteId) return;
    const currentRoute = routes.find(
      (route) => route.route_id === selectedRouteId
    );
    if (currentRoute) {
      logRouteDeleted(currentRoute.name || "Unnamed Route");

      try {
        // Store the optimization ID before removing
        const optimizationId = currentRoute.optimization_id;
        if (optimizationId) {
          await AsyncStorage.setItem(
            "lastRemovedOptimizationId",
            optimizationId.toString()
          );
        }

        // Add to hidden routes
        setHiddenRoutes((prev) => new Set([...prev, selectedRouteId]));

        // Clear route-related states but maintain map view
        setSelectedRouteId(null);
        setShowRoutes(false);
        setDropdownVisible(false);
        dropdownHeight.setValue(0);
        setRoutes([]);
        setSharedRoutes([]);
        setTabOrder([]); // Clear all tabs
        setActiveTab(null); // Clear active tab

        // Show success message
        Alert.alert(
          "Route Removed",
          "The route has been removed from the map.",
          [{ text: "OK" }]
        );
      } catch (error) {
        console.error("Error removing route:", error);
        Alert.alert("Error", "Failed to remove the route. Please try again.", [
          { text: "OK" },
        ]);
      }
    }
  };

  // Add formatDuration helper function
  const formatDuration = (minutes) => {
    if (!minutes) return "N/A";
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  // Add formatAddress helper function
  const formatAddress = (place) => {
    if (!place?.address) return "";
    const { road, suburb, city, state } = place.address;
    return [road, suburb, city, state].filter(Boolean).join(", ");
  };

  // Add DownloadsPanel component
  const DownloadsPanel = () => (
    <View style={styles.downloadsPanel}>
      <Text style={styles.downloadsTitle}>Offline Maps</Text>
      <ScrollView>
        {savedRoutes.map((route, index) => (
          <View key={index} style={styles.savedRouteItem}>
            <Text style={styles.savedRouteTitle}>
              {route.name || `Route ${index + 1}`}
            </Text>
            <Text style={styles.savedRouteDate}>
              {new Date(route.created_at).toLocaleDateString()}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );

  // Function to calculate distance between coordinates
  const calculateDistance = (coord1, coord2) => {
    const R = 6371; // Earth's radius in km
    const lat1 = coord1[1];
    const lon1 = coord1[0];
    const lat2 = coord2.lat || coord2[1];
    const lon2 = coord2.lon || coord2[0];

    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Function to check if route passes near sensors
  const checkRouteSensors = (route) => {
    const nearSensors = [];
    const threshold = 0.2; // 200 meters threshold

    route.geometry.coordinates.forEach((coord) => {
      streetfloodSensorLocations.forEach((sensor) => {
        const distance = calculateDistance(coord, sensor);
        if (distance < threshold) {
          nearSensors.push({ ...sensor, type: "street" });
        }
      });

      waterwayfloodSensorLocations.forEach((sensor) => {
        const distance = calculateDistance(coord, sensor);
        if (distance < threshold) {
          nearSensors.push({ ...sensor, type: "waterway" });
        }
      });
    });

    return [
      ...new Map(nearSensors.map((sensor) => [sensor.name, sensor])).values(),
    ];
  };

  // Update panel height calculation
  const panelHeight = height * 0.8; // Fixed height for the panel

  // Animation values for panel
  const panelAnimation = useRef(new Animated.Value(0)).current;
  const snapPoints = {
    top: 0,
    bottom: panelHeight,
  };

  // Create pan responder for swipe gestures
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const { dy } = gestureState;
          return Math.abs(dy) > 10;
        },
        onPanResponderMove: (_, gestureState) => {
          const { dy } = gestureState;
          const newValue = isPanelOpen
            ? Math.max(0, Math.min(1, dy / panelHeight))
            : Math.max(0, Math.min(1, (dy + panelHeight) / panelHeight));
          panelAnimation.setValue(newValue);
        },
        onPanResponderRelease: (_, gestureState) => {
          const { dy, vy } = gestureState;

          if (isPanelOpen) {
            if (dy > panelHeight * 0.2 || vy > 0.5) {
              closePanel();
            } else {
              openPanel();
            }
          } else {
            if (dy < -panelHeight * 0.2 || vy < -0.5) {
              openPanel();
            } else {
              closePanel();
            }
          }
        },
      }),
    [isPanelOpen]
  );

  // Panel animation controls
  const openPanel = () => {
    setIsPanelOpen(true);
    Animated.spring(panelAnimation, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 15,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 0.01,
    }).start();
  };

  const closePanel = () => {
    setIsPanelOpen(false);
    setSelectedMarkerDetails(null);
    Animated.spring(panelAnimation, {
      toValue: 1,
      useNativeDriver: true,
      tension: 65,
      friction: 15,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 0.01,
    }).start();
  };

  // Handle outside click
  const handleOutsideClick = () => {
    if (isPanelOpen) {
      closePanel();
    }
  };

  const [currentRegion, setCurrentRegion] = useState({
    latitude: 14.6508, // Quezon City coordinates
    longitude: 121.0489,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  // Add search cache
  const searchCache = useRef(new Map());

  // Function to handle map region change with shorter delay
  const handleRegionChange = (region) => {
    setCurrentRegion(region);
    setHasUserInteracted(true); // Set user interaction flag

    // Add debounce to prevent too many API calls
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${region.latitude}&lon=${region.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            // Prioritize city, then municipality, then town, then village
            const city =
              data.address.city ||
              data.address.municipality ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;

            if (city) {
              setCurrentCity(city);
              setGpsLocationDetails({
                road: data.address.road,
                suburb: data.address.suburb,
                city: data.address.city,
                state: data.address.state,
                fullAddress: data.display_name,
                type: data.type,
              });
            }
          }
        }
      } catch (error) {
        console.error("Error getting location details:", error);
      }
    }, 1000); // 1 second debounce
  };

  // Function to zoom to Quezon Memorial Circle
  const zoomToQuezonMemorialCircle = () => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [121.0489, 14.6508],
        zoomLevel: 15,
        animationDuration: 3000,
      });
    }
    // Reset any relevant state
    setSelectedMarkerDetails(null);
    setSearchedMarker(null);
    setSpecificLocation("");
  };

  // Function to calculate route bounds and zoom to it
  const zoomToRouteBounds = (route, isInitialLoad = false) => {
    if (
      !route ||
      !route.geometry ||
      !route.geometry.coordinates ||
      !Array.isArray(route.geometry.coordinates)
    ) {
      console.warn("Invalid route or coordinates structure");
      return;
    }

    const coordinates = route.geometry.coordinates;
    if (coordinates.length === 0) {
      console.warn("Empty coordinates array for route");
      return;
    }

    let minLat = coordinates[0][1];
    let maxLat = coordinates[0][1];
    let minLng = coordinates[0][0];
    let maxLng = coordinates[0][0];

    coordinates.forEach((coord) => {
      minLat = Math.min(minLat, coord[1]);
      maxLat = Math.max(maxLat, coord[1]);
      minLng = Math.min(minLng, coord[0]);
      maxLng = Math.max(maxLng, coord[0]);
    });

    const latPadding = (maxLat - minLat) * (isInitialLoad ? 0.3 : 0.1);
    const lngPadding = (maxLng - minLng) * (isInitialLoad ? 0.3 : 0.1);

    // Calculate the center point
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    // Calculate the zoom level based on the route's bounds
    const latDelta = maxLat - minLat;
    const lngDelta = maxLng - minLng;
    const maxDelta = Math.max(latDelta, lngDelta);

    // Calculate zoom level based on the maximum delta
    // This formula provides a good balance between showing the entire route and maintaining detail
    let zoomLevel = Math.log2(360 / maxDelta) - 1;

    // Clamp zoom level between 10 and 18 for better user experience
    zoomLevel = Math.min(Math.max(zoomLevel, 10), 18);

    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [centerLng, centerLat],
        zoomLevel: zoomLevel,
        animationDuration: isInitialLoad ? 1000 : 500,
      });
    }
  };

  const fetchRoutes = async () => {
    try {
      setLoading(true);

      // Get the current optimization ID from the selected route
      const currentRoute = selectedRouteId
        ? routes.find((r) => r.route_id === selectedRouteId)
        : null;
      const currentOptimizationId = currentRoute?.optimization_id;

      console.log("Current route:", currentRoute);
      console.log("Current optimization ID:", currentOptimizationId);

      if (!currentOptimizationId) {
        // If no optimization ID is available, try to get it from the params
        if (params?.selectedRoute) {
          try {
            const initialRoute = JSON.parse(params.selectedRoute);
            if (initialRoute.optimization_id) {
              console.log(
                "Using optimization ID from params:",
                initialRoute.optimization_id
              );
              const { data: routesData, error: routesError } = await supabase
                .from("Routes")
                .select(
                  `
                  *,
                  Route_Optimizations (
                    id,
                    start_location,
                    destination
                  )
                `
                )
                .eq("route_optimization_id", initialRoute.optimization_id);

              if (routesError) throw routesError;

              // Process routes without sorting to maintain original order
              const processedRoutes = routesData.slice(0, 3).map((r) => ({
                route_id: r.id,
                optimization_id: r.route_optimization_id,
                geometry: { coordinates: r.waypoints || [] },
                profile: r.profile,
                distance: r.distance,
                duration: parseFloat(r.eta || 0),
                startLocation: r.Route_Optimizations?.start_location,
                endLocation: r.Route_Optimizations?.destination,
              }));

              setRoutes(processedRoutes);
              setSelectedRouteId(initialRoute.route_id);
              return;
            }
          } catch (error) {
            console.error("Error parsing route from params:", error);
          }
        }

        setRoutes([]);
        setSelectedRouteId(null);
        return;
      }

      // Fetch routes for the current optimization ID
      const { data: routesData, error: routesError } = await supabase
        .from("Routes")
        .select(
          `
          *,
          Route_Optimizations (
            id,
            start_location,
            destination
          )
        `
        )
        .eq("route_optimization_id", currentOptimizationId);

      if (routesError) throw routesError;

      console.log(
        "Fetched routes for optimization ID:",
        currentOptimizationId,
        routesData
      );

      // Process the routes without sorting to maintain original order
      const processedRoutes = routesData.slice(0, 3).map((r) => ({
        route_id: r.id,
        optimization_id: r.route_optimization_id,
        geometry: { coordinates: r.waypoints || [] },
        profile: r.profile,
        distance: r.distance,
        duration: parseFloat(r.eta || 0),
        startLocation: r.Route_Optimizations?.start_location,
        endLocation: r.Route_Optimizations?.destination,
      }));

      console.log(
        "Processed routes:",
        processedRoutes.map((r) => ({
          route_id: r.route_id,
          optimization_id: r.optimization_id,
          eta: r.duration,
        }))
      );

      const visibleRoutes = processedRoutes.filter(
        (route) => !isRouteHidden(route.route_id)
      );
      setRoutes(visibleRoutes);
      setError(null);

      // Set last synced time after successful fetch
      const currentTime = new Date().toLocaleString();
      setLastSynced(currentTime);
      await saveLastSyncedTime(currentTime);
    } catch (error) {
      console.error("Error fetching routes:", error);
      setRoutes([]);
      setSelectedRouteId(null);
      if (!error.message.includes("Network request failed")) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Set up real-time subscription for routes
  useEffect(() => {
    // Subscribe to both Routes and Route_Optimizations tables
    const routesChannel = supabase.channel("routes-changes").on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "Routes",
      },
      (payload) => {
        console.log("Routes update received:", payload);
        fetchRoutes();
      }
    );

    const optimizationsChannel = supabase.channel("optimizations-changes").on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "Route_Optimizations",
      },
      (payload) => {
        console.log("Route_Optimizations update received:", payload);
        fetchRoutes();
      }
    );

    // Subscribe to both channels
    Promise.all([routesChannel.subscribe(), optimizationsChannel.subscribe()]);

    return () => {
      routesChannel.unsubscribe();
      optimizationsChannel.unsubscribe();
    };
  }, []);

  // Function to get the user's current location
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.error("Permission to access location was denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCurrentLocation(location.coords);

      // Get city and location details from coordinates
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data?.address) {
          const city =
            data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.suburb ||
            data.address.state_district ||
            data.address.state;

          setCurrentCity(city || "Unknown Location");
          setGpsLocationDetails({
            road: data.address.road,
            suburb: data.address.suburb,
            city: data.address.city,
            state: data.address.state,
            fullAddress: data.display_name,
            type: data.type,
          });
        }
      }
    } catch (error) {
      console.error("Error getting location:", error);
      setCurrentCity("Quezon City"); // Default to Quezon City on error
    }
  };

  const toggleGpsMode = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.error("Permission to access location was denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCurrentLocation(location.coords);

      // Always pan to user's location when GPS button is clicked
      if (mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          },
          500
        );
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;

            setCurrentCity(city || "Unknown Location");
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type,
            });
            setSpecificLocation("");
          }
        }
      } catch (error) {
        console.error("Error getting location details:", error);
      }
    } catch (error) {
      console.error("Error getting location:", error);
    }
  };

  // Function to view selected route
  const viewSelectedRoute = () => {
    if (selectedRouteId && routes.length > 0) {
      const selectedRoute = routes.find(
        (route) => route.route_id === selectedRouteId
      );
      if (selectedRoute) {
        zoomToRouteBounds(selectedRoute);
        // Check for nearby sensors when viewing route
        const sensors = checkRouteSensors(selectedRoute);
        setNearbySensors(sensors);
        // Only open panel if there are sensors nearby and we need to show warning
        if (sensors.length > 0 && !isPanelOpen) {
          openPanel(); // Open panel to show warning
        }
      }
    }
  };

  // Initialize map and location tracking when component mounts
  useEffect(() => {
    const initializeMap = async () => {
      try {
        setLoading(true);
        setIsPanelOpen(false);
        setIsInitialized(false);

        // Clear all saved states
        await AsyncStorage.multiRemove([
          "savedRoute",
          "savedRoutes",
          "selectedRouteId",
          "showRoutes",
          "sharedRoutes",
          "lastRemovedOptimizationId",
        ]);

        // Reset all states
        setRoutes([]);
        setSelectedRouteId(null);
        setShowRoutes(false);
        setSharedRoutes([]);
        setHasUserInteracted(false);
        setDropdownVisible(false);
        dropdownHeight.setValue(0);

        // First set camera to Quezon City
        if (cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [121.0489, 14.6508], // Quezon City coordinates
            zoomLevel: 12,
            animationDuration: 1000,
          });
        }

        // Request location permission
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission Denied", "Location permission is required.");
          return;
        }

        // Get initial location
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        setCurrentLocation(location.coords);
        console.log("Initial location set:", location.coords);

        // Start continuous location updates
        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000, // Update every 5 seconds (increased from 3 seconds)
            distanceInterval: 20, // Update every 20 meters (increased from 10 meters)
          },
          (newLocation) => {
            console.log("Location update:", newLocation.coords);
            setCurrentLocation(newLocation.coords);
          }
        );

        // Start heading updates if available
        if (Platform.OS === "ios") {
          headingSubscription.current = await Location.watchHeadingAsync(
            (newHeading) => {
              setHeading(newHeading.magHeading);
            }
          );
        }

        // After a short delay, pan to user's location
        setTimeout(() => {
          if (cameraRef.current) {
            cameraRef.current.setCamera({
              centerCoordinate: [
                location.coords.longitude,
                location.coords.latitude,
              ],
              zoomLevel: 15,
              animationDuration: 2000,
            });
          }
        }, 2000);

        // Check if offline mode is enabled
        const offlineMode = await AsyncStorage.getItem("useOfflineMap");
        setUseOfflineMap(offlineMode === "true");

        setIsInitialized(true);
        console.log("Map initialized");
      } catch (error) {
        console.error("Error initializing map:", error);
        Alert.alert("Error", "Could not initialize map. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    initializeMap();

    // Cleanup function to remove subscriptions
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
      if (headingSubscription.current) {
        headingSubscription.current.remove();
      }
    };
  }, []);

  // Handle map ready event
  const onMapReady = () => {
    console.log("Map ready");
    setIsMapReady(true);
    setIsMapInitialized(true);
  };

  // Handle map error
  const onMapError = (error) => {
    console.error("Mapbox error:", error);
    if (error.message.includes("ViewTagResolver")) {
      // Only force re-render if the map is not ready
      if (!isMapReady) {
        setMapKey((prev) => prev + 1);
      }
    }
  };

  // Use effect to handle the pan to current location after initialization
  useEffect(() => {
    if (
      isInitialized &&
      isMapReady &&
      currentLocation &&
      !hasUserInteracted &&
      !selectedRouteId &&
      !showRoutes
    ) {
      console.log("Starting pan to current location");
      const timer = setTimeout(() => {
        if (cameraRef.current && mapRef.current) {
          console.log("Panning to current location:", currentLocation);
          cameraRef.current.setCamera({
            centerCoordinate: [
              currentLocation.longitude,
              currentLocation.latitude,
            ],
            zoomLevel: 15,
            animationDuration: 2000,
          });
        }
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [
    isInitialized,
    isMapReady,
    currentLocation,
    hasUserInteracted,
    selectedRouteId,
    showRoutes,
  ]);

  // Toggle offline mode
  const toggleOfflineMode = async () => {
    try {
      const newMode = !useOfflineMap;
      setUseOfflineMap(newMode);
      await AsyncStorage.setItem("useOfflineMap", newMode.toString());
      Alert.alert(
        "Map Mode Changed",
        `Switched to ${newMode ? "offline" : "online"} mode`
      );
    } catch (error) {
      console.error("Error toggling offline mode:", error);
    }
  };

  // Update heading subscription to handle compass rotation
  useEffect(() => {
    let subscription = null;

    const setupHeadingSubscription = async () => {
      try {
        // Request permission for heading updates
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.error("Permission to access location was denied");
          return;
        }

        // Start watching heading with high accuracy
        subscription = await Location.watchHeadingAsync(
          (heading) => {
            // Only update heading if compass is enabled
            if (isCompassEnabled) {
              // Use the true heading directly
              setHeading(heading.trueHeading);

              // Update camera heading smoothly
              if (cameraRef.current) {
                cameraRef.current.setCamera({
                  heading: heading.trueHeading,
                  animationDuration: 0, // Remove animation for smoother updates
                });
              }
            }
          },
          {
            accuracy: Location.Accuracy.BestForNavigation,
          }
        );

        // Store subscription for cleanup
        headingSubscription.current = subscription;
      } catch (error) {
        console.error("Error setting up heading subscription:", error);
      }
    };

    // Only setup heading subscription if compass is enabled
    if (isCompassEnabled) {
      setupHeadingSubscription();
    }

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [isCompassEnabled]);

  // Update toggleCompass function
  const toggleCompass = async () => {
    setIsCompassEnabled(!isCompassEnabled);
    if (cameraRef.current) {
      if (!isCompassEnabled) {
        // Enable compass mode with smooth transition
        cameraRef.current.setCamera({
          followUserLocation: true,
          followUserMode: "compass",
          animationDuration: 500,
          heading: heading,
        });
      } else {
        // Disable compass mode with smooth transition
        cameraRef.current.setCamera({
          followUserLocation: false,
          followUserMode: "normal",
          animationDuration: 500,
          heading: 0,
        });
      }
    }
  };

  useEffect(() => {
    const checkForRemovedRoute = async () => {
      try {
        const lastRemovedId = await AsyncStorage.getItem(
          "lastRemovedOptimizationId"
        );
        if (lastRemovedId) {
          // Parse the ID as a number
          const optimizationId = parseInt(lastRemovedId, 10);
          if (!isNaN(optimizationId)) {
            // Clear the stored ID
            await AsyncStorage.removeItem("lastRemovedOptimizationId");
            // Fetch the routes for this optimization ID
            await fetchOptimizationRoutes(optimizationId);
          }
        }
      } catch (error) {
        console.error("Error checking for removed route:", error);
      }
    };

    checkForRemovedRoute();
  }, []);

  // Function to handle search text changes
  const handleSearchChange = (text) => {
    setSearchText(text);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (text.trim()) {
      // Set new timeout for search with shorter delay
      searchTimeoutRef.current = setTimeout(() => {
        searchPlaces(text);
      }, 300); // 300ms debounce
    } else {
      setSearchResults([]);
      setSelectedPlace(null);
      setSpecificLocation("");
    }
  };

  // Function to search places
  const searchPlaces = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    try {
      setIsSearching(true);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}, Philippines&limit=5&addressdetails=1&countrycodes=ph&accept-language=en&bounded=1&viewbox=120.5,14.3,121.5,15.0&featuretype=amenity,building,landmark,university,school,place_of_worship,office,shop,leisure,historic&strict=0&timeout=2`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data) || data.length === 0) {
        setSearchResults([]);
        return;
      }

      // Sort results by relevance
      const sortedResults = data.sort((a, b) => {
        const queryLower = query.toLowerCase();
        const aName = a.display_name.toLowerCase();
        const bName = b.display_name.toLowerCase();

        // Prioritize exact matches
        if (aName === queryLower && bName !== queryLower) return -1;
        if (bName === queryLower && aName !== queryLower) return 1;

        // Prioritize starts with matches
        if (aName.startsWith(queryLower) && !bName.startsWith(queryLower))
          return -1;
        if (bName.startsWith(queryLower) && !aName.startsWith(queryLower))
          return 1;

        // Prioritize by importance
        return (b.importance || 0) - (a.importance || 0);
      });

      setSearchResults(sortedResults);
    } catch (error) {
      console.error("Error searching places:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Function to handle place selection
  const handlePlaceSelect = async (place) => {
    setSelectedPlace(place);

    // Format the display name for the search input
    const shortName = place.display_name.split(",")[0];
    setSearchText(shortName);
    setSearchResults([]);
    setSpecificLocation(shortName);

    // Set the searched marker with more detailed information
    setSearchedMarker({
      coordinate: {
        latitude: parseFloat(place.lat),
        longitude: parseFloat(place.lon),
      },
      title: shortName,
      description: formatAddress(place),
      type: place.type,
      address: place.address,
      importance: place.importance,
    });

    // Update the map to show the selected place
    if (mapRef.current) {
      mapRef.current.setCamera({
        centerCoordinate: [parseFloat(place.lon), parseFloat(place.lat)],
        zoomLevel: 15,
        animationDuration: 500,
      });
    }

    // Update location details
    if (place.address) {
      setGpsLocationDetails({
        road: place.address.road,
        suburb: place.address.suburb,
        city: place.address.city,
        state: place.address.state,
        fullAddress: place.display_name,
        type: place.type,
      });
    }
  };

  // Function to handle zoom in
  const handleZoomIn = () => {
    if (cameraRef.current) {
      const newZoomLevel = Math.min(currentZoomLevel + 1, 20); // Max zoom level of 20
      setCurrentZoomLevel(newZoomLevel);
      cameraRef.current.setCamera({
        zoomLevel: newZoomLevel,
        animationDuration: 300,
      });
    }
  };

  // Function to handle zoom out
  const handleZoomOut = () => {
    if (cameraRef.current) {
      const newZoomLevel = Math.max(currentZoomLevel - 1, 5); // Min zoom level of 5
      setCurrentZoomLevel(newZoomLevel);
      cameraRef.current.setCamera({
        zoomLevel: newZoomLevel,
        animationDuration: 300,
      });
    }
  };

  // Function to pan to current location
  const panToCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Location permission is required.");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setCurrentLocation(location.coords);

      // Update the map camera to the current location using Camera component
      if (cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [
            location.coords.longitude,
            location.coords.latitude,
          ],
          zoomLevel: 15,
          animationDuration: 1000,
        });
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;

            setCurrentCity(city || "Unknown Location");
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type,
            });
            setSpecificLocation("");
          }
        }
      } catch (error) {
        console.error("Error getting location details:", error);
      }
    } catch (error) {
      console.error("Error getting location:", error);
      Alert.alert("Error", "Could not get your current location.");
    }
  };

  // Update toggleDropdown function
  const toggleDropdown = () => {
    if (routes.length === 0) return;

    setDropdownVisible(!dropdownVisible);
    Animated.spring(dropdownHeight, {
      toValue: dropdownVisible ? 0 : 1,
      useNativeDriver: false,
      tension: 65,
      friction: 15,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 0.01,
    }).start();
  };

  // Update getRankingName helper function
  const getRankingName = (index) => {
    const rankings = ["Best Route", "Second Best Route", "Third Best Route"];
    return rankings[index] || `Route ${index + 1}`;
  };

  // Update handleRouteSelect function
  const handleRouteSelect = (item) => {
    console.log("Selecting route:", item.route_id);

    // Update selected route ID
    setSelectedRouteId(item.route_id);

    // Force a re-render of the route colors
    const newColors = {};
    displayedRoutes.forEach((route) => {
      newColors[route.route_id] =
        route.route_id === item.route_id ? "#4CAF50" : "#2C2C2C";
    });
    setRouteColors(newColors);

    setShowRoutes(true);
    setDropdownVisible(false);
    dropdownHeight.setValue(0);

    if (mapRef.current && item.geometry?.coordinates) {
      zoomToRouteBounds(item);
    }
  };

  // Add this function to close all dropdowns
  const closeAllDropdowns = () => {
    setModeDropdowns({
      driving: false,
      walking: false,
      cycling: false,
      motorcycle: false,
      best: false,
    });
  };

  // Function to handle mode selection
  const handleModeSelect = (mode) => {
    setSelectedMode(mode);
    setShowModeDropdown(true);

    // Get routes for the selected mode
    const routesForMode = getRoutesForMode(mode);
    if (routesForMode.length > 0) {
      // Select the first route by default
      setSelectedRouteId(routesForMode[0].route_id);
      zoomToRouteBounds(routesForMode[0]);
    }
  };

  // Add function to get route modes
  const getRouteModes = (routes) => {
    if (!routes || routes.length === 0) return [];

    const modes = routes.map((route) => {
      switch (route.profile?.toLowerCase()) {
        case "walking":
        case "foot":
          return "walking";
        case "driving":
        case "car":
          return "driving";
        case "cycling":
        case "bicycle":
          return "cycling";
        default:
          return "driving";
      }
    });

    // Remove duplicates and maintain order
    return [...new Set(modes)];
  };

  // Update route modes when routes change
  useEffect(() => {
    if (routes && routes.length > 0) {
      const modes = getRouteModes(routes);
      setRouteModes(modes);
      // Set active tab to first mode if not already set
      if (!modes.includes(activeTab) && modes.length > 0) {
        setActiveTab(modes[0]);
      }
    }
  }, [routes]);

  // Update tab order when routes change
  useEffect(() => {
    if (routes && routes.length > 0) {
      // Get unique modes from routes
      const uniqueModes = [
        ...new Set(
          routes.map((route) => {
            const profile = (route.profile || "").toLowerCase();
            if (profile === "walking" || profile === "foot") return "walking";
            if (profile === "driving" || profile === "car") return "driving";
            if (profile === "cycling" || profile === "bicycle")
              return "cycling";
            if (profile === "motorcycle" || profile === "bike")
              return "motorcycle";
            return "driving";
          })
        ),
      ];

      // Set tab order with unique modes
      setTabOrder(uniqueModes);

      // Set active tab to first route's mode if not already set
      if (!uniqueModes.includes(activeTab) && uniqueModes.length > 0) {
        setActiveTab(uniqueModes[0]);
        handleTabSelect(uniqueModes[0]);
      }
    }
  }, [routes]);

  // Function to handle tab selection
  const handleTabSelect = (mode) => {
    setActiveTab(mode);
    const routesForMode = getRoutesForTab(mode);

    if (routesForMode.length > 0) {
      setShowRoutes(true);
      setSelectedRouteId(routesForMode[0].route_id);

      // Zoom to show all routes
      setTimeout(() => {
        const bounds = routesForMode.reduce(
          (acc, route) => {
            const coords = route.geometry.coordinates;
            coords.forEach((coord) => {
              acc.minLng = Math.min(acc.minLng, coord[0]);
              acc.maxLng = Math.max(acc.maxLng, coord[0]);
              acc.minLat = Math.min(acc.minLat, coord[1]);
              acc.maxLat = Math.max(acc.maxLat, coord[1]);
            });
            return acc;
          },
          { minLng: 180, maxLng: -180, minLat: 90, maxLat: -90 }
        );

        if (cameraRef.current) {
          cameraRef.current.fitBounds(
            [bounds.minLng, bounds.minLat],
            [bounds.maxLng, bounds.maxLat],
            50, // padding
            1000 // animation duration
          );
        }
      }, 300);
    } else {
      setSelectedRouteId(null);
      setShowRoutes(false);
    }
  };

  // Add GPS button function
  const handleGpsButton = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Location permission is required.");
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setCurrentLocation(location.coords);

      // Update the map camera to the current location
      if (cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [
            location.coords.longitude,
            location.coords.latitude,
          ],
          zoomLevel: 15,
          animationDuration: 1000,
        });
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;

            setCurrentCity(city || "Unknown Location");
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type,
            });
            setSpecificLocation("");
          }
        }
      } catch (error) {
        console.error("Error getting location details:", error);
      }
    } catch (error) {
      console.error("Error getting location:", error);
      Alert.alert("Error", "Could not get your current location.");
    }
  };

  // Function to download offline map
  const downloadOfflineMap = async () => {
    try {
      setIsDownloading(true);
      setDownloadProgress(0);

      // Define the region to download based on the current route
      const currentRoute = routes.find((r) => r.route_id === selectedRouteId);
      if (!currentRoute) {
        Alert.alert("Error", "No route selected for offline download");
        return;
      }

      // Get the bounds of the route
      const coordinates = currentRoute.geometry.coordinates;
      let minLat = coordinates[0][1];
      let maxLat = coordinates[0][1];
      let minLng = coordinates[0][0];
      let maxLng = coordinates[0][0];

      coordinates.forEach((coord) => {
        minLat = Math.min(minLat, coord[1]);
        maxLat = Math.max(maxLat, coord[1]);
        minLng = Math.min(minLng, coord[0]);
        maxLng = Math.max(maxLng, coord[0]);
      });

      // Add padding to the bounds
      const latPadding = (maxLat - minLat) * 0.2;
      const lngPadding = (maxLng - minLng) * 0.2;
      MapboxGL.setAccessToken(MAPBOX_TOKEN);
      const region = {
        styleURL: MapboxGL.StyleURL.Street,
        bounds: [
          [minLng - lngPadding, minLat - latPadding],
          [maxLng + lngPadding, maxLat + latPadding],
        ],
        minZoom: 10,
        maxZoom: 16,
        metadata: {
          name: `Route ${currentRoute.route_id}`,
          timestamp: new Date().toISOString(),
        },
      };

      // Start the download
      const offlineRegion = await MapboxGL.offlineManager.createPack(region, {
        progress: (progress) => {
          setDownloadProgress(progress.percentage);
        },
        error: (error) => {
          console.error("Error downloading offline map:", error);
          Alert.alert(
            "Error",
            "Failed to download offline map. Please try again."
          );
        },
        complete: () => {
          console.log("Offline map download completed");
          setOfflineRegion(offlineRegion);
          setIsDownloading(false);
          Alert.alert("Success", "Offline map downloaded successfully!");
        },
      });

      setOfflineRegion(offlineRegion);
    } catch (error) {
      console.error("Error starting offline map download:", error);
      Alert.alert(
        "Error",
        "Failed to start offline map download. Please try again."
      );
      setIsDownloading(false);
    }
  };

  // Function to delete offline map
  const deleteOfflineMap = async () => {
    try {
      if (offlineRegion) {
        await offlineRegion.invalidate();
        setOfflineRegion(null);
        Alert.alert("Success", "Offline map deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting offline map:", error);
      Alert.alert("Error", "Failed to delete offline map. Please try again.");
    }
  };

  // Function to check offline map status
  const checkOfflineMapStatus = async () => {
    try {
      const packs = await MapboxGL.offlineManager.getPacks();
      if (packs && packs.length > 0) {
        setOfflineRegion(packs[0]);
      }
    } catch (error) {
      console.error("Error checking offline map status:", error);
    }
  };

  // Check offline map status on component mount
  useEffect(() => {
    checkOfflineMapStatus();
  }, []);

  // Add function to calculate bearing between two points
  const calculateBearing = (start, end) => {
    const startLat = (start[1] * Math.PI) / 180;
    const startLng = (start[0] * Math.PI) / 180;
    const endLat = (end[1] * Math.PI) / 180;
    const endLng = (end[0] * Math.PI) / 180;

    const y = Math.sin(endLng - startLng) * Math.cos(endLat);
    const x =
      Math.cos(startLat) * Math.sin(endLat) -
      Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);
    let bearing = (Math.atan2(y, x) * 180) / Math.PI;
    return (bearing + 360) % 360;
  };

  // Add function to get direction instruction
  const getDirectionInstruction = (bearing) => {
    if (bearing >= 337.5 || bearing < 22.5) return "Continue straight";
    if (bearing >= 22.5 && bearing < 67.5) return "Turn slightly right";
    if (bearing >= 67.5 && bearing < 112.5) return "Turn right";
    if (bearing >= 112.5 && bearing < 157.5) return "Turn sharp right";
    if (bearing >= 157.5 && bearing < 202.5) return "Make a U-turn";
    if (bearing >= 202.5 && bearing < 247.5) return "Turn sharp left";
    if (bearing >= 247.5 && bearing < 292.5) return "Turn left";
    if (bearing >= 292.5 && bearing < 337.5) return "Turn slightly left";
    return "Continue straight";
  };

  // Add function to calculate distance between points
  const calculatePointDistance = (point1, point2) => {
    const R = 6371; // Earth's radius in km
    const lat1 = (point1[1] * Math.PI) / 180;
    const lat2 = (point2[1] * Math.PI) / 180;
    const dLat = ((point2[1] - point1[1]) * Math.PI) / 180;
    const dLon = ((point2[0] - point1[0]) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  // Add this function to get location name from coordinates
  const getLocationName = async (coordinates) => {
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${coordinates[0]},${coordinates[1]}.json?access_token=${MAPBOX_TOKEN}&types=poi,address,neighborhood,locality&language=en`
      );
      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        // Try to get the most relevant name (POI > address > neighborhood > locality)
        if (feature.place_type[0] === "poi") {
          return feature.text;
        } else if (feature.place_type[0] === "address") {
          return feature.place_name.split(",")[0];
        } else {
          return feature.text;
        }
      }
      return "Unknown location";
    } catch (error) {
      console.error("Error getting location name:", error);
      return "Unknown location";
    }
  };

  // Add function to calculate bearing between points
  const calculateTurnBearing = (pointA, pointB) => {
    const lon1 = pointA[0];
    const lat1 = pointA[1];
    const lon2 = pointB[0];
    const lat2 = pointB[1];

    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    return (Math.atan2(y, x) * 180) / Math.PI;
  };

  // Add function to get direction type
  const getDirection = (prevBearing, currentBearing) => {
    const angleDiff = currentBearing - prevBearing;
    if (Math.abs(angleDiff) > 30) {
      // 30 degrees threshold for turn detection
      return angleDiff > 0 ? "right" : "left";
    }
    return "straight";
  };

  // Add function to get waypoint name
  const getWaypointName = (route, coordinate) => {
    if (!route.waypoints) return null;
    const waypoint = route.waypoints.find(
      (wp) => wp[0] === coordinate[0] && wp[1] === coordinate[1]
    );
    return waypoint?.name || null;
  };

  // Add function to format instruction
  const formatInstruction = (instruction) => {
    const getArrowIcon = (type) => {
      switch (type) {
        case "left":
          return "↰";
        case "right":
          return "↱";
        case "straight":
          return "↑";
        case "arrival":
          return "★";
        default:
          return "→";
      }
    };

    const actions = {
      straight: `Continue straight on ${instruction.location}`,
      left: `Turn left onto ${instruction.location}`,
      right: `Turn right onto ${instruction.location}`,
      arrival: `You have reached your destination`,
    };

    return {
      text: `${getArrowIcon(instruction.type)} ${
        actions[instruction.type]
      } in ${Math.round(instruction.distance)} meters`,
      distance: instruction.distance,
      type: instruction.type,
      location: instruction.location,
      icon: getArrowIcon(instruction.type),
    };
  };

  // Add function to generate navigation instructions
  const generateNavigationInstructions = async (route) => {
    if (!route?.geometry?.coordinates) return [];

    const instructions = [];
    const CONNECTING_ROUTE_DISTANCE_THRESHOLD = 10; // meters between significant points for connecting route
    const MAIN_ROUTE_DISTANCE_THRESHOLD = 50; // meters between significant points for main route
    const TURN_THRESHOLD = 5; // degrees for turn detection

    console.log("Generating instructions with connecting route:", {
      hasConnectingRoute: !!connectingRouteCoordinates,
      connectingRouteLength: connectingRouteCoordinates?.length,
      connectingRoutePoints: connectingRouteCoordinates,
    });

    // Helper function to calculate distance between two points
    const calculateDistance = (point1, point2) => {
      const R = 6371e3; // Earth's radius in meters
      const lat1 = (point1[1] * Math.PI) / 180;
      const lat2 = (point2[1] * Math.PI) / 180;
      const deltaLat = ((point2[1] - point1[1]) * Math.PI) / 180;
      const deltaLon = ((point2[0] - point1[0]) * Math.PI) / 180;

      const a =
        Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
        Math.cos(lat1) *
          Math.cos(lat2) *
          Math.sin(deltaLon / 2) *
          Math.sin(deltaLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      return R * c; // Distance in meters
    };

    // First, ensure we have current location
    if (!currentLocation) {
      console.log("No current location available");
      return instructions;
    }

    // Start with current location
    const currentLocationName = await getLocationName([
      currentLocation.longitude,
      currentLocation.latitude,
    ]);
    instructions.push({
      pointIndex: -1, // Special index for current location
      text: `Start from ${currentLocationName}`,
      icon: "📍",
      isConnectingRoute: true,
      location: currentLocationName,
      coordinates: [currentLocation.longitude, currentLocation.latitude],
    });

    // Handle connecting route if it exists
    if (connectingRouteCoordinates && connectingRouteCoordinates.length > 0) {
      console.log(
        "Processing connecting route with points:",
        connectingRouteCoordinates.length
      );
      let lastPoint = [currentLocation.longitude, currentLocation.latitude];
      let accumulatedDistance = 0;
      let totalDistance = 0;

      // Process every point in the connecting route
      for (let i = 0; i < connectingRouteCoordinates.length; i++) {
        const current = connectingRouteCoordinates[i];
        const distance = calculateDistance(lastPoint, current);
        accumulatedDistance += distance;
        totalDistance += distance;

        // Always add the first and last points
        const isFirstPoint = i === 0;
        const isLastPoint = i === connectingRouteCoordinates.length - 1;

        // Calculate bearing change if we have enough points
        let shouldAddInstruction = false;
        let isTurnPoint = false;
        let bearingDiff = 0;

        if (i < connectingRouteCoordinates.length - 1) {
          const next = connectingRouteCoordinates[i + 1];
          const prevBearing = calculateBearing(lastPoint, current);
          const nextBearing = calculateBearing(current, next);
          bearingDiff = ((nextBearing - prevBearing + 540) % 360) - 180;
          isTurnPoint = Math.abs(bearingDiff) > TURN_THRESHOLD;
        }

        // Add instruction if:
        // 1. It's the last point
        // 2. It's a significant turn point
        // 3. We've accumulated enough distance
        shouldAddInstruction =
          isLastPoint ||
          isTurnPoint ||
          accumulatedDistance >= CONNECTING_ROUTE_DISTANCE_THRESHOLD;

        if (shouldAddInstruction) {
          const locationName = await getLocationName(current);

          let instruction = {
            pointIndex: i,
            text: "",
            icon: "➡️",
            isConnectingRoute: true,
            location: locationName,
            coordinates: current,
            distance: Math.round(totalDistance),
          };

          if (isLastPoint) {
            instruction.text = `Arrive at route start: ${locationName} (${instruction.distance}m)`;
            instruction.icon = "🏁";
          } else if (i < connectingRouteCoordinates.length - 1) {
            if (Math.abs(bearingDiff) > TURN_THRESHOLD) {
              if (Math.abs(bearingDiff) > 135) {
                instruction.text = `Make a sharp ${
                  bearingDiff > 0 ? "right" : "left"
                } turn at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "↱" : "↰";
              } else if (Math.abs(bearingDiff) > 45) {
                instruction.text = `Turn ${
                  bearingDiff > 0 ? "right" : "left"
                } at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "→" : "←";
              } else {
                instruction.text = `Slight ${
                  bearingDiff > 0 ? "right" : "left"
                } at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "↗" : "↖";
              }
            } else {
              instruction.text = `Continue straight to ${locationName} (${instruction.distance}m)`;
            }
          }

          console.log("Adding connecting route instruction:", {
            index: i,
            text: instruction.text,
            distance: instruction.distance,
            isTurnPoint,
            bearingDiff,
          });

          instructions.push(instruction);
          lastPoint = current;
          accumulatedDistance = 0;
        }
      }
    }

    // Handle main route coordinates
    if (route.geometry.coordinates.length > 0) {
      console.log(
        "Processing main route with points:",
        route.geometry.coordinates.length
      );
      let lastPoint = route.geometry.coordinates[0];
      let accumulatedDistance = 0;
      let totalDistance = 0;

      for (let i = 1; i < route.geometry.coordinates.length; i++) {
        const current = route.geometry.coordinates[i];
        const distance = calculateDistance(lastPoint, current);
        accumulatedDistance += distance;
        totalDistance += distance;

        // Calculate bearing change if we have enough points
        let shouldAddInstruction = false;
        let isTurnPoint = false;
        let bearingDiff = 0;

        if (i < route.geometry.coordinates.length - 1) {
          const next = route.geometry.coordinates[i + 1];
          const prevBearing = calculateBearing(lastPoint, current);
          const nextBearing = calculateBearing(current, next);
          bearingDiff = ((nextBearing - prevBearing + 540) % 360) - 180;
          isTurnPoint = Math.abs(bearingDiff) > TURN_THRESHOLD;
        }

        // Add instruction if:
        // 1. It's the last point
        // 2. It's a significant turn point
        // 3. We've accumulated enough distance
        shouldAddInstruction =
          i === route.geometry.coordinates.length - 1 ||
          isTurnPoint ||
          accumulatedDistance >= MAIN_ROUTE_DISTANCE_THRESHOLD;

        if (shouldAddInstruction) {
          const locationName = await getLocationName(current);

          let instruction = {
            pointIndex: i,
            text: "",
            icon: "➡️",
            isMainRoute: true,
            location: locationName,
            coordinates: current,
            distance: Math.round(totalDistance),
          };

          if (i < route.geometry.coordinates.length - 1) {
            if (Math.abs(bearingDiff) > TURN_THRESHOLD) {
              if (Math.abs(bearingDiff) > 135) {
                instruction.text = `Make a sharp ${
                  bearingDiff > 0 ? "right" : "left"
                } turn at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "↱" : "↰";
              } else if (Math.abs(bearingDiff) > 45) {
                instruction.text = `Turn ${
                  bearingDiff > 0 ? "right" : "left"
                } at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "→" : "←";
              } else {
                instruction.text = `Slight ${
                  bearingDiff > 0 ? "right" : "left"
                } at ${locationName} (${instruction.distance}m)`;
                instruction.icon = bearingDiff > 0 ? "↗" : "↖";
              }
            } else {
              instruction.text = `Continue straight to ${locationName} (${instruction.distance}m)`;
            }
          } else {
            // Last point of main route
            instruction.text = `Arrive at destination: ${locationName} (${instruction.distance}m)`;
            instruction.icon = "🏁";
          }

          console.log("Adding main route instruction:", {
            index: i,
            text: instruction.text,
            distance: instruction.distance,
            isTurnPoint,
          });

          instructions.push(instruction);
          lastPoint = current;
          accumulatedDistance = 0;
        }
      }
    }

    console.log("Generated instructions:", instructions);
    return instructions;
  };

  // Update useEffect to handle instructions
  useEffect(() => {
    const loadInstructions = async () => {
      if (selectedRouteId) {
        const currentRoute = routes.find(
          (route) => route.route_id === selectedRouteId
        );
        if (currentRoute) {
          console.log("Generating instructions for route:", {
            routeId: currentRoute.route_id,
            hasConnectingRoute: !!connectingRouteCoordinates,
            connectingRoutePoints: connectingRouteCoordinates?.length,
            currentLocation: currentLocation
              ? {
                  lat: currentLocation.latitude,
                  lng: currentLocation.longitude,
                }
              : null,
          });
          const instructions = await generateNavigationInstructions(
            currentRoute
          );
          console.log("Generated instructions:", instructions);
          setNavigationInstructions(instructions);
        }
      } else {
        setNavigationInstructions([]);
      }
    };

    loadInstructions();
  }, [selectedRouteId, routes, connectingRouteCoordinates, currentLocation]);

  // --- [REMOVE ROUTE LIMIT] ---
  // Ensure getRoutesForTab returns all routes, no .slice(0, 3) or similar
  const getRoutesForTab = (tab) => {
    if (tab === "best") {
      return routes;
    }
    return routes.filter((r) => {
      const profile = (r.profile || "").toLowerCase();
      if (tab === "driving") return profile === "driving" || profile === "car";
      if (tab === "walking") return profile === "walking" || profile === "foot";
      if (tab === "cycling")
        return profile === "cycling" || profile === "bicycle";
      if (tab === "motorcycle")
        return profile === "motorcycle" || profile === "bike";
      return false;
    });
  };
  const displayedRoutes = getRoutesForTab(activeTab);

  // --- [DROPDOWN/LIST FOR MULTIPLE ROUTES IN SAME MODE] ---
  {
    activeTab !== "best" && displayedRoutes.length > 0 && (
      <View
        style={{
          marginHorizontal: 28,
          marginTop: 8,
          backgroundColor: "#f0f8ff",
          borderRadius: 8,
          borderWidth: 1,
          borderColor: "#90caf9",
          padding: 8,
        }}
      >
        <Text style={{ fontWeight: "bold", color: "#1976d2", marginBottom: 4 }}>
          Select a route:
        </Text>
        <FlatList
          data={displayedRoutes}
          keyExtractor={(item) => item.route_id.toString()}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={[
                styles.routeButton,
                selectedRouteId === item.route_id && {
                  backgroundColor: "#e6f9d5",
                },
              ]}
              onPress={() => handleRouteSelect(item)}
              activeOpacity={0.7}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
              >
                <Icon
                  name={
                    (item.profile || "").toLowerCase() === "walking" ||
                    (item.profile || "").toLowerCase() === "foot"
                      ? "directions-walk"
                      : (item.profile || "").toLowerCase() === "cycling" ||
                        (item.profile || "").toLowerCase() === "bicycle"
                      ? "directions-bike"
                      : "directions-car"
                  }
                  size={20}
                  color={"#A3C744"}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.routeButtonText}>
                  {item.distance?.toFixed(1)} km
                </Text>
              </View>
              {selectedRouteId === item.route_id && (
                <Icon name="check" size={24} color="#4CAF50" />
              )}
            </TouchableOpacity>
          )}
          style={styles.routeList}
        />
      </View>
    );
  }
  // --- [ROUTE LIST FOR BEST TAB] ---
  {
    activeTab === "best" && displayedRoutes.length > 0 && (
      <Animated.View
        style={[
          styles.dropdownList,
          {
            top: 145,
            height: dropdownHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, displayedRoutes.length * 60],
            }),
          },
        ]}
      >
        <FlatList
          data={displayedRoutes}
          keyExtractor={(item) => item.route_id.toString()}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={[
                styles.routeButton,
                selectedRouteId === item.route_id && {
                  backgroundColor: "#e6f9d5",
                },
              ]}
              onPress={() => handleRouteSelect(item)}
              activeOpacity={0.7}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
              >
                <Icon
                  name={
                    (item.profile || "").toLowerCase() === "walking" ||
                    (item.profile || "").toLowerCase() === "foot"
                      ? "directions-walk"
                      : (item.profile || "").toLowerCase() === "cycling" ||
                        (item.profile || "").toLowerCase() === "bicycle"
                      ? "directions-bike"
                      : "directions-car"
                  }
                  size={20}
                  color={"#A3C744"}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.routeButtonText}>
                  {item.distance?.toFixed(1)} km
                </Text>
                {index === 0 && (
                  <View
                    style={{
                      backgroundColor: "#A3C744",
                      borderRadius: 6,
                      paddingHorizontal: 6,
                      marginLeft: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: "white",
                        fontSize: 10,
                        fontWeight: "bold",
                      }}
                    >
                      Best
                    </Text>
                  </View>
                )}
              </View>
              {selectedRouteId === item.route_id && (
                <Icon name="check" size={24} color="#4CAF50" />
              )}
            </TouchableOpacity>
          )}
          style={styles.routeList}
        />
      </Animated.View>
    );
  }
  // --- [MAP RENDERING: ALWAYS SHOW ALL ALTERNATIVES, LIGHT BLUE FOR ALTERNATIVES] ---
  {
    displayedRoutes.length > 0 && (
      <>
        {displayedRoutes.map((route) => (
          <React.Fragment key={route.route_id}>
            <MapboxGL.ShapeSource
              id={`route-shape-${route.route_id}`}
              shape={{
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: route.geometry.coordinates || [],
                },
              }}
            >
              <MapboxGL.LineLayer
                id={`route-line-${route.route_id}`}
                style={{
                  lineColor:
                    selectedRouteId === route.route_id ? "#4CAF50" : "#9E9E9E",
                  lineWidth: selectedRouteId === route.route_id ? 4 : 3,
                  lineCap: "round",
                  lineJoin: "round",
                  lineOpacity: selectedRouteId === route.route_id ? 1 : 0.4,
                }}
              />
            </MapboxGL.ShapeSource>

            {selectedRouteId === route.route_id &&
              route.geometry.coordinates &&
              route.geometry.coordinates.length > 0 && (
                <MapboxGL.MarkerView
                  id={`destination-${route.route_id}`}
                  coordinate={
                    route.geometry.coordinates[
                      route.geometry.coordinates.length - 1
                    ]
                  }
                  anchor={{ x: 0.5, y: 1.0 }}
                >
                  <View style={styles.destinationPinContainer}>
                    <View style={styles.destinationPin}>
                      <View style={styles.pinHole} />
                    </View>
                  </View>
                </MapboxGL.MarkerView>
              )}
          </React.Fragment>
        ))}
      </>
    );
  }

  // --- [DYNAMIC ROUTE LINE: GOOGLE MAPS STYLE] ---
  // In the map rendering, for the selected route, only show the segment from user's current location to the destination
  {
    displayedRoutes.length > 0 &&
      selectedRouteId &&
      currentLocation &&
      (() => {
        const selectedRoute = displayedRoutes.find(
          (r) => r.route_id === selectedRouteId
        );
        if (!selectedRoute || !selectedRoute.geometry?.coordinates?.length)
          return null;
        const routeCoords = selectedRoute.geometry.coordinates;
        // Remove the line connecting to current location
        return (
          <MapboxGL.ShapeSource
            id={`dynamic-route-shape-${selectedRoute.route_id}`}
            shape={{
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: routeCoords, // Use original route coordinates without modification
              },
            }}
          >
            <MapboxGL.LineLayer
              id={`dynamic-route-line-${selectedRoute.route_id}`}
              style={{
                lineColor: "#4CAF50",
                lineWidth: 6,
                lineCap: "round",
                lineJoin: "round",
                lineOpacity: 1,
              }}
            />
          </MapboxGL.ShapeSource>
        );
      })();
  }

  // Check if user is significantly off route (more than 50 meters)
  const isSignificantlyOffRoute = (routeCoords, currentLocation) => {
    if (!routeCoords || !routeCoords.length || !currentLocation) return false;

    const closestIndex = getClosestRouteIndex(routeCoords, currentLocation);
    const closestPoint = routeCoords[closestIndex];

    const distance = Math.sqrt(
      Math.pow(closestPoint[0] - currentLocation.longitude, 2) +
        Math.pow(closestPoint[1] - currentLocation.latitude, 2)
    );

    return distance > 0.0005; // roughly 50 meters
  };

  // Function to toggle navigation mode
  const toggleNavigationMode = () => {
    if (!selectedRouteId) {
      Alert.alert(
        "No Route Selected",
        "Please select a route first to start navigation."
      );
      return;
    }

    const newNavigationMode = !isNavigationMode;
    setIsNavigationMode(newNavigationMode);
    setIsNavigating(newNavigationMode);

    // Fetch connecting route when starting navigation
    if (newNavigationMode && currentLocation) {
      const selectedRoute = routes.find((r) => r.route_id === selectedRouteId);
      if (selectedRoute?.geometry?.coordinates?.length > 0) {
        const startPoint = selectedRoute.geometry.coordinates[0];
        fetchConnectingRoute(currentLocation, startPoint);
      }
    } else {
      setConnectingRouteCoords(null);
    }

    if (cameraRef.current) {
      if (newNavigationMode) {
        // Starting navigation - switch to 3D view
        cameraRef.current.setCamera({
          followUserLocation: true,
          followUserMode: "compass",
          followZoomLevel: 18,
          pitch: 60,
          heading: heading,
          animationDuration: 1000,
        });
      } else {
        // Stopping navigation - force return to 2D view
        cameraRef.current.setCamera({
          followUserLocation: false,
          followUserMode: "normal",
          pitch: 0,
          heading: 0,
          animationDuration: 1000,
        });

        setTimeout(() => {
          const selectedRoute = routes.find(
            (r) => r.route_id === selectedRouteId
          );
          if (selectedRoute) {
            zoomToRouteBounds(selectedRoute, false);
          }
        }, 1200);
      }
    }
  };

  // Add this function before startNavigation
  const fetchDynamicRoute = async (start, end, profile = "driving") => {
    try {
      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/${profile}/${start[0]},${start[1]};${end[0]},${end[1]}?geometries=geojson&access_token=${process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN}`
      );
      const data = await response.json();
      if (data.routes && data.routes[0] && data.routes[0].geometry) {
        return data.routes[0].geometry.coordinates;
      }
      return null;
    } catch (error) {
      console.error("Error fetching dynamic route:", error);
      return null;
    }
  };

  // Modify startNavigation function
  const startNavigation = async () => {
    try {
      // Cleanup any existing subscription first
      cleanupLocationSubscription();

      if (!selectedRouteId || !currentLocation) {
        console.log("No route selected or no current location");
        return;
      }

      const selectedRoute = routes.find((r) => r.route_id === selectedRouteId);
      if (!selectedRoute) {
        console.log("Route not found");
        return;
      }

      // Get the destination coordinates (last point of the selected route)
      const destinationCoords =
        selectedRoute.geometry.coordinates[
          selectedRoute.geometry.coordinates.length - 1
        ];

      // Fetch a new route from current location to destination
      const newRouteCoords = await fetchDynamicRoute(
        [currentLocation.longitude, currentLocation.latitude],
        destinationCoords,
        selectedRoute.profile || "driving"
      );

      if (!newRouteCoords) {
        Alert.alert(
          "Error",
          "Could not calculate route from your location. Please try again."
        );
        return;
      }

      // Create a new route object with the dynamic coordinates
      const dynamicRoute = {
        ...selectedRoute,
        geometry: {
          coordinates: newRouteCoords,
        },
      };

      // Remove start and end markers
      setStartPoint(null);
      setEndPoint(null);

      setIsNavigating(true);
      setShowRoutes(false);
      setShowBestRoutes(false);
      setShowModeDropdowns({
        walking: false,
        driving: false,
        cycling: false,
        motorcycle: false,
      });

      // Set camera to follow user with closer zoom
      if (cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [
            currentLocation.longitude,
            currentLocation.latitude,
          ],
          zoomLevel: 19,
          pitch: 75,
          heading: heading || 0,
          animationDuration: 1000,
        });
      }

      // Update route state with the new dynamic route
      setCurrentRoute(
        newRouteCoords.map((coord) => ({
          latitude: coord[1],
          longitude: coord[0],
        }))
      );
      setCurrentRouteId(selectedRouteId);
      setCurrentRouteName(selectedRoute.name || "Current Route");

      // Generate new instructions based on the dynamic route
      const instructions = await generateNavigationInstructions(dynamicRoute);
      setNavigationInstructions(instructions);

      // Initialize navigation state
      setCurrentStepIndex(0);
      setNextStepIndex(1);
      setCurrentInstruction("Start navigation");
      setNextInstruction("");

      // Start location updates with high accuracy
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 4000,
          distanceInterval: 10,
        },
        (location) => {
          setCurrentLocation(location.coords);
          updateNavigationInfo(location);

          if (cameraRef.current) {
            cameraRef.current.setCamera({
              centerCoordinate: [
                location.coords.longitude,
                location.coords.latitude,
              ],
              zoomLevel: 19,
              pitch: 75,
              heading: heading || 0,
              animationDuration: 300,
            });
          }
        }
      );

      locationSubscriptionRef.current = subscription;
      console.log("Navigation started successfully");
    } catch (error) {
      console.error("Error starting navigation:", error);
      Alert.alert("Error", "Failed to start navigation. Please try again.");
      setIsNavigating(false);
      cleanupLocationSubscription();
    }
  };

  const handleDestinationSelect = async (destinationCoord) => {
    if (!currentLocation || !destinationCoord) return;
    const newRouteCoords = await fetchDynamicRoute(
      [currentLocation.longitude, currentLocation.latitude],
      destinationCoord
    );
    if (newRouteCoords) {
      setRoutes([
        {
          route_id: "dynamic",
          geometry: { coordinates: newRouteCoords },
          profile: "driving",
        },
      ]);
      setSelectedRouteId("dynamic");
      setShowRoutes(true);
    }
  };

  // Function to fetch connecting route from current location to route start
  const fetchConnectingRoute = async (currentLocation, routeStartPoint) => {
    if (!currentLocation || !routeStartPoint) return null;

    try {
      console.log("Fetching connecting route:", {
        from: [currentLocation.longitude, currentLocation.latitude],
        to: routeStartPoint,
      });

      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/walking/${currentLocation.longitude},${currentLocation.latitude};${routeStartPoint[0]},${routeStartPoint[1]}?geometries=geojson&access_token=${MAPBOX_TOKEN}`
      );

      const data = await response.json();

      if (data.routes && data.routes[0] && data.routes[0].geometry) {
        const coordinates = data.routes[0].geometry.coordinates;
        console.log("Received connecting route:", {
          start: [currentLocation.longitude, currentLocation.latitude],
          end: routeStartPoint,
          totalPoints: coordinates.length,
          points: coordinates,
        });

        // Ensure we have at least the start and end points
        if (coordinates.length < 2) {
          console.log(
            "Connecting route has insufficient points, adding start and end"
          );
          return [
            [currentLocation.longitude, currentLocation.latitude],
            routeStartPoint,
          ];
        }

        return coordinates;
      }
      console.log("No valid route found in response");
      return null;
    } catch (error) {
      console.error("Error fetching connecting route:", error);
      return null;
    }
  };

  // Effect to update connecting route when location changes
  useEffect(() => {
    const updateConnectingRoute = async () => {
      if (currentLocation && selectedRouteId && isNavigating) {
        const selectedRoute = routes.find(
          (r) => r.route_id === selectedRouteId
        );
        if (selectedRoute?.geometry?.coordinates?.length > 0) {
          const routeStart = selectedRoute.geometry.coordinates[0];
          const newConnectingRoute = await fetchConnectingRoute(
            currentLocation,
            routeStart
          );
          if (newConnectingRoute) {
            console.log("Setting connecting route coordinates:", {
              numberOfPoints: newConnectingRoute.length,
              startPoint: newConnectingRoute[0],
              endPoint: newConnectingRoute[newConnectingRoute.length - 1],
            });
            setConnectingRouteCoordinates(newConnectingRoute);
            // Regenerate instructions with the new connecting route
            const currentRoute = routes.find(
              (route) => route.route_id === selectedRouteId
            );
            if (currentRoute) {
              const instructions = await generateNavigationInstructions(
                currentRoute
              );
              setNavigationInstructions(instructions);
            }
          } else {
            console.log("No connecting route coordinates to set");
            setConnectingRouteCoordinates(null);
          }
        }
      } else {
        console.log("Clearing connecting route coordinates");
        setConnectingRouteCoordinates(null);
      }
    };

    updateConnectingRoute();
  }, [currentLocation, selectedRouteId, isNavigating]);

  const updateNavigationInfo = (currentLocation) => {
    if (!selectedRouteId || !currentLocation || !isNavigating) return;

    const selectedRoute = routes.find((r) => r.route_id === selectedRouteId);
    if (!selectedRoute?.geometry?.coordinates) return;

    const routeCoords = selectedRoute.geometry.coordinates;
    const closestIdx = getClosestRouteIndex(routeCoords, currentLocation);

    // Calculate progress
    setCurrentProgress((closestIdx / routeCoords.length) * 100);

    // Find the next turn point
    let nextTurnIdx = closestIdx;
    let nextTurnDistance = 0;

    for (let i = closestIdx + 1; i < routeCoords.length - 1; i++) {
      const prevBearing = calculateBearing(routeCoords[i - 1], routeCoords[i]);
      const currentBearing = calculateBearing(
        routeCoords[i],
        routeCoords[i + 1]
      );
      const angleDiff = Math.abs(currentBearing - prevBearing);

      if (angleDiff > 30) {
        // Significant turn detected
        nextTurnIdx = i;
        const distance = calculateDistance(
          [currentLocation.longitude, currentLocation.latitude],
          routeCoords[nextTurnIdx]
        );
        setDistanceToNextTurn(distance * 1000); // Convert to meters

        // Set turn instruction
        if (angleDiff > 120) {
          setNextInstruction("Make a sharp turn ahead");
        } else if (angleDiff > 60) {
          setNextInstruction(
            currentBearing > prevBearing
              ? "Turn right ahead"
              : "Turn left ahead"
          );
        } else {
          setNextInstruction("Slight turn ahead");
        }
        break;
      }
    }

    // If no turn is found, we might be near the destination
    if (nextTurnIdx === closestIdx) {
      const distanceToEnd = calculateDistance(
        [currentLocation.longitude, currentLocation.latitude],
        routeCoords[routeCoords.length - 1]
      );
      if (distanceToEnd * 1000 < 50) {
        // Within 50 meters of destination
        setNextInstruction("You have arrived at your destination");
        setDistanceToNextTurn(0);
      } else {
        setNextInstruction("Continue straight ahead");
        setDistanceToNextTurn(distanceToEnd * 1000);
      }
    }

    // Update current instruction based on closest point
    if (navigationInstructions.length > 0) {
      // Find the closest instruction based on distance
      let closestInstructionIndex = 0;
      let minDistance = Infinity;

      navigationInstructions.forEach((instruction, index) => {
        if (instruction.coordinates) {
          const distance = calculateDistance(
            [currentLocation.longitude, currentLocation.latitude],
            instruction.coordinates
          );
          if (distance < minDistance) {
            minDistance = distance;
            closestInstructionIndex = index;
          }
        }
      });

      setCurrentStepIndex(closestInstructionIndex);
      setCurrentInstruction(
        navigationInstructions[closestInstructionIndex]?.text || ""
      );
    }
  };

  // Add useEffect to update navigation info
  useEffect(() => {
    if (isNavigating && currentLocation) {
      updateNavigationInfo(currentLocation);
    }
  }, [isNavigating, currentLocation, selectedRouteId]);

  // Add function to save last synced time
  const saveLastSyncedTime = async (timestamp) => {
    try {
      await AsyncStorage.setItem("lastSyncedTime", timestamp);
    } catch (error) {
      console.error("Error saving last synced time:", error);
    }
  };

  // Add function to load last synced time
  const loadLastSyncedTime = async () => {
    try {
      const savedTime = await AsyncStorage.getItem("lastSyncedTime");
      if (savedTime) {
        setLastSynced(savedTime);
      }
    } catch (error) {
      console.error("Error loading last synced time:", error);
    }
  };

  // Update useEffect to load last synced time on component mount
  useEffect(() => {
    loadLastSyncedTime();
  }, []);

  // Add test function for offline mode
  const testOfflineMode = async () => {
    try {
      // Save a test timestamp
      const testTime = new Date().toLocaleString();
      await saveLastSyncedTime(testTime);
      setLastSynced(testTime);

      // Toggle offline mode
      setUseOfflineMap(!useOfflineMap);

      Alert.alert(
        "Test Mode",
        `Switched to ${
          useOfflineMap ? "online" : "offline"
        } mode. Last synced time: ${testTime}`
      );
    } catch (error) {
      console.error("Error testing offline mode:", error);
      Alert.alert("Error", "Failed to test offline mode");
    }
  };

  if (error) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center">
        <Text className="text-red-500">
          {error.includes("Network error")
            ? "Network error. Please check your internet connection."
            : `Error: ${error}`}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" style="dark" />

      {/* Mode Selection Bar */}
      {routes.length > 0 && (
        <View style={styles.modeSelectionContainer}>
          {/* Mode Selection Bar */}
          <View style={styles.modeBar}>
            {["best", "driving", "walking", "cycling", "motorcycle"].map(
              (mode) => {
                const routesForMode =
                  mode === "best" ? routes.slice(0, 3) : getRoutesForMode(mode);
                if (routesForMode.length === 0) return null;

                return (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modeButton,
                      selectedMode === mode && styles.selectedModeButton,
                    ]}
                    onPress={() => handleModeSelect(mode)}
                  >
                    <Icon
                      name={
                        mode === "best"
                          ? "star"
                          : mode === "walking"
                          ? "directions-walk"
                          : mode === "cycling"
                          ? "directions-bike"
                          : mode === "motorcycle"
                          ? "two-wheeler"
                          : "directions-car"
                      }
                      size={24}
                      color={selectedMode === mode ? "#FFFFFF" : "#666666"}
                    />
                    <Text
                      style={[
                        styles.modeButtonText,
                        selectedMode === mode && styles.selectedModeButtonText,
                      ]}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              }
            )}
          </View>

          {/* Routes Dropdown */}
          {showModeDropdown && (
            <View style={styles.routesDropdown}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownTitle}>
                  {selectedMode === "best"
                    ? "Best Routes"
                    : `${
                        selectedMode.charAt(0).toUpperCase() +
                        selectedMode.slice(1)
                      } Routes`}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowModeDropdown(false)}
                  style={styles.closeButton}
                >
                  <Icon name="close" size={24} color="#666666" />
                </TouchableOpacity>
              </View>
              <FlatList
                data={
                  selectedMode === "best"
                    ? routes.slice(0, 3)
                    : getRoutesForMode(selectedMode)
                }
                keyExtractor={(item) => item.route_id.toString()}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    style={[
                      styles.routeItem,
                      selectedRouteId === item.route_id &&
                        styles.selectedRouteItem,
                    ]}
                    onPress={() => handleRouteSelect(item)}
                  >
                    <View style={styles.routeInfo}>
                      <Icon
                        name={
                          (item.profile || "").toLowerCase() === "walking" ||
                          (item.profile || "").toLowerCase() === "foot"
                            ? "directions-walk"
                            : (item.profile || "").toLowerCase() ===
                                "cycling" ||
                              (item.profile || "").toLowerCase() === "bicycle"
                            ? "directions-bike"
                            : "directions-car"
                        }
                        size={20}
                        color="#A3C744"
                        style={styles.routeIcon}
                      />
                      <View style={styles.routeDetails}>
                        <Text style={styles.routeDistance}>
                          {item.distance?.toFixed(1)} km
                        </Text>
                        <Text style={styles.routeDuration}>
                          {formatDuration(item.duration)}
                        </Text>
                      </View>
                      {selectedMode === "best" && index === 0 && (
                        <View
                          style={{
                            backgroundColor: "#A3C744",
                            borderRadius: 6,
                            paddingHorizontal: 6,
                            marginLeft: 8,
                          }}
                        >
                          <Text
                            style={{
                              color: "white",
                              fontSize: 10,
                              fontWeight: "bold",
                            }}
                          >
                            Best
                          </Text>
                        </View>
                      )}
                    </View>
                    {selectedRouteId === item.route_id && (
                      <Icon name="check-circle" size={24} color="#4CAF50" />
                    )}
                  </TouchableOpacity>
                )}
                style={styles.routesList}
              />
            </View>
          )}
        </View>
      )}

      {/* Map Container */}
      <View className="flex-1">
        {MapboxGL.setAccessToken(MAPBOX_TOKEN) && (
          <MapboxGL.MapView
            key={mapKey}
            ref={mapRef}
            style={{ flex: 1 }}
            styleURL={
              offlineRegion
                ? MapboxGL.StyleURL.Street
                : MapboxGL.StyleURL.Street
            }
            showUserLocation={true}
            followUserLocation={isNavigationMode}
            followUserMode={isNavigationMode ? "compass" : "normal"}
            followZoomLevel={isNavigationMode ? 18 : currentZoomLevel}
            pitch={isNavigationMode ? 60 : 0}
            heading={isNavigationMode ? heading : 0}
            onMapReady={onMapReady}
            onError={onMapError}
            onDidFinishLoadingMap={() => {
              console.log("Map finished loading");
              setIsMapReady(true);
              setIsMapInitialized(true);
            }}
            onDidFailLoadingMap={(error) => {
              console.error("Map failed to load:", error);
              setError(error.message);
              setIsMapInitialized(false);
              setMapKey((prev) => prev + 1);
            }}
          >
            <MapboxGL.Camera
              ref={cameraRef}
              followUserLocation={isNavigationMode}
              followUserMode={isNavigationMode ? "compass" : "normal"}
              followZoomLevel={isNavigationMode ? 18 : currentZoomLevel}
              pitch={isNavigationMode ? 60 : 0}
              heading={isNavigationMode ? heading : 0}
              animationMode="flyTo"
              animationDuration={1000}
            />

            {/* GPS Location Marker */}
            {currentLocation && isMapReady && isMapInitialized && (
              <MapboxGL.PointAnnotation
                id="currentLocation"
                coordinate={[
                  currentLocation.longitude,
                  currentLocation.latitude,
                ]}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: "#2196F3",
                    borderWidth: 3,
                    borderColor: "white",
                    shadowColor: "#000",
                    shadowOffset: {
                      width: 0,
                      height: 2,
                    },
                    shadowOpacity: 0.25,
                    shadowRadius: 3.84,
                    elevation: 5,
                  }}
                />
              </MapboxGL.PointAnnotation>
            )}

            {/* Display only the selected route */}
            {isMapReady && selectedRouteId && (
              <>
                {(() => {
                  const selectedRoute = routes.find(
                    (r) => r.route_id === selectedRouteId
                  );
                  if (!selectedRoute?.geometry?.coordinates) return null;

                  // If Best tab is active, show all routes
                  if (activeTab === "best") {
                    return routes.slice(0, 3).map((route, index) => {
                      const routeCoords = route.geometry.coordinates;
                      let closestPointIndex = 0;

                      // Find closest point on route to current location
                      if (currentLocation) {
                        let minDistance = Infinity;
                        routeCoords.forEach((coord, idx) => {
                          const distance = Math.sqrt(
                            Math.pow(coord[0] - currentLocation.longitude, 2) +
                              Math.pow(coord[1] - currentLocation.latitude, 2)
                          );
                          if (distance < minDistance) {
                            minDistance = distance;
                            closestPointIndex = idx;
                          }
                        });
                      }

                      // Get remaining route coordinates
                      const remainingCoords = routeCoords;

                      return (
                        <React.Fragment key={route.route_id}>
                          {/* Completed portion of route (dimmed) */}
                          {currentLocation && closestPointIndex > 0 && (
                            <MapboxGL.ShapeSource
                              id={`completed-route-${route.route_id}`}
                              shape={{
                                type: "Feature",
                                properties: {},
                                geometry: {
                                  type: "LineString",
                                  coordinates: routeCoords.slice(
                                    0,
                                    closestPointIndex + 1
                                  ),
                                },
                              }}
                            >
                              <MapboxGL.LineLayer
                                id={`completed-route-line-${route.route_id}`}
                                style={{
                                  lineColor: "#2C2C2C",
                                  lineWidth: 4,
                                  lineCap: "round",
                                  lineJoin: "round",
                                  lineOpacity: 0.3,
                                }}
                              />
                            </MapboxGL.ShapeSource>
                          )}

                          {/* Remaining route (bright) */}
                          <MapboxGL.ShapeSource
                            id={`remaining-route-${route.route_id}`}
                            shape={{
                              type: "Feature",
                              properties: {},
                              geometry: {
                                type: "LineString",
                                coordinates: remainingCoords,
                              },
                            }}
                          >
                            <MapboxGL.LineLayer
                              id={`remaining-route-line-${route.route_id}`}
                              style={{
                                lineColor: index === 0 ? "#4CAF50" : "#2C2C2C",
                                lineWidth: index === 0 ? 4 : 3,
                                lineCap: "round",
                                lineJoin: "round",
                                lineOpacity: index === 0 ? 0.8 : 0.4,
                              }}
                            />
                          </MapboxGL.ShapeSource>
                        </React.Fragment>
                      );
                    });
                  }

                  // For other tabs, show only the selected route
                  const routeCoords = selectedRoute.geometry.coordinates;
                  let closestPointIndex = 0;

                  // Find closest point on route to current location
                  if (currentLocation) {
                    let minDistance = Infinity;
                    routeCoords.forEach((coord, index) => {
                      const distance = Math.sqrt(
                        Math.pow(coord[0] - currentLocation.longitude, 2) +
                          Math.pow(coord[1] - currentLocation.latitude, 2)
                      );
                      if (distance < minDistance) {
                        minDistance = distance;
                        closestPointIndex = index;
                      }
                    });
                  }

                  // Get remaining route coordinates
                  const remainingCoords = routeCoords;

                  return (
                    <>
                      {/* Completed portion of route (dimmed) */}
                      {currentLocation && closestPointIndex > 0 && (
                        <MapboxGL.ShapeSource
                          id="completed-route"
                          shape={{
                            type: "Feature",
                            properties: {},
                            geometry: {
                              type: "LineString",
                              coordinates: routeCoords.slice(
                                0,
                                closestPointIndex + 1
                              ),
                            },
                          }}
                        >
                          <MapboxGL.LineLayer
                            id="completed-route-line"
                            style={{
                              lineColor: "#2C2C2C",
                              lineWidth: 4,
                              lineCap: "round",
                              lineJoin: "round",
                              lineOpacity: 0.3,
                            }}
                          />
                        </MapboxGL.ShapeSource>
                      )}

                      {/* Remaining route (bright) */}
                      <MapboxGL.ShapeSource
                        id="remaining-route"
                        shape={{
                          type: "Feature",
                          properties: {},
                          geometry: {
                            type: "LineString",
                            coordinates: remainingCoords,
                          },
                        }}
                      >
                        <MapboxGL.LineLayer
                          id="remaining-route-line"
                          style={{
                            lineColor: "#4CAF50",
                            lineWidth: 4,
                            lineCap: "round",
                            lineJoin: "round",
                            lineOpacity: 0.8,
                          }}
                        />
                      </MapboxGL.ShapeSource>
                    </>
                  );
                })()}
              </>
            )}

            {/* Replace the current marker implementation with renderRouteMarkers */}
            {(() => {
              console.log("=== RENDER ROUTE MARKERS DEBUG ===");
              console.log("selectedRouteId:", selectedRouteId);
              console.log("routes length:", routes.length);

              if (!selectedRouteId || !routes.length) {
                console.log(
                  "Cannot render markers: no selected route or routes"
                );
                return null;
              }

              const selectedRoute = routes.find(
                (r) => r.route_id === selectedRouteId
              );
              console.log("Selected route found:", !!selectedRoute);

              if (!selectedRoute?.geometry?.coordinates?.length) {
                console.log(
                  "Cannot render markers: no coordinates in selected route"
                );
                console.log("Route geometry:", selectedRoute?.geometry);
                return null;
              }

              const startCoord = selectedRoute.geometry.coordinates[0];
              const endCoord =
                selectedRoute.geometry.coordinates[
                  selectedRoute.geometry.coordinates.length - 1
                ];

              console.log("Start coordinates:", startCoord);
              console.log("End coordinates:", endCoord);

              return (
                <>
                  {/* Start Marker */}
                  <MapboxGL.PointAnnotation
                    id="start-marker"
                    coordinate={startCoord}
                    anchor={{ x: 0.5, y: 1 }}
                  >
                    <View style={[styles.markerContainer, { zIndex: 1000 }]}>
                      <Image
                        source={images.startPin}
                        style={[styles.pinImage, { width: 40, height: 50 }]}
                        onLoad={() => console.log("Start pin image loaded")}
                        onError={(error) =>
                          console.error("Error loading start pin:", error)
                        }
                      />
                    </View>
                  </MapboxGL.PointAnnotation>

                  {/* End Marker */}
                  <MapboxGL.PointAnnotation
                    id="end-marker"
                    coordinate={endCoord}
                    anchor={{ x: 0.5, y: 1 }}
                  >
                    <View style={[styles.markerContainer, { zIndex: 1000 }]}>
                      <Image
                        source={images.endPin}
                        style={[styles.pinImage, { width: 40, height: 50 }]}
                        onLoad={() => console.log("End pin image loaded")}
                        onError={(error) =>
                          console.error("Error loading end pin:", error)
                        }
                      />
                    </View>
                  </MapboxGL.PointAnnotation>
                </>
              );
            })()}

            {/* Replace the existing connection line with the new one that follows roads */}
            {showRoutes &&
              selectedRouteId &&
              currentLocation &&
              isNavigating &&
              connectingRouteCoordinates && (
                <MapboxGL.ShapeSource
                  id="connection-line-source"
                  shape={{
                    type: "Feature",
                    properties: {},
                    geometry: {
                      type: "LineString",
                      coordinates: connectingRouteCoordinates,
                    },
                  }}
                >
                  <MapboxGL.LineLayer
                    id="connection-line"
                    style={{
                      lineColor: "#FF0000",
                      lineWidth: 4,
                      lineDasharray: [3, 3],
                      lineCap: "round",
                      lineJoin: "round",
                      lineOpacity: 0.8,
                    }}
                  />
                </MapboxGL.ShapeSource>
              )}
          </MapboxGL.MapView>
        )}
        {/* Navigation Instructions Panel */}
        {isNavigating && navigationInstructions.length > 0 && (
          <View style={styles.navigationInstructionsPanel}>
            <View style={styles.navigationHeader}>
              <Text style={styles.navigationTitle}>Navigation</Text>
              <Text style={styles.navigationSubtitle}>
                {navigationInstructions[currentStepIndex]?.text ||
                  "Starting navigation..."}
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View
                style={[styles.progressBar, { width: `${currentProgress}%` }]}
              />
            </View>

            {/* Current Instruction */}
            <View style={styles.currentInstructionContainer}>
              <Text style={styles.instructionIcon}>
                {navigationInstructions[currentStepIndex]?.icon || "➡️"}
              </Text>
              <Text style={styles.currentInstructionText}>
                {navigationInstructions[currentStepIndex]?.text ||
                  "Starting navigation..."}
              </Text>
            </View>

            {/* Next Instruction */}
            {nextInstruction && (
              <View style={styles.nextInstructionContainer}>
                <Text style={styles.nextInstructionText}>
                  Next: {nextInstruction}
                </Text>
                {distanceToNextTurn !== null && (
                  <Text style={styles.distanceText}>
                    {Math.round(distanceToNextTurn)}m
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
      </View>

      {/* Dropdown List with Animation */}
      {routes.length > 0 && (
        <Animated.View
          style={[
            styles.dropdownList,
            {
              top: 145,
              height: dropdownHeight.interpolate({
                inputRange: [0, 1],
                outputRange: [0, routes.length * 50],
              }),
            },
          ]}
        >
          <FlatList
            data={routes}
            keyExtractor={(item) => item.route_id.toString()}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[
                  styles.routeButton,
                  selectedRouteId === item.route_id && {
                    backgroundColor: "#e6f9d5",
                  },
                ]}
                onPress={() => handleRouteSelect(item)}
                activeOpacity={0.7}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <Icon
                    name={
                      (item.profile || "").toLowerCase() === "walking" ||
                      (item.profile || "").toLowerCase() === "foot"
                        ? "directions-walk"
                        : (item.profile || "").toLowerCase() === "cycling" ||
                          (item.profile || "").toLowerCase() === "bicycle"
                        ? "directions-bike"
                        : "directions-car"
                    }
                    size={20}
                    color={"#A3C744"}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.routeButtonText}>
                    {item.distance?.toFixed(1)} km
                  </Text>
                </View>
                {selectedRouteId === item.route_id && (
                  <Icon name="check" size={24} color="#4CAF50" />
                )}
              </TouchableOpacity>
            )}
            style={styles.routeList}
          />
        </Animated.View>
      )}

      {/* Delete Button */}
      {selectedRouteId && (
        <TouchableOpacity
          style={[styles.deleteButton, { backgroundColor: "#ff4444" }]}
          onPress={removeCurrentRoute}
          activeOpacity={0.7}
        >
          <Icon name="delete" size={24} color="white" />
          <Text style={styles.deleteButtonText}>Remove Route</Text>
        </TouchableOpacity>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <View
          style={{
            position: "absolute",
            top: 70,
            left: 28,
            right: 28,
            maxHeight: 300,
            backgroundColor: "white",
            borderRadius: 10,
            elevation: 10,
            overflow: "hidden",
            zIndex: 1,
            borderWidth: 1,
            borderColor: "#eee",
          }}
        >
          <FlatList
            data={searchResults}
            keyExtractor={(item) =>
              item.place_id || item.osm_id || item.display_name
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.searchResultItem}
                onPress={() => handlePlaceSelect(item)}
              >
                <Text style={styles.searchResultTitle}>
                  {item.display_name.split(",")[0]}
                </Text>
                <Text style={styles.searchResultSubtitle}>
                  {item.address?.road ? `${item.address.road}, ` : ""}
                  {item.address?.suburb ? `${item.address.suburb}, ` : ""}
                  {item.address?.city ? `${item.address.city}, ` : ""}
                  {item.address?.state || ""}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* Right side controls */}
      <View
        style={[
          styles.rightControls,
          {
            transform: [{ translateY: displayedRoutes.length > 0 ? 80 : 0 }],
          },
        ]}
      >
        {/* Zoom controls */}
        <TouchableOpacity
          onPress={handleZoomIn}
          activeOpacity={0.7}
          style={styles.controlButton}
        >
          <Text style={styles.controlButtonText}>+</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleZoomOut}
          activeOpacity={0.7}
          style={[styles.controlButton, styles.marginTop8]}
        >
          <Text style={styles.controlButtonText}>−</Text>
        </TouchableOpacity>

        {/* Location button */}
        <TouchableOpacity
          onPress={panToCurrentLocation}
          activeOpacity={0.7}
          style={[styles.controlButton, styles.marginTop8]}
        >
          <Image
            source={icons.locationindicator}
            style={styles.controlButtonIcon}
          />
        </TouchableOpacity>

        {/* Only show route-related buttons when a route is selected */}
        {selectedRouteId && (
          <>
            {/* View Route Button */}
            <TouchableOpacity
              onPress={() => {
                const selectedRoute = [...sharedRoutes, ...routes].find(
                  (route) => route.route_id === selectedRouteId
                );
                if (selectedRoute) {
                  zoomToRouteBounds(selectedRoute);
                }
              }}
              activeOpacity={0.7}
              style={[styles.controlButton, styles.marginTop8]}
            >
              <Image source={icons.eye} style={styles.controlButtonIcon} />
            </TouchableOpacity>

            {/* Delete Route Button */}
            <TouchableOpacity
              onPress={removeCurrentRoute}
              activeOpacity={0.7}
              style={[styles.controlButton, styles.marginTop8]}
            >
              <Image source={icons.close} style={styles.controlButtonIcon} />
            </TouchableOpacity>
          </>
        )}

        {/* Panel toggle button */}
        {!isPanelOpen && (
          <TouchableOpacity
            onPress={openPanel}
            activeOpacity={0.7}
            style={[styles.controlButton, styles.marginTop8]}
          >
            <Text style={styles.controlButtonText}>↑</Text>
          </TouchableOpacity>
        )}

        {/* Offline mode toggle button */}
        {!showRoutes && (
          <TouchableOpacity
            onPress={toggleOfflineMode}
            activeOpacity={0.7}
            style={{
              width: 50,
              height: 50,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: useOfflineMap ? "#333333" : "white",
              borderRadius: 8,
              marginTop: 8,
              shadowColor: "#000",
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,
              elevation: 5,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                color: useOfflineMap ? "white" : "#666666",
              }}
            >
              {useOfflineMap ? "📱" : "🌐"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Add the new navigation button at the bottom center */}
      {selectedRouteId && (
        <View
          style={{
            position: "absolute",
            bottom: 100,
            left: 20,
            alignItems: "flex-start",
            zIndex: 1, // Changed from 9999 to 1 to bring it behind other elements
          }}
        >
          <TouchableOpacity
            onPress={toggleNavigationMode}
            activeOpacity={0.7}
            style={{
              width: 215,
              height: 56,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: isNavigationMode ? "#FF4444" : "#4CAF50", // Green for start, Red for stop
              borderRadius: 28,
              shadowColor: "#000",
              shadowOffset: {
                width: 0,
                height: 4,
              },
              shadowOpacity: 0.3,
              shadowRadius: 4.65,
              elevation: 8,
              borderWidth: 2,
              borderColor: "white",
            }}
          >
            <Icon
              name={isNavigationMode ? "navigation" : "directions"}
              size={28}
              color="white"
              style={{ marginRight: 12 }}
            />
            <Text
              style={{
                color: "white",
                fontSize: 18,
                fontWeight: "bold",
              }}
            >
              {isNavigationMode ? "Stop Navigation" : "Start Navigation"}
            </Text>
          </TouchableOpacity>
          {lastSynced && (
            <View
              style={{
                marginTop: 8,
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "rgba(255, 255, 255, 0.9)",
                padding: 8,
                borderRadius: 8,
              }}
            >
              <Icon
                name={useOfflineMap ? "offline-pin" : "cloud-done"}
                size={16}
                color={useOfflineMap ? "#FF4444" : "#4CAF50"}
                style={{ marginRight: 8 }}
              />
              <Text
                style={{
                  fontSize: 12,
                  color: "#666",
                  fontStyle: "italic",
                }}
              >
                Last synced: {lastSynced}
                {useOfflineMap && " (Offline)"}
              </Text>
            </View>
          )}
          {__DEV__ && (
            <TouchableOpacity
              onPress={testOfflineMode}
              style={{
                marginTop: 8,
                backgroundColor: "#666",
                padding: 8,
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  color: "white",
                  fontSize: 12,
                }}
              >
                Test Offline Mode
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Outside click area */}
      {isPanelOpen && (
        <TouchableOpacity
          activeOpacity={1}
          onPress={handleOutsideClick}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: panelHeight,
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            zIndex: 998,
          }}
        />
      )}

      {/* Bottom Panel */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          transform: [
            {
              translateY: panelAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [0, panelHeight],
              }),
            },
          ],
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: panelHeight,
          backgroundColor: "white",
          borderTopWidth: 1,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: "black",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          zIndex: 999,
          elevation: 5,
          shadowColor: "#000",
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
        }}
      >
        {/* Panel Handle */}
        <View className="w-full items-center pt-4 pb-2">
          <View className="w-16 h-1.5 bg-black rounded-full opacity-60" />
        </View>

        {/* Panel Content */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 48,
            flexGrow: 1,
            minHeight: "auto",
          }}
          showsVerticalScrollIndicator={true}
          bounces={true}
          overScrollMode="always"
          nestedScrollEnabled={true}
          scrollEventThrottle={16}
          alwaysBounceVertical={true}
        >
          {selectedMarkerDetails ? (
            <>
              <Text className="text-2xl font-bold mb-2">
                {selectedMarkerDetails.type}
              </Text>
              {selectedMarkerDetails.details ? (
                <>
                  <Text className="text-sm text-gray-500 mb-1">
                    {selectedMarkerDetails.details.road
                      ? `${selectedMarkerDetails.details.road}, `
                      : ""}
                    {selectedMarkerDetails.details.suburb
                      ? `${selectedMarkerDetails.details.suburb}, `
                      : ""}
                    {selectedMarkerDetails.details.city
                      ? `${selectedMarkerDetails.details.city}, `
                      : ""}
                    {selectedMarkerDetails.details.state || ""}
                  </Text>
                  <Text className="text-xs text-gray-400">
                    {selectedMarkerDetails.details.fullAddress}
                  </Text>
                </>
              ) : (
                <Text className="text-base text-gray-600 mb-2">
                  Location details not available
                </Text>
              )}
            </>
          ) : (
            <>
              <Text className="text-2xl font-bold mb-2">
                {specificLocation || currentCity}
              </Text>
              <Text className="text-base text-gray-600 mb-2">
                {specificLocation
                  ? `Located in ${currentCity}`
                  : `Currently viewing ${currentCity}`}
              </Text>

              {/* Display route information if a route is selected */}
              {selectedRouteId && (
                <View className="mt-4 mb-4 bg-white rounded-xl shadow-md border border-gray-100">
                  <View className="px-4 py-3 border-b border-gray-100">
                    <Text className="text-xl font-bold text-gray-800">
                      Route Details
                    </Text>
                  </View>
                  {[...sharedRoutes, ...routes]
                    .filter((route) => route.route_id === selectedRouteId)
                    .map((route, index) => (
                      <View key={index} className="p-4">
                        {/* Distance and Time Row */}
                        <View className="flex-row justify-between mb-4">
                          <View className="items-center flex-1 pr-2">
                            <Text className="text-sm text-gray-500 mb-1">
                              Distance
                            </Text>
                            <Text className="text-lg font-semibold text-gray-800">
                              {route.distance?.toFixed(1)} km
                            </Text>
                          </View>
                          <View className="items-center flex-1 pl-2 border-l border-gray-200">
                            <Text className="text-sm text-gray-500 mb-1">
                              Est. Time
                            </Text>
                            <Text className="text-lg font-semibold text-gray-800">
                              {formatDuration(route.duration)}
                            </Text>
                          </View>
                        </View>

                        {/* Location Details */}
                        <View>
                          {/* Starting Point */}
                          <View className="mb-3">
                            <Text className="text-sm text-gray-500 mb-1">
                              Starting Point
                            </Text>
                            <View className="flex-row items-center">
                              <View className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                              <Text className="text-base font-medium text-gray-800 flex-1 flex-wrap">
                                {route.startLocation || "Starting Location"}
                              </Text>
                            </View>
                          </View>

                          {/* Destination */}
                          <View>
                            <Text className="text-sm text-gray-500 mb-1">
                              Destination
                            </Text>
                            <View className="flex-row items-center">
                              <View className="w-2 h-2 rounded-full bg-red-500 mr-2" />
                              <Text className="text-base font-medium text-gray-800 flex-1 flex-wrap">
                                {route.endLocation || "Destination"}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {/* Route Profile */}
                        <View className="mt-4">
                          <Text className="text-sm text-gray-500 mb-1">
                            Mode
                          </Text>
                          <Text className="text-base font-medium text-gray-800">
                            {route.profile || "Standard"}
                          </Text>
                        </View>

                        {/* Navigation Instructions */}
                        <View className="mt-6">
                          <Text className="text-sm font-semibold text-gray-700 mb-2">
                            Turn-by-Turn Navigation
                          </Text>
                          <View className="bg-white rounded-lg border border-gray-200">
                            {navigationInstructions.length > 0 ? (
                              navigationInstructions.map((instruction, idx) => (
                                <View
                                  key={idx}
                                  className="flex-row items-start p-3 border-b border-gray-100"
                                >
                                  <View className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center mr-3">
                                    <Text
                                      className="text-blue-600 font-bold text-2xl"
                                      style={{ fontSize: 24 }}
                                    >
                                      {instruction.type === "arrival"
                                        ? "★"
                                        : instruction.icon}
                                    </Text>
                                  </View>
                                  <View className="flex-1">
                                    <Text className="text-base font-medium text-gray-800">
                                      {instruction.text.replace(
                                        instruction.icon,
                                        ""
                                      )}
                                    </Text>
                                  </View>
                                </View>
                              ))
                            ) : (
                              <View className="p-4">
                                <Text className="text-gray-500 text-center">
                                  No navigation instructions available
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              )}

              {nearbySensors.length > 0 && (
                <View
                  style={{
                    marginBottom: 12,
                    padding: 8,
                    backgroundColor: "#fff3cd",
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      color: "#856404",
                      fontWeight: "bold",
                      marginBottom: 4,
                    }}
                  >
                    Warning: Route passes near flood sensors
                  </Text>
                  <Text style={{ color: "#856404" }}>
                    Please be cautious. The following sensors are nearby:
                  </Text>
                  {nearbySensors.map((sensor, index) => (
                    <Text
                      key={index}
                      style={{ color: "#856404", marginTop: 2 }}
                    >
                      • {sensor.name} (
                      {sensor.type === "street" ? "Street" : "Waterway"} sensor)
                    </Text>
                  ))}
                </View>
              )}
              {gpsLocationDetails && !specificLocation && (
                <>
                  <Text className="text-sm text-gray-500 mb-1">
                    {gpsLocationDetails.road
                      ? `${gpsLocationDetails.road}, `
                      : ""}
                    {gpsLocationDetails.suburb
                      ? `${gpsLocationDetails.suburb}, `
                      : ""}
                    {gpsLocationDetails.city
                      ? `${gpsLocationDetails.city}, `
                      : ""}
                    {gpsLocationDetails.state || ""}
                  </Text>
                  {gpsLocationDetails.type && (
                    <Text className="text-xs text-gray-400 capitalize">
                      Type: {gpsLocationDetails.type.replace("_", " ")}
                    </Text>
                  )}
                </>
              )}
              {searchedMarker && (
                <>
                  <Text className="text-sm text-gray-500 mb-1">
                    {searchedMarker.description}
                  </Text>
                  {searchedMarker.type && (
                    <Text className="text-xs text-gray-400 capitalize">
                      Type: {searchedMarker.type}
                    </Text>
                  )}
                </>
              )}
            </>
          )}
        </ScrollView>
      </Animated.View>
      {showDownloads && <DownloadsPanel />}
      {isOffline && (
        <View style={styles.offlineIndicator}>
          <Text style={styles.offlineText}>Offline Mode</Text>
        </View>
      )}

      {/* Display selected route */}
      {showRoutes && selectedRouteId && (
        <MapboxGL.ShapeSource
          id="route-source"
          shape={{
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates:
                routes.find((r) => r.route_id === selectedRouteId)?.geometry
                  ?.coordinates || [],
            },
          }}
        >
          <MapboxGL.LineLayer
            id="route-line"
            style={{
              lineColor: "#4CAF50",
              lineWidth: 6,
              lineCap: "round",
              lineJoin: "round",
              lineOpacity: 1,
            }}
          />
        </MapboxGL.ShapeSource>
      )}

      {/* Replace the current marker implementation with renderRouteMarkers */}
      {(() => {
        if (!selectedRouteId || !routes.length) return null;

        const selectedRoute = routes.find(
          (r) => r.route_id === selectedRouteId
        );
        if (!selectedRoute?.geometry?.coordinates?.length) return null;

        const routeCoords = selectedRoute.geometry.coordinates;

        return (
          <MapboxGL.ShapeSource
            id="selected-route-source"
            shape={{
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: routeCoords,
              },
            }}
          >
            <MapboxGL.LineLayer
              id="selected-route-line"
              style={{
                lineColor: "#4CAF50",
                lineWidth: 6,
                lineCap: "round",
                lineJoin: "round",
                lineOpacity: 1,
              }}
            />
          </MapboxGL.ShapeSource>
        );
      })()}

      {/* Navigation Controls */}
      {selectedRouteId && (
        <View style={styles.navigationControls}>
          {/* Add any additional navigation controls you want to display */}
        </View>
      )}

      {/* Add this inside your MapView component, before the route rendering */}
      {showRoutes &&
        selectedRouteId &&
        currentLocation &&
        isNavigating &&
        connectingRouteCoordinates && (
          <MapboxGL.ShapeSource
            id="connection-line-source"
            shape={{
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: connectingRouteCoordinates,
              },
            }}
          >
            <MapboxGL.LineLayer
              id="connection-line"
              style={{
                lineColor: "#FF0000",
                lineWidth: 4,
                lineDasharray: [3, 3],
                lineCap: "round",
                lineJoin: "round",
                lineOpacity: 0.8,
              }}
            />
          </MapboxGL.ShapeSource>
        )}
    </SafeAreaView>
  );
};

export default ExploreMaps;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  mapContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  searchBar: {
    position: "absolute",
    top: 30,
    left: 20,
    right: 20,
    backgroundColor: "white",
    borderRadius: 10,
    padding: 10,
    elevation: 5,
    zIndex: 1,
    marginTop: 20,
  },
  markerContainer: {
    width: 40,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 99,
  },
  sensorCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  compassTriangle: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 30,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#4A90E2",
    position: "absolute",
    top: 0,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gpsIconContainer: {
    position: "absolute",
    top: -8,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  gpsIconOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#4A90E2",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gpsIconInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  shadow: {
    width: 0,
    height: 0,
    borderLeftWidth: 20,
    borderRightWidth: 20,
    borderBottomWidth: 40,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "rgba(0, 0, 0, 0.2)",
    position: "absolute",
    top: 5,
    zIndex: -1,
  },
  compassContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  compassArrow: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 16,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "red",
    transform: [{ rotate: "180deg" }],
    marginTop: -5,
  },

  routeButton: {
    padding: 12,
    height: 50,
    backgroundColor: "#ffffff",
    justifyContent: "space-between",
    alignItems: "center",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  routeButtonText: {
    fontSize: 14,
    color: "black",
    fontWeight: "500",
  },
  routeButtonSubtext: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  deleteButton: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 10,
    elevation: 5,
    zIndex: 1,
  },
  deleteButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },
  currentLocationButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    borderRadius: 10,
    elevation: 5,
  },
  iconContainer: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "black",
  },
  downloadsButton: {
    backgroundColor: "#e4e4e4",
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  downloadsButtonText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "bold",
  },
  downloadsPanel: {
    position: "absolute",
    top: 100,
    right: 20,
    width: 300,
    height: 400,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  downloadsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  savedRouteItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  savedRouteTitle: {
    fontSize: 14,
    fontWeight: "500",
  },
  savedRouteDate: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  offlineIndicator: {
    position: "absolute",
    top: 20,
    left: 20,
    backgroundColor: "#ff4444",
    padding: 8,
    borderRadius: 4,
  },
  offlineText: {
    color: "white",
    fontWeight: "bold",
  },
  pinContainer: {
    width: 30,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pinHead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#4CAF50",
    borderWidth: 3,
    borderColor: "white",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  pinInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "white",
  },
  pinStem: {
    width: 6,
    height: 20,
    backgroundColor: "#4CAF50",
    marginTop: -2,
    borderRadius: 3,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1,
  },
  markerText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  startMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "white",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  endMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "white",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  markerShadow: {
    position: "absolute",
    bottom: 0,
    width: 32,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    transform: [{ scaleX: 1.5 }],
    zIndex: 0,
  },
  pinImage: {
    width: 40,
    height: 50,
    resizeMode: "contain",
  },
  tabBarContainer: {
    position: "absolute",
    top: 45,
    left: 28,
    right: 28,
    zIndex: 2,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tabContainer: {
    flex: 1,
    position: "relative",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
  },
  activeTabButton: {
    backgroundColor: "#A3C744",
  },
  tabButtonText: {
    fontSize: 12,
    color: "#666666",
    marginTop: 4,
  },
  activeTabButtonText: {
    color: "#FFFFFF",
  },
  tabNumber: {
    fontSize: 10,
    color: "#FFFFFF",
    backgroundColor: "#A3C744",
    paddingHorizontal: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  offlineButton: {
    position: "absolute",
    bottom: 100,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    elevation: 5,
    zIndex: 1000,
  },
  offlineButtonText: {
    color: "white",
    marginLeft: 8,
    fontWeight: "500",
  },
  destinationPinContainer: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  destinationPin: {
    width: 30,
    height: 45,
    backgroundColor: "#4CAF50",
    borderRadius: 20,
    transform: [{ translateY: -22.5 }, { rotateZ: "45deg" }, { scale: 1 }],
    borderWidth: 3,
    borderColor: "#263238",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pinHole: {
    width: 8,
    height: 8,
    backgroundColor: "white",
    borderRadius: 4,
    transform: [{ rotateZ: "-45deg" }],
  },
  modeDropdown: {
    position: "absolute",
    top: "100%",
    backgroundColor: "white",
    borderRadius: 8,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    minWidth: 200,
    maxWidth: 300,
    alignSelf: "center",
  },
  routeList: {
    maxHeight: 200,
  },
  dropdownList: {
    position: "absolute",
    left: 28,
    right: 28,
    backgroundColor: "white",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: "hidden",
    zIndex: 1000,
  },
  dropdownsContainer: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    zIndex: 1000,
    marginTop: 4,
  },
  dropdownContainer: {
    position: "absolute",
    left: 28,
    right: 28,
    zIndex: 1000,
  },
  dropdownContent: {
    backgroundColor: "white",
    borderRadius: 8,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  modeSelectionContainer: {
    position: "absolute",
    top: 45,
    left: 28,
    right: 28,
    zIndex: 1000,
  },
  modeBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: "hidden",
  },
  modeButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  selectedModeButton: {
    backgroundColor: "#A3C744",
  },
  modeButtonText: {
    fontSize: 12,
    color: "#666666",
    marginTop: 4,
  },
  selectedModeButtonText: {
    color: "#FFFFFF",
  },
  routesDropdown: {
    marginTop: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: "hidden",
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  dropdownTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333333",
  },
  closeButton: {
    padding: 4,
  },
  routesList: {
    maxHeight: 200,
  },
  routeItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  selectedRouteItem: {
    backgroundColor: "#F5F5F5",
  },
  routeInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  routeIcon: {
    marginRight: 12,
  },
  routeDetails: {
    flex: 1,
  },
  routeDistance: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333333",
  },
  routeDuration: {
    fontSize: 12,
    color: "#666666",
    marginTop: 2,
  },
  navigationControls: {
    // Add any additional navigation controls you want to display
  },
  rightControls: {
    position: "absolute",
    right: 24,
    top: "35%",
    zIndex: 20,
  },
  controlButton: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  controlButtonDark: {
    backgroundColor: "#333333",
  },
  controlButtonText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#666666",
  },
  controlButtonTextLight: {
    color: "white",
  },
  controlButtonIcon: {
    width: 24,
    height: 24,
    tintColor: "#666666",
  },
  marginTop8: {
    marginTop: 8,
  },
  navigationInstructionsPanel: {
    position: "absolute",
    bottom: 555, // Position it above the tab bar but below the mode tabs
    left: 16,
    right: 16,
    backgroundColor: "white",
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000, // Ensure it appears above other elements
  },
  navigationHeader: {
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navigationTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  navigationSubtitle: {
    fontSize: 14,
    color: "#666",
    flex: 1,
    marginLeft: 8,
  },
  progressContainer: {
    height: 4,
    backgroundColor: "#E0E0E0",
    borderRadius: 2,
    marginBottom: 12,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#4CAF50",
    borderRadius: 2,
  },
  currentInstructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  instructionIcon: {
    fontSize: 24,
    marginRight: 12,
    width: 30,
    textAlign: "center",
  },
  currentInstructionText: {
    fontSize: 16,
    color: "#333",
    flex: 1,
    fontWeight: "500",
  },
  nextInstructionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 12,
  },
  nextInstructionText: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  distanceText: {
    fontSize: 14,
    color: "#4CAF50",
    fontWeight: "bold",
    marginLeft: 8,
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
});
