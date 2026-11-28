# syntax=docker/dockerfile:1
FROM golang:1.22-alpine AS builder
WORKDIR /src
COPY edge/go.mod ./
COPY edge/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/sovereign-edge ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
USER 65532:65532
WORKDIR /app
COPY --from=builder --chown=65532:65532 /out/sovereign-edge /app/sovereign-edge
COPY --chown=65532:65532 dist/edge /app/dist/edge
ENV EDGE_DIST_DIR=/app/dist/edge
ENV EDGE_ADDR=:8443
ENV GOMEMLIMIT=256MiB
EXPOSE 8443
ENTRYPOINT ["/app/sovereign-edge"]
