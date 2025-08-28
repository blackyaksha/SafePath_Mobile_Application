import messaging from "@react-native-firebase/messaging";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

// Set up notification categories and handlers
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Request permission and register for push notifications
export async function registerForPushNotificationsAsync() {
  try {
    if (!Device.isDevice) {
      console.log("Physical device required for push notifications");
      return null;
    }

    // Request FCM permissions first (for Android)
    if (Platform.OS === "android") {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log("FCM permission denied");
        return null;
      }

      // Create notification channel for Android
      await Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
        sound: true,
        enableLights: true,
        enableVibration: true,
      });

      // Additional channel for high priority messages
      await Notifications.setNotificationChannelAsync("high-priority", {
        name: "High Priority",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
        sound: true,
        enableLights: true,
        enableVibration: true,
      });
    }

    // For iOS, request permissions
    if (Platform.OS === "ios") {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log("iOS notification permission denied");
        return null;
      }
    }

    // Get Expo push token
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Permission for notifications not granted!");
      return null;
    }

    // Get the token
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId;

    if (!projectId) {
      console.error("Project ID not found");
      return null;
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    // Get FCM token for Firebase
    const fcmToken = await messaging().getToken();
    console.log("FCM Token:", fcmToken);

    return {
      expoPushToken: token,
      fcmToken: fcmToken,
    };
  } catch (err) {
    console.error("Error registering for push notifications:", err);
    return null;
  }
}

// Set up Firebase message handlers
export function setupFirebaseMessaging(onMessage) {
  // Handle messages when app is in foreground
  const unsubscribeForeground = messaging().onMessage(async (remoteMessage) => {
    console.log(
      "Foreground FCM message:",
      JSON.stringify(remoteMessage, null, 2)
    );

    // Show local notification when app is in foreground
    await Notifications.scheduleNotificationAsync({
      content: {
        title: remoteMessage.notification?.title || "New Message",
        body: remoteMessage.notification?.body || "",
        data: remoteMessage.data || {},
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        categoryIdentifier: "message",
      },
      trigger: null,
    });

    if (onMessage) {
      onMessage(remoteMessage);
    }
  });

  // Handle notification opened from background/quit state
  const unsubscribeNotificationOpened = messaging().onNotificationOpenedApp(
    (remoteMessage) => {
      console.log(
        "Notification opened app from background:",
        JSON.stringify(remoteMessage, null, 2)
      );
      // Handle navigation or app state changes here
      if (onMessage) {
        onMessage(remoteMessage);
      }
    }
  );

  // Get initial notification if app was opened from a quit state
  messaging()
    .getInitialNotification()
    .then((remoteMessage) => {
      if (remoteMessage) {
        console.log(
          "App opened by notification (quit state):",
          JSON.stringify(remoteMessage, null, 2)
        );
        if (onMessage) {
          onMessage(remoteMessage);
        }
      }
    });

  // Return unsubscribe function
  return () => {
    unsubscribeForeground();
    unsubscribeNotificationOpened();
  };
}

// CRITICAL: This must be called at the top level, outside of any component
export function setupBackgroundHandler() {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    console.log(
      "Background message received:",
      JSON.stringify(remoteMessage, null, 2)
    );

    // Only show notification if there's no notification payload
    // (FCM automatically shows notifications with notification payload)
    if (!remoteMessage.notification) {
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: remoteMessage.data?.title || "New Message",
            body: remoteMessage.data?.body || "You have a new message",
            data: remoteMessage.data || {},
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
          },
          trigger: null,
        });
      } catch (error) {
        console.error("Error showing background notification:", error);
      }
    }

    // Handle any background processing here
    return Promise.resolve();
  });
}
// Token refresh handler
export function setupTokenRefreshHandler() {
  const unsubscribe = messaging().onTokenRefresh(async (fcmToken) => {
    console.log("FCM Token refreshed:", fcmToken);

    // Update your backend with the new token
    try {
      // You should update your backend here
      // await updateTokenOnServer(fcmToken);
    } catch (error) {
      console.error("Error updating token on server:", error);
    }
  });

  return unsubscribe;
}
