import { useState, useEffect, useRef } from "react";
import {
  StatusBar,
  ScrollView,
  Text,
  View,
  Image,
  ImageBackground,
  TouchableOpacity,
  Animated,
  Alert,
  Linking,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { images } from "../constants";
import CustomButton from "../components/CustomButton";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Swiper from "react-native-swiper";
import * as Location from "expo-location";
import SecureStore from "expo-secure-store";
// Import Screens
import SplashScreen from "../components/SplashScreen";
import { Platform } from "react-native";
import messaging from "@react-native-firebase/messaging";

export default function App() {
  const [isFirstLaunch, setIsFirstLaunch] = useState(null);
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(true); // Show onboarding by default
  const [showSignIn, setShowSignIn] = useState(false); // State to control sign-in visibility
  const [currentIndex, setCurrentIndex] = useState(0); // State to track current slide index
  const [isLoading, setIsLoading] = useState(true); // ✅ Added loading state

  const windowHeight = Dimensions.get("window").height;
  const animatedPanel = useState(new Animated.Value(windowHeight))[0];
  const animatedOnboarding = useState(new Animated.Value(windowHeight))[0];
  const swiperRef = useRef(null); // Reference for the swiper

  // Add this in your main component
  useEffect(() => {
    const unsubscribe = messaging().onMessage(async (remoteMessage) => {
      console.log("A new FCM message arrived!", JSON.stringify(remoteMessage));
    });

    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log(
            "Notification caused app to open from quit state:",
            remoteMessage
          );
        }
      });

    messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log(
        "Notification caused app to open from background state:",
        remoteMessage
      );
    });

    return unsubscribe;
  }, []);
  useEffect(() => {
    let id = SecureStore && SecureStore.getItem("user_id");
    if (id) {
      router.push("/(tabs)/home");
    }
  }, []);
  useEffect(() => {
    const checkAppStatus = async () => {
      const hasLaunched = await AsyncStorage.getItem("hasLaunched");

      if (hasLaunched === null) {
        setIsFirstLaunch(true);
        await AsyncStorage.setItem("hasLaunched", "true");
        setShowSignIn(true); // Show sign-in page on first launch
      } else {
        setIsFirstLaunch(false);
        setIsOnboardingVisible(false); // Hide onboarding if not first launch
      }
      setIsLoading(false);
    };

    checkAppStatus();
  }, []);

  // Check permissions when the component mounts
  useEffect(() => {
    (async () => {
      const { status: locationStatus } =
        await Location.getForegroundPermissionsAsync();
      if (locationStatus === "granted") {
        proceedToSignIn();
      }
    })();
  }, [isOnboardingVisible]);

  // Animate the panel upwards after splash screen
  const animatePanelUp = () => {
    Animated.timing(animatedPanel, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  // Open onboarding overlay
  const openOnboarding = () => {
    setIsOnboardingVisible(true);
    Animated.timing(animatedOnboarding, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  };

  // Close onboarding overlay and proceed to sign-in
  const proceedToSignIn = () => {
    Animated.timing(animatedOnboarding, {
      toValue: windowHeight,
      duration: 400,
      useNativeDriver: true,
    }).start(() => {
      setIsOnboardingVisible(false);
      router.push("/(tabs)/home");
    });
  };

  // Handle splash screen finish and trigger panel animation
  if (isSplashVisible)
    return (
      <SplashScreen
        onFinish={() => {
          setIsSplashVisible(false);
          animatePanelUp();
        }}
      />
    );

  if (isLoading) return null; // ✅ Prevent rendering before check completes

  return (
    <SafeAreaView className="flex-1">
      {/* Fullscreen Background */}
      <ImageBackground
        source={images.background}
        className="flex-1 justify-center items-center"
        resizeMode="cover"
        style={{ flex: 1 }}
      />

      {/* Animated Bottom Panel (Slides Up After Splash) */}
      <Animated.View
        style={{
          transform: [{ translateY: animatedPanel }],
          backgroundColor: "white",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 400,
          padding: 20,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.1,
          shadowRadius: 5,
          elevation: 5,
        }}
      >
        {/* Drag Handle */}
        <TouchableOpacity activeOpacity={0.8}>
          <View className="w-10 h-2 bg-gray-400 rounded-full mx-auto mb-4" />
        </TouchableOpacity>

        {/* Main Content */}
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
          }}
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={images.logo}
            className="w-[500px] h-[150px]"
            resizeMode="contain"
          />
          <Text className="text-xl font-bold text-gray-900 text-center mt-3">
            Welcome to SafePath!
          </Text>
          <Text className="text-sm text-gray-600 text-center mt-2">
            SafePath is a smart evacuation companion designed to enhance
            disaster preparedness and response efficiency.
          </Text>

          <CustomButton
            title="Get Started"
            handlePress={openOnboarding}
            containerStyles="w-full mt-8"
          />
        </ScrollView>
      </Animated.View>

      {/* Onboarding Overlay with Background Image */}
      {isOnboardingVisible && (
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(255, 255, 255, 0.8)", // Optional: Add a slight overlay
            transform: [{ translateY: animatedOnboarding }],
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ImageBackground
            source={images.background}
            style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
            resizeMode="cover"
          >
            <Swiper
              loop={false}
              showsButtons={false}
              dot={<View className="w-3 h-3 bg-gray-300 rounded-full mx-1" />}
              activeDot={
                <View className="w-3 h-3 bg-black rounded-full mx-1" />
              }
              ref={swiperRef}
              onIndexChanged={setCurrentIndex} // Update current index
            >
              {/* Slide 1: Explore Hazard Maps */}
              <View className="flex-1 justify-center items-center px-6">
                <Image
                  source={images.hazardMapGif}
                  className="w-40 h-40"
                  resizeMode="contain"
                />
                <Text className="text-xl font-bold text-gray-900 text-center mt-5">
                  Explore Hazard Maps 🗺️
                </Text>
                <Text className="text-sm text-gray-600 text-center mt-3">
                  Identify and analyze potential hazards in your area.
                </Text>
              </View>

              {/* Slide 2: Optimized Evacuation Routes */}
              <View className="flex-1 justify-center items-center px-6">
                <Image
                  source={images.optimizedRouterGif}
                  className="w-40 h-40"
                  resizeMode="contain"
                />
                <Text className="text-xl font-bold text-gray-900 text-center mt-5">
                  Optimized Evacuation Routes 🚦
                </Text>
                <Text className="text-sm text-gray-600 text-center mt-3">
                  Get real-time, AI-powered safe routes during emergencies.
                </Text>
              </View>

              {/* Slide 3: Help Communities */}
              <View className="flex-1 justify-center items-center px-6">
                <Image
                  source={images.helpCommunityGif}
                  className="w-40 h-40"
                  resizeMode="contain"
                />
                <Text className="text-xl font-bold text-gray-900 text-center mt-5">
                  Help Keep Communities Safe 🤝
                </Text>
                <Text className="text-sm text-gray-600 text-center mt-3">
                  Report hazards and contribute to a safer environment.
                </Text>
              </View>

              {/* Slide 4: Enable Location & Notifications */}
              <View className="flex-1 justify-center items-center px-6">
                <Image
                  source={images.locationGif}
                  className="w-40 h-40"
                  resizeMode="contain"
                />
                <Text className="text-xl font-bold text-gray-900 text-center mt-5">
                  Enable Location & Notifications 📍🔔
                </Text>
                <Text className="text-sm text-gray-600 text-center mt-3">
                  Enable location and notifications for the best SafePath
                  experience.
                </Text>
              </View>
            </Swiper>
            {/* Conditional Button Text */}
            <TouchableOpacity
              onPress={async () => {
                // Check permissions before proceeding
                const { status: locationStatus } =
                  await Location.getForegroundPermissionsAsync();

                if (currentIndex < 3) {
                  swiperRef.current?.scrollBy(1);
                } else if (currentIndex === 3) {
                  if (locationStatus === "granted") {
                    proceedToSignIn();
                  } else {
                    Alert.alert(
                      "Permissions Required",
                      "Location is essential for real-time hazard alerts. Please enable it in settings for the best experience.",
                      [
                        {
                          text: "Go to Settings",
                          onPress: () => Linking.openSettings(),
                        },
                        { text: "Cancel", style: "cancel" },
                      ],
                      { cancelable: false }
                    );
                  }
                }
              }}
              className="mt-2"
              style={{ alignItems: "center" }}
            >
              <Text style={{ color: "#A3C744", fontSize: 20 }}>
                {currentIndex === 3 ? "Proceed to SafePath" : "Next"}
              </Text>
            </TouchableOpacity>
          </ImageBackground>
        </Animated.View>
      )}

      <StatusBar backgroundColor="#FFFFFF" style="dark" />
    </SafeAreaView>
  );
}
