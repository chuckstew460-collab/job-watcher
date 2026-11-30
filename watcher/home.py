"""Fetch the boards GitHub's servers cannot reach, from a home PC, and push them.

    python -m watcher.home             # in the home clone only (see README)
    python -m watcher.home --dry-run   # fetch and save into this folder; no git, no issue

Since 2026-11-16 Workday has answered GitHub Actions with HTTP 429 while still
answering a home connection, and the Adzuna key is kept on the home PC only.
The daily GitHub run is unchanged; this command adds those boards to the same
day:

  1. it waits while a daily GitHub run is queued or running, so the two never
     push at the same time;
  2. it fetches every source whose ATS is in config.HOME_ATS;
  3. it resets this clone to origin/main, saves the boards that answered into
     today's raw files and run log (other sources' files stay as they are),
     rebuilds history.csv and status.json, commits and pushes, then updates
     today's issue;
  4. if the push is refused because the daily run pushed first, it repeats
     step 3 on top of that commit, without fetching again.

A board that fails here changes nothing, so the daily run's result for it
stands. When the daily run comes later the same day and cannot reach a board
this command saved, it keeps this command's file (fetch.save).

Keys: a file named home.env next to this README, with lines such as
ADZUNA_APP_ID=..., is read into the environment. It is git-ignored.

Step 3 throws away local changes, so the command only runs in a folder that
holds a file named .home-clone (made once by scripts/setup-home.ps1), never in
a working copy.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone

from . import build, config, fetch, issue, status

MARKER = ".home-clone"
ENV_FILE = "home.env"
REPO = config.REPO_URL.removeprefix("https://github.com/")
BUSY = {"queued", "in_progress", "waiting", "requested", "pending"}


def load_env_file() -> None:
    path = config.ROOT / ENV_FILE
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        name, sep, value = line.strip().partition("=")
        if sep and name and not name.startswith("#"):
            os.environ.setdefault(name.strip(), value.strip())


def home_sources() -> list[dict]:
    return [s for s in config.SOURCES if s["ats"] in config.HOME_ATS and fetch.available(s)]


def _git(*args: str, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=config.ROOT, check=check, text=True, capture_output=True)


def _gh(*args: str) -> str | None:
    try:
        r = subprocess.run(["gh", *args], cwd=config.ROOT, text=True, capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return r.stdout.strip() if r.returncode == 0 else None


def daily_run_busy() -> bool:
    out = _gh("run", "list", "--repo", REPO, "--workflow", "daily.yml", "--limit", "5",
              "--json", "status")
    return bool(out) and any(r.get("status") in BUSY for r in json.loads(out))


def wait_for_daily_run(max_minutes: int = 30) -> None:
    for _ in range(max_minutes):
        if not daily_run_busy():
            return
        print("the daily GitHub run is queued or running; waiting a minute", flush=True)
        time.sleep(60)


def save_and_rebuild(outcomes: list, run_time: str) -> dict:
    fetch.save(config.DATA_DIR, outcomes, run_time, whole_day=False)
    d = ["--data-dir", str(config.DATA_DIR)]
    build.main(d)
    status.main(d)
    return json.loads((config.DATA_DIR / "status.json").read_text(encoding="utf-8"))


def update_issue() -> None:
    token = _gh("auth", "token")
    if not token:
        print("gh is not signed in; the daily run will update today's issue")
        return
    os.environ.update(GITHUB_TOKEN=token, GITHUB_REPOSITORY=REPO)
    try:
        issue.main(["--data-dir", str(config.DATA_DIR)])
    except Exception as exc:  # the data is pushed; the issue is a nicety
        print(f"issue not updated: {type(exc).__name__}: {exc}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true",
                    help="fetch and save into this folder only: no git, no issue, no marker needed")
    args = ap.parse_args(argv)
    if not args.dry_run and not (config.ROOT / MARKER).exists():
        print(f"refusing to run: {config.ROOT} has no {MARKER} file. This command resets its "
              "folder to origin/main, so it only runs in the clone made for it "
              "(scripts/setup-home.ps1).", file=sys.stderr)
        return 2
    load_env_file()
    sources = home_sources()
    if not args.dry_run:
        wait_for_daily_run()

    run_time = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    outcomes = fetch.fetch_all(sources, run_time)
    good = [(r, env) for r, env in outcomes if env is not None]
    print(f"{run_time}: {len(good)}/{len(outcomes)} home boards answered")
    for r, _ in outcomes:
        print(f"  {'ok  ' if r['ok'] else 'FAIL'} {r['name']:26} {r['count']:6} postings  "
              f"{r['requests']:4} requests  {r['seconds']:6}s  {r['error']}")
    if not good:
        return 1
    if args.dry_run:
        save_and_rebuild(good, run_time)
        return 0

    for attempt in range(1, 4):
        _git("fetch", "--quiet", "origin")
        _git("reset", "--quiet", "--hard", "origin/main")
        s = save_and_rebuild(good, run_time)
        _git("add", "data")
        msg = (f"Home fetch {run_time[:10]}: {len(good)}/{len(outcomes)} home boards ok, "
               f"+{s['new_today']} new, -{s['removed_today']} removed")
        if _git("commit", "--quiet", "-m", msg, check=False).returncode != 0:
            print("nothing to commit")
            return 0
        wait_for_daily_run()
        if _git("push", "--quiet", "origin", "HEAD:main", check=False).returncode == 0:
            print(f"pushed: {msg}")
            update_issue()
            return 0
        print(f"push refused (attempt {attempt}); trying again on top of the newer commit")
        time.sleep(10)
    return 1


if __name__ == "__main__":
    sys.exit(main())
