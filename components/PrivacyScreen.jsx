import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const PrivacyScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="px-6 py-10">
        <Text className="text-2xl font-bold text-black mb-4">Privacy Policy</Text>
        
        <Text className="text-gray-700 text-sm mb-3">
          Your privacy is important to us. This Privacy Policy explains how we collect and use your information...
        </Text>

        <Text className="text-gray-700 text-sm mb-3">
          1. We collect data to improve your experience.
        </Text>

        <Text className="text-gray-700 text-sm mb-3">
          2. Your data is encrypted and securely stored.
        </Text>

        <Text className="text-gray-700 text-sm mb-3">
          3. We do not sell your data to third parties.
        </Text>

        <Text className="text-gray-700 text-sm mb-3">
          [Include more policy details as required...]
        </Text>

        <TouchableOpacity 
          className="mt-5 bg-secondary py-3 rounded-lg"
          onPress={() => router.back()}
        >
          <Text className="text-white text-center font-semibold">Back</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PrivacyScreen;
