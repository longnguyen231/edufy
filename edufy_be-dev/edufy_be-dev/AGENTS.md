# Repository Guidelines

## Project Structure & Module Organization
- Root `edufy` is a Maven multi-module build (Java 17, Spring Boot 3.5). Build commands should run from this folder.
- Key modules: `edufy_application` (REST API, controllers, security), `edufy_business` (domain services), `edufy_infrastructure` (persistence, Kafka, external adapters), `edufy_common` (shared DTO/util), `edufy_worker` (async/worker jobs), `edufy_migration` (Liquibase migrations), `keycloak_provider` (Keycloak extensions).
- Source lives under `src/main/java`; configuration under `src/main/resources` (e.g., `application.yml`, `application-local.yml`). Tests are in `src/test/java`.
- Docker assets and compose files live in `edufy/docker-compose*.yml`; Jenkins pipeline at `Jenkinsfile`.

## Build, Test, and Development Commands
- `cd edufy && ./mvnw clean install` – full build of all modules.
- `./mvnw -pl edufy_application -am spring-boot:run` – start the API locally with module dependencies.
- `./mvnw -pl edufy_worker -am spring-boot:run` – run background workers.
- `docker compose -f edufy/docker-compose.yml up -d` – start local dependencies (DB, Keycloak, etc.) before running services.
- `./mvnw test` or `./mvnw -pl edufy_application test` – execute all or module-specific tests.

## Coding Style & Naming Conventions
- Follow standard Java conventions: UpperCamelCase classes, lowerCamelCase methods/fields, `CONSTANT_CASE` for constants; prefer 4-space indentation and one class per file.
- Keep layers separated (controller → business/service → infrastructure). Place DTOs in `application/dto`, mappers in `application/mapper`, validators in `application/validation`.
- Prefer constructor injection (Lombok `@RequiredArgsConstructor` is common); avoid field injection.
- Run formatters/lints via IDE defaults or `mvn spotless:apply` if configured; avoid wildcard imports.

## Testing Guidelines
- Use JUnit (Spring Boot starter) and Mockito for unit/integration tests; place fixtures under the corresponding `src/test/java` package.
- Name test classes `*Tests` and test methods with clear intent (e.g., `shouldReturn401WhenTokenMissing`).
- Aim to cover new endpoints, validators, and mappers; include negative cases and boundary validation.

## Commit & Pull Request Guidelines
- Write concise, imperative commits (e.g., `Add quiz search endpoint`, `Fix recycle bin restore`). Reference issue IDs when available.
- Before opening a PR, ensure `./mvnw test` passes and modules build.
- PR descriptions should state intent, scope, and risk; link Jira/issue IDs, list key changes, and note required env updates. Add logs/screenshots of API responses when relevant.
- Keep changes scoped to a module when possible; update docs/configs when behavior changes.

## Security & Configuration Tips
- Keep secrets out of git; rely on environment variables or overridden `application-*.yml` files. Do not commit `signed` or `logs` artifacts.
- Keycloak configuration is under `edufy/keycloak_provider` and `realm-export.json`; align local realms with staging before testing auth flows.
