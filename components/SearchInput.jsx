import { View, TextInput, Image } from 'react-native';
import React from 'react';
import { icons } from '../constants';

const SearchInput = ({ value, handleChangeText, placeholder }) => {
    return (
        <View 
            style={{
                backgroundColor: 'rgba(255, 255, 255, 0.9)', // Semi-transparent white
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: 30, // Smooth rounded edges
                height: 50, // Standardized height
                paddingHorizontal: 16,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 3.84,
                elevation: 5, // Soft shadow effect
            }}
        >
            <TextInput
                placeholder={placeholder || "Tokyo, Sushi, Shopping"}
                placeholderTextColor="#777777" // Light gray placeholder for better visibility
                value={value}
                onChangeText={handleChangeText}
                style={{
                    flex: 1,
                    fontSize: 16,
                    color: "#333", // Dark Gray text for readability
                    fontWeight: "500",
                }}
            />
            <Image 
                source={icons.search}
                style={{ width: 20, height: 20, tintColor: "#777777" }} // Light gray search icon
                resizeMode="contain"
            />
        </View>
    );
};

export default SearchInput;
