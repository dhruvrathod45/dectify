# Stage 1: Build TypeScript source code
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies for tsc)
RUN npm ci

COPY . .

# Build production bundle and generate Prisma types
RUN npm run build
RUN npx prisma generate

# Stage 2: Production image running node dist/src/app.js
FROM node:22-alpine

WORKDIR /usr/src/app

COPY package*.json ./
COPY prisma ./prisma/

# Install only production dependencies
RUN npm ci --omit=dev
RUN npx prisma generate

# Copy the built code from build stage
COPY --from=builder /usr/src/app/dist ./dist

EXPOSE 5000

ENV PORT=5000
ENV NODE_ENV=production

# Start container: sync database schema first, then start app
CMD ["sh", "-c", "npx prisma db push && node dist/src/app.js"]
