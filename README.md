# Carpe Diem

Carpe Diem is a static React meeting planner built with Vite. It reads one YAML file per member from a public GitHub repository and calculates meeting scores in the browser. There is no Worker, database or application API.

## Development

Use Node.js 22.19 or newer and npm.

```sh
npm install
npm run keys
npm run dev
```

`npm run keys` generates an ES256 pair once. It appends `JWT_PRIVATE_KEY` to the root `.env` and writes the public key to `config/public-key.pem`. It refuses to overwrite an existing pair. Commit only the public key; share the private key privately with organizers who need to generate invites. An organizer receiving an existing private key should put it in `.env`, not generate another pair.

The CLI loads the root `.env` automatically. The private key is a quoted PEM string with escaped newlines. Never put it in `VITE_*` variables. The old `JWT_SECRET_KEY` is no longer used.

Configure these values in `config/config.yml`:

- `baseUrl`: the deployed frontend URL, including its repository path for GitHub Pages.
- `repository`: the public GitHub repository containing availability, initially `nodejs/carpe-diem`.
- `dataBranch`: the data branch, initially `data`.
- `recurringDay` and `groups`: the meeting weekday and roster.

Open the local URL printed by Vite, normally `http://localhost:5173`, using a login link. Local development reads the same GitHub data as production. Missing availability files start with UTC and 24 unanswered preferences.

## Sign in

```sh
npm run login
npm run login -- ShogunPanda
npm run login -- --open ShogunPanda
npm run login -- --base-url localhost:5173 ShogunPanda
npm run login -- --base-url http://localhost:4173 ShogunPanda
npm run login -- --base-url https://nodejs.github.io/carpe-diem/ ShogunPanda
npm run login -- --expires-in 7d ShogunPanda
```

Without arguments, the CLI asks for the base URL, username and whether to open the link. Supplying a username makes it non-interactive. The default URL is `http://localhost:5173`; with `NODE_ENV=production` it comes from `baseUrl`. `--base-url` also accepts a hostname with an optional port: the CLI uses HTTP for loopback hosts and HTTPS elsewhere. Full URLs remain supported for deployments under a repository path. Non-local URLs must use HTTPS.

Invites expire after 30 days by default. `--expires-in` accepts a duration such as `7d` or `24h`. Each JWT carries the member ID and is signed with ES256. The CLI verifies that its private key matches the configured public key before printing a link.

The token is carried in the URL fragment, removed on arrival, and kept in the tab's session storage. The browser verifies the algorithm, signature, issuer, audience, expiration and roster membership. Logging out removes the token. Closing the tab ends that browser session; the original link can be reused until expiry.

Invites select the member in the UI. They do not authorize GitHub writes or make public data private. GitHub authenticates commits with the contributor's own account. Anyone holding the signing key can issue invites for any member; anyone holding a login link can use that invite. JWTs are never included in availability files or GitHub editor URLs.

## Availability

Create the `data` branch on GitHub before publishing the first response. Members need write access and permission to commit directly to that branch. Keep code branch protections separate. The application does not create branches or publish commits automatically.

Each member owns `availability/<username>.yaml`, for example `availability/ShogunPanda.yaml`:

```yaml
version: 1
zone: Europe/Rome
updatedAt: "2026-12-09T14:30:00.000Z"
hours: [0, 0, 0, 0, 0, 0, 3, 4, 5, 7, 7, 6, 0, 1, 5, 6, 7, 7, 4, 3, 2, 2, 2, 2]
```

`hours` contains exactly 24 integers in local-hour order:

- `0`: no response.
- `1`: uncertain.
- `2` through `7`: scores `0` through `5`, from impossible to perfect.

The UI displays the original scores. Scoring subtracts 2 from values of 2 or greater; unanswered and uncertain values contribute nothing. A value of 2 counts as unavailable.

YAML is parsed with `yaml` and validated before use. Version 1 requires a supported time zone, a UTC ISO timestamp with milliseconds, and the 24 integer preferences. Identity is implicit in the filename and resolved against the roster. Public availability and the roster are readable without an invite.

Edits are kept as a local browser draft. To publish:

1. Select **Publish on GitHub** beside the heading in **My availability**.
2. Select **Open GitHub** in the dialog, confirm the YAML and commit directly to `data`.
3. Return to Carpe Diem and select **Reload from GitHub**.

The editor URL pre-fills new files using `filename` and `value`. Existing-file updates use GitHub's edit URL with `value`; pre-filling that route is not guaranteed. The dialog offers **Copy YAML** and an expandable **Show YAML** fallback: replace the existing contents before committing. GitHub supplies the default commit message.

Opening GitHub does not mark a draft as published. Reloading confirms matching data and clears the local draft. GitHub's raw-content cache may delay updates by a few minutes. Missing files are treated as unanswered; other network errors and malformed files are reported.

Files for separate members avoid most conflicts. Concurrent updates to the same file can still conflict. GitHub write permissions do not enforce ownership of individual files; editing only your own is a convention.

## Build and hosting

```sh
npm run build
npm run preview
```

Source files are grouped into `src/pages/`, `src/components/`, `src/lib/` and `src/cli/`, with `src/app.tsx` as the entry point and a single root `package.json`. The build type-checks the application and Vite configuration and writes static assets to `dist/`. Publish that directory on GitHub Pages or any static host. There are no production secrets or server processes.

Assets use relative paths and navigation uses hash routes (`#/` and `#/me`), so repository subpaths work without a server-side SPA fallback. Rebuild and redeploy after changing the roster or public key.

The signed-out page offers **Copy command**, which copies the command without the username placeholder; append your username before running it. At the site root it uses the hostname and optional port; under a subpath it includes the origin and pathname, without the query or fragment. This preserves `/carpe-diem/` in GitHub Pages login links.

### GitHub Pages

In the repository's **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.

The workflow in `.github/workflows/pages.yml` installs Node.js and pnpm, runs lint and the build, then uploads `dist/` and deploys it to the `github-pages` environment. It runs on pushes to `main` and can be dispatched manually from the Actions tab. Only runs on `main` deploy. Pushes to `data` do not rebuild the site.

The production URL in `config/config.yml` is `https://nodejs.github.io/carpe-diem/`. The public key must be included in the repository; the workflow needs neither `.env` nor `JWT_PRIVATE_KEY`. The repository does not track a lockfile, so CI installs dependencies with `--no-frozen-lockfile`.

Old HS256 links are incompatible and must be regenerated. Existing R2 data is not imported automatically. If migrating it manually, convert `null` to `0`, `"?"` to `1`, and numeric scores to `score + 2`, then create one version-1 YAML file per member.
