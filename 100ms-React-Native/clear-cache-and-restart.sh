#!/bin/bash

echo "🧹 Clearing React Native caches..."

# Clear Metro cache
echo "Clearing Metro bundler cache..."
npx react-native start --reset-cache &
METRO_PID=$!

# Wait a moment for Metro to start
sleep 3

# Kill Metro process
kill $METRO_PID 2>/dev/null

# Clear npm cache
echo "Clearing npm cache..."
npm start -- --reset-cache

# Clear watchman cache (if available)
if command -v watchman &> /dev/null; then
    echo "Clearing watchman cache..."
    watchman watch-del-all
fi

# Clear React Native cache
echo "Clearing React Native cache..."
npx react-native start --reset-cache

echo "✅ Cache cleared! Please restart your app now."
echo "📱 In your app, press 'r' to reload or restart the development server."

