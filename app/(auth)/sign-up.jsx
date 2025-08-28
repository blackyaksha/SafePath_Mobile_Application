import { View, Text, ScrollView, Alert, TouchableOpacity, Image } from 'react-native';
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import FormField from '../../components/FormField';
import CustomButton from '../../components/CustomButton';
import { Link, router } from 'expo-router';
import { images } from '../../constants';

const SignUp = () => {
  const [isSubmitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
  });

  const handleSignUp = async () => {
    if (!form.firstName || !form.lastName || !form.username || !form.email || !form.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (error) throw error;

      Alert.alert('Success', 'Account created successfully! Please check your email for verification.');
      router.replace('/home');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="bg-white h-full">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View className="w-full px-7">
          <Text className="text-3xl font-bold text-black text-center">Create an account</Text>

          {/* Google Sign-Up Button */}
          <TouchableOpacity 
            onPress={() => Alert.alert('Google Sign-Up')}
            className="w-full bg-[#F5F5F5] py-4 rounded-lg flex-row justify-center items-center mt-10 border border-gray-300"
          >
            <Image source={images.google} className="w-6 h-6 mr-2" resizeMode="contain" />
            <Text className="text-lg font-medium text-gray-700">Sign up with Google</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View className="flex-row items-center my-5">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="mx-3 text-gray-500">or</Text>
            <View className="flex-1 h-px bg-gray-300" />
          </View>

          {/* Input Fields */}
          <FormField title="First name" value={form.firstName} handleChangeText={(e) => setForm({ ...form, firstName: e })} />
          <FormField title="Last name" value={form.lastName} handleChangeText={(e) => setForm({ ...form, lastName: e })} />
          <FormField title="Username" value={form.username} handleChangeText={(e) => setForm({ ...form, username: e })} />
          <FormField title="Email address" value={form.email} handleChangeText={(e) => setForm({ ...form, email: e })} keyboardType="email-address" />
          <FormField title="Password" value={form.password} handleChangeText={(e) => setForm({ ...form, password: e })} secureTextEntry />

          {/* Sign-Up Button */}
          <CustomButton title="Create account" handlePress={handleSignUp} containerStyles="mt-10 bg-black text-white py-4 rounded-lg" isLoading={isSubmitting} />

          {/* Sign-In Link */}
          <View className="flex-row justify-center mt-5">
            <Text className="text-gray-500">Already have an account?</Text>
            <Link href="/sign-in" className="text-[#A3C744] font-bold ml-1">
              Sign in
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SignUp;
