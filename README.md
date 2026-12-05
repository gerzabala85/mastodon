<p align="center">
  <img src="app/javascript/images/logo-symbol-wordmark.svg" alt="Barrani Social" height="66">
</p>

# Barrani Social

**Barrani Social** es una red social libre y federada, pensada para la comunidad argentina y hablada en criollo. Está construida sobre [Mastodon](https://github.com/mastodon/mastodon), así que se conecta con todo el _fediverso_: podés seguir y charlar con gente de cualquier otra instancia de Mastodon, Pixelfed, PeerTube y demás.

## ¿Qué trae de distinto?

- 🇦🇷 **Español de Argentina por defecto** (`DEFAULT_LOCALE=es-AR`): voseo en toda la interfaz, mails y panel de administración.
- 🩵 **Celeste de fábrica**: el color de acento por defecto es `cyan`, el más cercano al celeste.
- 💬 **Marca propia**: nombre del sitio "Barrani Social", logos e íconos nuevos (globo de diálogo celeste con un solcito).
- 📜 **Reglas y "Acerca de" en criollo**: siete reglas de convivencia y una presentación listas para usar (y editar).
- 🌐 Todo lo bueno de Mastodon: línea de tiempo cronológica sin algoritmos, moderación comunitaria, encuestas, publicaciones con advertencia de contenido, listas, filtros y apps para celular compatibles.

## Ponerla en marcha

### Requisitos

- Ruby (ver `.ruby-version`), Node.js (ver `.nvmrc`) y Yarn
- PostgreSQL 14 o superior
- Redis 7 o superior
- (Opcional) Elasticsearch / OpenSearch para la búsqueda de texto completo

### Desarrollo local

La forma más rápida es con el _dev container_ (VS Code o GitHub Codespaces), que levanta Postgres y Redis solos. Si no:

```bash
bin/setup
```

```bash
bin/dev
```

Abrí `http://localhost:3000`. La interfaz ya aparece en español de Argentina porque `.env.development` define `DEFAULT_LOCALE=es-AR`.

### Producción en Easypanel (recomendado)

Hay un archivo listo, [`docker-compose.easypanel.yml`](docker-compose.easypanel.yml), que levanta todo en un solo servicio. Además genera las claves, crea la base de datos y la cuenta de administrador solo. Seguí la guía paso a paso: **[docs/EASYPANEL.md](docs/EASYPANEL.md)**.

### Producción con Docker

1. Copiá el ejemplo de configuración:

   ```bash
   cp .env.production.sample .env.production
   ```

2. Editá `.env.production`: poné tu dominio en `LOCAL_DOMAIN` (¡no se puede cambiar después!), los datos de la base y del correo. Dejá `DEFAULT_LOCALE=es-AR`.
3. Generá los secretos y las claves:

   ```bash
   docker compose run --rm web bundle exec rails secret
   ```

   ```bash
   docker compose run --rm web bundle exec rails db:encryption:init
   ```

   ```bash
   docker compose run --rm web bundle exec rails mastodon:webpush:generate_vapid_key
   ```

4. Creá la base de datos y levantá todo:

   ```bash
   docker compose run --rm web bundle exec rails db:setup
   ```

   ```bash
   docker compose up -d
   ```

5. Creá tu cuenta de administrador:

   ```bash
   docker compose run --rm web bin/tootctl accounts create admin --email vos@tudominio.com.ar --confirmed --role Owner
   ```

`db:setup` también carga las **reglas del servidor** y el texto de **Acerca de** de Barrani Social (en `db/seeds/06_barrani_defaults.rb`). Si ya tenías la base creada, cargalos con `docker compose run --rm web bundle exec rails db:seed`; no pisan reglas ni textos que ya existan.

Después, desde **Preferencias → Administración → Configuración del servidor** podés ajustar la descripción, las reglas, el modo de registro y subir tu propia imagen de portada.

La guía completa de instalación de Mastodon (en inglés) aplica tal cual: <https://docs.joinmastodon.org/admin/install/>.

## Licencia

Barrani Social es una versión modificada de Mastodon y se distribuye bajo la licencia **GNU Affero General Public License v3** (ver [LICENSE](LICENSE)). Eso significa que si la ponés en línea tenés que ofrecer el código fuente a quienes la usen: la variable `GITHUB_REPOSITORY` en `.env.production` define el enlace que aparece en la página "Acerca de".

El README original de Mastodon está en [docs/README.mastodon.md](docs/README.mastodon.md). "Mastodon" es una marca registrada de Mastodon gGmbH; Barrani Social es un proyecto independiente.
