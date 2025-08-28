import {
  View,
  Text,
  Image,
  ScrollView,
  ImageBackground,
  TouchableOpacity,
} from "react-native";
import React, { useState, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { images } from "../constants";
import CustomButton from "./CustomButton";
import { router } from "expo-router";
import Swiper from "react-native-swiper";

const OnboardingScreen = ({ onDone }) => {
  const swiperRef = useRef(null);
  const [lastPage, setLastPage] = useState(false);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Swiper
        ref={swiperRef}
        loop={false}
        showsButtons={false}
        dot={<View className="w-3 h-3 bg-gray-300 rounded-full mx-1" />}
        activeDot={<View className="w-3 h-3 bg-black rounded-full mx-1" />}
        onIndexChanged={(index) => setLastPage(index === 2)} // Last page check
      >
        {/* Page 1 - SafePATH Branding & Mission */}
        <View className="flex-1 justify-center items-center px-6">
          <ImageBackground
            source={images.background}
            className="flex-1 justify-center items-center w-full"
            resizeMode="cover"
          >
            <View className="items-center px-8">
              <Image
                source={images.logo}
                className="w-[120px] h-[120px] mb-4"
                resizeMode="contain"
              />
              <Text className="text-2xl font-bold text-gray-900 text-center">
                Optimize Your Way Out of Disasters
              </Text>
              <Text className="text-sm text-gray-600 text-center mt-3">
                Utilize our advanced mapping technology for safer evacuations.
              </Text>
            </View>
          </ImageBackground>
        </View>

        {/* Page 2 - Explore Hazard Maps */}
        <View className="flex-1 justify-center items-center px-6">
          <ImageBackground
            source={images.background}
            className="flex-1 justify-center items-center w-full"
            resizeMode="cover"
          >
            <View className="items-center px-8">
              <Image
                source={images.hazardIcon}
                className="w-[40px] h-[40px] mb-4"
                resizeMode="contain"
              />
              <Text className="text-2xl font-bold text-gray-900 text-center">
                Explore Hazard Maps
              </Text>
              <Text className="text-sm text-gray-600 text-center mt-3">
                View and analyze potential hazards in your area.
              </Text>
              <Text className="text-sm font-semibold text-black mt-2">
                Current Location:{" "}
                <Text className="text-black">Kingsville, Antipolo</Text>
              </Text>
              <TouchableOpacity className="w-52 bg-[#A3C744] py-3 rounded-lg mt-5">
                <Text className="text-white text-center font-semibold text-lg">
                  View Map
                </Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        {/* Page 3 - Report Hazards */}
        <View className="flex-1 justify-center items-center px-6">
          <ImageBackground
            source={images.background}
            className="flex-1 justify-center items-center w-full"
            resizeMode="cover"
          >
            <View className="items-center px-8">
              <Text className="text-2xl font-bold text-gray-900 text-center">
                Help Us Keep Communities Safe
              </Text>
              <Text className="text-sm text-gray-600 text-center mt-3">
                Use this form to report hazards in your area to help us improve
                our hazard maps.
              </Text>
              <TouchableOpacity className="w-52 bg-gray-700 py-3 rounded-lg mt-5 flex-row justify-center items-center">
                <Image
                  source={images.reportIcon}
                  className="w-5 h-5 mr-2"
                  resizeMode="contain"
                />
                <Text className="text-white text-center font-semibold text-lg">
                  Report a Hazard
                </Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        {/* Final Page - Get Started */}
        <View className="flex-1">
          <ImageBackground
            source={images.background}
            className="flex-1 justify-center items-center"
            resizeMode="cover"
          >
            <ScrollView
              contentContainerStyle={{
                paddingTop: 150,
                flexGrow: 1,
                justifyContent: "center",
              }}
            >
              <View className="w-full flex-0.5 min-h-[100px] justify-center mt-3 items-center h-full px-8">
                <Image
                  source={images.logo}
                  className="w-[120px] h-[120px]"
                  resizeMode="contain"
                />
                <View className="relative mt-1">
                  <Text className="text-2xl text-iblack font-bold text-center">
                    Let’s Get Started!
                  </Text>
                </View>
                <CustomButton
                  title="Get started"
                  handlePress={() => {
                    router.push("/home");
                  }}
                  containerStyles="w-full mt-10"
                />
              </View>
            </ScrollView>
          </ImageBackground>
        </View>
      </Swiper>
    </SafeAreaView>
  );
};

export default OnboardingScreen;
