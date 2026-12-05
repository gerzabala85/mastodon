#!/bin/sh
set -e
# YouTube cambia a menudo: actualizar yt-dlp al arrancar mantiene las descargas funcionando.
if [ "$YTDLP_AUTOUPDATE" = "1" ]; then
  timeout 120 pip3 install -U -q --no-cache-dir --break-system-packages "yt-dlp[default]" >/dev/null 2>&1 \
    && echo "yt-dlp $(yt-dlp --version)" || echo "No se pudo actualizar yt-dlp; se usa la versión instalada"
fi
mkdir -p "${DATA_DIR:-/data}"
exec "$@"
