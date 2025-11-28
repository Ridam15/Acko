# Environment Configuration Setup

This React Native app now uses environment variables for API configuration to make it easier to manage different environments and IP addresses.

## Files Modified

1. **`.env`** - Contains environment variables for API configuration
2. **`src/config/api.js`** - Updated to use environment variables
3. **`android/app/src/main/res/xml/network_security_config.xml`** - Updated with new IP address
4. **`babel.config.js`** - Added react-native-dotenv plugin
5. **`package.json`** - Added react-native-dotenv dependency

## Environment Variables

The following environment variables are available:

- `API_BASE_URL` - The base URL for the backend API (e.g., `http://192.168.194.27:3000`)
- `API_HOST` - The host IP address (e.g., `192.168.194.27`)
- `API_PORT` - The port number (default: `3000`)

## How to Update IP Address

### Method 1: Using the Helper Script (Recommended)

```bash
./update-ip.sh 192.168.1.100
```

### Method 2: Manual Update

1. Update the `.env` file:
   ```
   API_BASE_URL=http://YOUR_NEW_IP:3000
   API_HOST=YOUR_NEW_IP
   ```

2. Update `android/app/src/main/res/xml/network_security_config.xml`:
   ```xml
   <domain includeSubdomains="false">YOUR_NEW_IP</domain>
   ```

3. Restart the React Native app:
   ```bash
   npx react-native run-android
   ```

## Current Configuration

- **API Base URL**: `http://192.168.194.27:3000`
- **API Host**: `192.168.194.27`
- **API Port**: `3000`

## Troubleshooting

If you encounter network issues:

1. Make sure your backend server is running on the correct IP and port
2. Verify the IP address in both `.env` and `network_security_config.xml`
3. Check that your device/emulator can reach the backend server
4. Restart the React Native app after making changes

## Security Note

The `.env` file is added to `.gitignore` to prevent committing sensitive configuration to version control. Make sure to create a `.env.example` file if you need to share the configuration structure with other developers.
