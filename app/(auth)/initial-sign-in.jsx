import { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Animated,
  Alert,
} from "react-native";
import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { images } from "../../constants";
import { router } from "expo-router";
import OnboardingScreen from "../../components/OnboardingScreen";
const InitialSignIn = () => {
  const animatedPanel = useRef(new Animated.Value(800)).current;

  useEffect(() => {
    Animated.timing(animatedPanel, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  return <OnboardingScreen />;
};

export default InitialSignIn;
