# Environment Configuration

This application uses environment variables to configure API endpoints, making it easy to deploy to different environments.

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:3000
VITE_API_FALLBACK_URLS=http://10.106.13.216:3000,http://10.173.150.216:3000,http://127.0.0.1:3000,http://192.168.0.101:3000

# Application Configuration
VITE_APP_NAME=Acko MVP
VITE_APP_VERSION=1.0.0
```

## Deployment

For production deployment, update the environment variables:

```bash
# Production API Configuration
VITE_API_BASE_URL=https://your-api-domain.com
VITE_API_FALLBACK_URLS=https://your-api-domain.com
```

## Development

For local development, the default values will be used if no `.env` file is present:
- API Base URL: `http://localhost:3000`
- Fallback URLs: Various local network IPs

## Environment File Template

Copy `.env.example` to `.env` and modify the values as needed for your environment.
