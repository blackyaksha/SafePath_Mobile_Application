import { SplashScreen, Slot } from "expo-router";
import "../global.css";
import { useFonts } from "expo-font";
import { useEffect, useState } from "react";
import { HiddenRoutesProvider } from "../context/HiddenRoutesContext";
import { ActivityProvider } from "../context/ActivityContext";
import * as SecureStore from "expo-secure-store";
import { registerDevice } from "../utils/registerDevice";

import {
  registerForPushNotificationsAsync,
  setupFirebaseMessaging,
  setupBackgroundHandler,
  setupTokenRefreshHandler,
} from "../utils/firebase-messaging.js";

SplashScreen.preventAutoHideAsync();

// CRITICAL: Set up background handler at the top level (outside components)
// This MUST be called immediately when the app starts
setupBackgroundHandler();

const RootLayout = () => {
  const [fontsLoaded, error] = useFonts({
    "Inter-Black": require("../assets/fonts/Inter-Black.ttf"),
    "Inter-Bold": require("../assets/fonts/Inter-Bold.ttf"),
    "Inter-ExtraBold": require("../assets/fonts/Inter-ExtraBold.ttf"),
    "Inter-ExtraLight": require("../assets/fonts/Inter-ExtraLight.ttf"),
    "Inter-Light": require("../assets/fonts/Inter-Light.ttf"),
    "Inter-Medium": require("../assets/fonts/Inter-Medium.ttf"),
    "Inter-Regular": require("../assets/fonts/Inter-Regular.ttf"),
    "Inter-SemiBold": require("../assets/fonts/Inter-SemiBold.ttf"),
    "Inter-Thin": require("../assets/fonts/Inter-Thin.ttf"),
  });

  useEffect(() => {
    async function setupPushNotifications() {
      try {
        // Try to get the user ID - use await here
        const userId = await SecureStore.getItemAsync("user_id");
        console.log("userId", userId);

        // Always register for push notifications (you can update existing registrations)
        console.log("Setting up push notifications...");

        if (!userId) {
          // Get push tokens
          const pushTokens = await registerForPushNotificationsAsync();
          if (pushTokens) {
            console.log("Received push tokens:", pushTokens);

            // Register the device with your backend
            await registerDevice(pushTokens.fcmToken, pushTokens.expoPushToken);
          }
        } else {
          console.log("Failed to get push tokens");
        }
      } catch (err) {
        console.error("Error setting up push notifications:", err);
      }
    }

    // Call the async function
    setupPushNotifications();

    // Set up FCM foreground handler
    const unsubscribeMessaging = setupFirebaseMessaging((message) => {
      console.log("Message received in component:", message);
      // Update UI or state based on message
      // You can navigate to specific screens here based on message data
    });

    // Set up token refresh handler
    const unsubscribeTokenRefresh = setupTokenRefreshHandler();

    // Clean up
    return () => {
      unsubscribeMessaging();
      unsubscribeTokenRefresh();
    };
  }, []);

  useEffect(() => {
    if (error) throw error;
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, error]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ActivityProvider>
      <HiddenRoutesProvider>
        <Slot />
      </HiddenRoutesProvider>
    </ActivityProvider>
  );
};

export default RootLayout;
