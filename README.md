# Bhasmasura Yantra (भस्मासुर यन्त्र)

Ancient Vedic File Transmutation Engine — converts PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, ZIP, and more into clean Markdown using Microsoft's `markitdown`.

Mounted at **`/tools/bhasma`** (and also works at `/`).

## Run Locally (Windows)

```powershell
.\bhasmasura_yantra\.venv\Scripts\python.exe .\bhasmasura_yantra\app.py
```

Open: `http://localhost:8090/tools/bhasma`

## Deploy to Server (Docker + Caddy)

1. Add to `docker-compose.yml`:

```yaml
  bhasmasura-yantra:
    build:
      context: ./bhasmasura_yantra
    container_name: bhasmasura-yantra
    restart: unless-stopped
    environment:
      BASE_PATH: /tools/bhasma
      PORT: "8090"
    networks:
      - nextcloud_edge
      - lets_net
```

2. Add to your Caddyfile:

```caddy
handle /tools/bhasma* {
    reverse_proxy bhasmasura-yantra:8090
}
```
