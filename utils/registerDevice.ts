import * as SecureStore from "expo-secure-store";

import { supabase } from "./client";
// assuming you've moved supabase client

export const registerDevice = async (fcmToken: string, expoToken: string) => {
  const { data, error } = await supabase
    .from("user_devices")
    .insert({
      push_token: expoToken,
      fcm_token: fcmToken,
    })
    .select("*");
  let deviceData = data && data.length > 0 && data[0];
  if (error) {
    alert("Device Registration Failed!");
    console.error("Error inserting device:");
  } else {
    alert("Device Registered!");
    console.log("Device registered:", data);
    await SecureStore.setItemAsync("user_id", deviceData?.user_id);
    await SecureStore.setItemAsync("push_token", expoToken);
  }
};
