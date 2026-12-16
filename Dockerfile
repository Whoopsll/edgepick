FROM golang:1.25-alpine AS build
WORKDIR /src
COPY agent/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /edgepick .

FROM alpine:3.23
RUN apk add --no-cache ca-certificates tzdata && addgroup -g 10001 edgepick && adduser -D -u 10001 -G edgepick edgepick && mkdir /data && chown edgepick:edgepick /data
COPY --from=build /edgepick /usr/local/bin/edgepick
USER edgepick
ENV DATA_DIR=/data
ENTRYPOINT ["/usr/local/bin/edgepick"]
