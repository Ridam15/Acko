# Dockerfile
# 1. Use an official Node.js runtime as a parent image
FROM node:18-alpine

# 2. Set the working directory in the container
WORKDIR /app

# 3. Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# 4. Install all dependencies (including dev dependencies for building)
RUN npm install

# 5. Copy the rest of your app's source code
COPY . .

# 6. Build the TypeScript code
RUN npm run build

# 7. Remove dev dependencies to keep the image lean
RUN npm prune --only=production

# 7. Expose the port the app runs on
EXPOSE 3000

# 8. Define the command to run your app
CMD ["npm", "start"]