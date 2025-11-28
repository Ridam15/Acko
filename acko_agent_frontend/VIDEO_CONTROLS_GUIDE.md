# 🎥 Acko Agent Frontend - Video Call Controls Integration Guide

## 📋 Overview

This guide covers the integration of comprehensive video call controls for the Acko Agent Frontend, including mute/unmute, video toggle, virtual backgrounds, and fixed video layouts.

## 🚀 Features Implemented

### 1. **Mute/Unmute Button** (`MuteButton.jsx`)
- ✅ Uses 100ms SDK `setLocalAudioEnabled()` method
- ✅ Visual toggle with microphone icon on/off
- ✅ Tailwind CSS + Framer Motion animations
- ✅ Production-ready with error handling
- ✅ Handles permission denial and edge cases

### 2. **Video On/Off Button** (`VideoToggleButton.jsx`)
- ✅ Uses 100ms SDK `setLocalVideoEnabled()` method
- ✅ Dynamic icon and color updates
- ✅ Tailwind CSS styling with Framer Motion animations
- ✅ Hover/active effects for better UX
- ✅ Responsive design

### 3. **Fixed Video Screen Layout** (`VideoGrid.jsx`)
- ✅ Fixed video tile dimensions (300x200px)
- ✅ Responsive layout without stretching
- ✅ Tailwind CSS + Framer Motion animations
- ✅ Clean side-by-side layout
- ✅ Reusable VideoTile component

### 4. **Virtual Background** (`VirtualBackground.jsx`)
- ✅ Uses 100ms SDK virtual background features
- ✅ Multiple options: None, Blur, Office, Nature, Custom
- ✅ Custom image upload support
- ✅ Tailwind + Framer Motion UI
- ✅ Smooth transitions

### 5. **Call Controls** (`CallControls.jsx`)
- ✅ Combines all controls in one component
- ✅ Staggered animations
- ✅ Configurable options
- ✅ Production-ready design

## 🛠️ Installation & Setup

### Dependencies Added
```bash
npm install framer-motion tailwindcss
```

### Tailwind Configuration
```javascript
// tailwind.config.js
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { 50: '#eff6ff', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8' },
        success: { 500: '#10b981', 600: '#059669' },
        danger: { 500: '#ef4444', 600: '#dc2626' },
        gray: { 400: '#9ca3af', 500: '#6b7280', 600: '#4b5563' }
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    }
  }
}
```

### CSS Setup
```css
/* src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## 📁 Component Structure

```
src/components/
├── MuteButton.jsx           # Audio toggle control
├── VideoToggleButton.jsx    # Video toggle control
├── VideoTile.jsx            # Reusable video tile component
├── VideoGrid.jsx            # Video layout management
├── VirtualBackground.jsx    # Background effects
├── CallControls.jsx         # Combined controls
├── HMSDebug.jsx            # Debug information
└── HMSTest.jsx             # HMS connection testing
```

## 🔧 Integration Steps

### 1. **Update Conference Component**
```jsx
import VideoGrid from "./components/VideoGrid";
import CallControls from "./components/CallControls";

function Conference({ currentSession, onCallEnd }) {
  return (
    <div className="conference-container">
      <div className="conference-layout">
        <div className="video-section">
          <VideoGrid 
            layout="side-by-side"
            agentTileSize={{ width: 300, height: 200 }}
            clientTileSize={{ width: 300, height: 200 }}
            className="mb-6"
          />
          
          <CallControls 
            onEndCall={handleEndCall}
            showVirtualBackground={true}
            showEndCall={true}
            className="mt-6"
          />
        </div>
        
        <div className="transcription-section">
          <Transcription sessionId={sessionId || currentSession?.id} />
        </div>
      </div>
    </div>
  );
}
```

### 2. **Individual Component Usage**
```jsx
// Mute Button
<MuteButton className="mx-2" />

// Video Toggle
<VideoToggleButton className="mx-2" />

// Virtual Background
<VirtualBackground className="mx-2" />

// Video Grid
<VideoGrid 
  layout="side-by-side" // or "grid", "stack"
  agentTileSize={{ width: 300, height: 200 }}
  clientTileSize={{ width: 300, height: 200 }}
/>
```

## 🎨 UI/Animation Features

### **Button Animations**
- **Hover**: Scale up (1.05x) with enhanced shadow
- **Tap**: Scale down (0.95x) for feedback
- **Loading**: Rotating animation with opacity overlay
- **Color Transitions**: Smooth color changes based on state

### **Layout Animations**
- **Staggered Entry**: Controls appear with 0.1s delay between each
- **Fade In**: Smooth opacity transitions
- **Scale In**: Subtle scale animations for video tiles
- **Hover Effects**: Enhanced shadows and slight scaling

### **Color Palette**
- **Active States**: Green (#10b981) for enabled features
- **Inactive States**: Red (#ef4444) for disabled features
- **Primary Actions**: Blue (#3b82f6) for main controls
- **Loading States**: Gray (#9ca3af) for processing

## 🔍 HMS SDK Integration

### **Audio Control**
```javascript
// Mute/Unmute
await hmsActions.setLocalAudioEnabled(!isAudioEnabled);
```

### **Video Control**
```javascript
// Video On/Off
await hmsActions.setLocalVideoEnabled(!isVideoEnabled);
```

### **Virtual Background**
```javascript
// Apply blur
await hmsActions.setVirtualBackground({
  backgroundType: 'blur',
  blurValue: 10
});

// Apply image
await hmsActions.setVirtualBackground({
  backgroundType: 'image',
  backgroundImageUrl: imageUrl
});

// Remove background
await hmsActions.setVirtualBackground({
  backgroundType: 'none'
});
```

### **Video Track Access**
```javascript
// Get video track
const { videoRef } = useVideo({
  trackId: peer.videoTrack
});

// Get audio track
const { audioRef } = useAudio({
  trackId: peer.audioTrack
});
```

## 🎯 Layout Options

### **Side-by-Side Layout**
```jsx
<VideoGrid layout="side-by-side" />
```
- Agent and client videos side by side
- Fixed dimensions (300x200px each)
- Centered alignment

### **Grid Layout**
```jsx
<VideoGrid layout="grid" />
```
- 2x2 grid for multiple participants
- Equal sizing for all tiles
- Responsive grid system

### **Stack Layout**
```jsx
<VideoGrid layout="stack" />
```
- Vertical stacking of video tiles
- Larger dimensions (400x250px)
- Centered alignment

## 🛡️ Error Handling

### **Permission Denial**
- Graceful fallback when camera/mic access denied
- User-friendly error messages
- Retry mechanisms

### **Network Issues**
- Loading states during operations
- Timeout handling
- Connection status indicators

### **Edge Cases**
- No active tracks
- Invalid peer data
- HMS SDK initialization failures

## 🧪 Testing Components

### **HMS Debug Panel**
- Real-time connection status
- Peer information display
- Track status monitoring

### **HMS Test Component**
- SDK functionality testing
- Connection validation
- Error detection

## 📱 Responsive Design

### **Mobile Support**
- Touch-friendly button sizes (48px minimum)
- Responsive video tile dimensions
- Optimized spacing for small screens

### **Desktop Optimization**
- Hover effects and animations
- Keyboard navigation support
- Multi-monitor compatibility

## 🚀 Production Considerations

### **Performance**
- Optimized re-renders with React.memo
- Efficient animation with Framer Motion
- Lazy loading for heavy components

### **Accessibility**
- ARIA labels for screen readers
- Keyboard navigation support
- High contrast color support

### **Browser Compatibility**
- Modern browser support (Chrome, Firefox, Safari, Edge)
- WebRTC compatibility
- CSS Grid and Flexbox support

## 🔧 Customization Options

### **Theming**
```javascript
// Custom color scheme
const customColors = {
  primary: '#your-color',
  success: '#your-success-color',
  danger: '#your-danger-color'
};
```

### **Animation Timing**
```javascript
// Custom animation durations
const customTiming = {
  fast: 0.1,
  normal: 0.3,
  slow: 0.5
};
```

### **Layout Customization**
```javascript
// Custom tile sizes
const customSizes = {
  small: { width: 200, height: 150 },
  medium: { width: 300, height: 200 },
  large: { width: 400, height: 300 }
};
```

## 📊 Usage Examples

### **Basic Implementation**
```jsx
import CallControls from './components/CallControls';

function MeetingRoom() {
  const handleEndCall = () => {
    // End call logic
  };

  return (
    <div className="meeting-room">
      <CallControls onEndCall={handleEndCall} />
    </div>
  );
}
```

### **Advanced Configuration**
```jsx
<CallControls 
  onEndCall={handleEndCall}
  showVirtualBackground={true}
  showEndCall={true}
  className="custom-controls"
/>
```

### **Custom Video Layout**
```jsx
<VideoGrid 
  layout="side-by-side"
  agentTileSize={{ width: 400, height: 300 }}
  clientTileSize={{ width: 300, height: 200 }}
  className="custom-grid"
/>
```

## 🎉 Result

The implementation provides:
- ✅ **Professional UI** with smooth animations
- ✅ **Production-ready** error handling
- ✅ **Responsive design** for all devices
- ✅ **Accessibility** compliance
- ✅ **Modular components** for easy maintenance
- ✅ **HMS SDK integration** with all features
- ✅ **Customizable** styling and behavior

All components are ready for production use and integrate seamlessly with the existing HMS room context.
