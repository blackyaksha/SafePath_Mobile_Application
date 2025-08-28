import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Activity types
export const ACTIVITY_TYPES = {
  ROUTE_VIEWED: 'ROUTE_VIEWED',
  ROUTE_DELETED: 'ROUTE_DELETED',
  ROUTE_SHARED: 'ROUTE_SHARED',
  HAZARD_REPORTED: 'HAZARD_REPORTED',
  LOCATION_SEARCHED: 'LOCATION_SEARCHED',
  MAP_VIEWED: 'MAP_VIEWED',
  EMERGENCY_CALLED: 'EMERGENCY_CALLED',
  GUIDE_VIEWED: 'GUIDE_VIEWED'
};

// Create the context
const ActivityContext = createContext();

// Create a provider component
export const ActivityProvider = ({ children }) => {
  const [recentActivity, setRecentActivity] = useState([]);
  const STORAGE_KEY = '@recent_activities';

  // Load activities from storage on mount
  useEffect(() => {
    loadActivities();
  }, []);

  // Save activities to storage whenever they change
  useEffect(() => {
    saveActivities();
  }, [recentActivity]);

  const loadActivities = async () => {
    try {
      const storedActivities = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedActivities) {
        setRecentActivity(JSON.parse(storedActivities));
      }
    } catch (error) {
      console.error('Error loading activities:', error);
    }
  };

  const saveActivities = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recentActivity));
    } catch (error) {
      console.error('Error saving activities:', error);
    }
  };

  const logActivity = useCallback((activityItem) => {
    const newActivity = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      type: activityItem.type,
      title: activityItem.title,
      details: activityItem.details || null,
      data: activityItem.data || null,
    };

    setRecentActivity((prevActivity) => [
      newActivity,
      ...prevActivity,
    ].slice(0, 50)); // Keep the latest 50 activities
  }, []);

  // Helper functions for common activities
  const logRouteViewed = useCallback((routeName) => {
    logActivity({
      type: ACTIVITY_TYPES.ROUTE_VIEWED,
      title: 'Route Viewed',
      details: `Viewed route: ${routeName}`,
    });
  }, [logActivity]);

  const logRouteDeleted = useCallback((routeName) => {
    logActivity({
      type: ACTIVITY_TYPES.ROUTE_DELETED,
      title: 'Route Deleted',
      details: `Deleted route: ${routeName}`,
    });
  }, [logActivity]);

  const logRouteShared = useCallback((routeName) => {
    logActivity({
      type: ACTIVITY_TYPES.ROUTE_SHARED,
      title: 'Route Shared',
      details: `Shared route: ${routeName}`,
    });
  }, [logActivity]);

  const logHazardReported = useCallback((location) => {
    logActivity({
      type: ACTIVITY_TYPES.HAZARD_REPORTED,
      title: 'Hazard Reported',
      details: `Reported hazard at: ${location}`,
    });
  }, [logActivity]);

  const logLocationSearched = useCallback((query) => {
    logActivity({
      type: ACTIVITY_TYPES.LOCATION_SEARCHED,
      title: 'Location Searched',
      details: `Searched for: ${query}`,
    });
  }, [logActivity]);

  const logMapViewed = useCallback((area) => {
    logActivity({
      type: ACTIVITY_TYPES.MAP_VIEWED,
      title: 'Map Viewed',
      details: `Viewed map of: ${area}`,
    });
  }, [logActivity]);

  const logEmergencyCalled = useCallback((hotline) => {
    logActivity({
      type: ACTIVITY_TYPES.EMERGENCY_CALLED,
      title: 'Emergency Called',
      details: `Called emergency hotline: ${hotline}`,
    });
  }, [logActivity]);

  const logGuideViewed = useCallback((guideName) => {
    logActivity({
      type: ACTIVITY_TYPES.GUIDE_VIEWED,
      title: 'Guide Viewed',
      details: `Viewed guide: ${guideName}`,
    });
  }, [logActivity]);

  const clearAllActivities = useCallback(async () => {
    setRecentActivity([]);
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing activities:', error);
    }
  }, []);

  return (
    <ActivityContext.Provider value={{ 
      recentActivity, 
      logActivity,
      logRouteViewed,
      logRouteDeleted,
      logRouteShared,
      logHazardReported,
      logLocationSearched,
      logMapViewed,
      logEmergencyCalled,
      logGuideViewed,
      clearAllActivities,
      ACTIVITY_TYPES
    }}>
      {children}
    </ActivityContext.Provider>
  );
};

// Custom hook to use the ActivityContext
export const useActivityLog = () => {
  const context = useContext(ActivityContext);
  if (context === undefined) {
    throw new Error('useActivityLog must be used within an ActivityProvider');
  }
  return context;
}; 