# Barrani Social en Easypanel (Contabo)

Esta guía usa el archivo [`docker-compose.easypanel.yml`](../docker-compose.easypanel.yml), que levanta todo junto en un solo servicio de Easypanel:

| Servicio    | Qué hace                                                              |
| ----------- | --------------------------------------------------------------------- |
| `db`        | Base de datos PostgreSQL 17                                           |
| `redis`     | Colas y caché                                                         |
| `setup`     | Tarea que corre en cada despliegue y se apaga sola (ver abajo)        |
| `web`       | La página (puerto 3000)                                               |
| `sidekiq`   | Tareas en segundo plano: mails, federación, procesamiento de imágenes |
| `streaming` | Actualizaciones en tiempo real (puerto 4000)                          |

`setup` hace todo lo que normalmente se hace a mano:

- **La primera vez:** genera las claves secretas y las de notificaciones push, crea las tablas, carga las 7 reglas del servidor y el texto de "Acerca de", y crea la cuenta de administrador si cargaste `ADMIN_EMAIL`.
- **En los despliegues siguientes:** solo aplica las migraciones nuevas de la base de datos. No regenera las claves, no duplica las reglas y no vuelve a crear al administrador.

En los ejemplos uso `barrani.com.ar`: reemplazalo por tu dominio.

## 1. Servidor y dominio

1. VPS de Contabo con **8 GB de RAM o más** y Ubuntu 22.04 o 24.04. La compilación necesita mucha memoria.
2. En el DNS de tu dominio, creá dos registros **A** con la IP del VPS:
   - `barrani.com.ar`
   - `streaming.barrani.com.ar`
3. Si todavía no tenés Easypanel, entrá por SSH al VPS e instalalo:

   ```bash
   curl -sSL https://get.easypanel.io | sh
   ```

   Después entrá a `http://IP-DEL-VPS:3000` y creá tu usuario.

## 2. Crear el servicio

1. **Create Project** → nombre `barrani`.
2. Dentro del proyecto: **+ Service → Compose**.
3. En **Source** elegí **GitHub**:
   - Repositorio: `gerzabala85/mastodon`
   - Rama: `main`
   - Archivo Compose: `docker-compose.easypanel.yml`

   Si Easypanel lo pide, conectá tu cuenta de GitHub desde sus Settings.

## 3. Variables de entorno

En la pestaña **Environment** del servicio, pegá esto con tus datos:

```
LOCAL_DOMAIN=barrani.com.ar
STREAMING_API_BASE_URL=wss://streaming.barrani.com.ar
DB_PASS=una-contraseña-larga-que-inventes

ADMIN_EMAIL=vos@tumail.com

SMTP_SERVER=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_LOGIN=tu-usuario-smtp
SMTP_PASSWORD=tu-contraseña-smtp
SMTP_FROM_ADDRESS=notificaciones@barrani.com.ar
```

- **`LOCAL_DOMAIN`** no se puede cambiar una vez que la red está en uso.
- **`DB_PASS`** la usan solo los servicios internos; no hace falta que la recuerdes.
- **`ADMIN_EMAIL`** es opcional. Si la cargás, se crea la cuenta `@admin` con ese mail. Tiene que ser un mail real: se verifica que el dominio exista.
- **El correo (`SMTP_*`)** hace falta para que la gente pueda confirmar su cuenta. Brevo, Mailgun y Resend tienen planes gratis.

## 4. Dominios

En la pestaña **Domains** agregá dos, con HTTPS activado:

| Dominio                    | Servicio    | Puerto |
| -------------------------- | ----------- | ------ |
| `barrani.com.ar`           | `web`       | 3000   |
| `streaming.barrani.com.ar` | `streaming` | 4000   |

## 5. Desplegar

1. Tocá **Deploy**. La primera vez tarda entre **20 y 40 minutos**, porque compila Barrani Social completa. Los despliegues siguientes son mucho más rápidos.
2. En los **Logs** del servicio `setup` vas a ver:

   ```
   ==> Generando claves secretas (solo la primera vez)
   ==> Preparando la base de datos
   ==> Creando la cuenta de administrador @admin
       Anotá la contraseña de abajo y cambiala al entrar:
   New password: ...
   ==> Listo
   ```

3. Entrá a `https://barrani.com.ar` con tu `ADMIN_EMAIL` y esa contraseña, y **cambiala** en Preferencias → Cuenta.

## 6. Ajustes desde la web

En **Preferencias → Administración → Configuración del servidor**:

- **Modo de registro:** abierto, con aprobación o solo por invitación.
- **Mail de contacto:** el tuyo.
- **Reglas y texto de "Acerca de":** revisalos y adaptalos.

## Dónde quedan los datos

Easypanel conserva la carpeta `files` del servicio entre despliegues:

| Carpeta          | Contenido                                                     |
| ---------------- | ------------------------------------------------------------- |
| `files/postgres` | Base de datos                                                 |
| `files/system`   | Fotos y videos que sube la gente                              |
| `files/secrets`  | **Claves secretas.** Si se pierden, se pierden datos cifrados |
| `files/redis`    | Colas                                                         |

**Hacé copias de seguridad** de `postgres`, `system` y sobre todo `secrets`. Contabo Object Storage sirve para eso.

## Actualizar

Activá **Auto Deploy** en el servicio. Cada vez que se suba un cambio a `main`, Easypanel reconstruye y `setup` aplica las migraciones solo.

## Usar `tootctl` desde la consola

Las claves se cargan desde un archivo, así que en la **Console** del servicio `web` cargalas antes de usar `tootctl`:

```bash
set -a; . /secrets/secrets.env; set +a
```

Por ejemplo, para crear un administrador a mano:

```bash
bin/tootctl accounts create otro_admin --email otro@mail.com --confirmed --approve --role Owner
```

## Si algo falla

- **El despliegue dice que falta una variable** (`Falta la variable ...`): cargala en Environment y volvé a desplegar.
- **`setup` termina con error y la web no arranca:** mirá sus logs. Casi siempre es un problema con la base de datos. Revisá que `DB_PASS` no haya cambiado después del primer despliegue: la base guarda la contraseña de la primera vez.
- **`AVISO: no se pudo crear el administrador`:** revisá `ADMIN_EMAIL`. La red arranca igual, y podés crear el administrador después desde la consola.
- **Los mails no llegan:** revisá las variables `SMTP_*`.
- **Las publicaciones nuevas no aparecen solas, sin recargar la página:** revisá `STREAMING_API_BASE_URL` y el dominio `streaming.` en el puerto 4000.
- **La compilación se corta o el VPS se queda sin memoria:** necesitás más RAM, o agregá swap al VPS.
