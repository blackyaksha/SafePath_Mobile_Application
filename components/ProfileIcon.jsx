import { View, TouchableOpacity, Alert } from 'react-native';
import React from 'react';
import { Image } from 'react-native';
import { icons } from '../constants';
// import { getAuth, signOut } from 'firebase/auth'; // Commented out Firebase imports
import { router } from 'expo-router';

const ProfileIcon = () => {
  // const auth = getAuth(); // Commented out Firebase auth initialization

  const handleSignOut = async () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Sign Out",
          onPress: async () => {
            try {
              // await signOut(auth); // Commented out Firebase sign-out function
              router.replace('/sign-in');
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <TouchableOpacity 
      onPress={handleSignOut}
      className="w-10 h-10 rounded-full justify-center items-center bg-[#C4C98C]"
    >
      <Image 
        source={icons.profile}
        className="w-6 h-6"
        resizeMode="contain"
        style={{ tintColor: '#fff' }}
      />
    </TouchableOpacity>
  );
};

export default ProfileIcon; 