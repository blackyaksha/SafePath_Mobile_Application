import { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';
import { images } from '../constants';

export default function SplashScreen({ onFinish }) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    
    useEffect(() => {
        // Fade-in animation
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
        }).start();

        // Hide splash screen after 2 seconds
        setTimeout(onFinish, 2000);
    }, []);

    return (
        <View className="flex-1 bg-white justify-center items-center">
            <Animated.Image 
                source={images.logo} 
                style={{ opacity: fadeAnim, width: 300, height: 300 }} // Increased size
                resizeMode="contain"
            />
        </View>
    );
}
