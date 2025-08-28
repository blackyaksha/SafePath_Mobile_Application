import { View, Text, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import React, { useEffect } from 'react';
import { useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

const Terms = () => {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ headerShown: false }); // ✅ Hide default navigation header
  }, [navigation]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-300 bg-[#A3C744] flex-row items-center">
        <TouchableOpacity 
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack(); // ✅ Ensures navigation can go back before calling goBack()
            } else {
              navigation.replace('/'); // ✅ If no history, safely redirects to the home screen
            }
          }} 
          className="absolute left-4"
        >
          <Text className="text-white text-lg font-semibold">← Back</Text>
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold text-white text-center">Terms & Conditions</Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView className="px-6 py-4 flex-1">
        <Text className="text-lg font-semibold text-gray-800 mb-4">1. Introduction</Text>
        <Text className="text-sm text-gray-700 mb-4">
          Welcome to SafePath. These Terms and Conditions govern your use of our mobile application
          and services. By using the app, you agree to comply with these terms.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">2. User Responsibilities</Text>
        <Text className="text-sm text-gray-700 mb-4">
          You must use the SafePath application responsibly and only for its intended purpose of
          emergency route optimization and hazard mapping.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">3. Privacy & Data Collection</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We collect and process your data to improve your experience. Your location data is used
          for route optimization and will not be shared without your consent.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">4. Limitation of Liability</Text>
        <Text className="text-sm text-gray-700 mb-4">
          SafePath provides hazard alerts and evacuation routes based on available data. We are not
          responsible for inaccuracies or failures due to external factors.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">5. Changes to Terms</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We reserve the right to update these Terms & Conditions at any time. Continued use of the
          app signifies acceptance of the new terms.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">6. Contact Information</Text>
        <Text className="text-sm text-gray-700 mb-4">
          If you have questions regarding these Terms & Conditions, contact us at
          support@safepath.com.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

export default Terms;
