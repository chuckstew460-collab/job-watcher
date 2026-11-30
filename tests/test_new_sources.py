"""Sources added for the city search: Adzuna, Workday filters, and the home fetch."""
import json
import os
from datetime import datetime, timezone

import pytest
import requests

import watcher.fetch as fetch
from watcher import config, home
from watcher.fetch import Client, SourceError
from watcher.normalize import COLUMNS, normalize

NOW = datetime(2026, 11, 30, 14, 0, tzinfo=timezone.utc)
DAY = "2026-11-30"


def adzuna_env(results):
    return {"source": "adzuna", "employer": "Adzuna", "ats": "adzuna", "board": "",
            "board_url": "https://www.adzuna.com", "search": "", "fetched_at": f"{DAY}T14:00:00Z",
            "responses": [{"request": {"method": "GET", "url": "search/1"},
                           "json": {"count": len(results), "results": results}}]}


def test_adzuna_rows_keep_each_ads_employer_and_build_the_location_from_its_places():
    rows = normalize(adzuna_env([
        {"id": "4001", "title": "<strong>Financial</strong> <strong>Analyst</strong> &amp; FP&amp;A",
         "company": {"display_name": "Toyota Financial Services"},
         "location": {"display_name": "Plano, Collin County",
                      "area": ["US", "Texas", "Collin County", "Plano"]},
         "category": {"label": "Accounting & Finance Jobs"}, "created": "2026-11-28T09:30:00Z",
         "redirect_url": "https://www.adzuna.com/land/ad/4001"},
        {"id": "4002", "title": "Data Analyst", "company": {},
         "location": {"display_name": "Texas", "area": ["US", "Texas"]},
         "redirect_url": "https://www.adzuna.com/land/ad/4002"},
        {"id": "4001", "title": "duplicate from a second search"},  # same ad, two searches
    ]))
    assert [list(r) == COLUMNS for r in rows] == [True, True]
    first, second = rows
    assert first == {"posting_id": "adzuna:4001", "source": "adzuna", "source_id": "4001",
                     "employer": "Toyota Financial Services", "title": "Financial Analyst & FP&A",
                     "location": "Plano, TX", "department": "Accounting & Finance Jobs",
                     "posted_date": "2026-11-28", "url": "https://www.adzuna.com/land/ad/4001"}
    assert second["employer"] == "Adzuna" and second["location"] == "Texas"


@pytest.fixture
def adzuna_api(monkeypatch):
    """Fake Adzuna: answers every search with `pages` of results and records the calls."""
    calls, state = [], {"count": 3, "fail": None}

    def fake_request(self, method, url, params=None, json=None, timeout=None):
        calls.append((url, dict(params)))
        if state["fail"]:
            raise requests.HTTPError(f"401 Client Error for url: {url}?app_id={params['app_id']}"
                                     f"&app_key={params['app_key']}")
        page = int(url.rsplit("/", 1)[1])
        resp = requests.Response()
        resp.status_code = 200
        n = state["count"]
        results = [{"id": f"{params['title_only']}-{params['where']}-{i}", "title": params["title_only"]}
                   for i in range((page - 1) * 50, min(page * 50, n))]
        resp._content = json_dumps({"count": n, "results": results})
        return resp

    monkeypatch.setattr(requests.Session, "request", fake_request)
    monkeypatch.setitem(config.ADZUNA, "pause_seconds", 0)
    monkeypatch.setenv("ADZUNA_APP_ID", "id-123")
    monkeypatch.setenv("ADZUNA_APP_KEY", "secret-key-456")
    return calls, state


def json_dumps(obj):
    return json.dumps(obj).encode()


ADZUNA_SRC = next(s for s in config.SOURCES if s["ats"] == "adzuna")


def test_adzuna_searches_every_title_in_every_metro_and_never_saves_the_key(adzuna_api):
    calls, state = adzuna_api
    result, env = fetch.fetch_source(ADZUNA_SRC, f"{DAY}T14:00:00Z")
    assert result["ok"], result["error"]
    assert len(calls) == len(config.ADZUNA["where"]) * len(config.ADZUNA["titles"])
    assert {p["where"] for _, p in calls} == set(config.ADZUNA["where"].values())
    assert {p["title_only"] for _, p in calls} == set(config.ADZUNA["titles"])
    saved = json.dumps(env)
    assert "secret-key-456" not in saved and "id-123" not in saved
    assert env["responses"][0]["request"]["params"]["title_only"] == config.ADZUNA["titles"][0]


def test_adzuna_reads_every_page_and_fails_when_a_search_is_too_big(adzuna_api):
    calls, state = adzuna_api
    state["count"] = 120  # three pages of 50
    result, _ = fetch.fetch_source(ADZUNA_SRC, f"{DAY}T14:00:00Z")
    assert result["ok"]
    assert len(calls) == 3 * len(config.ADZUNA["where"]) * len(config.ADZUNA["titles"])
    state["count"] = config.ADZUNA["max_pages"] * 50 + 1
    result, env = fetch.fetch_source(ADZUNA_SRC, f"{DAY}T14:00:00Z")
    assert not result["ok"] and env is None and "narrow config.ADZUNA" in result["error"]


def test_adzuna_error_messages_never_show_the_key(adzuna_api):
    calls, state = adzuna_api
    state["fail"] = True
    result, _ = fetch.fetch_source(ADZUNA_SRC, f"{DAY}T14:00:00Z")
    assert not result["ok"] and "401" in result["error"]
    assert "secret-key-456" not in result["error"] and "id-123" not in result["error"]


def test_a_source_that_needs_a_key_is_skipped_without_it(monkeypatch):
    monkeypatch.delenv("ADZUNA_APP_ID", raising=False)
    monkeypatch.delenv("ADZUNA_APP_KEY", raising=False)
    assert not fetch.available(ADZUNA_SRC)
    assert fetch.available({"name": "x", "ats": "greenhouse"})
    monkeypatch.setenv("ADZUNA_APP_ID", "a")
    monkeypatch.setenv("ADZUNA_APP_KEY", "b")
    assert fetch.available(ADZUNA_SRC)


def test_workday_sends_the_source_facets_and_refuses_a_capped_total(monkeypatch):
    bodies = []

    def fake_call(self, method, url, *, params=None, body=None, drop=(), hide=()):
        bodies.append(body)
        return {"total": total, "jobPostings": [{"externalPath": f"/job/x_{body['offset'] + i}"}
                                                for i in range(min(20, total - body["offset"]))]}

    monkeypatch.setattr(Client, "call", fake_call)
    src = {"name": "citi", "ats": "workday", "host": "h", "tenant": "t", "site": "s",
           "facets": {"Country_and_Jurisdiction": ["us-id"]}}
    total = 30
    fetch.fetch_workday(src, Client())
    assert bodies[0]["appliedFacets"] == {"Country_and_Jurisdiction": ["us-id"]}
    total = 2000
    with pytest.raises(SourceError, match="counting cap"):
        fetch.fetch_workday(src, Client())


@pytest.fixture
def boards(monkeypatch):
    boards = {}

    def fake(source, client):
        listing = boards[source["name"]]
        if isinstance(listing, Exception):
            raise listing
        jobs = [{"id": i, "title": t, "location": {"name": "Dallas, TX"}, "absolute_url": f"u/{i}"}
                for i, t in enumerate(listing, 1)]
        client.responses.append({"request": {"method": "GET", "url": "jobs"}, "json": {"jobs": jobs}})
        client.responses.append({"request": {"method": "GET", "url": "departments"},
                                 "json": {"departments": []}})

    monkeypatch.setitem(fetch.FETCHERS, "greenhouse", fake)
    return boards


def src(name):
    return {"name": name, "employer": name.title(), "ats": "greenhouse", "board": name}


def test_daily_run_keeps_a_home_only_source_it_did_not_fetch(boards, tmp_path):
    # morning: the home fetch saves "keyed" (a source the daily run has no key for)
    boards.update(keyed=["Data Analyst"])
    fetch.run(tmp_path, [src("keyed")], now=NOW, whole_day=False)
    # afternoon: the daily run fetches only "plain"
    boards.update(plain=["Teller"])
    log = fetch.run(tmp_path, [src("plain")], now=NOW.replace(hour=20))
    assert sorted(p.name for p in (tmp_path / "raw" / DAY).iterdir()) == ["keyed.json.gz", "plain.json.gz"]
    entries = {r["name"]: r for r in log["sources"]}
    assert entries["keyed"]["ok"] and "note" not in entries["keyed"]
    assert entries["plain"]["ok"]


def test_home_fetch_reads_workday_and_keyed_sources_only(monkeypatch):
    monkeypatch.delenv("ADZUNA_APP_ID", raising=False)
    monkeypatch.delenv("ADZUNA_APP_KEY", raising=False)
    names = {s["name"] for s in home.home_sources()}
    assert "bank-of-america" in names and "citi" in names and "houlihan-lokey-campus" in names
    assert "stripe" not in names and "jpmorgan" not in names and "adzuna" not in names
    monkeypatch.setenv("ADZUNA_APP_ID", "a")
    monkeypatch.setenv("ADZUNA_APP_KEY", "b")
    assert "adzuna" in {s["name"] for s in home.home_sources()}


def test_home_fetch_refuses_to_run_outside_its_own_clone(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(config, "ROOT", tmp_path)  # no .home-clone marker here
    monkeypatch.setattr(fetch, "fetch_all", lambda *a, **k: pytest.fail("must not fetch"))
    assert home.main([]) == 2
    assert ".home-clone" in capsys.readouterr().err


def test_home_env_file_is_read_without_overriding_the_environment(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "ROOT", tmp_path)
    (tmp_path / "home.env").write_text("# keys\nADZUNA_APP_ID=from-file\nADZUNA_APP_KEY = k2\n",
                                       encoding="utf-8")
    monkeypatch.delenv("ADZUNA_APP_ID", raising=False)
    monkeypatch.setenv("ADZUNA_APP_KEY", "already-set")
    home.load_env_file()
    assert os.environ["ADZUNA_APP_ID"] == "from-file"
    assert os.environ["ADZUNA_APP_KEY"] == "already-set"


def test_new_sources_are_configured():
    names = {s["name"] for s in config.SOURCES}
    assert {"citi", "texas-capital", "umb", "american-century", "federal-reserve", "cme-group",
            "morningstar", "tiaa-nuveen", "baird", "houlihan-lokey-campus", "houlihan-lokey-lateral",
            "houlihan-lokey-corporate", "william-blair", "lincoln-international", "adzuna"} <= names
