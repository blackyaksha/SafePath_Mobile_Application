import React from "react";
import { View, Text } from "react-native";

const emergencyHotlines = [
  { name: "National Emergency Hotline", number: "911" },
  { name: "Philippine National Police (PNP)", number: "117" },
  { name: "Philippine Red Cross", number: "143" },
  { name: "NDRRMC", number: "(02) 8911-5061" },
  { name: "Philippine Coast Guard", number: "(02) 8527-8481" },
];

const EmergencyHotlines = () => {
  return (
    <View className="px-4 mt-6">
      <Text className="text-lg font-bold text-black">Emergency Hotlines</Text>
      <View className="bg-[#E4E4E4] border border-[#CECECE] shadow-md p-6 mt-4 rounded-lg">
        {emergencyHotlines.map((hotline, index) => (
          <View
            key={index}
            className={`flex-row py-3 px-2 rounded-lg ${index % 2 === 0 ? "bg-[#F7F7F7]" : "bg-[#FFFFFF]"}`}
          >
            <Text className="flex-1 text-[#302F2D] text-base">{hotline.name}</Text>
            <Text className="w-32 text-[#302F2D] text-base text-right">{hotline.number}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

export default EmergencyHotlines;
