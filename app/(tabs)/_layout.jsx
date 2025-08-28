import React, { useRef, useEffect } from 'react';
import { View, Text, Animated } from 'react-native';
import { Tabs } from 'expo-router';
import { icons } from '../../constants';

const CustomTabIcon = ({ icon, focused }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const tintColor = focused ? '#A3C744' : 'gray';

  useEffect(() => {
    Animated.timing(scale, {
      toValue: focused ? 1.2 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [focused]);

  return (
    <Animated.Image
      source={icon}
      style={{
        width: 24,
        height: 24,
        tintColor: tintColor,
        transform: [{ scale }],
      }}
    />
  );
};

const TabsLayout = () => {
  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: "#F1F1F2",
          height: 80,
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          marginHorizontal: 0,
          borderRadius: 0,
          paddingTop: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.25,
          shadowRadius: 3.5,
          elevation: 5,
        },
      }}
    >
      {/** Home Tab */}
      <Tabs.Screen
        name="home"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => <CustomTabIcon icon={icons.home} focused={focused} />,
          tabBarLabel: ({ focused }) => (
            <Text className={`font-ibold text-xs mt-2 ${focused ? 'text-[#A3C744]' : 'text-gray-500'}`}>
              Home
            </Text>
          ),
        }}
      />

      {/** Explore Maps Tab */}
      <Tabs.Screen
        name="explore-maps"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => <CustomTabIcon icon={icons.mapsearch} focused={focused} />,
          tabBarLabel: ({ focused }) => (
            <Text className={`font-ibold text-xs mt-2 ${focused ? 'text-[#A3C744]' : 'text-gray-500'}`}>
              Maps
            </Text>
          ),
        }}
      />

      {/** Routes Tab */}
      <Tabs.Screen
        name="routes"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => <CustomTabIcon icon={icons.route} focused={focused} />,
          tabBarLabel: ({ focused }) => (
            <Text className={`font-ibold text-xs mt-2 ${focused ? 'text-[#A3C744]' : 'text-gray-500'}`}>
              Routes
            </Text>
          ),
        }}
      />

      {/** Notification Tab */}
      <Tabs.Screen
        name="notification"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => <CustomTabIcon icon={icons.notification} focused={focused} />,
          tabBarLabel: ({ focused }) => (
            <Text className={`font-ibold text-xs mt-2 ${focused ? 'text-[#A3C744]' : 'text-gray-500'}`}>
              Notification
            </Text>
          ),
        }}
      />

      {/** My Routes Tab */}
      <Tabs.Screen
        name="saved-routes"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => <CustomTabIcon icon={icons.layers} focused={focused} />,
          tabBarLabel: ({ focused }) => (
            <Text className={`font-ibold text-xs mt-2 ${focused ? 'text-[#A3C744]' : 'text-gray-500'}`}>
              My Routes
            </Text>
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
