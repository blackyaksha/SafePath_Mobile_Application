import React, { useState, useEffect, useRef, useId } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  ScrollView,
  RefreshControl,
  Platform,
  Alert,
} from "react-native";

import * as Device from "expo-device";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, supabaseUrl, supabaseKey } from "../../utils/client";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import { images } from "../../constants";
import { router } from "expo-router";
import * as Location from "expo-location";

const Notification = () => {
  const [notificationsState, setNotificationsState] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [fetchedRoutes, setFetchedRoutes] = useState([]); // State to hold fetched routes
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expoPushToken, setExpoPushToken] = useState("");
  const [channels, setChannels] = useState([]);
  const [lastNotificationTime, setLastNotificationTime] = useState();
  const processedRouteIdsRef = useRef(new Set());
  const notificationLockRef = useRef(false);
  const [notificationCount, setNotificationCount] = useState(0);

  // Configure notification handler
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    }),
  });

  // Function to check if a route is new (received within the last 30 seconds)
  const isNewRoute = (routeTime, routeId) => {
    const routeDate = new Date(routeTime);
    const currentDate = new Date();
    const timeDifference = currentDate - routeDate;

    // Log detailed timing information
    console.log("\n=== ROUTE TIMING ANALYSIS ===");
    console.log("Route ID:", routeId);
    console.log("Route Created At:", routeDate.toISOString());
    console.log("Current Time:", currentDate.toISOString());
    console.log("Time Difference (ms):", timeDifference);
    console.log("Is Within Time Window:", timeDifference <= 30000);
    console.log(
      "Has Been Processed:",
      processedRouteIdsRef.current.has(routeId)
    );

    return (
      timeDifference <= 30000 && !processedRouteIdsRef.current.has(routeId)
    );
  };

  // Function to send a push notification
  const sendPushNotification = async (title, body, routeId) => {
    // Use a lock to prevent concurrent notifications
    if (notificationLockRef.current) {
      console.log("\n=== NOTIFICATION SKIPPED ===");
      console.log("Reason: Notification lock is active");
      return;
    }

    const currentTime = new Date().getTime();

    // Check if we've sent a notification in the last 15 seconds
    if (lastNotificationTime && currentTime - lastNotificationTime < 15000) {
      console.log("\n=== NOTIFICATION SKIPPED ===");
      console.log("Reason: Too soon after last notification");
      console.log(
        "Last Notification Time:",
        new Date(lastNotificationTime).toISOString()
      );
      console.log("Current Time:", new Date(currentTime).toISOString());
      console.log("Time Since Last (ms):", currentTime - lastNotificationTime);
      return;
    }

    // Check if this route has already been processed
    if (processedRouteIdsRef.current.has(routeId)) {
      console.log("\n=== NOTIFICATION SKIPPED ===");
      console.log("Reason: Route already processed");
      console.log("Route ID:", routeId);
      return;
    }

    // Set the lock
    notificationLockRef.current = true;

    try {
      console.log("\n=== SENDING PUSH NOTIFICATION ===");
      console.log("Time:", new Date().toISOString());
      console.log("Route ID:", routeId);
      console.log("Title:", title);
      console.log("Body:", body);
      console.log("Expo Push Token:", expoPushToken);

      if (!expoPushToken) {
        throw new Error("No Expo push token available");
      }

      // Send notification through Supabase Edge Function
      const response = await fetch(
        `${supabaseUrl}/functions/v1/send-notification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            routeId,
            title,
            body,
            userId: "current_user", // Replace with actual user ID
            pushToken: expoPushToken, // Add the push token to the request
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Notification server error:", {
          status: response.status,
          statusText: response.statusText,
          error: errorText,
        });
        throw new Error(
          `HTTP error! status: ${response.status}, message: ${errorText}`
        );
      }

      const result = await response.json();
      console.log("Notification sent successfully:", result);

      // Update states atomically
      setLastNotificationTime(currentTime);
      processedRouteIdsRef.current.add(routeId);
    } catch (error) {
      console.error("Error sending notification:", error);

      // Fallback to local notification if server fails
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: title,
            body: body,
            data: { routeId: routeId },
            sound: "default",
            priority: "high",
            badge: 1,
            android: {
              channelId: "default",
              priority: "high",
              vibrate: [0, 250, 250, 250],
              color: "#4CAF50",
              icon: "splash-icon",
              largeIcon: "splash-icon",
              pressAction: {
                id: "default",
              },
            },
            ios: {
              sound: true,
              badge: 1,
              _displayInForeground: true,
              interruptionLevel: "timeSensitive",
            },
          },
          trigger: null,
        });
        console.log("Local notification scheduled successfully");
      } catch (localError) {
        console.error("Error scheduling local notification:", localError);
      }
    } finally {
      // Release the lock
      notificationLockRef.current = false;
    }
  };

  // Function to get the user's current location and update in the supabase
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.error("Permission to access location was denied");
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setCurrentLocation(location.coords);
      console.log("current location", location);
      let userId = SecureStore && (await SecureStore.getItemAsync("user_id"));

      if (location && userId) {
        // Update user's location in Supabase
        const { error } = await supabase
          .from("user_devices")
          .update({ last_known_location: JSON.stringify(location.coords) })
          .eq("user_id", userId);

        if (error) {
          console.error("Error updating user location:", error);
        } else {
          console.log("User location updated successfully");
        }
      }
      console.log(
        `Current Location Set: [${location.coords.longitude}, ${location.coords.latitude}]`
      ); // Simplified log
    } catch (error) {
      console.error("Error getting location:", error);
    }
  };

  // Function to fetch routes from Supabase
  const fetchRoutes = async () => {
    try {
      setError(null);
      setIsLoading(true);

      const { data, error } = await supabase.from("Routes").select("*"); // Adjust the select statement based on your table structure

      if (error) {
        throw error;
      }

      console.log("Fetched Routes:", data); // Log fetched routes to verify structure
      setFetchedRoutes(data); // Assuming the response has a 'routes' field
    } catch (error) {
      console.error("Error fetching routes:", error);
      setError(
        "Failed to fetch routes. Please check your connection and try again."
      );
      setFetchedRoutes([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Function to calculate distance between two coordinates
  const getDistance = (loc1, loc2) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371e3; // Radius of the Earth in meters
    const lat1 = loc1.latitude;
    const lon1 = loc1.longitude;
    const lat2 = loc2.latitude;
    const lon2 = loc2.longitude;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  // Function to fetch notifications based on proximity
  const fetchNotifications = async () => {
    try {
      setError(null);
      setIsLoading(true);

      console.log("\n=== STARTING NOTIFICATION FETCH ===");
      console.log("Time:", new Date().toISOString());

      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split("T")[0];

      const { data: routeOptimizations, error } = await supabase
        .from("Route_Optimizations")
        .select(
          `
          id,
          start_location,
          destination,
          created_at,
          Routes (
            id,
            route_number,
            profile,
            eta,
            distance,
            waypoints
          )
        `
        )
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      if (!routeOptimizations || routeOptimizations.length === 0) {
        console.log("No route optimizations found");
        setNotificationsState([]);
        return;
      }

      // Filter optimizations to only include those from today
      const todayOptimizations = routeOptimizations.filter((optimization) => {
        const optimizationDate = new Date(optimization.created_at)
          .toISOString()
          .split("T")[0];
        return optimizationDate === today;
      });

      // Process each route optimization
      const processedRoutes = todayOptimizations
        .map((optimization) => {
          // Get the first route for this optimization
          const firstRoute = optimization.Routes?.[0];

          if (!firstRoute) {
            console.warn("No routes found for optimization:", optimization.id);
            return null;
          }

          // Process waypoints
          let waypoints = [];
          try {
            if (typeof firstRoute.waypoints === "string") {
              const cleanWaypoints = firstRoute.waypoints.replace(/^"|"$/g, "");
              waypoints = JSON.parse(cleanWaypoints);
            } else if (Array.isArray(firstRoute.waypoints)) {
              waypoints = firstRoute.waypoints;
            }

            // Validate waypoints
            if (!Array.isArray(waypoints)) {
              console.error(
                "Invalid waypoints format for route:",
                firstRoute.id
              );
              waypoints = [];
            }
          } catch (parseError) {
            console.error(
              "Error parsing waypoints for route:",
              firstRoute.id,
              parseError
            );
            waypoints = [];
          }

          // Calculate distance from user if location is available
          let distanceFromUser = null;
          if (currentLocation && waypoints.length > 0) {
            const firstWaypoint = waypoints[0];
            distanceFromUser =
              getDistance(currentLocation, {
                latitude: firstWaypoint[1],
                longitude: firstWaypoint[0],
              }) / 1000; // Convert to kilometers
          }

          return {
            id: optimization.id,
            start_location: optimization.start_location,
            destination: optimization.destination,
            created_at: optimization.created_at,
            distanceFromUser: distanceFromUser,
            Routes: [
              {
                id: firstRoute.id,
                route_number: firstRoute.route_number,
                profile: firstRoute.profile,
                eta: firstRoute.eta,
                distance: firstRoute.distance,
                waypoints: waypoints,
              },
            ],
          };
        })
        .filter((route) => {
          // Filter out routes that are null or within 1.5 km
          if (route === null) return false;
          if (route.distanceFromUser === null) return true; // Keep routes if we can't calculate distance
          return route.distanceFromUser <= 1.5; // Only keep routes within 1.5 km
        });

      // Group notifications by optimization ID
      const groupedNotifications = processedRoutes.map((route) => ({
        id: route.id,
        title: "Evacuation Routes Available",
        body: "New evacuation routes have been generated",
        route_optimization_id: route.id,
        route_count: 1,
        destinations: [
          {
            latitude:
              route.Routes[0].waypoints[
                route.Routes[0].waypoints.length - 1
              ][1],
            longitude:
              route.Routes[0].waypoints[
                route.Routes[0].waypoints.length - 1
              ][0],
          },
        ],
        created_at: route.created_at,
        isNew: isNewRoute(route.created_at, route.id),
      }));

      // Check for new routes and send push notification only for new ones
      const newRoutes = groupedNotifications.filter(
        (notification) => notification.isNew
      );

      if (newRoutes.length > 0) {
        // Send notification for each new route
        newRoutes.forEach((route) => {
          sendPushNotification(
            "New Evacuation Routes Available",
            "New evacuation routes have been generated",
            route.id
          );
        });
      }

      setNotificationsState(groupedNotifications);
    } catch (error) {
      console.error("\n=== ERROR IN NOTIFICATION FETCH ===");
      console.error("Error:", error);
      setError(
        "Failed to fetch notifications. Please check your connection and try again."
      );
      setNotificationsState([]);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchRoutes(); // Fetch routes again
    await fetchNotifications(); // Fetch notifications again
    setIsRefreshing(false);
  };

  useEffect(() => {
    getCurrentLocation(); // Get user's current location
    fetchRoutes(); // Fetch routes when the component mounts
  }, []);

  useEffect(() => {
    if (currentLocation && fetchedRoutes.length > 0) {
      console.log("Current location is set, fetching notifications..."); // Log to confirm location is set
      fetchNotifications(); // Fetch notifications when current location is set
    }
  }, [currentLocation, fetchedRoutes]); // Add fetchedRoutes as a dependency

  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotifications(); // Fetch notifications every 1 minute
    }, 60000); // 1 minute interval

    return () => clearInterval(interval); // Cleanup on unmount
  }, [currentLocation, fetchedRoutes]);

  useEffect(() => {
    // Register for push notifications when component mounts

    function getPushToken() {
      try {
        let pushToken = SecureStore && SecureStore.getItem("push_token");
        if (pushToken) {
          setExpoPushToken(pushToken);
        }
      } catch (err) {
        console.log(err);
      }
    }
    getPushToken();

    // Set up notification listener
    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log("Notification received:", notification);
      }
    );

    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification response received:", response);
      });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }, []);

  useEffect(() => {
    // Create notification channel for Android
    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#4CAF50",
      });
    }
  }, []);

  // Add cleanup for processed routes
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      // Clear processed routes older than 5 minutes
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const newSet = new Set();
      processedRouteIdsRef.current.forEach((id) => {
        if (id.timestamp > fiveMinutesAgo) {
          newSet.add(id);
        }
      });
      processedRouteIdsRef.current = newSet;
    }, 60000); // Check every minute

    return () => clearInterval(cleanupInterval);
  }, []);

  const handleNotificationPress = async (notification) => {
    try {
      console.log("=== NOTIFICATION HANDLING ===");
      console.log(
        "Clicked notification with optimization ID:",
        notification.route_optimization_id
      );

      const { data, error } = await supabase
        .from("Routes")
        .select("*, Route_Optimizations!inner(*)")
        .eq("route_optimization_id", notification.route_optimization_id);

      if (error) {
        console.error("Error fetching routes:", error);
        return;
      }

      console.log(
        "Found routes:",
        data.map((r) => ({
          route_id: r.id,
          optimization_id: r.route_optimization_id,
          profile: r.profile,
        }))
      );

      if (data && data.length > 0) {
        // Process all routes without limiting to 3
        const routes = data.map((route) => {
          let waypoints = [];
          try {
            if (typeof route.waypoints === "string") {
              const cleanWaypoints = route.waypoints.replace(/^"|"$/g, "");
              waypoints = JSON.parse(cleanWaypoints);
            } else if (Array.isArray(route.waypoints)) {
              waypoints = route.waypoints;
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
              route.id,
              parseError
            );
            console.error("Waypoints content:", route.waypoints);
            waypoints = [];
          }

          return {
            route_id: route.id,
            optimization_id: route.route_optimization_id,
            geometry: { coordinates: waypoints },
            profile: route.profile || "driving",
            distance: parseFloat(route.distance || 0),
            duration: parseFloat(route.eta || 0),
            startLocation:
              route.Route_Optimizations?.start_location || "Starting Point",
            endLocation:
              route.Route_Optimizations?.destination || "Destination",
            created_at: route.created_at,
          };
        });

        // Use the first route for initial navigation
        const selectedRoute = routes[0];

        console.log("Navigating to explore-maps with routes:", {
          total_routes: routes.length,
          initial_route: {
            route_id: selectedRoute.route_id,
            optimization_id: selectedRoute.optimization_id,
            profile: selectedRoute.profile,
          },
        });

        try {
          // Stringify the route with proper type handling
          const routeJson = JSON.stringify(selectedRoute);

          // Add timestamp to force refresh when navigating to the same route
          router.replace({
            pathname: "/explore-maps",
            params: {
              selectedRoute: routeJson,
              action: "view",
              timestamp: Date.now(), // Add timestamp to force refresh
            },
          });
        } catch (stringifyError) {
          console.error(
            "Error stringifying route for navigation:",
            stringifyError
          );
          Alert.alert(
            "Error",
            "Could not process route data. Please try again."
          );
        }
      }
    } catch (error) {
      console.error("Error in handleNotificationPress:", error);
      Alert.alert("Error", "Could not load route. Please try again.");
    }
  };

  const fetchOptimizationRoutes = async (optimizationId) => {
    try {
      console.log("Fetching routes for optimization ID:", optimizationId);
      const { data, error } = await supabase
        .from("Routes")
        .select("*, Route_Optimizations!inner(*)")
        .eq("route_optimization_id", optimizationId);

      if (error) throw error;

      if (data && data.length > 0) {
        // Take the first 3 routes without sorting
        const topRoutes = data.slice(0, 3);

        console.log(
          "Routes for optimization ID:",
          optimizationId,
          topRoutes.map((r) => ({
            route_id: r.id,
            optimization_id: r.route_optimization_id,
            eta: r.eta,
          }))
        );

        const processedRoutes = topRoutes.map((r) => {
          let waypoints = [];
          try {
            // Handle the waypoints string format
            if (typeof r.waypoints === "string") {
              // Remove any extra quotes and parse the JSON
              const cleanWaypoints = r.waypoints.replace(/^"|"$/g, "");
              waypoints = JSON.parse(cleanWaypoints);
            } else if (Array.isArray(r.waypoints)) {
              waypoints = r.waypoints;
            }

            // Validate the waypoints format
            if (!Array.isArray(waypoints)) {
              console.error("Invalid waypoints format:", waypoints);
              waypoints = [];
            } else {
              // Validate each coordinate pair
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

          // Log the processed waypoints for debugging
          console.log(`Processed waypoints for route ${r.id}:`, {
            original: r.waypoints,
            parsed: waypoints,
            count: waypoints.length,
          });

          return {
            route_id: r.id,
            optimization_id: r.route_optimization_id,
            geometry: { coordinates: waypoints },
            profile: r.profile,
            distance: r.distance,
            duration: parseFloat(r.eta || 0),
            startLocation: r.Route_Optimizations?.start_location,
            endLocation: r.Route_Optimizations?.destination,
            isSharedRoute: r.id === initialRoute.route_id,
          };
        });

        // Set the routes and selected route ID
        setRoutes(processedRoutes);
        setSelectedRouteId(initialRoute.route_id);
        setSharedRoutes([]);
        setShowRoutes(true);

        // Log the selected route details
        const selectedRoute = processedRoutes.find(
          (r) => r.route_id === initialRoute.route_id
        );
        if (selectedRoute) {
          console.log("Selected route details:", {
            route_id: selectedRoute.route_id,
            optimization_id: selectedRoute.optimization_id,
            eta: selectedRoute.duration,
            waypoints_count: selectedRoute.geometry.coordinates.length,
          });
        }

        setTimeout(() => {
          if (selectedRoute) {
            zoomToRouteBounds(selectedRoute, true);
          }
        }, 300);
      }
    } catch (error) {
      console.error("Error fetching optimization routes:", error);
    }
  };

  // Function to handle route download
  const handleDownload = async (notification) => {
    try {
      console.log(
        "Downloading routes for optimization ID:",
        notification.route_optimization_id
      );

      // Fetch the route details
      const { data: routes, error } = await supabase
        .from("Routes")
        .select("*, Route_Optimizations!inner(*)")
        .eq("route_optimization_id", notification.route_optimization_id);

      if (error) throw error;

      if (routes && routes.length > 0) {
        // Get existing saved routes
        const existingRoutes = await AsyncStorage.getItem("savedRoutes");
        let savedRoutes = [];

        if (existingRoutes) {
          savedRoutes = JSON.parse(existingRoutes);
        }

        // Check if this optimization is already saved
        const optimizationExists = savedRoutes.some(
          (r) => r.route_optimization_id === notification.route_optimization_id
        );

        if (!optimizationExists) {
          // Process all routes into a single container
          const routeContainer = {
            id: notification.route_optimization_id, // Use optimization ID as the container ID
            title: notification.title,
            body: notification.body,
            route_optimization_id: notification.route_optimization_id,
            routes: [], // Array to hold all routes
            destinations: notification.destinations,
            savedAt: new Date().toISOString(),
            startLocation: routes[0].Route_Optimizations?.start_location,
            endLocation: routes[0].Route_Optimizations?.destination,
          };

          // Process each route
          for (const route of routes) {
            let waypoints = [];

            try {
              // Handle the waypoints string format
              if (typeof route.waypoints === "string") {
                const cleanWaypoints = route.waypoints.replace(/^"|"$/g, "");
                waypoints = JSON.parse(cleanWaypoints);
              } else if (Array.isArray(route.waypoints)) {
                waypoints = route.waypoints;
              }
            } catch (parseError) {
              console.error("Error parsing waypoints:", parseError);
              waypoints = [];
            }

            // Add route to container
            routeContainer.routes.push({
              id: route.id,
              waypoints: waypoints,
              profile: route.profile,
              distance: route.distance,
              duration: parseFloat(route.eta || 0),
            });
          }

          // Add new route container to the beginning of the array
          savedRoutes.unshift(routeContainer);

          // Save updated routes
          await AsyncStorage.setItem(
            "savedRoutes",
            JSON.stringify(savedRoutes)
          );
          Alert.alert("Success", "Routes saved successfully");
        } else {
          Alert.alert("Info", "These routes are already saved");
        }
      }
    } catch (error) {
      console.error("Error saving routes:", error);
      Alert.alert("Error", "Failed to save routes");
    }
  };

  // Update notification count when notifications change
  useEffect(() => {
    setNotificationCount(notificationsState.length);
  }, [notificationsState]);

  // Add clearAllNotifications function
  const clearAllNotifications = () => {
    Alert.alert(
      "Clear All Notifications",
      "Are you sure you want to clear all notifications?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            setNotificationsState([]);
            setNotificationCount(0);
          },
        },
      ]
    );
  };

  // Set up background notification handlers
  useEffect(() => {
    // Background notification handler
    const backgroundSubscription =
      Notifications.addNotificationResponseReceivedListener(
        async (response) => {
          const data = response.notification.request.content.data;
          if (data && data.routeId) {
            // Handle the notification in the background
            await handleNotificationPress({
              route_optimization_id: data.routeId,
              title: response.notification.request.content.title,
              body: response.notification.request.content.body,
            });
          }
        }
      );

    // Foreground notification handler
    const foregroundSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Notification received in foreground:", notification);
        // You can handle foreground notifications here if needed
      });

    return () => {
      Notifications.removeNotificationSubscription(backgroundSubscription);
      Notifications.removeNotificationSubscription(foregroundSubscription);
    };
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <StatusBar
        translucent={true}
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <View style={{ flex: 1 }}>
        <View style={styles.header}>
          <Image
            source={images.logo}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.fixedTitleContainer}>
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Notifications</Text>
            {notificationsState.length > 0 && (
              <TouchableOpacity
                style={styles.clearAllButton}
                onPress={clearAllNotifications}
              >
                <Text style={styles.clearAllButtonText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <ScrollView
          style={styles.notificationContainer}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={["#A3C744"]}
              tintColor="#A3C744"
              progressBackgroundColor="#ffffff"
            />
          }
          showsVerticalScrollIndicator={true}
          bounces={true}
          overScrollMode="always"
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          windowSize={5}
        >
          {error ? (
            <View style={styles.centerContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : notificationsState.length > 0 ? (
            notificationsState.map((notification, index) => {
              // Format the date and time
              const formatDateTime = (dateString) => {
                const date = new Date(dateString);
                return {
                  date: date.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  }),
                  time: date.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                  }),
                };
              };

              // Calculate time since received
              const getTimeSinceReceived = (dateString) => {
                const receivedDate = new Date(dateString);
                const now = new Date();
                const diffInSeconds = Math.floor((now - receivedDate) / 1000);

                if (diffInSeconds < 60) {
                  return `${diffInSeconds} seconds ago`;
                } else if (diffInSeconds < 3600) {
                  const minutes = Math.floor(diffInSeconds / 60);
                  return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
                } else if (diffInSeconds < 86400) {
                  const hours = Math.floor(diffInSeconds / 3600);
                  return `${hours} hour${hours > 1 ? "s" : ""} ago`;
                } else {
                  const days = Math.floor(diffInSeconds / 86400);
                  return `${days} day${days > 1 ? "s" : ""} ago`;
                }
              };

              const { date, time } = formatDateTime(
                notification.created_at || new Date()
              );
              const timeSinceReceived = getTimeSinceReceived(
                notification.created_at || new Date()
              );

              return (
                <TouchableOpacity
                  key={notification.id}
                  onPress={() => handleNotificationPress(notification)}
                >
                  <View style={styles.notificationBar}>
                    <View style={styles.notificationHeader}>
                      <View style={styles.notificationNumberContainer}>
                        <Text style={styles.notificationNumber}>
                          {index + 1}
                        </Text>
                      </View>
                      <Text style={styles.notificationTitle}>
                        {notification.title}
                      </Text>
                    </View>
                    <Text style={styles.notificationBody}>
                      {notification.body}
                    </Text>
                    <View style={styles.notificationFooter}>
                      <Text style={styles.dateTimeText}>
                        Received at: {date} at {time}
                      </Text>
                      <TouchableOpacity
                        style={styles.downloadButton}
                        onPress={() => handleDownload(notification)}
                      >
                        <Text style={styles.downloadButtonText}>Download</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.centerContainer}>
              <Text style={styles.noNotificationText}>
                {isLoading
                  ? "Loading notifications..."
                  : "No notifications yet"}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 10,
    marginRight: 20,
    marginTop: 20,
  },
  fixedTitleContainer: {
    backgroundColor: "white",
    paddingHorizontal: 15,
    paddingBottom: 15,
    zIndex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
  errorText: {
    fontSize: 16,
    color: "#ff0000",
    textAlign: "center",
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: "#A3C744",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
  notificationContainer: {
    flex: 1,
    marginTop: -15,
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 100,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
  },
  notificationBar: {
    backgroundColor: "#f0f8ff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 120,
  },
  notificationTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 12,
  },
  notificationBody: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  noNotificationText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginTop: 50,
  },
  logo: {
    width: 150,
    height: 75,
    marginLeft: -20,
    marginTop: 5,
  },
  destinationsContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    marginBottom: 12,
  },
  destinationsTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 8,
  },
  destinationText: {
    fontSize: 13,
    color: "#666",
    marginLeft: 10,
    marginBottom: 5,
    lineHeight: 18,
  },
  optimizationId: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
    marginTop: 8,
    marginBottom: 12,
  },
  dateTimeText: {
    fontSize: 12,
    color: "#666",
    marginTop: 6,
    marginBottom: 6,
    fontStyle: "italic",
    lineHeight: 16,
  },
  timeSinceText: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    marginBottom: 12,
    fontStyle: "italic",
    lineHeight: 16,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  notificationFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  notificationNumberContainer: {
    backgroundColor: "#b5b85e",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    marginTop: -10,
  },
  notificationNumber: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "bold",
  },
  downloadButton: {
    backgroundColor: "#b5b85e",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  downloadButtonText: {
    color: "#000000",
    fontSize: 10,
    fontWeight: "bold",
  },
  titleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  clearAllButton: {
    backgroundColor: "#ff4444",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  clearAllButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
  },
});

export default Notification;
