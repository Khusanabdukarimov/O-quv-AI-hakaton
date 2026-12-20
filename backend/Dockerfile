FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/server ./cmd/server

FROM alpine:3.21
WORKDIR /app
# edge-tts (AI video dars ovozi) — alohida venv'da, keyin pip keshi tozalanadi. ffmpeg — video montaj (/ai/montaj).
RUN apk add --no-cache python3 ca-certificates tzdata ffmpeg \
 && python3 -m venv /opt/tts \
 && /opt/tts/bin/pip install --no-cache-dir edge-tts \
 && /opt/tts/bin/pip install --no-cache-dir -U aiohttp \
 && /opt/tts/bin/edge-tts --help >/dev/null \
 && find /opt/tts -name '__pycache__' -prune -exec rm -rf {} + \
 && mkdir -p /app/data/uploads
COPY --from=build /out/server /app/server
COPY --from=build /src/knowledge /app/knowledge
# Haqiqiy metod videolari (seed): ishga tushganda /app/data/uploads/seed ga ko'chiriladi.
COPY --from=build /src/seed-media /app/seed-media
# Bitta volume /app/data ga ulanadi: DB ham, yuklangan fayllar ham shu yerda saqlanadi.
ENV DB_PATH=/app/data/oquvai.db UPLOAD_DIR=/app/data/uploads KNOWLEDGE_DIR=/app/knowledge EDGE_TTS_BIN=/opt/tts/bin/edge-tts SEED_MEDIA_DIR=/app/seed-media
EXPOSE 8080
CMD ["/app/server"]
