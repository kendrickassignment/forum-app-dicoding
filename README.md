# Forum API

[![CI](https://github.com/kendrickassignment/forum-app-dicoding/actions/workflows/ci.yml/badge.svg?event=pull_request)](https://github.com/kendrickassignment/forum-app-dicoding/actions/workflows/ci.yml)
[![Deployment](https://github.com/kendrickassignment/forum-app-dicoding/actions/workflows/cd.yml/badge.svg)](https://github.com/kendrickassignment/forum-app-dicoding/actions/workflows/cd.yml)

A discussion backend built with **Node.js 22, Express 5 and PostgreSQL**. Members start threads, comment, reply and toggle likes. Deleting a comment preserves its place in the discussion. The API checks both authorship and parent IDs before accepting changes.

[Live health check](https://forum-api-forum.up.railway.app/health) · [OpenAPI 3.0](https://forum-api-forum.up.railway.app/openapi.json) · [Source contract](src/openapi.json) · [Deployment workflow](.github/workflows/cd.yml)

## Run locally

With Docker Compose and OpenSSL, run these commands in Bash from the repository root. The keys are disposable and local to this shell.

```bash
export ACCESS_TOKEN_KEY=$(openssl rand -hex 32)
export REFRESH_TOKEN_KEY=$(openssl rand -hex 32)
docker compose up --build -d
curl --retry 15 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1:10000/health
```

Browse the read-only reference at [Swagger UI](http://127.0.0.1:8080). For interactive calls, import [the JSON contract](src/openapi.json) into Postman and select the local server. The database is only reachable inside Compose. Migrations run on startup. Stop with `docker compose down` to retain the database volume.

## Try a discussion

This local example uses Bash, curl and jq. Registration returns a user ID. Login issues two tokens. Only the access token goes in the Authorization header.

```bash
api=http://127.0.0.1:10000
user="reader_$(date +%s)"
body=$(jq -n --arg u "$user" '{username:$u, password:"local-demo-only", fullname:"Demo Reader"}')
curl -fsS "$api/users" --json "$body"
token=$(curl -fsS "$api/authentications" --json "$(echo "$body" | jq 'del(.fullname)')" | jq -er .data.accessToken)
id=$(curl -fsS "$api/threads" -H "Authorization: Bearer $token" \
  --json '{"title":"Design review","body":"How should we handle retries?"}' | jq -er .data.addedThread.id)
sleep 1
curl -fsS "$api/threads/$id" | jq .data.thread
```

**Client behavior.** All thread paths share a strict NGINX limit of 90 requests/minute per IP. Leave one second between calls when testing. A 429 means the request came too soon. The like endpoint is a toggle. After an ambiguous timeout, avoid automatically retrying the PUT because a second successful call reverses the first.

## Architecture

```mermaid
flowchart LR
  Client -->|HTTPS| Edge[Railway TLS]
  Edge --> NGINX --> Express --> UseCases[Application use cases]
  UseCases --> Domain[Domain entities and repository contracts]
  UseCases --> Repositories[PostgreSQL adapters] --> DB[(PostgreSQL)]
```

- [HTTP handlers](src/Interfaces/http/api) extract the authenticated identity and route parameters. [Use cases](src/Applications/use_case) coordinate validation and persistence.
- [Repository adapters](src/Infrastructures/repository) use parameterized SQL. A unique constraint prevents duplicate user/comment likes.
- [Startup](deploy/start.sh) checks PostgreSQL before migrations and waits for Express before exposing NGINX. This prevents the proxy from forwarding requests to a closed port during cold starts.

## Verification and deployment

Use Node 22, PostgreSQL and `npm ci` for native development. Copy [.env.example](.env.example) to .env for local use. Configure the database connection and two distinct signing keys. Create a separate .test.env with **both PGDATABASE and DATABASE_URL pointing to a disposable database ending in _test**. The tests clear data. Remove production database variables from your shell first.

```bash
npm run migrate:test -- up
npm run test:coverage
npm run lint
```

[Pull requests](.github/workflows/ci.yml) run unit, repository and HTTP tests with PostgreSQL. Coverage thresholds are 100% for statements, branches, functions and lines in src. CI also tests delayed database startup and rate limiting through a real NGINX container.

On a push to main, GitHub Actions repeats verification and fast-forwards production. Railway deploys that branch. The workflow checks the public health response and matches X-Forum-Revision to the tested commit.

**Demo limits.** The free service can sleep or exhaust its allowance. The Express rolling limit is in memory per process. Multiple replicas would need shared rate-limit state. This portfolio project originated in the Dicoding Back-End Developer Expert course.
