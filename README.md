# Email Microservice

NestJS microservice that consumes the RabbitMQ queue `email` and sends mail via `@nestjs-modules/mailer` (SMTP). Dockerfiles are based on Node.js `18.12.1`, so use the same version locally for parity.

## Environment configuration

The service loads `.env.${NODE_ENV}` (for example, `.env.development` or `.env.production`) and falls back to `.env` via Nest's `ConfigModule`, so each environment keeps its own secrets.

```bash
cp .env.example .env.development
cp .env.example .env.production
```

- Use `.env.development` for local work.
- Use `.env.production` for production/staging values.
- If `NODE_ENV` is unset, `.env` is used as the fallback.

Key variables (see the env files for actual values):

| Variable                                         | Description                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| `PORT`                                           | Optional HTTP port (not used by the RMQ microservice)                |
| `MAIL_HOST` / `MAIL_PORT` / `MAIL_USER` / `MAIL_PASSWORD` | SMTP connection used by the mailer module                     |
| `AMQP_URL`                                       | RabbitMQ/AMQP connection string consumed by the microservice         |

## Development with Docker

Docker Compose provides two services defined in `docker-compose.yml`, each backed by its own Dockerfile.

For daily development use the `microservice-email-dev` service (built from `Dockerfile.dev`). It mounts the local source, installs dependencies inside the container (so native modules such as `bcrypt` target Linux), and runs `npm run start:dev` with hot reload:

```bash
docker compose up --build microservice-email-dev
```

- Container exposes port `3004`, mapped to the same port on the host.
- `.env.development` is injected automatically and `NODE_ENV=development` is set inside the container.
- Source files are bind-mounted, so code changes trigger automatic restarts. The initial startup may take a little longer because `npm install` and `npm rebuild bcrypt --build-from-source` run inside the container.
- A named Docker volume (`microservice-email-node_modules`) stores the container's `node_modules`, ensuring binaries such as `bcrypt` are compiled for Linux rather than reusing macOS builds from the host. If you ever want a clean install, run `docker compose down -v` to drop the volume, then start the service again so the rebuild happens from scratch.

To test the production build locally use the `microservice-email-prod` service (built from the multi-stage `Dockerfile.prod`):

```bash
docker compose up --build microservice-email-prod
```

- The image compiles the Nest app, installs only production dependencies, and runs `node dist/main`.
- `.env.production` and `NODE_ENV=production` are injected so the container mirrors how the app will run in production.
- Port `3004` from the container maps to `3004` on the host.

### Workflow cheat sheet

**Development container (`microservice-email-dev`):**

1. First build/run
   ```bash
   docker compose up --build microservice-email-dev
   ```
2. Apply code changes (watcher auto restarts) - no command required.
3. After adding/removing npm dependencies
   ```bash
   docker compose down
   docker compose up --build microservice-email-dev
   ```
4. After editing `.env.development`
   ```bash
   docker compose restart microservice-email-dev
   ```
5. Remove cached `node_modules` volume (optional clean slate)
   ```bash
   docker compose down -v
   ```

**Production container (`microservice-email-prod`):**

1. Build and run the optimized image
   ```bash
   docker compose up --build microservice-email-prod
   ```
2. Re-run without rebuilding (no code/env changes)
   ```bash
   docker compose up microservice-email-prod
   ```
3. After changing application code
   ```bash
   docker compose build microservice-email-prod
   docker compose up microservice-email-prod
   ```
4. After editing `.env.production` only
   ```bash
   docker compose restart microservice-email-prod
   ```

## Running with Node.js

If you prefer running the microservice directly on your machine:

```bash
npm install
NODE_ENV=development npm run start:dev
```

The service connects to RabbitMQ and listens to the `email` queue, so make sure `AMQP_URL` is reachable and the SMTP credentials in the `MAIL_*` variables are valid.

You can also use the standard scripts shipped with Nest:

```bash
# development (no watch)
npm install
NODE_ENV=development npm run start

# production (after building)
npm run build
NODE_ENV=production npm run start:prod
```

## Testing

```bash
npm run test
npm run test:e2e
npm run test:cov
```
