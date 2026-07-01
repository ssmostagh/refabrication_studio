FROM --platform=linux/amd64 node:18-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy all source files
COPY . .

# Set build-time env vars
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1


# Build the Next.js app
RUN npm run build

# Expose Cloud Run default port
EXPOSE 8080

ENV PORT=8080
ENV NODE_ENV=production

# Run the production server dynamically listening on PORT
CMD ["sh", "-c", "npx next start -p ${PORT:-8080}"]

