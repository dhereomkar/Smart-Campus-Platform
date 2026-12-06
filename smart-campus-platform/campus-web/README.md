# campus-web

React + Vite front end for the Smart Campus platform.

## Personalize

Edit `src/config/campus.js` (campus name, tagline, academic year).

## Point it at your API

```bash
nano .env
# VITE_API_URL=http://<API_PUBLIC_IP>:8080/api
```

The API address is baked in at build time, so rebuild after changing it.

## Run locally

```bash
npm install
npm run dev
```

## Build and run with Docker

```bash
docker build . -t campus-web:v1
docker run -d -p 80:80 --name campus-web campus-web:v1
```

Kubernetes manifests are in `k8s/`.
