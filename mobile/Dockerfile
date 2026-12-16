# Mobile app development Dockerfile
FROM node:20-slim

# Install dependencies for Expo and tunnel mode
RUN apt-get update && apt-get install -y \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Install ngrok for tunnel mode (required for Docker)
RUN npx expo install @expo/ngrok

# Copy app files
COPY . .

# Expose Expo ports
# 8081 - Metro bundler
# 19000 - Expo DevTools
# 19001 - Expo DevTools (legacy)
# 19002 - Expo DevTools UI
EXPOSE 8081 19000 19001 19002

# Set environment variables for Expo
ENV EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0
ENV REACT_NATIVE_PACKAGER_HOSTNAME=0.0.0.0

# Start Expo in tunnel mode (works best with Docker)
# Use --tunnel for external device access, --lan for local network only
CMD ["npx", "expo", "start", "--tunnel"]

