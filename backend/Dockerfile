FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/server ./cmd/server

FROM alpine:3.21
WORKDIR /app
COPY --from=build /out/server /app/server
ENV DB_PATH=/app/data/oquvai.db UPLOAD_DIR=/app/uploads
EXPOSE 8080
CMD ["/app/server"]
