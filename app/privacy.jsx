import { View, Text, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import React, { useEffect } from 'react';
import { useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

const PrivacyScreen = () => {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ headerShown: false }); // ✅ Hide default navigation header
  }, [navigation]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-300 bg-[#A3C744]">
        <TouchableOpacity 
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack(); // ✅ Ensures navigation can go back before calling goBack()
            } else {
              navigation.replace('/'); // ✅ If no history, safely redirects to the home screen
            }
          }} 
          className="absolute left-4 top-4"
        >
          <Text className="text-white text-lg font-semibold">← Back</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-white text-center">Privacy Policy</Text>
      </View>

      {/* Content */}
      <ScrollView className="px-6 py-4 flex-1">
        <Text className="text-lg font-semibold text-gray-800 mb-4">1. Introduction</Text>
        <Text className="text-sm text-gray-700 mb-4">
          This Privacy Notice for **SafePath** describes how we might access, collect, store, use, 
          and/or share your personal information when you use our services.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">2. What Information Do We Collect?</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We collect personal information that you voluntarily provide when registering, using the app, or contacting us.
        </Text>
        <Text className="text-sm text-gray-700 mb-2">- Names</Text>
        <Text className="text-sm text-gray-700 mb-2">- Email addresses</Text>
        <Text className="text-sm text-gray-700 mb-2">- Mailing addresses</Text>
        <Text className="text-sm text-gray-700 mb-2">- Usernames</Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">3. How Do We Process Your Information?</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We process your personal information to improve and administer our Services, communicate with you, ensure 
          security, and comply with legal obligations.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">4. Do We Share Your Information?</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We may share your personal information in compliance with the law, for business transfers, or with third-party 
          service providers.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">5. How Do We Keep Your Information Safe?</Text>
        <Text className="text-sm text-gray-700 mb-4">
          We use appropriate security measures to protect your personal data from unauthorized access and misuse.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">6. Your Privacy Rights</Text>
        <Text className="text-sm text-gray-700 mb-4">
          You may review, change, or terminate your account at any time. If you wish to delete or modify your data, please 
          contact us.
        </Text>

        <Text className="text-lg font-semibold text-gray-800 mb-4">7. Contact Information</Text>
        <Text className="text-sm text-gray-700 mb-4">
          If you have any questions or concerns regarding this Privacy Policy, please reach out to us at support@safepath.com.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

export default PrivacyScreen;
