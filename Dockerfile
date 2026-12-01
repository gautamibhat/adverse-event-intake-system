FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
COPY backend/package*.json backend/
COPY frontend/package*.json frontend/

RUN npm ci

COPY frontend frontend
RUN npm run build -w frontend


FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY package*.json ./
COPY backend/package*.json backend/
COPY frontend/package*.json frontend/

RUN npm ci --omit=dev -w backend

COPY backend backend
COPY --from=build /app/backend/public /app/backend/public

WORKDIR /app/backend

EXPOSE 4000

CMD ["npm", "start"]
