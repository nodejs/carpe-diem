# Project Instructions

- Do not add or run automated tests in this repository unless the user explicitly requests them.
- Use builds, type checks and lint for verification instead.
- Use the root `.env` as the single local configuration file for the login CLI.
- Keep `JWT_PRIVATE_KEY` out of committed files and `VITE_*` variables. Only the ES256 public key is bundled in the static frontend.
