import React from 'react';
import { Platform } from 'react-native';
import BlurViewFallback from './BlurViewFallback';

let BlurView;

// Try to import BlurView safely
try {
  if (Platform.OS === 'ios') {
    BlurView = require('@react-native-community/blur').BlurView;
  } else {
    // For Android, use fallback or try to import
    try {
      BlurView = require('@react-native-community/blur').BlurView;
    } catch (error) {
      console.warn('BlurView not available on Android, using fallback');
      BlurView = null;
    }
  }
} catch (error) {
  console.warn('BlurView import failed, using fallback:', error.message);
  BlurView = null;
}

/**
 * Safe BlurView Component
 * This component safely handles BlurView imports and provides fallbacks
 */
const SafeBlurView = ({ children, style, blurType = 'light', blurAmount = 10, ...props }) => {
  // If BlurView is available and we're on iOS, use it
  if (BlurView && Platform.OS === 'ios') {
    return (
      <BlurView
        style={style}
        blurType={blurType}
        blurAmount={blurAmount}
        {...props}
      >
        {children}
      </BlurView>
    );
  }

  // Otherwise, use fallback
  return (
    <BlurViewFallback
      style={style}
      blurType={blurType}
      blurAmount={blurAmount}
      {...props}
    >
      {children}
    </BlurViewFallback>
  );
};

export default SafeBlurView;
