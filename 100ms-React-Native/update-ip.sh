#!/bin/bash

# Script to update IP address in React Native app configuration
# Usage: ./update-ip.sh <new_ip_address>

if [ $# -eq 0 ]; then
    echo "Usage: $0 <new_ip_address>"
    echo "Example: $0 192.168.1.100"
    exit 1
fi

NEW_IP=$1

echo "Updating IP address to: $NEW_IP"

# Update .env file
if [ -f ".env" ]; then
    sed -i.bak "s/API_BASE_URL=http:\/\/[0-9]\+\.[0-9]\+\.[0-9]\+\.[0-9]\+:3000/API_BASE_URL=http:\/\/$NEW_IP:3000/" .env
    sed -i.bak "s/API_HOST=[0-9]\+\.[0-9]\+\.[0-9]\+\.[0-9]\+/API_HOST=$NEW_IP/" .env
    echo "Updated .env file"
else
    echo "Creating .env file with new IP address"
    cat > .env << EOF
# Environment Configuration for React Native App
# Backend API Configuration
API_BASE_URL=http://$NEW_IP:3000

# Network Security Configuration
API_HOST=$NEW_IP
API_PORT=3000
EOF
fi

# Update network security config
if [ -f "android/app/src/main/res/xml/network_security_config.xml" ]; then
    sed -i.bak "s/<domain includeSubdomains=\"false\">[0-9]\+\.[0-9]\+\.[0-9]\+\.[0-9]\+<\/domain>/<domain includeSubdomains=\"false\">$NEW_IP<\/domain>/" android/app/src/main/res/xml/network_security_config.xml
    echo "Updated network security config"
fi

# Clean up backup files
rm -f .env.bak android/app/src/main/res/xml/network_security_config.xml.bak

echo "IP address update completed!"
echo "Please restart your React Native app for changes to take effect."
