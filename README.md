# crypto-address guard

Locks three `crypto_addresses.address` rows to fixed values via GitHub Actions.
If anything changes them, the next scheduled run (every 5 minutes) reverts them.

## Files

- `guard.js` — the guard script.
- `.github/workflows/guard.yml` — runs it every 5 minutes.
- `.github/workflows/keepalive.yml` — monthly commit to defeat GitHub's 60-day cron disable.
- `test-local.sh` — run once locally to verify (gitignored).

## Setup

### 1. Push to GitHub

```bash
git init -b main
git add .
git commit -m "initial"
