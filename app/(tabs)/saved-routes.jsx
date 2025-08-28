import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
} from "react-native";
import { images } from "../../constants";
import ProfileIcon from "../../components/ProfileIcon";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SavedRoutes = () => {
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSavedRoutes();
  }, []);

  const loadSavedRoutes = async () => {
    try {
      const savedRoutesData = await AsyncStorage.getItem("savedRoutes");
      if (savedRoutesData) {
        setSavedRoutes(JSON.parse(savedRoutesData));
      }
    } catch (error) {
      console.error("Error loading saved routes:", error);
      Alert.alert("Error", "Failed to load saved routes");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadSavedRoutes();
  }, []);

  const handleRoutePress = (routeContainer) => {
    try {
      if (!routeContainer || !routeContainer.routes) {
        throw new Error("Invalid route container data");
      }

      console.log("Processing route container:", {
        id: routeContainer.id,
        routesCount: routeContainer.routes.length,
      });

      // Navigate to explore-maps with the route container data
      router.push({
        pathname: "/explore-maps",
        params: {
          savedRoute: JSON.stringify({
            id: routeContainer.id,
            title: routeContainer.title || "Saved Routes",
            body: routeContainer.body || "",
            routes: routeContainer.routes || [],
            destinations: routeContainer.destinations || [],
            savedAt: routeContainer.savedAt || new Date().toISOString(),
            startLocation: routeContainer.startLocation || null,
            endLocation: routeContainer.endLocation || null,
            source: routeContainer.source || "notification",
          }),
        },
      });
    } catch (error) {
      console.error("Error processing route container:", error);
      Alert.alert(
        "Error",
        `Failed to process route container: ${error.message}`
      );
    }
  };

  const getSourceText = (source) => {
    switch (source) {
      case "notification":
        return "Saved from notification";
      case "map":
        return "Saved from map";
      case "search":
        return "Saved from search";
      case "explore":
        return "Saved from explore";
      default:
        return "Saved from notification";
    }
  };

  const handleDeleteRoute = async (containerId) => {
    try {
      const updatedRoutes = savedRoutes.filter(
        (route) => route.id !== containerId
      );
      await AsyncStorage.setItem("savedRoutes", JSON.stringify(updatedRoutes));
      setSavedRoutes(updatedRoutes);
      Alert.alert("Success", "Route container deleted successfully");
    } catch (error) {
      console.error("Error deleting route container:", error);
      Alert.alert("Error", "Failed to delete route container");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={styles.header}>
        <Image source={images.logo} style={styles.logo} resizeMode="contain" />
      </View>

      <View style={styles.fixedTitleContainer}>
        <Text style={styles.title}>My Routes</Text>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#A3C744"]}
            tintColor="#A3C744"
          />
        }
      >
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#A3C744" />
          </View>
        ) : savedRoutes.length > 0 ? (
          savedRoutes.map((routeContainer, index) => (
            <TouchableOpacity
              key={routeContainer.id}
              style={styles.routeCard}
              onPress={() => handleRoutePress(routeContainer)}
            >
              <View style={styles.routeHeader}>
                <View style={styles.routeNumberContainer}>
                  <Text style={styles.routeNumber}>{index + 1}</Text>
                </View>
                <Text style={styles.routeTitle}>
                  {routeContainer.title || "Saved Routes"}
                </Text>
              </View>
              <Text style={styles.routeDetails}>
                {getSourceText(routeContainer.source)}
              </Text>
              <View style={styles.routeFooter}>
                <Text style={styles.dateTimeText}>
                  Saved on:{" "}
                  {new Date(
                    routeContainer.savedAt || new Date()
                  ).toLocaleString()}
                </Text>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteRoute(routeContainer.id)}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.noRoutesText}>No saved routes yet</Text>
          </View>
        )}
      </ScrollView>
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
  container: {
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
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 200,
  },
  routeCard: {
    backgroundColor: "#f0f8ff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  routeHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  routeNumberContainer: {
    backgroundColor: "#e4e4e4",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  routeNumber: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "bold",
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#444",
  },
  routeDetails: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  routeFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  dateTimeText: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
  },
  deleteButton: {
    backgroundColor: "#ff4444",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "bold",
  },
  noRoutesText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  logo: {
    width: 150,
    height: 75,
    marginLeft: -20,
    marginTop: 5,
  },
});

export default SavedRoutes;
