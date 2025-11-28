# HMS Connectivity Troubleshooting Guide

## Error: "Unable to resolve host prod-init.100ms.live"

This error indicates that your device cannot reach the 100ms servers. Here are the steps to resolve this issue:

## Quick Fixes

### 1. Check Internet Connection
- Ensure your device has a stable internet connection
- Try opening a web browser and visiting other websites
- Test with both WiFi and mobile data

### 2. Restart the App
```bash
# Clear cache and restart
npx react-native start --reset-cache
npx react-native run-android
```

### 3. Check Network Security Configuration
The app now includes proper network security configuration for 100ms domains. If you're still having issues:

1. Verify the `android/app/src/main/res/xml/network_security_config.xml` file includes:
```xml
<domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">100ms.live</domain>
    <domain includeSubdomains="true">prod-init.100ms.live</domain>
    <domain includeSubdomains="true">api.100ms.live</domain>
    <domain includeSubdomains="true">init.100ms.live</domain>
</domain-config>
```

2. Rebuild the app after making changes:
```bash
cd android
./gradlew clean
cd ..
npx react-native run-android
```

## Advanced Troubleshooting

### 1. Test DNS Resolution
On your development machine, test if the domain resolves:
```bash
nslookup prod-init.100ms.live
ping prod-init.100ms.live
```

### 2. Check Firewall Settings
- Ensure your firewall isn't blocking HTTPS traffic to 100ms domains
- Check if your corporate network has restrictions
- Try using a different network (mobile hotspot)

### 3. Test HMS Connectivity
The app now includes a built-in connectivity test. When you encounter the error:
1. Tap "Test Connection" in the error dialog
2. Check the console logs for detailed connectivity results
3. The test will show which 100ms domains are reachable

### 4. Check HMS SDK Version
Ensure you're using a compatible version:
```json
{
  "@100mslive/react-native-hms": "^1.11.0",
  "@100mslive/react-native-room-kit": "^1.2.3"
}
```

### 5. Verify Token Validity
- Ensure the HMS token is valid and not expired
- Check if the token was generated correctly from your backend
- Verify the room code is correct

## Common Solutions

### Solution 1: Network Configuration
If you're on a corporate network:
1. Contact your IT department to whitelist 100ms domains
2. Try using a personal hotspot
3. Check if VPN is interfering

### Solution 2: DNS Issues
If DNS resolution fails:
1. Try changing DNS servers to 8.8.8.8 and 8.8.4.4
2. Clear DNS cache on your device
3. Restart your router

### Solution 3: Android Emulator Issues
If using Android emulator:
1. Ensure emulator has internet access
2. Try using a physical device instead
3. Check emulator network settings

### Solution 4: HMS Service Issues
If 100ms service is down:
1. Check 100ms status page
2. Try again after a few minutes
3. Contact 100ms support if issue persists

## Debug Information

The app now provides detailed debug information in the console:
- HMS configuration details
- Connectivity test results
- Error categorization and user-friendly messages
- Network information

## Error Messages

The app now shows user-friendly error messages:
- **Network issues**: "Please check your internet connection"
- **DNS issues**: "Cannot reach video service servers"
- **Authentication issues**: "Authentication failed. Please try again"
- **Room issues**: "Room not found. Please check the room code"

## Still Having Issues?

If none of the above solutions work:

1. **Check the console logs** for detailed error information
2. **Test on a different device** to isolate the issue
3. **Try a different network** (mobile data vs WiFi)
4. **Contact support** with the specific error details and device information

## Prevention

To prevent this issue in the future:
1. Always test on a stable internet connection
2. Keep the HMS SDK updated
3. Monitor 100ms service status
4. Implement proper error handling and retry logic
5. Test connectivity before joining meetings

## Additional Resources

- [100ms Documentation](https://docs.100ms.live/react-native/)
- [100ms Status Page](https://status.100ms.live/)
- [100ms Support](https://www.100ms.live/contact)

