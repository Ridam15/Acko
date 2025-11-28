import React from 'react';
import { View, StyleSheet } from 'react-native';

/**
 * BlurView Fallback Component
 * This component provides a fallback when BlurView is not available or causes errors
 * It creates a semi-transparent overlay that mimics the blur effect
 */
const BlurViewFallback = ({ 
  children, 
  style, 
  blurType = 'light', 
  blurAmount = 10,
  ...props 
}) => {
  // Determine background color based on blur type
  const getBackgroundColor = () => {
    switch (blurType) {
      case 'dark':
        return 'rgba(0, 0, 0, 0.5)';
      case 'xlight':
        return 'rgba(255, 255, 255, 0.3)';
      case 'light':
      default:
        return 'rgba(255, 255, 255, 0.4)';
    }
  };

  return (
    <View 
      style={[
        styles.container,
        { backgroundColor: getBackgroundColor() },
        style
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    overflow: 'hidden',
  },
});

export default BlurViewFallback;
