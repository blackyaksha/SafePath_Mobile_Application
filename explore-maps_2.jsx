import { View, Text, Image, StatusBar, ImageBackground, TouchableOpacity, TextInput, Switch, SafeAreaView, Animated, ActivityIndicator, PanResponder, StyleSheet, FlatList, ScrollView, Alert, Platform } from 'react-native'
import React, { useState, useRef, useEffect, useMemo } from 'react'
import { images, icons } from '../../constants'
import { Dimensions } from 'react-native'
import MapboxGL from '@rnmapbox/maps'
import * as Location from 'expo-location';
import { createClient } from '@supabase/supabase-js';
import { useLocalSearchParams } from 'expo-router';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useActivityLog } from '../../context/ActivityContext';

// Initialize Supabase client
const supabaseUrl = 'https://yucnqqtyzpsqwixilbeu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1Y25xcXR5enBzcXdpeGlsYmV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk1OTg5MTgsImV4cCI6MjA1NTE3NDkxOH0.uRs-5fJrDnlXBnameJfkKFNtjT11mvkloN7IgyCFCO0';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const { width, height } = Dimensions.get('window');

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
  const [searchText, setSearchText] = useState('');
  const [showEvacuationPoints, setShowEvacuationPoints] = useState(false);
  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false); // Panel is closed by default
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [sharedRoutes, setSharedRoutes] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const mapRef = useRef(null);
  const cameraRef = useRef(null);
  const userLocationRef = useRef(null);
  const locationSubscription = useRef(null);
  const headingSubscription = useRef(null);
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [isOffline, setIsOffline] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [useOfflineMap, setUseOfflineMap] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [heading, setHeading] = useState(0); // State to hold the heading
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [dropdownHeight] = useState(new Animated.Value(0));
  const [isCompassEnabled, setIsCompassEnabled] = useState(false); // Add state for compass
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [isMapInitialized, setIsMapInitialized] = useState(false);
  const [mapKey, setMapKey] = useState(0); // Add key for forcing map re-render
  const [hiddenRoutes, setHiddenRoutes] = useState(new Set());
  const [gpsLocationDetails, setGpsLocationDetails] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [specificLocation, setSpecificLocation] = useState('');
  const [searchedMarker, setSearchedMarker] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedMarkerDetails, setSelectedMarkerDetails] = useState(null);
  const [isGpsMode, setIsGpsMode] = useState(false);
  const [showRoutes, setShowRoutes] = useState(false);
  const [nearbySensors, setNearbySensors] = useState([]);
  const searchTimeoutRef = useRef(null);
  const [selectedMode, setSelectedMode] = useState('driving');
  const [activeTab, setActiveTab] = useState('best'); // 'best', 'driving', 'walking', 'cycling'
  const [routeModes, setRouteModes] = useState([]);
  const [tabOrder, setTabOrder] = useState(['driving', 'walking', 'cycling']);
  const [navigationInstructions, setNavigationInstructions] = useState([]);
  // Add offline map states
  const [offlineRegion, setOfflineRegion] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const { logRouteViewed, logRouteDeleted, logLocationSearched, logMapViewed } = useActivityLog();
  const [isNavigating, setIsNavigating] = useState(false); // Add state for navigation
  const [is3DView, setIs3DView] = useState(false);
  const lastPressRef = useRef(0);
  const [nextInstruction, setNextInstruction] = useState(null);
  const [distanceToNextTurn, setDistanceToNextTurn] = useState(null);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [showBestRoutesDropdown, setShowBestRoutesDropdown] = useState(false);
  const [selectedBestRoute, setSelectedBestRoute] = useState(null);
  // Add navigation-related state variables
  const [currentRoute, setCurrentRoute] = useState(null);
  const [currentRouteId, setCurrentRouteId] = useState(null);
  const [currentRouteName, setCurrentRouteName] = useState('');
  const [currentRouteDistance, setCurrentRouteDistance] = useState(0);
  const [currentRouteDuration, setCurrentRouteDuration] = useState(0);
  const [currentRouteMode, setCurrentRouteMode] = useState('');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [nextStepIndex, setNextStepIndex] = useState(0);
  const [remainingDistance, setRemainingDistance] = useState(0);
  const [remainingDuration, setRemainingDuration] = useState(0);
  const [currentInstruction, setCurrentInstruction] = useState('');
  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);
  // Add zoom level state
  const [zoomLevel, setZoomLevel] = useState(12);
  // Add state for mode dropdowns
  const [showModeDropdowns, setShowModeDropdowns] = useState({
    walking: false,
    driving: false,
    cycling: false,
    motorcycle: false
  });
  const [isMapMounted, setIsMapMounted] = useState(false);
  // Add locationSubscription ref
  const locationSubscriptionRef = useRef(null);
  // Add state for best routes display
  const [showBestRoutes, setShowBestRoutes] = useState(false);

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
        console.log('=== EXPLORE MAPS HANDLING ===');
        console.log('Params timestamp:', params.timestamp);
        
        // Parse route data safely with type conversion
        let initialRoute;
        try {
          const routeString = typeof params.selectedRoute === 'string' 
            ? params.selectedRoute 
            : JSON.stringify(params.selectedRoute);
            
          initialRoute = JSON.parse(routeString);
          
          // Ensure all numeric fields are properly converted
          if (initialRoute) {
            if (initialRoute.distance && typeof initialRoute.distance === 'string') {
              initialRoute.distance = parseFloat(initialRoute.distance);
            }
            if (initialRoute.duration && typeof initialRoute.duration === 'string') {
              initialRoute.duration = parseFloat(initialRoute.duration);
            }
            
            if (initialRoute.geometry && initialRoute.geometry.coordinates) {
              initialRoute.geometry.coordinates = initialRoute.geometry.coordinates.map(coord => {
                if (Array.isArray(coord) && coord.length === 2) {
                  return [parseFloat(coord[0]), parseFloat(coord[1])];
                }
                return coord;
              });
            }
          }
        } catch (parseError) {
          console.error('Error parsing route data:', parseError);
          console.error('Raw route data:', params.selectedRoute);
          return;
        }
        
        console.log('Initial route from notification:', {
          route_id: initialRoute.route_id,
          optimization_id: initialRoute.optimization_id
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
        console.error('Error handling route:', error);
        if (params?.selectedRoute) {
          console.error('Route data type:', typeof params.selectedRoute);
          if (typeof params.selectedRoute === 'string') {
            console.error('Route data first 100 chars:', params.selectedRoute.substring(0, 100));
          }
        }
      }
    }
  }, [params?.selectedRoute, params?.action, params?.timestamp]);

  // Add console log when routes are displayed
  useEffect(() => {
    if (selectedRouteId) {
      const currentRoute = [...sharedRoutes, ...routes].find(r => r.route_id === selectedRouteId);
      if (currentRoute) {
        console.log('Currently displaying - Route ID:', currentRoute.route_id);
        console.log('Currently displaying - Optimization ID:', currentRoute.optimization_id);
        console.log('Route coordinates count:', currentRoute.geometry.coordinates.length);
      }
    }
  }, [selectedRouteId, sharedRoutes, routes]);

  // Function to fetch routes for a specific optimization ID
  const fetchOptimizationRoutes = async (optimizationId) => {
    try {
      if (!optimizationId) {
        console.error('No optimization_id provided');
        return;
      }

      console.log('Fetching routes for optimization ID:', optimizationId);
      const { data: routesData, error } = await supabase
        .from('Routes')
        .select('*, Route_Optimizations!inner(*)')
        .eq('route_optimization_id', optimizationId);

      if (error) throw error;

      if (routesData && routesData.length > 0) {
        // Process all routes without limiting to 3
        console.log('Processing routes:', routesData.map(r => ({
          route_id: r.id,
          optimization_id: r.route_optimization_id,
          eta: r.eta,
          waypoints: r.waypoints ? (typeof r.waypoints === 'string' ? 'string' : 'array') : 'null'
        })));

        const processedRoutes = routesData.map(r => {
          let waypoints = [];
          try {
            if (typeof r.waypoints === 'string') {
              const cleanWaypoints = r.waypoints.replace(/^"|"$/g, '');
              waypoints = JSON.parse(cleanWaypoints);
            } else if (Array.isArray(r.waypoints)) {
              waypoints = r.waypoints;
            }
            
            if (!Array.isArray(waypoints)) {
              console.error('Invalid waypoints format:', waypoints);
              waypoints = [];
            } else {
              waypoints = waypoints.filter(coord => {
                return Array.isArray(coord) && 
                       coord.length === 2 && 
                       typeof coord[0] === 'number' && 
                       typeof coord[1] === 'number';
              });
            }
          } catch (parseError) {
            console.error('Error parsing waypoints for route ID:', r.id, parseError);
            console.error('Waypoints content:', r.waypoints);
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
            endLocation: r.Route_Optimizations?.destination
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
          console.log('Selected route details:', {
            route_id: processedRoutes[0].route_id,
            optimization_id: processedRoutes[0].optimization_id,
            eta: processedRoutes[0].duration,
            waypoints_count: processedRoutes[0].geometry.coordinates.length
          });

          // Zoom to the selected route
          setTimeout(() => {
            zoomToRouteBounds(processedRoutes[0], true);
          }, 300);
        }
      }
    } catch (error) {
      console.error('Error fetching optimization routes:', error);
    }
  };

  // Auto-pan to selected route
  useEffect(() => {
    if (selectedRouteId) {
      const selectedRoute = [...sharedRoutes, ...routes].find(route => route.route_id === selectedRouteId);
      if (selectedRoute) {
        zoomToRouteBounds(selectedRoute);
      }
    }
  }, [selectedRouteId]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentCity, setCurrentCity] = useState('Quezon City');
  const [hasFetchedRoutes, setHasFetchedRoutes] = useState(false);

  // Function to check if a route is hidden
  const isRouteHidden = (routeId) => {
    return hiddenRoutes.has(routeId);
  };

  // Update removeCurrentRoute function
  const removeCurrentRoute = async () => {
    if (!selectedRouteId) return;
    const currentRoute = routes.find(route => route.route_id === selectedRouteId);
    if (currentRoute) {
      logRouteDeleted(currentRoute.name || 'Unnamed Route');
      
      try {
        // Store the optimization ID before removing
        const optimizationId = currentRoute.optimization_id;
        if (optimizationId) {
          await AsyncStorage.setItem('lastRemovedOptimizationId', optimizationId.toString());
        }

        // Add to hidden routes
        setHiddenRoutes(prev => new Set([...prev, selectedRouteId]));
        
        // Clear route-related states but maintain map view
        setSelectedRouteId(null);
        setShowRoutes(false);
        setDropdownVisible(false);
        dropdownHeight.setValue(0);
        setRoutes([]);
        setSharedRoutes([]);
        setTabOrder([]); // Clear all tabs
        setActiveTab(null); // Clear active tab

        // Pan to current location after removing route
        if (currentLocation && cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [currentLocation.longitude, currentLocation.latitude],
            zoomLevel: 16,
            animationDuration: 1000
          });
        }

        // Show success message
        Alert.alert(
          'Route Removed',
          'The route has been removed from the map.',
          [{ text: 'OK' }]
        );
      } catch (error) {
        console.error('Error removing route:', error);
        Alert.alert(
          'Error',
          'Failed to remove the route. Please try again.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  // Add formatDuration helper function
  const formatDuration = (minutes) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  // Add formatAddress helper function
  const formatAddress = (place) => {
    if (!place?.address) return '';
    const { road, suburb, city, state } = place.address;
    return [road, suburb, city, state].filter(Boolean).join(', ');
  };

  // Add DownloadsPanel component
  const DownloadsPanel = () => (
    <View style={styles.downloadsPanel}>
      <Text style={styles.downloadsTitle}>Offline Maps</Text>
      <ScrollView>
        {savedRoutes.map((route, index) => (
          <View key={index} style={styles.savedRouteItem}>
            <Text style={styles.savedRouteTitle}>{route.name || `Route ${index + 1}`}</Text>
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
    
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Function to check if route passes near sensors
  const checkRouteSensors = (route) => {
    const nearSensors = [];
    const threshold = 0.2; // 200 meters threshold

    route.geometry.coordinates.forEach(coord => {
      streetfloodSensorLocations.forEach(sensor => {
        const distance = calculateDistance(coord, sensor);
        if (distance < threshold) {
          nearSensors.push({ ...sensor, type: 'street' });
        }
      });

      waterwayfloodSensorLocations.forEach(sensor => {
        const distance = calculateDistance(coord, sensor);
        if (distance < threshold) {
          nearSensors.push({ ...sensor, type: 'waterway' });
        }
      });
    });

    return [...new Map(nearSensors.map(sensor => [sensor.name, sensor])).values()];
  };
  
  // Update panel height calculation
  const panelHeight = height * 0.8; // Fixed height for the panel

  // Animation values for panel
  const panelAnimation = useRef(new Animated.Value(0)).current;
  const snapPoints = {
    top: 0,
    bottom: panelHeight
  };

  // Create pan responder for swipe gestures
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      const { dy } = gestureState;
      return Math.abs(dy) > 10;
    },
    onPanResponderMove: (_, gestureState) => {
      const { dy } = gestureState;
      const newValue = isPanelOpen ? Math.max(0, Math.min(1, dy / panelHeight)) : Math.max(0, Math.min(1, (dy + panelHeight) / panelHeight));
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
  }), [isPanelOpen]);

  // Panel animation controls
  const openPanel = () => {
    setIsPanelOpen(true);
    Animated.spring(panelAnimation, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 15,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 0.01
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
      restSpeedThreshold: 0.01
    }).start();
  };

  // Handle outside click
  const handleOutsideClick = () => {
    if (isPanelOpen) {
      closePanel();
    }
  };

  const [currentRegion, setCurrentRegion] = useState({
    latitude: 14.6508,  // Quezon City coordinates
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
              'Accept': 'application/json',
              'User-Agent': 'Mozilla/5.0'
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            // Prioritize city, then municipality, then town, then village
            const city = data.address.city ||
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
                type: data.type
              });
            }
          }
        }
      } catch (error) {
        console.error('Error getting location details:', error);
      }
    }, 1000); // 1 second debounce
  };

  // Function to zoom to Quezon Memorial Circle
  const zoomToQuezonMemorialCircle = () => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [121.0489, 14.6508],
        zoomLevel: 15,
        animationDuration: 3000
      });
    }
    // Reset any relevant state
    setSelectedMarkerDetails(null);
    setSearchedMarker(null);
    setSpecificLocation('');
  };

  // Function to calculate route bounds and zoom to it
  const zoomToRouteBounds = (route, isInitialLoad = false) => {
    if (!route || !route.geometry || !route.geometry.coordinates || !Array.isArray(route.geometry.coordinates)) {
      console.warn('Invalid route or coordinates structure');
      return;
    }

    const coordinates = route.geometry.coordinates;
    if (coordinates.length === 0) {
      console.warn('Empty coordinates array for route');
      return;
    }

    let minLat = coordinates[0][1];
    let maxLat = coordinates[0][1];
    let minLng = coordinates[0][0];
    let maxLng = coordinates[0][0];

    coordinates.forEach(coord => {
      minLat = Math.min(minLat, coord[1]);
      maxLat = Math.max(maxLat, coord[1]);
      minLng = Math.min(minLng, coord[0]);
      maxLng = Math.max(maxLng, coord[0]);
    });

    const latPadding = (maxLat - minLat) * (isInitialLoad ? 0.3 : 0.1);
    const lngPadding = (maxLng - minLng) * (isInitialLoad ? 0.3 : 0.1);

    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
        zoomLevel: 12,
        animationDuration: isInitialLoad ? 1000 : 500
      });
    }
  };

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      
      // Get the current optimization ID from the selected route
      const currentRoute = selectedRouteId ? routes.find(r => r.route_id === selectedRouteId) : null;
      const currentOptimizationId = currentRoute?.optimization_id;

      console.log('Current route:', currentRoute);
      console.log('Current optimization ID:', currentOptimizationId);

      if (!currentOptimizationId) {
        // If no optimization ID is available, try to get it from the params
        if (params?.selectedRoute) {
          try {
            const initialRoute = JSON.parse(params.selectedRoute);
            if (initialRoute.optimization_id) {
              console.log('Using optimization ID from params:', initialRoute.optimization_id);
              const { data: routesData, error: routesError } = await supabase
                .from('Routes')
                .select(`
                  *,
                  Route_Optimizations (
                    id,
                    start_location,
                    destination
                  )
                `)
                .eq('route_optimization_id', initialRoute.optimization_id);

              if (routesError) throw routesError;

              // Process all routes without limiting to 3
              const processedRoutes = routesData.map(r => ({
                route_id: r.id,
                optimization_id: r.route_optimization_id,
                geometry: { coordinates: r.waypoints || [] },
                profile: r.profile,
                distance: r.distance,
                duration: parseFloat(r.eta || 0),
                startLocation: r.Route_Optimizations?.start_location,
                endLocation: r.Route_Optimizations?.destination
              }));

              setRoutes(processedRoutes);
              setSelectedRouteId(initialRoute.route_id);
              return;
            }
          } catch (error) {
            console.error('Error parsing route from params:', error);
          }
        }
        
        setRoutes([]);
        setSelectedRouteId(null);
        return;
      }

      // Fetch routes for the current optimization ID
      const { data: routesData, error: routesError } = await supabase
        .from('Routes')
        .select(`
          *,
          Route_Optimizations (
            id,
            start_location,
            destination
          )
        `)
        .eq('route_optimization_id', currentOptimizationId);

      if (routesError) throw routesError;

      console.log('Fetched routes for optimization ID:', currentOptimizationId, routesData);

      // Process all routes without limiting to 3
      const processedRoutes = routesData.map(r => ({
        route_id: r.id,
        optimization_id: r.route_optimization_id,
        geometry: { coordinates: r.waypoints || [] },
        profile: r.profile,
        distance: r.distance,
        duration: parseFloat(r.eta || 0),
        startLocation: r.Route_Optimizations?.start_location,
        endLocation: r.Route_Optimizations?.destination
      }));

      console.log('Processed routes:', processedRoutes.map(r => ({
        route_id: r.route_id,
        optimization_id: r.optimization_id,
        eta: r.duration
      })));

      const visibleRoutes = processedRoutes.filter(route => !isRouteHidden(route.route_id));
      setRoutes(visibleRoutes);
      setError(null);
    } catch (error) {
      console.error('Error fetching routes:', error);
      setRoutes([]);
      setSelectedRouteId(null);
      if (!error.message.includes('Network request failed')) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Set up real-time subscription for routes
  useEffect(() => {
    // Subscribe to both Routes and Route_Optimizations tables
    const routesChannel = supabase
      .channel('routes-changes')
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'Routes'
        },
        (payload) => {
          console.log('Routes update received:', payload);
          fetchRoutes();
        }
      );

    const optimizationsChannel = supabase
      .channel('optimizations-changes')
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'Route_Optimizations'
        },
        (payload) => {
          console.log('Route_Optimizations update received:', payload);
          fetchRoutes();
        }
      );

    // Subscribe to both channels
    Promise.all([
      routesChannel.subscribe(),
      optimizationsChannel.subscribe()
    ]);

    return () => {
      routesChannel.unsubscribe();
      optimizationsChannel.unsubscribe();
    };
  }, []);

  // Function to get the user's current location
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Permission to access location was denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });
      setCurrentLocation(location.coords);
      
      // Get city and location details from coordinates
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data?.address) {
          const city = data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.suburb ||
            data.address.state_district ||
            data.address.state;
          
          setCurrentCity(city || 'Unknown Location');
          setGpsLocationDetails({
            road: data.address.road,
            suburb: data.address.suburb,
            city: data.address.city,
            state: data.address.state,
            fullAddress: data.display_name,
            type: data.type
          });
        }
      }
    } catch (error) {
      console.error('Error getting location:', error);
      setCurrentCity('Quezon City'); // Default to Quezon City on error
    }
  };

  const toggleGpsMode = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Permission to access location was denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });
      setCurrentLocation(location.coords);

      // Always pan to user's location when GPS button is clicked
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }, 500);
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'Mozilla/5.0'
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city = data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;
            
            setCurrentCity(city || 'Unknown Location');
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type
            });
            setSpecificLocation('');
          }
        }
      } catch (error) {
        console.error('Error getting location details:', error);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  // Function to view selected route
  const viewSelectedRoute = () => {
    if (selectedRouteId && routes.length > 0) {
      const selectedRoute = routes.find(route => route.route_id === selectedRouteId);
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
          'savedRoute',
          'savedRoutes',
          'selectedRouteId',
          'showRoutes',
          'sharedRoutes',
          'lastRemovedOptimizationId'
        ]);

        // Reset all states
        setRoutes([]);
        setSelectedRouteId(null);
        setShowRoutes(false);
        setSharedRoutes([]);
        setHasUserInteracted(false);
        setDropdownVisible(false);
        dropdownHeight.setValue(0);

        // Request location permission
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Location permission is required to show your current location.');
          return;
        }

        // Get current location
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High
        });

        const { latitude, longitude } = location.coords;

        // Update current location state
        setCurrentLocation({
          latitude,
          longitude,
          timestamp: location.timestamp
        });

        // Set initial camera position
        if (cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [longitude, latitude],
            zoomLevel: 15,
            animationDuration: 0
          });
        }

        // Start location updates
        startLocationUpdates();

      } catch (error) {
        console.error('Error initializing map:', error);
        Alert.alert('Error', 'Failed to initialize map. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    initializeMap();
  }, []);

  // Handle map ready event
  const onMapReady = () => {
    console.log('Map ready event triggered');
    setIsMapReady(true);
    setIsMapInitialized(true);
    setIsMapMounted(true);
    
    // Initialize camera position with current location or default
    if (cameraRef.current) {
      const initialCoordinates = currentLocation ? 
        [currentLocation.longitude, currentLocation.latitude] : 
        [121.0489, 14.6508]; // Fallback to Quezon City
      
      cameraRef.current.setCamera({
        centerCoordinate: initialCoordinates,
        zoomLevel: 15,
        animationDuration: 1000,
        animationMode: 'flyTo'
      });
    }
  };

  // Monitor state changes
  useEffect(() => {
    console.log('=== MARKER VISIBILITY DEBUG ===');
    console.log('isMapReady:', isMapReady);
    console.log('isMapInitialized:', isMapInitialized);
    console.log('selectedRouteId:', selectedRouteId);
    console.log('showRoutes:', showRoutes);
    console.log('routes length:', routes.length);
    
    if (selectedRouteId) {
      const selectedRoute = routes.find(r => r.route_id === selectedRouteId);
      console.log('Selected route:', selectedRoute);
      if (selectedRoute) {
        console.log('Route coordinates:', selectedRoute.geometry?.coordinates);
        console.log('Route coordinates length:', selectedRoute.geometry?.coordinates?.length);
      }
    }

    // Check if we have all the conditions to show markers
    if (isMapReady && isMapInitialized && selectedRouteId && routes.length > 0) {
      const selectedRoute = routes.find(r => r.route_id === selectedRouteId);
      if (selectedRoute?.geometry?.coordinates?.length > 0) {
        console.log('All conditions met to show markers');
        console.log('Selected route:', selectedRoute);
      } else {
        console.log('Missing route coordinates');
      }
    } else {
      console.log('Missing conditions for markers:');
      if (!isMapReady) console.log('- Map not ready');
      if (!isMapInitialized) console.log('- Map not initialized');
      if (!selectedRouteId) console.log('- No route selected');
      if (routes.length === 0) console.log('- No routes available');
    }
  }, [isMapReady, isMapInitialized, selectedRouteId, showRoutes, routes]);

  // Handle map error
  const onMapError = (error) => {
    console.error('Mapbox error:', error);
    
    // Handle source loading timeout
    if (error.message?.includes('Failed to load source: timeout')) {
      console.log('Source loading timeout detected, retrying...');
      // Force re-render with new key
      setMapKey(prev => prev + 1);
      // Reset initialization state
      setIsMapReady(false);
      setIsMapInitialized(false);
      return;
    }

    if (error.message?.includes('ViewTagResolver')) {
      // Force re-render only if the map is not ready
      if (!isMapReady) {
        setMapKey(prev => prev + 1);
        // Reset initialization state
        setIsMapReady(false);
        setIsMapInitialized(false);
      }
    }
  };

  // Add retry mechanism for map loading
  useEffect(() => {
    let retryTimeout;
    if (!isMapReady && !isMapInitialized) {
      retryTimeout = setTimeout(() => {
        console.log('Retrying map initialization...');
        setMapKey(prev => prev + 1);
      }, 5000); // Retry after 5 seconds
    }
    return () => {
      if (retryTimeout) {
        clearTimeout(retryTimeout);
      }
    };
  }, [isMapReady, isMapInitialized]);

  // Cleanup subscriptions on unmount
  useEffect(() => {
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
      if (headingSubscription.current) {
        headingSubscription.current.remove();
        headingSubscription.current = null;
      }
    };
  }, []);

  // Update camera handling to use Mapbox's native tracking
  useEffect(() => {
    if (isMapReady && cameraRef.current) {
          cameraRef.current.setCamera({
        followUserLocation: true,
        followUserMode: isNavigating ? "course" : "normal",
        followZoomLevel: 15,
        followPitch: 60,
        heading: heading,
        animationMode: "flyTo",
        animationDuration: 1000
      });
    }
  }, [isMapReady, isNavigating, heading]);

  // Toggle offline mode
  const toggleOfflineMode = async () => {
    try {
      const newMode = !useOfflineMap;
      setUseOfflineMap(newMode);
      await AsyncStorage.setItem('useOfflineMap', newMode.toString());
      Alert.alert(
        'Map Mode Changed',
        `Switched to ${newMode ? 'offline' : 'online'} mode`
      );
    } catch (error) {
      console.error('Error toggling offline mode:', error);
    }
  };

  // Update heading subscription to handle compass rotation
  useEffect(() => {
    let subscription = null;

    const setupHeadingSubscription = async () => {
      try {
        // Request permission for heading updates
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.error('Permission to access location was denied');
          return;
        }

        // Start watching heading with high accuracy
        subscription = await Location.watchHeadingAsync((heading) => {
          // Only update heading if compass is enabled
          if (isCompassEnabled) {
            // Use the true heading directly
            setHeading(heading.trueHeading);
            
            // Update camera heading smoothly
            if (cameraRef.current) {
              cameraRef.current.setCamera({
                heading: heading.trueHeading,
                animationDuration: 0 // Remove animation for smoother updates
              });
            }
          }
        }, {
          accuracy: Location.Accuracy.BestForNavigation
        });

        // Store subscription for cleanup
        headingSubscription.current = subscription;
      } catch (error) {
        console.error('Error setting up heading subscription:', error);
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
          heading: heading
        });
      } else {
        // Disable compass mode with smooth transition
        cameraRef.current.setCamera({
          followUserLocation: false,
          followUserMode: "normal",
          animationDuration: 500,
          heading: 0
        });
      }
    }
  };

  useEffect(() => {
    const checkForRemovedRoute = async () => {
      try {
        const lastRemovedId = await AsyncStorage.getItem('lastRemovedOptimizationId');
        if (lastRemovedId) {
          // Parse the ID as a number
          const optimizationId = parseInt(lastRemovedId, 10);
          if (!isNaN(optimizationId)) {
            // Clear the stored ID
            await AsyncStorage.removeItem('lastRemovedOptimizationId');
            // Fetch the routes for this optimization ID
            await fetchOptimizationRoutes(optimizationId);
          }
        }
      } catch (error) {
        console.error('Error checking for removed route:', error);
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
      setSpecificLocation('');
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
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}, Philippines&limit=5&addressdetails=1&countrycodes=ph&accept-language=en&bounded=1&viewbox=120.5,14.3,121.5,15.0&featuretype=amenity,building,landmark,university,school,place_of_worship,office,shop,leisure,historic&strict=0&timeout=2`,
        {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0'
          }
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
        if (aName.startsWith(queryLower) && !bName.startsWith(queryLower)) return -1;
        if (bName.startsWith(queryLower) && !aName.startsWith(queryLower)) return 1;
        
        // Prioritize by importance
        return (b.importance || 0) - (a.importance || 0);
      });

      setSearchResults(sortedResults);
    } catch (error) {
      console.error('Error searching places:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Function to handle place selection
  const handlePlaceSelect = async (place) => {
    setSelectedPlace(place);
    
    // Format the display name for the search input
    const shortName = place.display_name.split(',')[0];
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
      importance: place.importance
    });

    // Update the map to show the selected place
    if (mapRef.current) {
      mapRef.current.setCamera({
        centerCoordinate: [parseFloat(place.lon), parseFloat(place.lat)],
        zoomLevel: 15,
        animationDuration: 500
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
        type: place.type
      });
    }
  };

  // Function to handle zoom in
  const handleZoomIn = () => {
    const newZoomLevel = Math.min(zoomLevel + 1, 20); // Cap at zoom level 20
    setZoomLevel(newZoomLevel);
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        zoomLevel: newZoomLevel,
        animationDuration: 300
      });
    }
  };

  // Function to handle zoom out
  const handleZoomOut = () => {
    const newZoomLevel = Math.max(zoomLevel - 1, 5); // Cap at zoom level 5
    setZoomLevel(newZoomLevel);
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        zoomLevel: newZoomLevel,
        animationDuration: 300
      });
    }
  };

  // Function to pan to current location with 3D view toggle
  const panToCurrentLocation = async () => {
    try {
      // Request location permissions first
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to show your current location.');
        return;
      }

      // Get current location with high accuracy
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });

      const { latitude, longitude } = location.coords;

      // Update current location state
      setCurrentLocation({
        latitude,
        longitude,
        timestamp: location.timestamp
      });

      // Only proceed if camera is ready
      if (!cameraRef.current) {
        console.log('Camera not ready');
        return;
      }

      // Set camera position with animation
      cameraRef.current.setCamera({
        centerCoordinate: [longitude, latitude],
        zoomLevel: 15,
        animationDuration: 1000,
        animationMode: 'flyTo',
        heading: heading,
        pitch: is3DView ? 60 : 0
      });

      // Start location updates if not already started
      if (!locationSubscription) {
        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 3000,
            distanceInterval: 10,
          },
          (newLocation) => {
            setCurrentLocation(newLocation.coords);
          }
        );
        setLocationSubscription(subscription);
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'Mozilla/5.0'
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city = data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;
            
            setCurrentCity(city || 'Unknown Location');
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type
            });
            setSpecificLocation('');
          }
        }
      } catch (error) {
        console.error('Error getting location details:', error);
      }

    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Failed to get current location. Please try again.');
    }
  };

  // Add cleanup effect for location subscription
  useEffect(() => {
    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [locationSubscription]);

  // Update camera handling to use zoom level state
  useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        zoomLevel: zoomLevel,
        animationDuration: 300
      });
    }
  }, [zoomLevel]);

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
      restSpeedThreshold: 0.01
    }).start();
  };

  // Update getRankingName helper function
  const getRankingName = (index) => {
    const rankings = ['Best Route', 'Second Best Route', 'Third Best Route'];
    return rankings[index] || `Route ${index + 1}`;
  };

  // Update the route selection in dropdown
  const handleRouteSelect = (item) => {
    setSelectedRouteId(item.route_id);
    setShowRoutes(true);
    setActiveTab('best'); // Set active tab to 'best' when a route is selected
    
    // Set start and end points for the selected route
    if (item.geometry.coordinates.length > 0) {
      const startCoord = item.geometry.coordinates[0];
      const endCoord = item.geometry.coordinates[item.geometry.coordinates.length - 1];
      setStartPoint({
        latitude: startCoord[1],
        longitude: startCoord[0]
      });
      setEndPoint({
        latitude: endCoord[1],
        longitude: endCoord[0]
      });
    }

    // Close all mode dropdowns
    setShowModeDropdowns({
      walking: false,
      driving: false,
      cycling: false,
      motorcycle: false
    });

    setTimeout(() => {
      zoomToRouteBounds(item);
    }, 300);
  };

  // Add mode selection handler
  const handleModeSelect = (mode) => {
    console.log('Selecting mode:', mode);
    setSelectedMode(mode);
  };

  // Update getRouteModes to ensure unique modes and add debug logging
  const getRouteModes = (routes) => {
    if (!routes || routes.length === 0) return [];
    
    // Use a Set to automatically handle duplicates
    const uniqueModes = new Set();
    
    routes.forEach(route => {
      const profile = (route.profile || '').toLowerCase();
      let mode;
      
      // Normalize the mode names
      if (profile === 'driving' || profile === 'car') {
        mode = 'driving';
      } else if (profile === 'walking' || profile === 'foot') {
        mode = 'walking';
      } else if (profile === 'cycling' || profile === 'bicycle') {
        mode = 'cycling';
      } else if (profile === 'motorcycle') {
        mode = 'motorcycle';
      } else {
        mode = profile;
      }
      
      uniqueModes.add(mode);
    });

    // Convert Set to Array and ensure 'best' is always first
    const modes = Array.from(uniqueModes);
    if (!modes.includes('best')) {
      modes.unshift('best');
    }
    
    return modes;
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
      const uniqueModes = new Set();
      const newTabOrder = [];
      
      routes.forEach(route => {
        const mode = route.profile?.toLowerCase();
        let normalizedMode;
        
        if (mode === 'walking' || mode === 'foot') {
          normalizedMode = 'walking';
        } else if (mode === 'driving' || mode === 'car') {
          normalizedMode = 'driving';
        } else if (mode === 'cycling' || mode === 'bicycle') {
          normalizedMode = 'cycling';
        } else if (mode === 'motorcycle') {
          normalizedMode = 'motorcycle';
        } else {
          normalizedMode = mode;
        }
        
        if (!uniqueModes.has(normalizedMode)) {
          uniqueModes.add(normalizedMode);
          newTabOrder.push(normalizedMode);
        }
      });
      
      setTabOrder(newTabOrder);
      
      // Set active tab to first route's mode if not already set
      if (newTabOrder.length > 0 && !newTabOrder.includes(activeTab)) {
        setActiveTab(newTabOrder[0]);
      }
    }
  }, [routes]);

  // Add function to handle tab selection
  const handleTabSelect = (mode) => {
    // Close all dropdowns first
    setShowModeDropdowns({
      walking: false,
      driving: false,
      cycling: false,
      motorcycle: false
    });
    
    // Set the new active tab
    setActiveTab(mode);
    
    // Only open the dropdown for the selected mode if it's not 'best'
    if (mode !== 'best') {
      setShowModeDropdowns(prev => ({
        ...prev,
        [mode]: true
      }));
    }
    
    const filtered = getRoutesForTab(mode);
    if (filtered.length > 0) {
      setSelectedRouteId(filtered[0].route_id);
      setShowRoutes(true);
      setTimeout(() => {
        zoomToRouteBounds(filtered[0]);
      }, 300);
    } else {
      setSelectedRouteId(null);
      setShowRoutes(false);
      if (currentLocation && cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [currentLocation.longitude, currentLocation.latitude],
          zoomLevel: 16,
          animationDuration: 1000
        });
      }
    }
  };

  // Add GPS button function
  const handleGpsButton = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });

      setCurrentLocation(location.coords);
      
      // Update the map camera to the current location
      if (cameraRef.current) {
        // Set camera position with animation
        cameraRef.current.setCamera({
          centerCoordinate: [location.coords.longitude, location.coords.latitude],
          zoomLevel: 15,
          animationDuration: 1000,
          animationMode: 'flyTo'
        });
      }

      // Update location details
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'Mozilla/5.0'
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data?.address) {
            const city = data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.suburb ||
              data.address.state_district ||
              data.address.state;
            
            setCurrentCity(city || 'Unknown Location');
            setGpsLocationDetails({
              road: data.address.road,
              suburb: data.address.suburb,
              city: data.address.city,
              state: data.address.state,
              fullAddress: data.display_name,
              type: data.type
            });
            setSpecificLocation('');
          }
        }
      } catch (error) {
        console.error('Error getting location details:', error);
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get your current location.');
    }
  };

  // Function to download offline map
  const downloadOfflineMap = async () => {
    try {
      setIsDownloading(true);
      setDownloadProgress(0);

      // Define the region to download based on the current route
      const currentRoute = routes.find(r => r.route_id === selectedRouteId);
      if (!currentRoute) {
        Alert.alert('Error', 'No route selected for offline download');
        return;
      }

      // Get the bounds of the route
      const coordinates = currentRoute.geometry.coordinates;
      let minLat = coordinates[0][1];
      let maxLat = coordinates[0][1];
      let minLng = coordinates[0][0];
      let maxLng = coordinates[0][0];

      coordinates.forEach(coord => {
        minLat = Math.min(minLat, coord[1]);
        maxLat = Math.max(maxLat, coord[1]);
        minLng = Math.min(minLng, coord[0]);
        maxLng = Math.max(maxLng, coord[0]);
      });

      // Add padding to the bounds
      const latPadding = (maxLat - minLat) * 0.2;
      const lngPadding = (maxLng - minLng) * 0.2;

      const region = {
        styleURL: MapboxGL.StyleURL.Street,
        bounds: [
          [minLng - lngPadding, minLat - latPadding],
          [maxLng + lngPadding, maxLat + latPadding]
        ],
        minZoom: 10,
        maxZoom: 16,
        metadata: {
          name: `Route ${currentRoute.route_id}`,
          timestamp: new Date().toISOString()
        }
      };

      // Start the download
      const offlineRegion = await MapboxGL.offlineManager.createPack(region, {
        progress: (progress) => {
          setDownloadProgress(progress.percentage);
        },
        error: (error) => {
          console.error('Error downloading offline map:', error);
          Alert.alert('Error', 'Failed to download offline map. Please try again.');
        },
        complete: () => {
          console.log('Offline map download completed');
          setOfflineRegion(offlineRegion);
          setIsDownloading(false);
          Alert.alert('Success', 'Offline map downloaded successfully!');
        }
      });

      setOfflineRegion(offlineRegion);
    } catch (error) {
      console.error('Error starting offline map download:', error);
      Alert.alert('Error', 'Failed to start offline map download. Please try again.');
      setIsDownloading(false);
    }
  };

  // Function to delete offline map
  const deleteOfflineMap = async () => {
    try {
      if (offlineRegion) {
        await offlineRegion.invalidate();
        setOfflineRegion(null);
        Alert.alert('Success', 'Offline map deleted successfully!');
      }
    } catch (error) {
      console.error('Error deleting offline map:', error);
      Alert.alert('Error', 'Failed to delete offline map. Please try again.');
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
      console.error('Error checking offline map status:', error);
    }
  };

  // Check offline map status on component mount
  useEffect(() => {
    checkOfflineMapStatus();
  }, []);

  // Add function to calculate bearing between two points
  const calculateBearing = (start, end) => {
    const startLat = start[1] * Math.PI / 180;
    const startLng = start[0] * Math.PI / 180;
    const endLat = end[1] * Math.PI / 180;
    const endLng = end[0] * Math.PI / 180;

    const y = Math.sin(endLng - startLng) * Math.cos(endLat);
    const x = Math.cos(startLat) * Math.sin(endLat) -
              Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  };

  // Add function to get direction instruction
  const getDirectionInstruction = (bearing) => {
    if (bearing >= 337.5 || bearing < 22.5) return 'Continue straight';
    if (bearing >= 22.5 && bearing < 67.5) return 'Turn slightly right';
    if (bearing >= 67.5 && bearing < 112.5) return 'Turn right';
    if (bearing >= 112.5 && bearing < 157.5) return 'Turn sharp right';
    if (bearing >= 157.5 && bearing < 202.5) return 'Make a U-turn';
    if (bearing >= 202.5 && bearing < 247.5) return 'Turn sharp left';
    if (bearing >= 247.5 && bearing < 292.5) return 'Turn left';
    if (bearing >= 292.5 && bearing < 337.5) return 'Turn slightly left';
    return 'Continue straight';
  };

  // Add function to calculate distance between points
  const calculatePointDistance = (point1, point2) => {
    const R = 6371; // Earth's radius in km
    const lat1 = point1[1] * Math.PI / 180;
    const lat2 = point2[1] * Math.PI / 180;
    const dLat = (point2[1] - point1[1]) * Math.PI / 180;
    const dLon = (point2[0] - point1[0]) * Math.PI / 180;

    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1) * Math.cos(lat2) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  };

  // Add function to get location name
  const getLocationName = async (coordinates) => {
    try {
      // Get the Mapbox token from the environment
      const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
      if (!mapboxToken) {
        console.error('Mapbox access token not found');
        return 'the next street';
      }

      // Use longitude, latitude format for Mapbox
      const [longitude, latitude] = coordinates;
      console.log('Fetching location name for coordinates:', latitude + ', ' + longitude);

      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${mapboxToken}&types=address,neighborhood,locality,district&language=en`,
        {
          headers: {
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        console.error('Mapbox API error:', response.status, response.statusText);
        const errorData = await response.text();
        console.error('Error details:', errorData);
        return 'the next street';
      }

      const data = await response.json();
      console.log('Mapbox geocoding response:', JSON.stringify(data, null, 2));
      
      if (data?.features?.length > 0) {
        // Get the most specific location name available
        const feature = data.features[0];
        
        // Try to get address first (which includes street names)
        const addressFeature = data.features.find(f => f.place_type.includes('address'));
        if (addressFeature) {
          console.log('Found address:', addressFeature.text);
          return addressFeature.text;
        }
        
        // Then try neighborhood
        const neighborhoodFeature = data.features.find(f => f.place_type.includes('neighborhood'));
        if (neighborhoodFeature) {
          console.log('Found neighborhood name:', neighborhoodFeature.text);
          return neighborhoodFeature.text;
        }
        
        // Then try locality
        const localityFeature = data.features.find(f => f.place_type.includes('locality'));
        if (localityFeature) {
          console.log('Found locality name:', localityFeature.text);
          return localityFeature.text;
        }
        
        // Finally try district
        const districtFeature = data.features.find(f => f.place_type.includes('district'));
        if (districtFeature) {
          console.log('Found district name:', districtFeature.text);
          return districtFeature.text;
        }
        
        // If nothing specific found, use the main feature text
        console.log('Using main feature text:', feature.text);
        return feature.text;
      }
      console.log('No location name found, using default');
      return 'the next street';
    } catch (error) {
      console.error('Error getting location name:', error);
      return 'the next street';
    }
  };

  // Add function to calculate bearing between points
  const calculateTurnBearing = (pointA, pointB) => {
    const lon1 = pointA[0];
    const lat1 = pointA[1];
    const lon2 = pointB[0];
    const lat2 = pointB[1];
    
    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - 
              Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    return (Math.atan2(y, x) * 180) / Math.PI;
  };

  // Add function to get direction type
  const getDirection = (prevBearing, currentBearing) => {
    const angleDiff = currentBearing - prevBearing;
    if (Math.abs(angleDiff) > 30) { // 30 degrees threshold for turn detection
      return angleDiff > 0 ? 'right' : 'left';
    }
    return 'straight';
  };

  // Add function to get waypoint name
  const getWaypointName = (route, coordinate) => {
    if (!route.waypoints) return null;
    const waypoint = route.waypoints.find(wp => 
      wp[0] === coordinate[0] && wp[1] === coordinate[1]
    );
    return waypoint?.name || null;
  };

  // Add function to format instruction
  const formatInstruction = (instruction) => {
    const getArrowIcon = (type) => {
      switch(type) {
        case 'left':
          return '↰';
        case 'right':
          return '↱';
        case 'straight':
          return '↑';
        case 'arrival':
          return '★';
        default:
          return '→';
      }
    };

    const actions = {
      straight: `Continue straight on ${instruction.location}`,
      left: `Turn left onto ${instruction.location}`,
      right: `Turn right onto ${instruction.location}`,
      arrival: `You have reached your destination`
    };
    
    return {
      text: `${getArrowIcon(instruction.type)} ${actions[instruction.type]} in ${Math.round(instruction.distance)} meters`,
      distance: instruction.distance,
      type: instruction.type,
      location: instruction.location,
      icon: getArrowIcon(instruction.type)
    };
  };

  // Add function to generate navigation instructions
  const generateNavigationInstructions = async (route) => {
    if (!route?.geometry?.coordinates) return [];
    
    const instructions = [];
    let accumulatedDistance = 0;
    const waypoints = route.geometry.coordinates;
    
    console.log('Generating instructions for route with waypoints:', waypoints.length);
    console.log('First waypoint coordinates:', waypoints[0]);
    
    // Thresholds
    const DISTANCE_THRESHOLD = 2; // 2 meters between instructions

    for (let i = 1; i < waypoints.length; i++) {
      const prev = waypoints[i - 1];
      const current = waypoints[i];
      
      // Calculate distance between points
      const segmentDistance = calculatePointDistance(prev, current);
      accumulatedDistance += segmentDistance;
      
      // Get bearing for turn detection
      const prevBearing = calculateTurnBearing(waypoints[i-2] || prev, prev);
      const currentBearing = calculateTurnBearing(prev, current);
      const direction = getDirection(prevBearing, currentBearing);

      // Generate instruction at waypoints or distance threshold
      if (accumulatedDistance >= DISTANCE_THRESHOLD || i === waypoints.length - 1) {
        console.log('Generating instruction at point:', i);
        console.log('Current waypoint coordinates:', current);
        const locationName = await getLocationName(current);
        console.log('Retrieved location name:', locationName);
        
        const instruction = {
          distance: accumulatedDistance,
          type: direction,
          location: locationName
        };
        
        console.log('Generated instruction:', instruction);
        instructions.push(formatInstruction(instruction));
        accumulatedDistance = 0; // Reset counter
      }
    }

    // Add a final instruction for reaching the destination
    if (instructions.length > 0) {
      instructions.push({
        text: "You have reached your destination",
        distance: 0,
        type: "arrival",
        location: "Destination"
      });
    }

    console.log('Final instructions:', instructions);
    return instructions;
  };

  // Update useEffect to handle instructions
  useEffect(() => {
    const loadInstructions = async () => {
      if (selectedRouteId) {
        const currentRoute = routes.find(route => route.route_id === selectedRouteId);
        if (currentRoute) {
          console.log('Generating instructions for route:', currentRoute.route_id);
          const instructions = await generateNavigationInstructions(currentRoute);
          console.log('Generated instructions:', instructions);
          setNavigationInstructions(instructions);
        }
      } else {
        setNavigationInstructions([]);
      }
    };

    loadInstructions();
  }, [selectedRouteId, routes]);

  // Update getRoutesForTab to handle normalized modes
  const getRoutesForTab = (tab) => {
    if (tab === 'best') {
      return routes;
    }
    
    return routes.filter(route => {
      const profile = (route.profile || '').toLowerCase();
      let mode;
      
      if (profile === 'driving' || profile === 'car') {
        mode = 'driving';
      } else if (profile === 'walking' || profile === 'foot') {
        mode = 'walking';
      } else if (profile === 'cycling' || profile === 'bicycle') {
        mode = 'cycling';
      } else if (profile === 'motorcycle') {
        mode = 'motorcycle';
      } else {
        mode = profile;
      }
      
      return mode === tab;
    });
  };

  // --- [DROPDOWN/LIST FOR MULTIPLE ROUTES IN SAME MODE] ---
  {activeTab !== 'best' && getRoutesForTab(activeTab).length > 1 && (
    <View style={{ marginHorizontal: 28, marginTop: 8, backgroundColor: '#f0f8ff', borderRadius: 8, borderWidth: 1, borderColor: '#90caf9', padding: 8 }}>
      <Text style={{ fontWeight: 'bold', color: '#1976d2', marginBottom: 4 }}>Select a route:</Text>
      <FlatList
        data={getRoutesForTab(activeTab)}
        keyExtractor={item => item.route_id.toString()}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[
              styles.routeButton,
              selectedRouteId === item.route_id && { backgroundColor: '#e6f9d5' },
            ]}
            onPress={() => handleRouteSelect(item)}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Icon
                name={
                  (item.profile || '').toLowerCase() === 'walking' || (item.profile || '').toLowerCase() === 'foot'
                    ? 'directions-walk'
                    : (item.profile || '').toLowerCase() === 'cycling' || (item.profile || '').toLowerCase() === 'bicycle'
                    ? 'directions-bike'
                    : 'directions-car'
                }
                size={20}
                color={'#A3C744'}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.routeButtonText}>
                {item.distance?.toFixed(1)} km · {formatDuration(item.duration)}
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
  )}
  // --- [ROUTE LIST FOR BEST TAB] ---
  {activeTab === 'best' && getRoutesForTab(activeTab).length > 0 && (
    <Animated.View
      style={[
        styles.dropdownList,
        {
          top: 145,
          height: dropdownHeight.interpolate({
            inputRange: [0, 1],
            outputRange: [0, getRoutesForTab(activeTab).length * 60],
          }),
        },
      ]}
    >
      <FlatList
        data={getRoutesForTab(activeTab)}
        keyExtractor={item => item.route_id.toString()}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[
              styles.routeButton,
              selectedRouteId === item.route_id && { backgroundColor: '#e6f9d5' },
            ]}
            onPress={() => handleRouteSelect(item)}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Icon
                name={
                  (item.profile || '').toLowerCase() === 'walking' || (item.profile || '').toLowerCase() === 'foot'
                    ? 'directions-walk'
                    : (item.profile || '').toLowerCase() === 'cycling' || (item.profile || '').toLowerCase() === 'bicycle'
                    ? 'directions-bike'
                    : (item.profile || '').toLowerCase() === 'motorcycle'
                    ? 'two-wheeler'
                    : 'directions-car'
                }
                size={20}
                color={selectedBestRoute?.route_id === item.route_id ? '#FFFFFF' : '#666666'}
              />
              <Text style={styles.routeButtonText}>
                {item.distance?.toFixed(1)} km · {formatDuration(item.duration)}
              </Text>
              {index === 0 && (
                <View style={{ backgroundColor: '#A3C744', borderRadius: 6, paddingHorizontal: 6, marginLeft: 8 }}>
                  <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>Best</Text>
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
  )}
  // --- [MAP RENDERING: ALWAYS SHOW ALL ALTERNATIVES, LIGHT BLUE FOR ALTERNATIVES] ---
  {getRoutesForTab(activeTab).length > 0 && (
    <>
      {getRoutesForTab(activeTab).map((route, index) => (
        <React.Fragment key={route.route_id}>
          {/* Main route line with glow effect */}
          <MapboxGL.ShapeSource
            id={`route-shape-glow-${route.route_id}`}
            shape={{
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: route.geometry.coordinates || [],
              },
            }}
          >
            <MapboxGL.LineLayer
              id={`route-line-glow-${route.route_id}`}
              style={{
                lineColor: activeTab === 'best' ? 
                  (index === 0 ? '#4CAF50' : '#9E9E9E') :
                  (selectedRouteId === route.route_id ? '#4CAF50' : '#9E9E9E'),
                lineWidth: activeTab === 'best' ? 
                  (index === 0 ? 8 : 6) :
                  (selectedRouteId === route.route_id ? 8 : 6),
                lineCap: 'round',
                lineJoin: 'round',
                lineOpacity: activeTab === 'best' ? 
                  (index === 0 ? 0.2 : 0.1) :
                  (selectedRouteId === route.route_id ? 0.2 : 0.1),
                lineBlur: 2,
              }}
            />
          </MapboxGL.ShapeSource>

          {/* Main route line */}
          <MapboxGL.ShapeSource
            id={`route-shape-${route.route_id}`}
            shape={{
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: route.geometry.coordinates || [],
              },
            }}
          >
            <MapboxGL.LineLayer
              id={`route-line-${route.route_id}`}
              style={{
                lineColor: activeTab === 'best' ? 
                  (index === 0 ? '#4CAF50' : '#9E9E9E') :
                  (selectedRouteId === route.route_id ? '#4CAF50' : '#9E9E9E'),
                lineWidth: activeTab === 'best' ? 
                  (index === 0 ? 4 : 3) :
                  (selectedRouteId === route.route_id ? 4 : 3),
                lineCap: 'round',
                lineJoin: 'round',
                lineOpacity: activeTab === 'best' ? 
                  (index === 0 ? 1 : 0.4) :
                  (selectedRouteId === route.route_id ? 1 : 0.4),
              }}
            />
          </MapboxGL.ShapeSource>

          {/* Destination Marker */}
          {((activeTab === 'best' && index === 0) || selectedRouteId === route.route_id) && 
            route.geometry.coordinates && route.geometry.coordinates.length > 0 && (
            <MapboxGL.MarkerView
              id={`destination-${route.route_id}`}
              coordinate={route.geometry.coordinates[route.geometry.coordinates.length - 1]}
              anchor={{ x: 0.5, y: 1.0 }}
            >
              <View style={styles.destinationPinContainer}>
                <View style={styles.destinationPin}>
                  <View style={styles.pinHole} />
                </View>
              </View>
            </MapboxGL.MarkerView>
          )}

          {/* Connection line (dotted) when off route */}
          {currentLocation && ((activeTab === 'best' && index === 0) || selectedRouteId === route.route_id) && (
            <MapboxGL.ShapeSource
              id={`connection-line-${route.route_id}`}
              shape={{
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [currentLocation.longitude, currentLocation.latitude],
                    route.geometry.coordinates[
                      getClosestRouteIndex(route.geometry.coordinates, currentLocation)
                    ]
                  ]
                }
              }}
            >
              {/* Solid line background (for glow effect) */}
              <MapboxGL.LineLayer
                id={`connection-line-glow-${route.route_id}`}
                style={{
                  lineColor: '#4CAF50',
                  lineWidth: 8,
                  lineCap: 'round',
                  lineJoin: 'round',
                  lineOpacity: 0.2,
                  lineBlur: 2,
                }}
              />
              {/* Solid line main */}
              <MapboxGL.LineLayer
                id={`connection-line-main-${route.route_id}`}
                style={{
                  lineColor: '#4CAF50',
                  lineWidth: 4,
                  lineCap: 'round',
                  lineJoin: 'round',
                  lineOpacity: 0.8,
                }}
              />
            </MapboxGL.ShapeSource>
          )}

          {/* Dynamic route line: Show shortest path to nearest point on route */}
          {currentLocation && ((activeTab === 'best' && index === 0) || selectedRouteId === route.route_id) && (
            (() => {
              const routeCoords = route.geometry.coordinates;
              const closestIdx = getClosestRouteIndex(routeCoords, currentLocation);
              const nearestPoint = routeCoords[closestIdx];
              
              // Create a direct path from current location to nearest point
              const directPath = [
                [currentLocation.longitude, currentLocation.latitude],
                nearestPoint
              ];

              // Get the remaining route coordinates from the nearest point
              const remainingRoute = routeCoords.slice(closestIdx);

              return (
                <>
                  {/* Direct path to nearest point (dotted line) */}
                  <MapboxGL.ShapeSource
                    id={`direct-path-${route.route_id}`}
                    shape={{
                      type: 'Feature',
                      properties: {},
                      geometry: {
                        type: 'LineString',
                        coordinates: directPath
                      }
                    }}
                  >
                    <MapboxGL.LineLayer
                      id={`direct-path-line-${route.route_id}`}
                      style={{
                        lineColor: '#4CAF50',
                        lineWidth: 3,
                        lineDasharray: [3, 3],
                        lineCap: 'round',
                        lineJoin: 'round',
                        lineOpacity: 0.6
                      }}
                    />
                  </MapboxGL.ShapeSource>

                  {/* Main route line from nearest point */}
                  <MapboxGL.ShapeSource
                    id={`route-shape-${route.route_id}`}
                    shape={{
                      type: 'Feature',
                      properties: {},
                      geometry: {
                        type: 'LineString',
                        coordinates: remainingRoute
                      }
                    }}
                  >
                    <MapboxGL.LineLayer
                      id={`route-line-${route.route_id}`}
                      style={{
                        lineColor: '#4CAF50',
                        lineWidth: 4,
                        lineCap: 'round',
                        lineJoin: 'round',
                        lineOpacity: 0.8
                      }}
                    />
                  </MapboxGL.ShapeSource>
                </>
              );
            })()
          )}
        </React.Fragment>
      ))}
    </>
  )}

  // --- [DYNAMIC ROUTE LINE: GOOGLE MAPS STYLE] ---
  // In the map rendering, for the selected route, only show the segment from user's current location to the destination
  {getRoutesForTab(activeTab).length > 0 && selectedRouteId && currentLocation && (
    (() => {
      const selectedRoute = getRoutesForTab(activeTab).find(r => r.route_id === selectedRouteId);
      if (!selectedRoute || !selectedRoute.geometry?.coordinates?.length) return null;
      const routeCoords = selectedRoute.geometry.coordinates;
      const closestIdx = getClosestRouteIndex(routeCoords, currentLocation);
      // Slice from closest point to end
      const remainingCoords = [[currentLocation.longitude, currentLocation.latitude], ...routeCoords.slice(closestIdx + 1)];
      return (
        <MapboxGL.ShapeSource
          id={`dynamic-route-shape-${selectedRoute.route_id}`}
          shape={{
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: remainingCoords,
            },
          }}
        >
          <MapboxGL.LineLayer
            id={`dynamic-route-line-${selectedRoute.route_id}`}
            style={{
              lineColor: '#4CAF50',
              lineWidth: 4,
              lineCap: 'round',
              lineJoin: 'round',
              lineOpacity: 1,
            }}
          />
        </MapboxGL.ShapeSource>
      );
    })()
  )}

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

  // Add function to start navigation
  const startNavigation = async () => {
    try {
      // Cleanup any existing subscription first
      cleanupLocationSubscription();

      if (!selectedRouteId || !currentLocation) {
        console.log('No route selected or no current location');
        return;
      }

    const route = routes.find(r => r.route_id === selectedRouteId);
      if (!route) {
        console.log('Route not found');
        return;
      }

    // Remove start and end markers by setting their coordinates to null
    setStartPoint(null);
    setEndPoint(null);

    setIsNavigating(true);
    setShowRoutes(false);
    setShowBestRoutes(false);
    setShowModeDropdowns({
      walking: false,
      driving: false,
      cycling: false,
      motorcycle: false
    });
    
    // Set camera to follow user with closer zoom
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [currentLocation.longitude, currentLocation.latitude],
          zoomLevel: 19,
          pitch: 75,
        heading: heading || 0,
        animationDuration: 1000
      });
    }
    
      // Convert route coordinates to the format needed
    const routeCoords = route.geometry.coordinates.map(coord => ({
      latitude: coord[1],
      longitude: coord[0]
    }));

      // Update route state
    setCurrentRoute(routeCoords);
    setCurrentRouteId(selectedRouteId);
    setCurrentRouteName(route.name || 'Current Route');
    setCurrentRouteDistance(route.distance);
    setCurrentRouteDuration(route.duration);
    setCurrentRouteMode(route.mode);

    // Initialize navigation state
    setCurrentStepIndex(0);
    setNextStepIndex(1);
    setRemainingDistance(route.distance);
    setRemainingDuration(route.duration);
    setCurrentInstruction('Start navigation');
    setNextInstruction('');

      // Start location updates with high accuracy
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1,
      },
      (location) => {
          // Update current location
          setCurrentLocation(location.coords);
          
          // Update navigation info
        updateNavigationInfo(location);
          
        // Update camera position with each location update
        if (cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [location.coords.longitude, location.coords.latitude],
              zoomLevel: 19,
              pitch: 75,
            heading: heading || 0,
              animationDuration: 0
          });
        }
      }
    );

      // Store subscription in ref
      locationSubscriptionRef.current = subscription;
      console.log('Navigation started successfully');

    } catch (error) {
      console.error('Error starting navigation:', error);
      Alert.alert('Error', 'Failed to start navigation. Please try again.');
      setIsNavigating(false);
      cleanupLocationSubscription();
    }
  };

  // Add Start Navigation Button
  {selectedRouteId && !isNavigating && (
    <TouchableOpacity
      style={{
        position: 'absolute',
        bottom: 100,
        left: 20,
        right: 20,
        backgroundColor: '#4CAF50',
        borderRadius: 10,
        padding: 16,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        zIndex: 1000,
      }}
      onPress={startNavigation}
      activeOpacity={0.7}
    >
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Icon name="navigation" size={24} color="white" />
        <Text style={{
          color: 'white',
          fontSize: 16,
          fontWeight: 'bold',
          marginLeft: 8,
        }}>
          Start Navigation
        </Text>
      </View>
    </TouchableOpacity>
  )}

  // Add Stop Navigation Button
  {isNavigating && (
    <TouchableOpacity
      style={{
        position: 'absolute',
        bottom: 100,
        left: 20,
        right: 20,
        backgroundColor: '#f44336',
        borderRadius: 10,
        padding: 16,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        zIndex: 1000,
      }}
      onPress={stopNavigation}
      activeOpacity={0.7}
    >
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Icon name="close" size={24} color="white" />
        <Text style={{
          color: 'white',
          fontSize: 16,
          fontWeight: 'bold',
          marginLeft: 8,
        }}>
          Stop Navigation
        </Text>
      </View>
    </TouchableOpacity>
  )}

  // Update stopNavigation function
  const stopNavigation = () => {
    try {
      // Cleanup location subscription
      cleanupLocationSubscription();

    setIsNavigating(false);
    setShowRoutes(true);
      setShowBestRoutes(false);
    
    // Restore the route's start and end points
    const route = routes.find(r => r.route_id === currentRouteId);
    if (route && route.geometry.coordinates.length > 0) {
      const startCoord = route.geometry.coordinates[0];
      const endCoord = route.geometry.coordinates[route.geometry.coordinates.length - 1];
      setStartPoint({
        latitude: startCoord[1],
        longitude: startCoord[0]
      });
      setEndPoint({
        latitude: endCoord[1],
        longitude: endCoord[0]
      });
    }

    // Reset navigation state
    setCurrentRoute(null);
    setCurrentRouteId(null);
    setCurrentRouteName('');
    setCurrentRouteDistance(0);
    setCurrentRouteDuration(0);
    setCurrentRouteMode('');
    setCurrentStepIndex(0);
    setNextStepIndex(0);
    setRemainingDistance(0);
    setRemainingDuration(0);
    setCurrentInstruction('');
    setNextInstruction('');

    // Reset camera to normal view
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [currentLocation.longitude, currentLocation.latitude],
        zoomLevel: 12,
        pitch: 0,
        heading: heading || 0,
        animationDuration: 1000
      });
      }
    } catch (error) {
      console.error('Error stopping navigation:', error);
      Alert.alert('Error', 'Failed to stop navigation. Please try again.');
    }
  };

  // Add function to update navigation info
  const updateNavigationInfo = (currentLocation) => {
    if (!selectedRouteId || !currentLocation) return;

    const currentRoute = routes.find(r => r.route_id === selectedRouteId);
    if (!currentRoute?.geometry?.coordinates) return;

    const routeCoords = currentRoute.geometry.coordinates;
    const closestIdx = getClosestRouteIndex(routeCoords, currentLocation);
    
    // Find the next significant turn
    let nextTurnIdx = closestIdx;
    let nextTurnDistance = 0;
    
    for (let i = closestIdx + 1; i < routeCoords.length - 1; i++) {
      const prevBearing = calculateBearing(routeCoords[i-1], routeCoords[i]);
      const currentBearing = calculateBearing(routeCoords[i], routeCoords[i+1]);
      const angleDiff = Math.abs(currentBearing - prevBearing);
      
      if (angleDiff > 30) { // Significant turn detected
        nextTurnIdx = i;
        break;
      }
    }

    // Calculate distance to next turn
    for (let i = closestIdx; i < nextTurnIdx; i++) {
      nextTurnDistance += calculateDistance(routeCoords[i], routeCoords[i+1]);
    }

    // Get instruction for next turn
    const turnType = getTurnType(routeCoords[nextTurnIdx-1], routeCoords[nextTurnIdx], routeCoords[nextTurnIdx+1]);
    const instruction = getInstruction(turnType, nextTurnDistance);
    
    setNextInstruction(instruction);
    setDistanceToNextTurn(nextTurnDistance * 1000); // Convert to meters
    setCurrentProgress((closestIdx / routeCoords.length) * 100);
  };

  // Helper function to get turn type
  const getTurnType = (prev, current, next) => {
    const prevBearing = calculateBearing(prev, current);
    const currentBearing = calculateBearing(current, next);
    const angleDiff = currentBearing - prevBearing;
    
    if (Math.abs(angleDiff) < 30) return 'straight';
    if (angleDiff > 0) return angleDiff > 90 ? 'sharp-right' : 'right';
    return angleDiff < -90 ? 'sharp-left' : 'left';
  };

  // Helper function to get instruction text
  const getInstruction = (turnType, distance) => {
    const distanceText = distance < 1 ? 
      `${Math.round(distance * 1000)} meters` : 
      `${distance.toFixed(1)} kilometers`;
    
    switch(turnType) {
      case 'straight':
        return { text: `Continue straight for ${distanceText}` };
      case 'right':
        return { text: `Turn right in ${distanceText}` };
      case 'left':
        return { text: `Turn left in ${distanceText}` };
      case 'sharp-right':
        return { text: `Sharp right turn in ${distanceText}` };
      case 'sharp-left':
        return { text: `Sharp left turn in ${distanceText}` };
      default:
        return { text: 'Continue on current route' };
    }
  };

  // Update location handler to include navigation info
  useEffect(() => {
    if (isNavigating && currentLocation) {
      updateNavigationInfo(currentLocation);
    }
  }, [isNavigating, currentLocation, selectedRouteId]);

  // Add function to handle best tab click
  const handleBestTabClick = () => {
    // Close all mode dropdowns
    setShowModeDropdowns({
      walking: false,
      driving: false,
      cycling: false,
      motorcycle: false
    });
    
    setShowBestRoutesDropdown(!showBestRoutesDropdown);
    if (!showBestRoutesDropdown) {
      setActiveTab('best');
      // Only pan to current location if no routes are selected
      if (!selectedRouteId && currentLocation && cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [currentLocation.longitude, currentLocation.latitude],
          zoomLevel: 16,
          animationDuration: 1000
        });
      }
    }
  };

  // Add function to handle best route selection
  const handleBestRouteSelect = (route) => {
    setSelectedBestRoute(route);
    setSelectedRouteId(route.route_id);
    setShowBestRoutesDropdown(false);
    // Only zoom to the selected route, don't pan to current location
    zoomToRouteBounds(route);
  };

  // Add ModeDropdown component
  const ModeDropdown = ({ mode, routes }) => {
    if (!showModeDropdowns[mode] || !routes.length) return null;

    return (
      <View style={[styles.modeDropdown, { top: 160 }]}>
        <FlatList
          data={routes}
          keyExtractor={(item) => item.route_id.toString()}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={[
                styles.modeRouteItem,
                selectedRouteId === item.route_id && styles.selectedModeRoute
              ]}
              onPress={() => handleRouteSelect(item)}
            >
              <View style={styles.modeRouteContent}>
                <Icon
                  name={
                    mode === 'walking'
                      ? 'directions-walk'
                      : mode === 'cycling'
                      ? 'directions-bike'
                      : mode === 'motorcycle'
                      ? 'two-wheeler'
                      : 'directions-car'
                  }
                  size={20}
                  color={selectedRouteId === item.route_id ? '#FFFFFF' : '#666666'}
                />
                <Text style={[
                  styles.modeRouteText,
                  selectedRouteId === item.route_id && styles.selectedModeRouteText
                ]}>
                  {index === 0 ? `Best Route For ${mode.charAt(0).toUpperCase() + mode.slice(1)}` : 
                   index === 1 ? `2nd Best Route For ${mode.charAt(0).toUpperCase() + mode.slice(1)}` :
                   index === 2 ? `3rd Best Route For ${mode.charAt(0).toUpperCase() + mode.slice(1)}` :
                   `${index + 1}th Best Route For ${mode.charAt(0).toUpperCase() + mode.slice(1)}`}
                </Text>
              </View>
              {selectedRouteId === item.route_id && (
                <Icon name="check" size={24} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          )}
        />
      </View>
    );
  };

  // Function to render route markers
  const renderRouteMarkers = () => {
    console.log('=== RENDER ROUTE MARKERS DEBUG ===');
    console.log('selectedRouteId:', selectedRouteId);
    console.log('routes length:', routes.length);

    if (!selectedRouteId || !routes.length) {
      console.log('Cannot render markers: no selected route or routes');
      return null;
    }

    const selectedRoute = routes.find(r => r.route_id === selectedRouteId);
    console.log('Selected route found:', !!selectedRoute);
    
    if (!selectedRoute?.geometry?.coordinates?.length) {
      console.log('Cannot render markers: no coordinates in selected route');
      console.log('Route geometry:', selectedRoute?.geometry);
      return null;
    }

    const startCoord = selectedRoute.geometry.coordinates[0];
    const endCoord = selectedRoute.geometry.coordinates[selectedRoute.geometry.coordinates.length - 1];
    
    console.log('Start coordinates:', startCoord);
    console.log('End coordinates:', endCoord);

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
              onLoad={() => console.log('Start pin image loaded')}
              onError={(error) => console.error('Error loading start pin:', error)}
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
              onLoad={() => console.log('End pin image loaded')}
              onError={(error) => console.error('Error loading end pin:', error)}
            />
          </View>
        </MapboxGL.PointAnnotation>
      </>
    );
  };

  const startLocationUpdates = async () => {
    try {
      // Request permission for location updates
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Permission to access location was denied');
        return;
      }

      // Start watching location with high accuracy
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 5, // Update every 5 meters
          timeInterval: 1000, // Update every second
        },
        (location) => {
          const { latitude, longitude } = location.coords;
          setCurrentLocation({
            latitude,
            longitude,
            timestamp: location.timestamp
          });

          // Update camera position if in GPS mode
          if (cameraRef.current && isGpsMode) {
            cameraRef.current.setCamera({
              centerCoordinate: [longitude, latitude],
              zoomLevel: 15,
              animationDuration: 0
            });
          }
        }
      );
    } catch (error) {
      console.error('Error starting location updates:', error);
    }
  };

  // Add function to cleanup location subscription
  const cleanupLocationSubscription = () => {
    try {
      if (locationSubscriptionRef.current && typeof locationSubscriptionRef.current.remove === 'function') {
        locationSubscriptionRef.current.remove();
      }
      locationSubscriptionRef.current = null;
    } catch (error) {
      console.error('Error cleaning up location subscription:', error);
    }
  };

  if (error) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center">
        <Text className="text-red-500">
          {error.includes('Network error') ? 'Network error. Please check your internet connection.' : `Error: ${error}`}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1">
      <StatusBar backgroundColor="#FFFFFF" style="dark" />
      
      {/* Mode Selection Bar */}
      {routes.length > 0 && (
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'best' && styles.activeTabButton
            ]}
            onPress={handleBestTabClick}
          >
            <Icon
              name="star"
              size={24}
              color={activeTab === 'best' ? '#FFFFFF' : '#666666'}
            />
            <Text style={[
              styles.tabButtonText,
              activeTab === 'best' && styles.activeTabButtonText
            ]}>
              Best
            </Text>
          </TouchableOpacity>

          {tabOrder.map((mode, index) => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.tabButton,
                activeTab === mode && styles.activeTabButton
              ]}
              onPress={() => handleTabSelect(mode)}
            >
              <Icon
                name={
                  mode === 'walking'
                    ? 'directions-walk'
                    : mode === 'cycling'
                    ? 'directions-bike'
                    : mode === 'motorcycle'
                    ? 'two-wheeler'
                    : 'directions-car'
                }
                size={24}
                color={activeTab === mode ? '#FFFFFF' : '#666666'}
              />
              <Text style={[
                styles.tabButtonText,
                activeTab === mode && styles.activeTabButtonText
              ]}>
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Mode Dropdowns */}
      {routes.length > 0 && (
        <>
          <ModeDropdown mode="walking" routes={getRoutesForTab('walking')} />
          <ModeDropdown mode="driving" routes={getRoutesForTab('driving')} />
          <ModeDropdown mode="cycling" routes={getRoutesForTab('cycling')} />
          <ModeDropdown mode="motorcycle" routes={getRoutesForTab('motorcycle')} />
        </>
      )}

      {/* Best Routes Dropdown */}
      {showBestRoutesDropdown && (
        <View style={styles.bestRoutesDropdown}>
          <FlatList
            data={routes.slice(0, 3)} // Only show first 3 routes
            keyExtractor={(item) => item.route_id.toString()}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[
                  styles.bestRouteItem,
                  selectedBestRoute?.route_id === item.route_id && styles.selectedBestRoute
                ]}
                onPress={() => handleBestRouteSelect(item)}
              >
                <View style={styles.bestRouteContent}>
                  <Icon
                    name={
                      (item.profile || '').toLowerCase() === 'walking' || (item.profile || '').toLowerCase() === 'foot'
                        ? 'directions-walk'
                        : (item.profile || '').toLowerCase() === 'cycling' || (item.profile || '').toLowerCase() === 'bicycle'
                        ? 'directions-bike'
                        : (item.profile || '').toLowerCase() === 'motorcycle'
                        ? 'two-wheeler'
                        : 'directions-car'
                    }
                    size={20}
                    color={selectedBestRoute?.route_id === item.route_id ? '#FFFFFF' : '#666666'}
                  />
                  <Text style={[
                    styles.bestRouteText,
                    selectedBestRoute?.route_id === item.route_id && styles.selectedBestRouteText
                  ]}>
                    {index === 0 ? 'Best Route' : 
                     index === 1 ? '2nd Best Route' :
                     index === 2 ? '3rd Best Route' :
                     `${index + 1}th Best Route`}
                  </Text>
                </View>
                {selectedBestRoute?.route_id === item.route_id && (
                  <Icon name="check" size={24} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      )}
      
      {/* Map Container */}
      <View className="flex-1">
        <MapboxGL.MapView
          ref={mapRef}
          style={styles.map}
          styleURL={useOfflineMap ? MapboxGL.StyleURL.Street : MapboxGL.StyleURL.Street}
          onDidFinishLoadingMap={onMapReady}
          onDidFailLoadingMap={onMapError}
          key={mapKey}
        >
          <MapboxGL.Camera
            ref={cameraRef}
            followUserLocation={true}
            followUserMode={isNavigating ? "course" : "normal"}
            followZoomLevel={zoomLevel}
            followPitch={isNavigating ? 60 : (is3DView ? 60 : 0)}
            heading={heading}
          />
          <MapboxGL.UserLocation
            ref={userLocationRef}
            visible={true}
            animated={true}
          />
          
          {/* Only render markers when map is ready */}
          {isMapReady && isMapInitialized && (
            <>
          {/* Start and Destination Markers */}
          {selectedRouteId && routes.find(r => r.route_id === selectedRouteId)?.geometry?.coordinates && (
            <>
              {/* Start Marker */}
              <MapboxGL.PointAnnotation
                id="start-marker"
                coordinate={routes.find(r => r.route_id === selectedRouteId).geometry.coordinates[0]}
                anchor={{ x: 0.5, y: 1 }}
              >
                <View style={styles.markerContainer}>
                  <Image 
                    source={images.startPin}
                    style={styles.pinImage}
                    onLoad={() => console.log('Start pin image loaded successfully')}
                    onError={(error) => console.error('Error loading start pin:', error)}
                  />
                </View>
              </MapboxGL.PointAnnotation>

              {/* End Marker */}
              <MapboxGL.PointAnnotation
                id="end-marker"
                coordinate={routes.find(r => r.route_id === selectedRouteId).geometry.coordinates[
                  routes.find(r => r.route_id === selectedRouteId).geometry.coordinates.length - 1
                ]}
                anchor={{ x: 0.5, y: 1 }}
              >
                <View style={styles.markerContainer}>
                  <Image 
                    source={images.endPin}
                    style={styles.pinImage}
                    onLoad={() => console.log('End pin image loaded successfully')}
                    onError={(error) => console.error('Error loading end pin:', error)}
                  />
                </View>
              </MapboxGL.PointAnnotation>
            </>
          )}
          
          {/* Display only the selected route */}
              {selectedRouteId && (
                <>
                  {(() => {
                    const selectedRoute = routes.find(r => r.route_id === selectedRouteId);
                    if (!selectedRoute?.geometry?.coordinates) return null;
                    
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
                      
                      // Check if user is off route (more than 50 meters away)
                      const isOffRoute = minDistance > 0.0005; // roughly 50 meters

                      // If off route, show dotted line to nearest point
                      if (isOffRoute) {
                        return (
                          <>
                            {/* Main route line */}
              <MapboxGL.ShapeSource
                              id="main-route"
                shape={{
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                                  coordinates: routeCoords
                  }
                }}
              >
                <MapboxGL.LineLayer
                                id="main-route-line"
                  style={{
                                  lineColor: '#4CAF50',
                                  lineWidth: 4,
                    lineCap: 'round',
                                  lineJoin: 'round',
                                  lineOpacity: 0.8
                  }}
                />
              </MapboxGL.ShapeSource>

                            {/* Dotted connection line */}
                            <MapboxGL.ShapeSource
                              id="connection-to-route"
                              shape={{
                                type: 'Feature',
                                properties: {},
                                geometry: {
                                  type: 'LineString',
                                  coordinates: [
                                    [currentLocation.longitude, currentLocation.latitude],
                                    routeCoords[closestPointIndex]
                                  ]
                                }
                              }}
                            >
                              <MapboxGL.LineLayer
                                id="connection-line"
                                style={{
                                  lineColor: '#4CAF50',
                                  lineWidth: 3,
                                  lineDasharray: [3, 3],
                                  lineCap: 'round',
                                  lineJoin: 'round',
                                  lineOpacity: 0.6
                                }}
                              />
                            </MapboxGL.ShapeSource>
                    </>
                  );
                }
                    }

                    // Get remaining route coordinates
                    const remainingCoords = currentLocation ? [
                      [currentLocation.longitude, currentLocation.latitude],
                      ...routeCoords.slice(closestPointIndex + 1)
                    ] : routeCoords;

            return (
                      <>
                        {/* Completed portion of route (dimmed) */}
                        {currentLocation && closestPointIndex > 0 && (
          <MapboxGL.ShapeSource
                            id="completed-route"
            shape={{
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                                coordinates: routeCoords.slice(0, closestPointIndex + 1)
              }
            }}
          >
            <MapboxGL.LineLayer
                              id="completed-route-line"
              style={{
                                lineColor: '#9E9E9E',
                                lineWidth: 4,
                lineCap: 'round',
                                lineJoin: 'round',
                                lineOpacity: 0.3
              }}
            />
          </MapboxGL.ShapeSource>
                        )}

                        {/* Remaining route (bright) */}
                        <MapboxGL.ShapeSource
                          id="remaining-route"
                          shape={{
                            type: 'Feature',
                            properties: {},
                            geometry: {
                              type: 'LineString',
                              coordinates: remainingCoords
                            }
                          }}
                        >
                          <MapboxGL.LineLayer
                            id="remaining-route-line"
                            style={{
                              lineColor: '#4CAF50',
                              lineWidth: 4,
                              lineCap: 'round',
                              lineJoin: 'round',
                              lineOpacity: 0.8
                            }}
                          />
                        </MapboxGL.ShapeSource>
                </>
              );
          })()}
        </>
      )}
            </>
          )}
        </MapboxGL.MapView>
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
                outputRange: [0, routes.length * 50]
              })
            }
          ]}
        >
          <FlatList
            data={routes}
            keyExtractor={(item) => item.route_id.toString()}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[
                  styles.routeButton,
                  selectedRouteId === item.route_id && { backgroundColor: '#f0f0f0' }
                ]}
                onPress={() => handleRouteSelect(item)}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeButtonText}>
                    {getRankingName(index)}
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
          style={[
            styles.deleteButton,
            { backgroundColor: '#ff4444' }
          ]}
          onPress={removeCurrentRoute}
          activeOpacity={0.7}
        >
          <Icon name="delete" size={24} color="white" />
          <Text style={styles.deleteButtonText}>Remove Route</Text>
        </TouchableOpacity>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <View style={[styles.dropdownList, { top: 70, maxHeight: 300 }]}>
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.place_id || item.osm_id || item.display_name}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.searchResultItem}
                onPress={() => handlePlaceSelect(item)}
              >
                <Text style={styles.searchResultTitle}>
                  {item.display_name.split(',')[0]}
                </Text>
                <Text style={styles.searchResultSubtitle}>
                  {item.address?.road ? `${item.address.road}, ` : ''}
                  {item.address?.suburb ? `${item.address.suburb}, ` : ''}
                  {item.address?.city ? `${item.address.city}, ` : ''}
                  {item.address?.state || ''}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* Right side controls */}
      <View
        style={{
          position: 'absolute',
          right: 24,
          top: '30%',
          zIndex: 20,
        }}
      >
        {/* Zoom Controls - Incorporated into one container */}
        <View 
          style={{ 
            width: 50,
            height: 100,
            backgroundColor: 'white',
            borderRadius: 8,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
            overflow: 'hidden',
          }}
        >
          <TouchableOpacity
            onPress={handleZoomIn}
            activeOpacity={0.7}
            style={{ 
              flex: 1, 
              justifyContent: 'center', 
              alignItems: 'center',
              borderBottomWidth: 1,
              borderBottomColor: '#E0E0E0',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#666666' }}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleZoomOut}
            activeOpacity={0.7}
            style={{ 
              flex: 1, 
              justifyContent: 'center', 
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#666666' }}>-</Text>
          </TouchableOpacity>
        </View>

        {/* Modern Location Button */}
        <TouchableOpacity
          onPress={panToCurrentLocation}
          activeOpacity={0.7}
          style={{
            width: 50,
            height: 50,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'white',
            borderRadius: 8,
            marginTop: 8,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
        >
          <Image 
            source={icons.locationindicator}
            style={{ width: 24, height: 24, tintColor: '#666666' }}
          />
        </TouchableOpacity>

        {/* Only show route-related buttons when a route is selected */}
        {selectedRouteId && (
          <>
            {/* Modern View Route Button */}
            <TouchableOpacity
              onPress={() => {
                const selectedRoute = [...sharedRoutes, ...routes].find(route => route.route_id === selectedRouteId);
                if (selectedRoute) {
                  zoomToRouteBounds(selectedRoute);
                }
              }}
              activeOpacity={0.7}
              style={{
                width: 50,
                height: 50,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'white',
                borderRadius: 8,
                marginTop: 8,
                shadowColor: '#000',
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <Image 
                source={icons.eye}
                style={{ width: 24, height: 24, tintColor: '#666666' }}
              />
            </TouchableOpacity>

            {/* Modern Delete Route Button */}
            <TouchableOpacity
              onPress={removeCurrentRoute}
              activeOpacity={0.7}
              style={{
                width: 50,
                height: 50,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'white',
                borderRadius: 8,
                marginTop: 8,
                shadowColor: '#000',
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <Image 
                source={icons.close}
                style={{ width: 24, height: 24, tintColor: '#666666' }}
              />
            </TouchableOpacity>
          </>
        )}
        
        {!isPanelOpen && (
          <TouchableOpacity
            onPress={openPanel}
            activeOpacity={0.7}
            style={{
              width: 50,
              height: 50,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'white',
              borderRadius: 8,
              marginTop: 8,
              shadowColor: '#000',
              shadowOffset: {
                width: 0,
                height: 2,
              },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,
              elevation: 5,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#666666' }}>↑</Text>
          </TouchableOpacity>
        )}
        
        {/* Offline mode toggle button */}
        <TouchableOpacity
          onPress={toggleOfflineMode}
          activeOpacity={0.7}
          style={{
            width: 50,
            height: 50,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: useOfflineMap ? '#333333' : 'white',
            borderRadius: 8,
            marginTop: 8,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}
        >
          <Text style={{ fontSize: 20, color: useOfflineMap ? 'white' : '#666666' }}>
            {useOfflineMap ? '📱' : '🌐'}
          </Text>
        </TouchableOpacity>
      </View> 

      {/* Outside click area */}
      {isPanelOpen && (
        <TouchableOpacity
          activeOpacity={1}
          onPress={handleOutsideClick}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: panelHeight,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            zIndex: 998,
          }}
        />
      )}

      {/* Bottom Panel */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          transform: [{
            translateY: panelAnimation.interpolate({
              inputRange: [0, 1],
              outputRange: [0, panelHeight],
            })
          }],
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: panelHeight,
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: 'black',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          zIndex: 999,
          elevation: 5,
          shadowColor: '#000',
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
            minHeight: 'auto'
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
                    {selectedMarkerDetails.details.road ? `${selectedMarkerDetails.details.road}, ` : ''}
                    {selectedMarkerDetails.details.suburb ? `${selectedMarkerDetails.details.suburb}, ` : ''}
                    {selectedMarkerDetails.details.city ? `${selectedMarkerDetails.details.city}, ` : ''}
                    {selectedMarkerDetails.details.state || ''}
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
                {specificLocation ? `Located in ${currentCity}` : `Currently viewing ${currentCity}`}
              </Text>
              
              {/* Display route information if a route is selected */}
              {selectedRouteId && (
                <View className="mt-4 mb-4 bg-white rounded-xl shadow-md border border-gray-100">
                  <View className="px-4 py-3 border-b border-gray-100">
                    <Text className="text-xl font-bold text-gray-800">Route Details</Text>
                  </View>
                  {[...sharedRoutes, ...routes]
                    .filter(route => route.route_id === selectedRouteId)
                    .map((route, index) => (
                      <View key={index} className="p-4">
                        {/* Distance and Time Row */}
                        <View className="flex-row justify-between mb-4">
                          <View className="items-center flex-1 pr-2">
                            <Text className="text-sm text-gray-500 mb-1">Distance</Text>
                            <Text className="text-lg font-semibold text-gray-800">
                              {route.distance?.toFixed(1)} km
                            </Text>
                          </View>
                          <View className="items-center flex-1 pl-2 border-l border-gray-200">
                            <Text className="text-sm text-gray-500 mb-1">Est. Time</Text>
                            <Text className="text-lg font-semibold text-gray-800">
                              {formatDuration(route.duration)}
                            </Text>
                          </View>
                        </View>

                        {/* Location Details */}
                        <View>
                          {/* Starting Point */}
                          <View className="mb-3">
                            <Text className="text-sm text-gray-500 mb-1">Starting Point</Text>
                            <View className="flex-row items-center">
                              <View className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                              <Text className="text-base font-medium text-gray-800 flex-1 flex-wrap">
                                {route.startLocation || 'Starting Location'}
                              </Text>
                            </View>
                          </View>

                          {/* Destination */}
                          <View>
                            <Text className="text-sm text-gray-500 mb-1">Destination</Text>
                            <View className="flex-row items-center">
                              <View className="w-2 h-2 rounded-full bg-red-500 mr-2" />
                              <Text className="text-base font-medium text-gray-800 flex-1 flex-wrap">
                                {route.endLocation || 'Destination'}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {/* Route Profile */}
                        <View className="mt-4">
                          <Text className="text-sm text-gray-500 mb-1">Mode</Text>
                          <Text className="text-base font-medium text-gray-800">
                            {route.profile || 'Standard'}
                          </Text>
                        </View>

                        {/* Navigation Instructions */}
                        <View className="mt-6">
                          <Text className="text-sm font-semibold text-gray-700 mb-2">Turn-by-Turn Navigation</Text>
                          <View className="bg-white rounded-lg border border-gray-200">
                            {navigationInstructions.length > 0 ? (
                              navigationInstructions.map((instruction, idx) => (
                                <View key={idx} className="flex-row items-start p-3 border-b border-gray-100">
                                  <View className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center mr-3">
                                    <Text className="text-blue-600 font-bold text-2xl" style={{ fontSize: 24 }}>
                                      {instruction.type === 'arrival' ? '★' : instruction.icon}
                                    </Text>
                                  </View>
                                  <View className="flex-1">
                                    <Text className="text-base font-medium text-gray-800">
                                      {instruction.text.replace(instruction.icon, '')}
                                    </Text>
                                  </View>
                                </View>
                              ))
                            ) : (
                              <View className="p-4">
                                <Text className="text-gray-500 text-center">No navigation instructions available</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              )}

              {nearbySensors.length > 0 && (
                <View style={{ marginBottom: 12, padding: 8, backgroundColor: '#fff3cd', borderRadius: 8 }}>
                  <Text style={{ color: '#856404', fontWeight: 'bold', marginBottom: 4 }}>
                    Warning: Route passes near flood sensors
                  </Text>
                  <Text style={{ color: '#856404' }}>
                    Please be cautious. The following sensors are nearby:
                  </Text>
                  {nearbySensors.map((sensor, index) => (
                    <Text key={index} style={{ color: '#856404', marginTop: 2 }}>
                      • {sensor.name} ({sensor.type === 'street' ? 'Street' : 'Waterway'} sensor)
                    </Text>
                  ))}
                </View>
              )}
              {gpsLocationDetails && !specificLocation && (
                <>
                  <Text className="text-sm text-gray-500 mb-1">
                    {gpsLocationDetails.road ? `${gpsLocationDetails.road}, ` : ''}
                    {gpsLocationDetails.suburb ? `${gpsLocationDetails.suburb}, ` : ''}
                    {gpsLocationDetails.city ? `${gpsLocationDetails.city}, ` : ''}
                    {gpsLocationDetails.state || ''}
                  </Text>
                  {gpsLocationDetails.type && (
                    <Text className="text-xs text-gray-400 capitalize">
                      Type: {gpsLocationDetails.type.replace('_', ' ')}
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
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: routes.find(r => r.route_id === selectedRouteId)?.geometry?.coordinates || []
            }
          }}
        >
          <MapboxGL.LineLayer
            id="route-line"
            style={{
              lineColor: '#4CAF50',
              lineWidth: 4,
              lineCap: 'round',
              lineJoin: 'round',
              lineOpacity: 0.8
            }}
          />
        </MapboxGL.ShapeSource>
      )}

      {/* Dotted line when off route */}
      {showRoutes && selectedRouteId && currentLocation && (
        <MapboxGL.ShapeSource
          id="connection-line-source"
          shape={{
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [currentLocation.longitude, currentLocation.latitude],
                (routes.find(r => r.route_id === selectedRouteId)?.geometry?.coordinates || [])[
                  getClosestRouteIndex(
                    routes.find(r => r.route_id === selectedRouteId)?.geometry?.coordinates || [],
                    currentLocation
                  )
                ]
              ]
            }
          }}
        >
          <MapboxGL.LineLayer
            id="connection-line"
            style={{
              lineColor: '#4CAF50',
              lineWidth: 3,
              lineDasharray: [3, 3],
              lineCap: 'round',
              lineJoin: 'round',
              lineOpacity: 0.6
            }}
          />
        </MapboxGL.ShapeSource>
      )}

      {/* Add Navigation Controls */}
      {selectedRouteId && (
        <View style={styles.navigationControls}>
          {!isNavigating ? (
            <TouchableOpacity
              style={styles.navigationButton}
              onPress={startNavigation}
            >
              <Icon name="navigation" size={24} color="white" />
              <Text style={styles.navigationButtonText}>Start Navigation</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.stopNavigationButton}
              onPress={stopNavigation}
            >
              <Icon name="stop" size={24} color="white" />
              <Text style={styles.navigationButtonText}>Stop Navigation</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Navigation Info Panel */}
      {isNavigating && (
        <View style={styles.navigationInfo}>
          <Text style={styles.nextInstruction}>
            {nextInstruction?.text || 'Calculating next instruction...'}
          </Text>
          {distanceToNextTurn && (
            <Text style={styles.distanceText}>
              {Math.round(distanceToNextTurn)}m to next turn
            </Text>
          )}
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill,
                { width: `${currentProgress}%` }
              ]} 
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  searchBar: {
    position: 'absolute',
    top: 30,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    elevation: 5,
    zIndex: 1,
    marginTop: 20,
  },
  markerContainer: {
    width: 40,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  sensorCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#000',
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
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 30,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#4A90E2',
    position: 'absolute',
    top: 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gpsIconContainer: {
    position: 'absolute',
    top: -8,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsIconOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4A90E2',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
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
    backgroundColor: '#FFFFFF',
  },
  shadow: {
    width: 0,
    height: 0,
    borderLeftWidth: 20,
    borderRightWidth: 20,
    borderBottomWidth: 40,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'rgba(0, 0, 0, 0.2)',
    position: 'absolute',
    top: 5,
    zIndex: -1,
  },
  compassContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassArrow: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'red',
    transform: [{ rotate: '180deg' }],
    marginTop: -5,
  },
  dropdownButton: {
    position: 'absolute',
    top: 95,
    left: 20,
    right: 20,
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: 12,
    elevation: 5,
    zIndex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  dropdownButtonText: {
    fontSize: 14,
    color: 'black',
    fontWeight: '500',
  },
  dropdownList: {
    position: 'absolute',
    top: 145,
    left: 28,
    right: 28,
    backgroundColor: 'white',
    borderRadius: 10,
    elevation: 10,
    overflow: 'hidden',
    zIndex: 1,
    borderWidth: 1,
    borderColor: '#eee',
  },
  routeButton: {
    padding: 12,
    height: 50,
    backgroundColor: '#ffffff',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  routeButtonText: {
    fontSize: 14,
    color: 'black',
    fontWeight: '500',
  },
  routeButtonSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  deleteButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 10,
    elevation: 5,
    zIndex: 1,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  currentLocationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    borderRadius: 10,
    elevation: 5,
  },
  iconContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'black',
  },
  downloadsButton: {
    backgroundColor: '#e4e4e4',
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  downloadsButtonText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  downloadsPanel: {
    position: 'absolute',
    top: 100,
    right: 20,
    width: 300,
    height: 400,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  downloadsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  savedRouteItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  savedRouteTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  savedRouteDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  offlineIndicator: {
    position: 'absolute',
    top: 20,
    left: 20,
    backgroundColor: '#ff4444',
    padding: 8,
    borderRadius: 4,
  },
  offlineText: {
    color: 'white',
    fontWeight: 'bold',
  },
  pinContainer: {
    width: 30,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinHead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
    borderWidth: 3,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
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
    backgroundColor: 'white',
  },
  pinStem: {
    width: 6,
    height: 20,
    backgroundColor: '#4CAF50',
    marginTop: -2,
    borderRadius: 3,
    shadowColor: '#000',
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
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  startMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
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
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  markerShadow: {
    position: 'absolute',
    bottom: 0,
    width: 32,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    transform: [{ scaleX: 1.5 }],
    zIndex: 0,
  },
  pinImage: {
    width: 40,
    height: 50,
    resizeMode: 'contain',
    zIndex: 1000,
  },
  tabBar: {
    position: 'absolute',
    top: 45,
    left: 28,
    right: 28,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
    height: 60, // Increased height
  },
  tabButton: {
    flex: 1,
    height: 60, // Increased height
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  activeTabButton: {
    backgroundColor: '#A3C744',
  },
  tabButtonText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  activeTabButtonText: {
    color: '#FFFFFF',
  },
  tabNumber: {
    fontSize: 10,
    color: '#FFFFFF',
    backgroundColor: '#A3C744',
    paddingHorizontal: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  offlineButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    elevation: 5,
    zIndex: 1000,
  },
  offlineButtonText: {
    color: 'white',
    marginLeft: 8,
    fontWeight: '500',
  },
  destinationPinContainer: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationPin: {
    width: 30,
    height: 45,
    backgroundColor: '#4CAF50',
    borderRadius: 20,
    transform: [
      { translateY: -22.5 },
      { rotateZ: '45deg' },
      { scale: 1 }
    ],
    borderWidth: 3,
    borderColor: '#263238',
    shadowColor: '#000',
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
    backgroundColor: 'white',
    borderRadius: 4,
    transform: [{ rotateZ: '-45deg' }],
  },
  navigationControls: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  navigationButton: {
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  stopNavigationButton: {
    backgroundColor: '#FF4444',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  navigationButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  navigationInfo: {
    position: 'absolute',
    bottom: 180,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  nextInstruction: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  distanceText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
  bestRoutesDropdown: {
    position: 'absolute',
    top: 160,
    left: 28,
    right: 28,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
    maxHeight: 300,
  },
  bestRouteItem: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  selectedBestRoute: {
    backgroundColor: '#A3C744',
  },
  bestRouteContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bestRouteText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666666',
  },
  selectedBestRouteText: {
    color: '#FFFFFF',
  },
  modeDropdown: {
    position: 'absolute',
    left: 28,
    right: 28,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
    maxHeight: 300,
  },
  modeRouteItem: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  selectedModeRoute: {
    backgroundColor: '#A3C744',
  },
  modeRouteContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modeRouteText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666666',
  },
  selectedModeRouteText: {
    color: '#FFFFFF',
  },
  bestRouteSubText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
});
export default ExploreMaps;


