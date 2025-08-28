import React, { useState, useEffect } from 'react';
import { useHiddenRoutes } from '../../context/HiddenRoutesContext';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, RefreshControl, ScrollView } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';

// Initialize Supabase client
const supabaseUrl = "https://yucnqqtyzpsqwixilbeu.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1Y25xcXR5enBzcXdpeGlsYmV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk1OTg5MTgsImV4cCI6MjA1NTE3NDkxOH0.uRs-5fJrDnlXBnameJfkKFNtjT11mvkloN7IgyCFCO0";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const Routes = () => {
  const router = useRouter();
  const [routes, setRoutes] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { hideRoute, isRouteHidden } = useHiddenRoutes();

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await getUserLocation();
    setRefreshing(false);
  }, []);

  // Calculate distance between two coordinates using Haversine formula
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  };

  // Get user's current location
  const getUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permission to access location was denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });
    } catch (err) {
      setError('Error getting location');
      console.error(err);
    }
  };

  // Fetch routes from Supabase
  const fetchRoutes = async () => {
    try {
      setLoading(true);
      
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];

      const { data: routeOptimizations, error: fetchError } = await supabase
        .from('Route_Optimizations')
        .select(`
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
        `)
        .order('created_at', { ascending: false });

      if (fetchError) {
        console.error('Error fetching route optimizations:', fetchError);
        throw fetchError;
      }

      if (!routeOptimizations || routeOptimizations.length === 0) {
        console.log('No route optimizations found');
        setRoutes([]);
        return;
      }

      // Filter optimizations to only include those from today
      const todayOptimizations = routeOptimizations.filter(optimization => {
        const optimizationDate = new Date(optimization.created_at).toISOString().split('T')[0];
        return optimizationDate === today;
      });

      // Process each route optimization
      const processedRoutes = todayOptimizations.map(optimization => {
        // Get the first route for this optimization
        const firstRoute = optimization.Routes?.[0];
        
        if (!firstRoute) {
          console.warn('No routes found for optimization:', optimization.id);
          return null;
        }

        // Process waypoints
        let waypoints = [];
        try {
          if (typeof firstRoute.waypoints === 'string') {
            const cleanWaypoints = firstRoute.waypoints.replace(/^"|"$/g, '');
            waypoints = JSON.parse(cleanWaypoints);
          } else if (Array.isArray(firstRoute.waypoints)) {
            waypoints = firstRoute.waypoints;
          }
          
          // Validate waypoints
          if (!Array.isArray(waypoints)) {
            console.error('Invalid waypoints format for route:', firstRoute.id);
            waypoints = [];
          }
        } catch (parseError) {
          console.error('Error parsing waypoints for route:', firstRoute.id, parseError);
          waypoints = [];
        }

        // Calculate distance from user if location is available
        let distanceFromUser = null;
        if (userLocation && waypoints.length > 0) {
          const firstWaypoint = waypoints[0];
          distanceFromUser = calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            firstWaypoint[1], // latitude
            firstWaypoint[0]  // longitude
          );
        }

        return {
          id: optimization.id,
          start_location: optimization.start_location,
          destination: optimization.destination,
          created_at: optimization.created_at,
          distanceFromUser: distanceFromUser,
          Routes: [{
            id: firstRoute.id,
            route_number: firstRoute.route_number,
            profile: firstRoute.profile,
            eta: firstRoute.eta,
            distance: firstRoute.distance,
            waypoints: waypoints
          }]
        };
      }).filter(route => {
        // Filter out routes that are null or within 1.5 km
        if (route === null) return false;
        if (route.distanceFromUser === null) return true; // Keep routes if we can't calculate distance
        return route.distanceFromUser > 1.5; // Only keep routes beyond 1.5 km
      });

      console.log('Processed routes:', processedRoutes);
      setRoutes(processedRoutes);
    } catch (err) {
      console.error('Error in fetchRoutes:', err);
      setError('Error fetching routes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getUserLocation();
  }, []);

  useEffect(() => {
    if (userLocation) {
      fetchRoutes();
    }
  }, [userLocation]);

  const renderRoute = ({ item }) => {
    const firstRoute = item.Routes[0];

    // Format the date and time
    const formatDateTime = (dateString) => {
      const date = new Date(dateString);
      return {
        date: date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        }),
        time: date.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        })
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
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
      } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
      } else {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days} day${days > 1 ? 's' : ''} ago`;
      }
    };

    const { date, time } = formatDateTime(item.created_at);
    const timeSinceReceived = getTimeSinceReceived(item.created_at);

    const route = {
      route_id: firstRoute.id,
      optimization_id: item.id,
      profile: firstRoute.profile,
      distance: firstRoute.distance,
      duration: parseFloat(firstRoute.eta),
      geometry: { coordinates: firstRoute.waypoints },
      coordinates: firstRoute.waypoints,
      obstructions: 0,
      closedLanes: 0,
      closedRoads: 0,
      totalFloodLevel: 0,
      isSharedRoute: true,
      startLocation: item.start_location,
      endLocation: item.destination
    };

    const handleViewRoute = (route) => {
      // Navigate to explore-maps with the route data
      router.push({
        pathname: "/(tabs)/explore-maps",
        params: {
          selectedRoute: JSON.stringify(route),
          action: "view",
          timestamp: Date.now()
        }
      });
    };

    return (
      <View style={styles.routeCard}>
        <View style={styles.routeHeader}>
          <Text style={styles.routeTitle}>Route {firstRoute?.route_number}</Text>
          <Text style={styles.distanceText}>
            {item.distanceFromUser ? `${item.distanceFromUser.toFixed(1)}km away` : ''}
          </Text>
        </View>
        <View style={styles.routeDetails}>
          <Text style={styles.locationText}>From: {item.start_location}</Text>
          <Text style={styles.locationText}>To: {item.destination}</Text>
          <Text style={styles.dateTimeText}>
            Received at {date} at {time}
          </Text>
        </View>
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => {
              handleViewRoute(route);
            }}
          >
            <Text style={styles.buttonText}>View</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => hideRoute(item.id)}
          >
            <Text style={styles.deleteButtonText}>Hide</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text>Loading routes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.header}>Routes</Text>
        <Text style={styles.subheader}>
          Routes available beyond 1.5km from your current location.
        </Text>
        {routes.length === 0 ? (
          <ScrollView
            contentContainerStyle={styles.emptyContainer}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#A3C744']}
                tintColor="#A3C744"
                progressBackgroundColor="#ffffff"
              />
            }
          >
            <Text style={styles.emptyText}>
              {loading ? 'Loading routes...' : 'No routes available beyond 1.5km from your current location.'}
            </Text>
          </ScrollView>
        ) : (
          <FlatList
            data={routes.filter(route => !isRouteHidden(route.id))}
            renderItem={renderRoute}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#A3C744']}
                tintColor="#A3C744"
                progressBackgroundColor="#ffffff"
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 30,
  },
  subheader: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  listContainer: {
    paddingBottom: 32,
    flexGrow: 1,
  },
  routeCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  distanceText: {
    fontSize: 14,
    color: '#666',
  },
  routeDetails: {
    gap: 4,
    marginBottom: 12,
  },
  locationText: {
    fontSize: 16,
  },
  routeInfo: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  viewButton: {
    backgroundColor: '#A3C744',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flex: 1,
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: '#FF4444',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flex: 1,
    marginLeft: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  dateTimeText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic'
  },
  timeSinceText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
    fontStyle: 'italic'
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    minHeight: '100%',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  }
});

export default Routes;