import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';

// Define global screen options for all screens in the Stack
const screenOptions = {
  headerShown: false, // Hides the header for all screens in this stack
};

const AuthLayout = () => {
  return (
    <>
      {/* Stack Navigator for Authentication-related screens */}
      <Stack screenOptions={screenOptions}>
        {/* Initial Sign-In Screen */}
        <Stack.Screen name="initial-sign-in" />
        
        {/* Sign-In Screen */}
        <Stack.Screen name="sign-in" />
        
        {/* Sign-Up Screen */}
        <Stack.Screen name="sign-up" />
      </Stack>

      {/* Status Bar Configuration */}
      <StatusBar backgroundColor="#FFFFFF" style="dark" />
    </>
  );
};

export default AuthLayout;
