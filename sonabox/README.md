# SonaBox: tu música, sin anuncios y sin conexión (PWA autoalojada)

Versión web (PWA) inspirada en las funciones de OfflineTune: buscas canciones o pegas un enlace de YouTube, el **servidor** las descarga una sola vez (audio, portada, artista y género) y las escuchas desde el móvil o el ordenador. Puedes **guardarlas en el teléfono** para escucharlas sin internet, y la música **sigue sonando en segundo plano** con controles en la pantalla de bloqueo.

## Funciones

| Área | Qué incluye |
|---|---|
| Buscar | Búsqueda en YouTube (canciones y playlists), pegar enlaces de videos, listas o mixes (hasta 100 canciones), escuchar en streaming sin descargar, «Descargar todas» |
| Descargas | Cola en el servidor (3 a la vez), progreso en vivo, reintentar las fallidas, calidad Normal o Baja, comprobación de archivos incompletos, género, álbum y año automáticos (iTunes y MusicBrainz) |
| Biblioteca | Descargas, Álbumes, Artistas, Géneros con iconos, Historial (con exportación a CSV), importar tus MP3/M4A/FLAC, editar etiquetas, cambiar portada |
| Reproductor | Pantalla completa y mini reproductor, barra con forma de onda (toca o arrastra), aleatorio y repetir, ±10 s, velocidad por canción (0.5× a 2×), temporizador para dormir, repetir A-B, ecualizador, tiempo restante, continúa donde lo dejaste |
| Letras | Letras sincronizadas desde LRCLIB, ajuste de sincronía, editor LRC manual |
| Cola | Reproducir siguiente, agregar a la cola, reordenar, quitar, «Escuchadas antes», cola automática (mix de YouTube con internet o canciones parecidas de tu biblioteca sin internet) |
| Listas | Más escuchadas, Añadidas recientemente, Sin escuchar, Mix del día y «Hace tiempo que no las escuchas». Playlists propias: fijar, renombrar, reordenar, exportar o importar M3U, importar desde texto («Artista - Título») |
| Sin conexión | Guarda en el dispositivo una canción, tus favoritos o toda la biblioteca. La app arranca y reproduce sin internet |
| Segundo plano | Media Session: notificación, pantalla de bloqueo, auriculares Bluetooth y controles del coche |
| Otros | Video de YouTube integrado, tema oscuro, claro o automático, color de acento, accesos directos del icono, atajos de teclado, diseño adaptable (móvil, tablet y escritorio) |

## Desplegar en tu VPS de Contabo con Easypanel

1. **Sube el código a GitHub.** El proyecto está en la carpeta `sonabox/` de este repositorio. Si lo prefieres, cópialo a un repositorio propio.
2. En Easypanel: **Create Project** y luego **+ Service → App**.
3. Pestaña **Source → GitHub**: elige el repositorio y la rama, y en **Build Path** escribe `/sonabox`.
4. Pestaña **Build**: elige **Dockerfile** (ruta `Dockerfile`).
5. Pestaña **Environment** (variables):
   ```
   APP_PASSWORD=una-contraseña-larga
   APP_NAME=SonaBox
   ```
6. Pestaña **Mounts → Add Volume**: nombre `data`, ruta de montaje `/data`. Aquí se guardan la música, las portadas y la base de datos, y sobreviven a cada redespliegue.
7. Pestaña **Domains**: añade tu dominio o usa el subdominio de Easypanel, con **puerto 3000** y HTTPS activado.
   > **HTTPS es obligatorio:** sin él no se puede instalar la PWA ni funciona el service worker.
8. Pulsa **Deploy**. Luego abre el dominio en el móvil:
   - **Android (Chrome):** menú ⋮ → *Instalar app*, o *Ajustes → App → Instalar*.
   - **iPhone (Safari):** Compartir → *Añadir a pantalla de inicio*.

### Variables de entorno

| Variable | Valor por defecto | Para qué sirve |
|---|---|---|
| `APP_PASSWORD` | *(vacío = sin contraseña)* | Protege tu servidor. **Ponla siempre** si el dominio es público |
| `APP_NAME` | `SonaBox` | Nombre que aparece en la app y al instalarla |
| `MAX_PARALLEL_DOWNLOADS` | `3` | Descargas simultáneas |
| `YTDLP_AUTOUPDATE` | `1` | Actualiza yt-dlp en cada arranque. YouTube cambia a menudo |
| `YTDLP_EXTRA_ARGS` | `--js-runtimes node` | Argumentos extra para yt-dlp |
| `YTDLP_COOKIES` | `/data/cookies.txt` | Archivo de cookies de YouTube (ver abajo) |
| `PORT` | `3000` | Puerto interno |

### Si YouTube bloquea las descargas («Sign in to confirm you're not a bot»)

Las IP de los centros de datos, como las de Contabo, a veces reciben ese bloqueo. Para solucionarlo:

1. En tu navegador, con sesión iniciada en YouTube, exporta las cookies en formato Netscape con una extensión como *Get cookies.txt LOCALLY*.
2. Copia el archivo al volumen como `/data/cookies.txt`. En Easypanel, ve a la app → *Console* y pega el contenido con `cat > /data/cookies.txt`. También puedes subirlo por SFTP a la carpeta del volumen.
3. En *Ajustes → Motor de descargas* verás «usando cookies». Usa preferiblemente una cuenta secundaria.

También puedes pulsar **Ajustes → Motor de descargas → Actualizar** para traer la última versión de yt-dlp sin redesplegar.

## Reproducción en segundo plano: lo que debes saber

- **Android:** instala la PWA. La música sigue con la pantalla apagada y aparece la notificación con controles. Si tu marca de teléfono es agresiva con la batería (Xiaomi, Huawei…), quita la restricción de batería para Chrome.
- **iPhone (iOS 16.4 o posterior):** funciona en segundo plano desde la app instalada. Si activas el **ecualizador**, iOS puede pausar el audio al bloquear la pantalla. Déjalo apagado en iPhone.
- **Escuchar sin conexión:** en el ⋮ de cada canción toca *Guardar en este dispositivo*, o usa *Ajustes → Sin conexión* para guardar favoritos o toda la biblioteca. Lo guardado suena sin internet; el resto necesita conexión con tu servidor.

## Ejecutarlo sin Easypanel

```bash
docker compose up -d --build
```

Para desarrollo local necesitas Node 22.13 o posterior, `ffmpeg` y `yt-dlp` en el PATH:

```bash
npm install && APP_PASSWORD=test npm start
```

## Arquitectura

- `server.js`: Express, SQLite integrado en Node (`node:sqlite`) y yt-dlp/ffmpeg como procesos. API REST, eventos SSE para el progreso de las descargas, streaming con `Range` y proxy de streaming de YouTube.
- `public/`: PWA en JavaScript sin paso de compilación. `sw.js` cachea la app y sirve el audio guardado con soporte de `Range`, para poder adelantar o retroceder sin conexión.
- `/data`: `music/`, `covers/`, `library.db` y `cookies.txt` (opcional).

> Uso personal: descarga solo contenido que tengas derecho a guardar y respeta los términos de los servicios que uses.
