import MapboxGL from '@rnmapbox/maps';
import { Platform } from 'react-native';

// Mapbox configuration
export const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '';

// Mapbox style URLs
export const MAPBOX_STYLE_URL = 'mapbox://styles/mapbox/streets-v12';

// Mapbox configuration options
export const MAPBOX_CONFIG = {
  telemetryEnabled: false,
  connected: true,
  styleURL: 'mapbox://styles/mapbox/streets-v12',
  // Add view hierarchy configuration
  viewHierarchyEnabled: true,
  viewHierarchyDebug: false
};

// Initialize Mapbox configuration
if (Platform.OS === 'ios' || Platform.OS === 'android') {
  try {
    // Set access token
    if (!MapboxGL.setAccessToken) {
      console.warn('MapboxGL.setAccessToken is not available');
    } else {
      MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
    }
    
    // Set Mapbox options
    if (MapboxGL.setTelemetryEnabled) {
      MapboxGL.setTelemetryEnabled(MAPBOX_CONFIG.telemetryEnabled);
    }

    // Set default style
    if (MapboxGL.setStyleURL) {
      MapboxGL.setStyleURL(MAPBOX_CONFIG.styleURL);
    }

    // Enable development mode
    if (MapboxGL.setConnected) {
      MapboxGL.setConnected(true);
    }

    // Set log level to error to reduce noise
    if (MapboxGL.Logger) {
      MapboxGL.Logger.setLogLevel('error');
    }
  } catch (error) {
    console.warn('Mapbox initialization error:', error);
  }
}

export default MapboxGL;