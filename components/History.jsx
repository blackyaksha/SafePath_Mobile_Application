import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, FlatList, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const History = () => {
  const router = useRouter();
  const [searchHistory, setSearchHistory] = useState([]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const history = JSON.parse(await AsyncStorage.getItem('searchHistory')) || [];
        setSearchHistory(history);
      } catch (error) {
        console.error('Error loading search history:', error);
      }
    };

    loadHistory();
  }, []);

  return (
    <View className="flex-1 bg-white px-4 py-6">
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View className="flex-row items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-lg font-bold text-black">← Back</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-black ml-4">Search History</Text>
      </View>

      {/* Search History List */}
      {searchHistory.length > 0 ? (
        <FlatList
          data={searchHistory}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity className="py-4 border-b border-gray-200">
              <Text className="text-lg text-gray-800">{item}</Text>
            </TouchableOpacity>
          )}
        />
      ) : (
        <Text className="text-gray-500 text-center mt-10">No recent searches</Text>
      )}
    </View>
  );
};

export default History;
