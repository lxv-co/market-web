.PHONY: build test bench lint vet

BINARY := bin/sovereign-edge

build:
	CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o $(BINARY) ./cmd/server

test:
	go test -race -covermode=atomic -v ./...

bench:
	go test -bench=. -benchmem -count=6 ./...

vet:
	go vet ./...

lint:
	golangci-lint run ./...
