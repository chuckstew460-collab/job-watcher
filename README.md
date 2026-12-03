# Job Watcher

[![Tests](https://github.com/chuckstew460-collab/job-watcher/actions/workflows/tests.yml/badge.svg)](https://github.com/chuckstew460-collab/job-watcher/actions/workflows/tests.yml)
[![Daily pipeline](https://github.com/chuckstew460-collab/job-watcher/actions/workflows/daily.yml/badge.svg)](https://github.com/chuckstew460-collab/job-watcher/actions/workflows/daily.yml)

**Live site:** https://chuckstew460-collab.github.io/job-watcher/ ·
**Daily issues:** https://github.com/chuckstew460-collab/job-watcher/issues

A tool that watches the job market for **entry-level data analytics, financial analyst, wealth
management and investment banking** roles in **Dallas, Austin, Houston, Kansas City, St. Louis and
Chicago**. Once a day, on its own, GitHub Actions pulls every open posting from the job boards of
the watched employers, compares them with what it saw the day before, records what is new and what
is gone, opens a GitHub Issue with the changes, commits the data, and the site (GitHub Pages) shows
the result. Every posting is kept; the title rule and the city rule pick out **your search**, the
postings in one of the four roles and one of the six metro areas, which the site and the issue put
first.

Since 2026-11-16 Workday answers GitHub's servers with HTTP 429 (Too Many Requests) while still
answering a home connection, so the Workday boards are read by the **home fetch**, a scheduled task
on a home PC (see [The home fetch](#the-home-fetch)). The daily GitHub run is unchanged.

## Watch list: 63 employer boards on 6 applicant tracking systems (plus Adzuna, not active)

Every board is read through the JSON API of the applicant tracking system (ATS) that hosts it, with
a plain request and no login. No HTML page is ever parsed.

| Source key | Employer | ATS | Endpoint (JSON) | Search term |
|---|---|---|---|---|
| `jpmorgan` | JPMorgan Chase | Oracle Cloud HCM | `jpmc.fa.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions` (site CX_1001) | **`analyst`** |
| `bank-of-america` | Bank of America | Workday | `ghr.wd1.myworkdayjobs.com/wday/cxs/ghr/lateral-us/jobs` | |
| `wells-fargo` | Wells Fargo | Workday | `wd1.myworkdaysite.com/wday/cxs/wf/WellsFargoJobs/jobs` | |
| `morgan-stanley` | Morgan Stanley | Workday | `ms.wd5.myworkdayjobs.com/wday/cxs/ms/External/jobs` | |
| `capital-one` | Capital One | Workday | `capitalone.wd12.myworkdayjobs.com/wday/cxs/capitalone/Capital_One/jobs` | |
| `us-bank` | U.S. Bank | Workday | `usbank.wd1.myworkdayjobs.com/wday/cxs/usbank/US_Bank_Careers/jobs` | |
| `state-street` | State Street | Workday | `statestreet.wd1.myworkdayjobs.com/wday/cxs/statestreet/Global/jobs` | |
| `northern-trust` | Northern Trust | Workday | `ntrs.wd1.myworkdayjobs.com/wday/cxs/ntrs/northerntrust/jobs` | |
| `fidelity` | Fidelity Investments | Workday | `fmr.wd1.myworkdayjobs.com/wday/cxs/fmr/FidelityCareers/jobs` | |
| `blackrock` | BlackRock | Workday | `blackrock.wd1.myworkdayjobs.com/wday/cxs/blackrock/BlackRock_Professional/jobs` | |
| `mastercard` | Mastercard | Workday | `mastercard.wd1.myworkdayjobs.com/wday/cxs/mastercard/CorporateCareers/jobs` | |
| `sp-global` | S&P Global | Workday | `spgi.wd5.myworkdayjobs.com/wday/cxs/spgi/SPGI_Careers/jobs` | |
| `stripe` | Stripe | Greenhouse | `boards-api.greenhouse.io/v1/boards/stripe/jobs` (+ `/departments`) | |
| `coinbase` | Coinbase | Greenhouse | `boards-api.greenhouse.io/v1/boards/coinbase/jobs` (+ `/departments`) | |
| `robinhood` | Robinhood | Greenhouse | `boards-api.greenhouse.io/v1/boards/robinhood/jobs` (+ `/departments`) | |
| `point72` | Point72 | Greenhouse | `boards-api.greenhouse.io/v1/boards/point72/jobs` (+ `/departments`) | |
| `ramp` | Ramp | Ashby | `api.ashbyhq.com/posting-api/job-board/ramp` | |
| `plaid` | Plaid | Ashby | `api.ashbyhq.com/posting-api/job-board/plaid` | |
| `palantir` | Palantir | Lever | `api.lever.co/v0/postings/palantir?mode=json` | |
| `experian` | Experian | SmartRecruiters | `api.smartrecruiters.com/v1/companies/Experian/postings` | |
| `citi` | Citi | Workday | `citi.wd5.myworkdayjobs.com/wday/cxs/citi/2/jobs` | US filter |
| `texas-capital` | Texas Capital | Workday | `texascapitalbank.wd12.myworkdayjobs.com/wday/cxs/texascapitalbank/Careers/jobs` | |
| `umb` | UMB | Workday | `umb.wd1.myworkdayjobs.com/wday/cxs/umb/UMBExternal/jobs` | |
| `american-century` | American Century Investments | Workday | `americancentury.wd5.myworkdayjobs.com/wday/cxs/americancentury/AmericanCenturyInvestments/jobs` | |
| `federal-reserve` | Federal Reserve (all banks) | Workday | `rb.wd5.myworkdayjobs.com/wday/cxs/rb/FRS/jobs` | |
| `cme-group` | CME Group | Workday | `cmegroup.wd1.myworkdayjobs.com/wday/cxs/cmegroup/cme_careers/jobs` | |
| `morningstar` | Morningstar | Workday | `morningstar.wd5.myworkdayjobs.com/wday/cxs/morningstar/Morningstar/jobs` | |
| `tiaa-nuveen` | TIAA / Nuveen | Workday | `tiaa.wd1.myworkdayjobs.com/wday/cxs/tiaa/Search/jobs` | |
| `baird` | Baird | Workday | `baird.wd1.myworkdayjobs.com/wday/cxs/baird/Careers/jobs` | |
| `houlihan-lokey-campus`, `-lateral`, `-corporate` | Houlihan Lokey | Workday | `hl.wd1.myworkdayjobs.com/wday/cxs/hl/{Campus,Lateral,Corporate}/jobs` | |
| `william-blair` | William Blair | Greenhouse | `boards-api.greenhouse.io/v1/boards/williamblair/jobs` (+ `/departments`) | |
| `lincoln-international` | Lincoln International | Greenhouse | `boards-api.greenhouse.io/v1/boards/lincolninternational/jobs` (+ `/departments`) | |
| `ameriprise` | Ameriprise Financial | Workday | `ameriprise.wd5.myworkdayjobs.com/wday/cxs/ameriprise/Ameriprise/jobs` | |
| `moelis` | Moelis & Company | Workday | `moelis.wd1.myworkdayjobs.com/wday/cxs/moelis/Experienced-Hires/jobs` | |
| `pjt-partners` | PJT Partners | Workday | `pjtpartners.wd1.myworkdayjobs.com/wday/cxs/pjtpartners/Careers/jobs` | |
| `guggenheim-investments` | Guggenheim Investments | Workday | `guggenheiminvestment.wd5.myworkdayjobs.com/wday/cxs/guggenheiminvestment/External/jobs` | |
| `guggenheim-partners` | Guggenheim Partners | Workday | `guggenheim.wd1.myworkdayjobs.com/wday/cxs/guggenheim/Guggenheim_Partners/jobs` | |
| `stout` | Stout | Workday | `stout.wd5.myworkdayjobs.com/wday/cxs/stout/Stout-Careers/jobs` | |
| `invesco` | Invesco | Workday | `invesco.wd1.myworkdayjobs.com/wday/cxs/invesco/IVZ/jobs` | |
| `wintrust` | Wintrust | Workday | `wintrust.wd1.myworkdayjobs.com/wday/cxs/wintrust/Search/jobs` | |
| `ally` | Ally | Workday | `ally.wd1.myworkdayjobs.com/wday/cxs/ally/Ally/jobs` | |
| `toyota` | Toyota North America | Workday | `toyota.wd503.myworkdayjobs.com/wday/cxs/toyota/TMNA/jobs` | |
| `att`, `att-college` | AT&T | Workday | `att.wd1.myworkdayjobs.com/wday/cxs/att/{ATTGeneral,ATTcollege}/jobs` | |
| `vistra` | Vistra | Workday | `vst.wd5.myworkdayjobs.com/wday/cxs/vst/vistra_careers/jobs` | |
| `occidental`, `occidental-university` | Occidental | Workday | `oxy.wd5.myworkdayjobs.com/wday/cxs/oxy/{Corporate,UniversityRelations}/jobs` | |
| `conocophillips` | ConocoPhillips | Workday | `conocophillips.wd1.myworkdayjobs.com/wday/cxs/conocophillips/External/jobs` | |
| `centene` | Centene | Workday | `centene.wd5.myworkdayjobs.com/wday/cxs/centene/centene_external/jobs` | |
| `ameren` | Ameren | Workday | `ameren.wd1.myworkdayjobs.com/wday/cxs/ameren/External/jobs` | |
| `allstate` | Allstate | Workday | `allstate.wd5.myworkdayjobs.com/wday/cxs/allstate/allstate_careers/jobs` | |
| `motorola-solutions` | Motorola Solutions | Workday | `motorolasolutions.wd5.myworkdayjobs.com/wday/cxs/motorolasolutions/Careers/jobs` | |
| `huron` | Huron | Workday | `huron.wd1.myworkdayjobs.com/wday/cxs/huron/huroncareers/jobs` | |
| `jump-trading`, `imc`, `optiver`, `enova`, `chime`, `sofi`, `sprout-social` | Jump Trading, IMC Trading, Optiver, Enova, Chime, SoFi, Sprout Social | Greenhouse | `boards-api.greenhouse.io/v1/boards/{jumptrading,imc,optiverus,enova,chime,sofi,sproutsocial}/jobs` | |
| `match-group` | Match Group | Lever | `api.lever.co/v0/postings/matchgroup?mode=json` | |
| `adzuna` | many (each ad's own employer) | Adzuna | `api.adzuna.com/v1/api/jobs/us/search/<page>` | title searches by city |

The second round (Ameriprise down to Match Group, added 2026-11-30) was chosen by fetching about 60
candidate boards and keeping those with openings in the six metros and in the four roles.

**Search term.** JPMorgan Chase's board lists about 7,000 postings, more than 5,000, so it is
requested with the search term **`analyst`** (about 1,000 postings). Every other board is read in full.
The fetcher refuses any board over 5,000 postings that has no search term (`MAX_UNFILTERED` in
`watcher/config.py`).

**Filters.** Citi's Workday board reports exactly 2,000 postings for any query, Workday's counting cap,
so its real size cannot be checked; it is read with its own "United States" country filter
(`facets` in `config.py`, about 1,400 postings). The fetcher refuses any Workday board that reports
exactly 2,000.

**Adzuna** (added 2026-11-30, **not active**: no key has been set on the home PC, so the fetcher
skips it and there are no Adzuna raw files, history rows or status entries; the 63 boards above are
the watch list) searches many employers' ads at once: each title search in
`config.ADZUNA` (data analyst, financial analyst, FP&A, investment banking, wealth, client associate,
private banker, financial advisor), in each of the six metros, within 40 km, for ads up to 30 days
old. It needs a free key from [developer.adzuna.com](https://developer.adzuna.com/signup) in
`ADZUNA_APP_ID` / `ADZUNA_APP_KEY`; the key is kept on the home PC (in `home.env`), so only the home
fetch reads Adzuna, and the key is never saved in a raw file or an error message. A search with more
than 200 results makes the source fail rather than save an incomplete listing. Because Adzuna lists
ads up to 30 days old, an Adzuna ad older than that is marked removed. Adzuna's terms ask that every
Adzuna ad shown links to Adzuna, which the site and the issue do ("via Adzuna").

**Not added yet:** T-Mobile, Sysco and Abbott are on Workday but report exactly 2,000 postings (the
counting cap), so each would need a location filter like Citi's.
**Not added** (no public JSON job API, so they would need HTML scraping): Edward Jones (BrassRing),
Stifel and Charles Schwab (iCIMS), Commerce Bank (Phenom), Goldman Sachs (its own site). Toyota
Financial Services, Piper Sandler and Dell were not found on a public ATS API. Adzuna covers some of
their ads.

## The title rule (`watcher/role.py`)

A posting is **in a role** (`in_role = true`, with `role` naming which) when its title, ignoring
case, names one of four roles at entry level. A title gets the first role that fits:

1. **`ib` — investment banking:** names the function ("investment banking", "M&A", "mergers &
   acquisitions", "leveraged finance", "equity / debt capital markets", "ECM", "DCM"), is an analyst
   or intern title, and is not a support or sales and trading job inside the bank (operations,
   credit, talent, legal, compliance, risk, marketing, engineering, support, sales, trading, global
   markets). Coverage groups such as "Technology" or "Healthcare" stay in.
2. **`wealth` — wealth management:** "wealth" with analyst, associate, planner or strategist; a
   client associate, or client service in a wealth setting (wealth, private bank / client / wealth,
   financial advisor, Merrill, registered); a financial advisor trainee track (associate financial
   advisor, advisor trainee, advisor development program); or a private banker, relationship manager,
   client advisor or client manager in a wealth setting. Legal, compliance, engineering, technology,
   audit and recruiting jobs are left out.
3. **`finance` — financial analyst:** contains "analyst" and "financial analyst", "finance analyst",
   "analyst, finance", "financial analysis", "financial planning", "FP&A", "finance & strategy", or
   "financial reporting".
4. **`data` — data analytics:** contains "analyst" and "data", "analytics", "business
   intelligence", or "BI".

Every role leaves out specialties that share the words (crime, AML, KYC / know your customer,
security / cyber, data center, data entry) and **titles above entry level**: senior / sr, lead,
principal, staff, manager, director, vice president / VP / AVP, head, chief, managing, supervisor,
and levels III / 3 and up. A wealth relationship manager or client manager is a job, not a manager
level, so it stays in.

"Finance" on its own is not enough, because banks name business lines with it ("Public Finance –
Analyst", "Trade Finance – Client Service Analyst"). In a role: *Financial Analyst, Data Analyst
Intern, FP&A Analyst, Investment Banking Analyst, Wealth Management Client Associate, Associate
Financial Advisor, Private Banker*. Not in one: *Senior Data Analyst, Investment Banking Associate,
Credit Analyst, Corporate & Investment Banking – Trade Operations – Analyst, Private Wealth Advisor,
Financial Crimes Analyst*. The rule is applied when the history is built, so changing it re-labels
every day of the history.

## The city rule (`watcher/area.py`)

A posting's **`metro`** is the first of the six watched metro areas its location names: **Dallas**
(with Plano, Irving, Frisco, Fort Worth, Westlake, Coppell, …), **Austin** (Round Rock, Cedar Park,
…), **Houston** (The Woodlands, Sugar Land, Katy, Spring, …), **Kansas City** (Overland Park,
Leawood, Olathe, …), **St. Louis** (Clayton, Creve Coeur, O'Fallon, Chesterfield, …) or **Chicago**
(Riverwoods, Oak Brook, Naperville, Northbrook, Deerfield, …). Boards write places many ways
("Dallas TX 1445", "Us - Tx - Houston", "OFallon Missouri", "US-Chicago"), so a place name counts
only when the text around it agrees: a state written next to it must be one of that metro's states
("Westlake OH", "Arlington, VA", "Dallas, GA" do not count); a name shared with towns elsewhere
(Westlake, Arlington, Spring, Clayton, Addison, …) needs its state written; and a name that is only
part of a longer one does not count ("Saint Louis Park", "Westlake Village", "Silver Spring",
"Chicago Ave"). Remote-only postings get no metro. Workday shows a posting open in several places
only under its primary location, so such a posting counts only if its primary location is watched.

A posting is in **your search** (`in_search = true`) when it is in a role and has a metro.

## The pipeline

`.github/workflows/daily.yml` runs once a day at 12:17 UTC (and on demand from the Actions tab).
Each run takes the UTC date of the moment it starts and:

1. **Fetches every source** (`python -m watcher.fetch`) in parallel and saves what each board returned,
   gzip-compressed, to `data/raw/<date>/<source>.json.gz`. One source failing does not stop the run:
   a failed source writes no raw file that day, and every source's result (ok, count, error) is
   recorded in `data/runs/<date>.json` and in `status.json`. A board that returns no postings, or a
   Workday board whose paging comes back more than 3% short of its own total, counts as failed, so a
   glitch can never mark a whole employer's postings as removed.
2. **Builds the history** (`python -m watcher.build`) from the raw files alone (see below).
3. **Writes the status file** (`python -m watcher.status`).
4. **Opens the day's GitHub Issue** (`python -m watcher.issue`), titled with the date, listing the new
   and the removed postings with links (your search first and in full, then your roles in other
   cities, then everything else), and closes the previous day's issue. It is opened every day, even
   with no changes.
5. **Commits** the raw files, the history file, the status file and the run log.

A run that finishes and commits is a successful run, even if some sources failed. A second run on the
same day replaces that day's raw files and run log, rebuilds the history, and edits that day's issue
instead of opening another, so each day counts once. One exception: a source that already has a
successful raw file from earlier that day (from the home fetch) and that this run cannot fetch,
because it fails or has no key here, keeps that file and its run-log entry; a failure adds a `note`
to the entry ("kept the fetch from …; this run failed: …").

## The home fetch

`watcher/home.py` reads the boards GitHub's servers cannot: every source whose ATS is in
`config.HOME_ATS` (Workday, and Adzuna when its key is set). A Windows scheduled task runs it every
day at 8:00 AM (and as soon as the PC is on, if it was off then), in a clone of the repository made
only for it. Each time it:

1. waits while a daily GitHub run is queued or running (checked with `gh`), so the two never push at
   the same time;
2. fetches those boards;
3. resets the clone to `origin/main`, saves the boards that answered into today's raw files and run
   log (like `fetch --only`: other sources' files stay), rebuilds the history and status, commits
   ("Home fetch <date>: …"), pushes, and updates today's issue;
4. if the push is refused because the daily run pushed first, repeats step 3 on top of it without
   fetching again.

A board that fails at home changes nothing. Whichever of the two runs comes first in a UTC day, the
day ends with both runs' boards, because the daily run keeps the home fetch's files (see above). The
command refuses to run in a folder without a `.home-clone` file, because step 3 throws away local
changes.

Setup, once, in PowerShell from any copy of the repository:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-home.ps1
# optional, for Adzuna: put the free key in the home clone
Set-Content $env:USERPROFILE\job-watcher-home\home.env "ADZUNA_APP_ID=<id>`nADZUNA_APP_KEY=<key>"
Start-ScheduledTask -TaskName "Job Watcher home fetch"   # run it now; log: job-watcher-home\home-fetch.log
```

### Build the history file from the raw files

```bash
python -m watcher.build
```

This reads every `data/raw/<date>/<source>.json.gz` in date order and writes `data/history.csv`. It
depends on the raw files alone, so running it again produces the same file byte for byte. The Tests
workflow checks this on every push by rebuilding and comparing with the committed file. Day by day:

- every posting from every source is converted to the common columns (`watcher/normalize.py`); every
  posting the board returns is kept, not only the ones in the role;
- each posting is labelled with the title rule (`in_role`, `role`), the city rule (`metro`) and
  both (`in_search`), from its latest title and location;
- a posting seen for the first time gets that day as `first_seen`;
- every posting its source lists that day gets that day as `last_seen`;
- an open posting is marked `removed`, with that day as `removed_date`, when its source has a raw file
  for that day and no longer lists it (a source with no raw file that day changes nothing);
- a removed posting that its source lists again becomes `open` again, with `removed_date` cleared and
  `first_seen` unchanged;
- rows are sorted by `posting_id`.

## Data files

**`data/history.csv`**, one row per posting:

| Column | Meaning |
|---|---|
| `posting_id` | `<source>:<source_id>`, e.g. `capital-one:R232131-1` |
| `source`, `source_id` | the source key and the board's own ID for the posting |
| `employer`, `title`, `location`, `department` | from the board (latest listing); `department` is empty for Workday, whose list has none |
| `posted_date` | the board's posting date, UTC (first non-empty value seen); empty when the board gives none |
| `url` | the posting's page, where you apply |
| `in_role` | `true` / `false`, the title rule |
| `role` | which role: `ib`, `wealth`, `finance`, `data`, or empty |
| `metro` | which watched metro area: `Dallas`, `Austin`, `Houston`, `Kansas City`, `St. Louis`, `Chicago`, or empty |
| `in_search` | `true` / `false`: in a role **and** in a watched metro |
| `first_run` | `true` if the posting was listed in its source's first raw file (already open when watching began) |
| `first_seen`, `last_seen` | first and latest date its source listed it |
| `status`, `removed_date` | `open` or `removed`, and the date it was removed |

All dates are UTC dates written `YYYY-MM-DD`.

**`data/status.json`** describes the latest run: `run_time` (UTC), `run_date`, `first_run_date` (date of
the earliest raw file), `days_with_success` (number of different dates with a raw file), `run_dates`
(those dates, oldest first), `open`,
`new_today` (first seen in the latest run, first-run postings left out), `removed_today`, `in_role` (the
same three counts for the roles, any city), `in_search` (the same three counts for your search),
`search` (the role labels and metro names), and `sources` (one entry per source: `name`, `employer`,
`ats`, `ok`, `count`, `error`, and `note` when a file was kept from an earlier fetch that day).

**`data/raw/<date>/<source>.json.gz`** is one envelope per source per day:
`{source, employer, ats, board, board_url, search, fetched_at, responses: [{request, json}, ...]}`,
where `responses` holds each JSON answer exactly as the board sent it (every page of a paged board).
One exception keeps the repository small: Workday repeats its whole filter menu (`facets`, up to
200 KB for Bank of America) on every page, so it is kept on the first page only.

**`data/runs/<date>.json`** is the run log: each source's result, error, request count and time.

### How each ATS maps to the common columns

| ATS | `source_id` | `title` | `location` | `department` | `posted_date` | `url` |
|---|---|---|---|---|---|---|
| Greenhouse | `id` | `title` | `location.name` | from the `/departments` endpoint | `first_published` | `absolute_url` |
| Lever | `id` | `text` | `categories.location` | `categories.department` or `team` | `createdAt` (epoch ms) | `hostedUrl` |
| Ashby | `id` | `title` | `location` | `department` | `publishedAt` | `jobUrl` |
| SmartRecruiters | `id` | `name` | `location.fullLocation` (or city, region, country) | `department.label` | `releasedDate` | `jobs.smartrecruiters.com/<company>/<id>` |
| Workday | requisition ID at the end of `externalPath` | `title` | `locationsText`; for "3 Locations", the primary location from the link | (none) | from "Posted N Days Ago" and the fetch date; "30+ Days Ago" is empty | board URL + `externalPath` |
| Oracle HCM | `Id` | `Title` | `PrimaryLocation` | `JobFunction` or `JobFamily` | `PostedDate` | candidate-experience URL + `/job/<Id>` |
| Adzuna | `id` | `title` (search highlighting removed) | `location.area`: "<place>, <state>" | `category.label` | `created` | `redirect_url` |

For Adzuna, `employer` is the ad's own `company.display_name`, not the source's.

Text is trimmed to one line. Locations are tidied so boards can be compared: a trailing
"United States" is dropped, US state names become codes ("Purchase, New York" → "Purchase, NY"),
repeated or empty parts and "(HQ)" are removed, and all-caps words get title case.

## The site

Four pages share one navigation bar, one set of fonts (IBM Plex Sans and Mono) and one set of colors,
with a light and a dark theme. Each page loads `data/history.csv` and `data/status.json` in the browser
and does its calculations there. Clicking any posting opens a side panel with its details (status,
posting date, first seen, age), an Apply link, your tracker stage and notes, and up to five similar
openings in your search (same role and city). Escape closes it.

- **Today** (`index.html`): the last run at a glance. The time of the last run; the status of every
  job board (ok or failed, with its posting count; a warning when any failed, the boards read by the
  home fetch marked with a house); the four counts from `status.json` as tiles: days with a
  successful run (with "every day since" the first run and one square per day of the last five
  weeks), open postings (with a 14-day sparkline), new today and removed today, each split into your
  role and your search, plus your tracker; the lists of new and removed postings in the last run
  (all of them by default, or only those in your role or your search; 30 shown, then "Show all");
  then your search: the number open in it, how many are new since your last visit (the browser
  remembers the data date of your previous visit), a role × city matrix of open postings in your
  search, each square a link into Browse filtered to that role and city, and this week's new and
  closed postings in your search.
- **Browse** (`browse.html`): open postings, with a switch between postings in your role
  (`in_role`, the default) and all postings, plus your search (role and city) and the ones in your
  tracker; one-click role and city filters that show how many postings
  each holds; a title search (press `/`); more filters (employer, location, days open, sort); a
  "new since your last visit" toggle; an Apply link and a bookmark (save to your tracker) on every
  posting. The filters are kept in the address, so a filtered view can be bookmarked.
- **Tracker** (`tracker.html`): every posting you saved, on a board with five columns (Saved,
  Applied, Interviewing, Offer, Closed). Drag a card to another column or use its menu; the applied
  date is recorded the first time a posting moves to Applied; a card shows when its posting has
  closed. A summary counts each stage, and **Export CSV** downloads the whole tracker. The tracker
  and notes are kept in this browser (`localStorage`); the old star shortlist moves into it as Saved.
- **Market** (`market.html`): six sections computed from the history file, each with a heading that
  states the finding, a paragraph and a chart (plus a table of the numbers): new postings per day
  (all and in your role, with your search in the table), removed postings per day (all and in your
  role), open postings per employer, median days open,
  the share removed within seven days, and top locations. First-run postings are left out where the
  definitions say so.

**Installable.** `manifest.webmanifest` and the service worker `sw.js` make the site an app the
browser can install. Online, every request goes to the network first, so pages and data are fresh;
the service worker keeps a copy of each answer. Offline, it serves those copies, so the site still
opens and shows the last data it loaded.

## Tests

```bash
python -m pytest
```

The pytest suite covers the conversion of each of the six ATS formats to the common columns
(`tests/test_normalize.py`, using raw fixtures in `tests/fixtures/`), the title rule
(`tests/test_role.py`), the city rule (`tests/test_area.py`), the first-seen, last-seen, removed and
reopened logic and reproducible rebuilds (`tests/test_history.py`), failure isolation and same-day
reruns in the fetcher (`tests/test_fetch.py`), Adzuna, Workday filters and the home fetch
(`tests/test_new_sources.py`), and the status file and issue body (`tests/test_status_issue.py`).
`.github/workflows/tests.yml` runs them on every push and after every daily run.

## Run it locally

```bash
python -m venv .venv && .venv/Scripts/activate      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m watcher.run                 # fetch + build + status into data/
python -m watcher.run --skip-fetch    # rebuild history and status from the raw files only
python -m watcher.issue --dry-run     # print the day's issue instead of posting it
python -m watcher.fetch --only stripe,ramp --data-dir scratch/data   # try a few sources elsewhere
python -m http.server                 # then open http://localhost:8000
```

## Every file

| File | What it does |
|---|---|
| `README.md` | This document. |
| `requirements.txt` | Python dependencies: `requests` (HTTP) and `pytest` (tests). |
| `pytest.ini` | pytest settings: test folder and import path. |
| `.gitignore` | Keeps the virtual environment, caches, `scratch/`, and the home fetch's marker, key file and log out of git. |
| `.gitattributes` | LF line endings everywhere (so the history rebuilds byte-identically on any OS); `.gz`/`.png` are binary. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are, without Jekyll. |
| `watcher/__init__.py` | Marks `watcher` as a Python package. |
| `watcher/config.py` | The watch list (64 sources with ATS, board, search term or filters), the Adzuna searches, the boards read at home, paths, site URL, the 5,000 cap. |
| `watcher/fetch.py` | Step 1: one fetcher per ATS (paging, retries, completeness checks); writes raw files and the run log. |
| `watcher/normalize.py` | One converter per ATS from a raw file to the common columns; date and location cleaning. |
| `watcher/role.py` | The title rule: four roles at entry level. |
| `watcher/area.py` | The city rule: the six metro areas. |
| `watcher/home.py` | The home fetch: reads the Workday boards (and Adzuna) from a home PC and pushes them. |
| `scripts/setup-home.ps1` | One-time setup of the home fetch: its own clone, a virtual environment, the scheduled task. |
| `scripts/home-fetch.ps1` | What the scheduled task runs: the home fetch, logged to `home-fetch.log`. |
| `watcher/build.py` | Step 2: replays the raw files into `data/history.csv`. |
| `watcher/status.py` | Step 3: writes `data/status.json`. |
| `watcher/issue.py` | Step 4: opens or updates the day's GitHub Issue and closes the previous one. |
| `watcher/run.py` | Runs steps 1–3 (and optionally 4) in one command. |
| `tests/conftest.py` | Test helpers that write small raw files and run logs into a temporary folder. |
| `tests/test_normalize.py` | Conversion of each ATS to the common columns; location, date and Workday helpers. |
| `tests/test_role.py` | Titles in and out of each role, and above entry level. |
| `tests/test_area.py` | Location texts in and out of each metro area. |
| `tests/test_new_sources.py` | Adzuna (conversion, paging, keys never saved), Workday filters and cap, keeping the home fetch's files, the home fetch's guards. |
| `tests/test_history.py` | first_seen / last_seen / removed / reopened / first_run, sorting, reproducible rebuild. |
| `tests/test_fetch.py` | A failing source is isolated; empty boards fail; same-day reruns replace files but keep an earlier good file for a failing source; 5,000 cap. |
| `tests/test_status_issue.py` | Status counts and the daily issue body (links, empty days, truncation). |
| `tests/fixtures/*.json` | One sample raw file per ATS (greenhouse, lever, ashby, smartrecruiters, workday, oracle). |
| `tests/fixtures/make_fixtures.py` | Regenerates those fixtures. |
| `.github/workflows/daily.yml` | The daily schedule: fetch, build, status, issue, commit. |
| `.github/workflows/tests.yml` | Runs pytest on every push and after each daily run, and checks the history rebuilds from the raw files. |
| `index.html` | The Today page. |
| `browse.html` | The Browse page. |
| `tracker.html` | The Tracker page. |
| `market.html` | The Market page. |
| `manifest.webmanifest` | Web app manifest (name, icons, start URL) that makes the site installable. |
| `sw.js` | Service worker: network-first with an offline copy of pages and data. |
| `assets/css/site.css` | The shared look: color tokens (light and dark), nav bar, cards, lists, charts. |
| `assets/js/common.js` | Shared code: nav bar, theme switch, data loading, CSV parser, dates, shortlist, service worker registration. |
| `assets/js/charts.js` | Chart kit for the Market page: column chart, ranked bars, segmented bar, tooltip, table view. |
| `assets/js/today.js` | Builds the Today page (last run, board status, the four status counts, the last run's new and removed lists, your search). |
| `assets/js/browse.js` | Builds the Browse page (your role / all postings switch, role and city pills, search, filters in the address, bookmarks). |
| `assets/js/tracker.js` | Builds the Tracker page (stage board, drag and drop, CSV export). |
| `assets/js/market.js` | Computes the six Market sections from the history file. |
| `assets/icons/favicon.svg` | Site icon. |
| `assets/icons/icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png` | App icons for installing. |
| `data/history.csv` | The history file (one row per posting), written by the build. |
| `data/status.json` | The status of the latest run. |
| `data/raw/<date>/<source>.json.gz` | What each board returned that day, compressed. |
| `data/runs/<date>.json` | Every source's result for that day's run. |
