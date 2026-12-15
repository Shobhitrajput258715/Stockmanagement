FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN sed -i "s#https://pentagon-erp.onrender.com/api/v1#/api/v1#g" src/environments/environment.prod.ts
RUN npm run build
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ERP/browser /usr/share/nginx/html
EXPOSE 80
