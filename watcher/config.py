"""Watch list and shared settings.

Every source is one employer's job board, read through the applicant tracking
system (ATS) that hosts it. Each board answers a plain HTTP request, with no
login, in JSON. The `name` is the source key used in file names and in
posting_id; `employer` is the display name.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

REPO_URL = "https://github.com/chuckstew460-collab/job-watcher"
SITE_URL = "https://chuckstew460-collab.github.io/job-watcher/"
USER_AGENT = f"job-watcher/1.0 (+{REPO_URL})"

# A board that lists more than this many postings must be read with a search term.
MAX_UNFILTERED = 5000

SOURCES = [
    # --- Oracle Cloud HCM (Candidate Experience REST API) ---
    # JPMorgan's board lists ~7,000 postings, above the 5,000 cap, so it is
    # requested with the search term "analyst".
    {"name": "jpmorgan", "employer": "JPMorgan Chase", "ats": "oracle",
     "host": "jpmc.fa.oraclecloud.com", "site": "CX_1001", "search": "analyst"},

    # --- Workday (cxs JSON API behind *.myworkdayjobs.com) ---
    {"name": "bank-of-america", "employer": "Bank of America", "ats": "workday",
     "host": "ghr.wd1.myworkdayjobs.com", "tenant": "ghr", "site": "lateral-us"},
    {"name": "wells-fargo", "employer": "Wells Fargo", "ats": "workday",
     "host": "wd1.myworkdaysite.com", "tenant": "wf", "site": "WellsFargoJobs",
     "board_url": "https://wd1.myworkdaysite.com/recruiting/wf/WellsFargoJobs"},
    {"name": "morgan-stanley", "employer": "Morgan Stanley", "ats": "workday",
     "host": "ms.wd5.myworkdayjobs.com", "tenant": "ms", "site": "External"},
    {"name": "capital-one", "employer": "Capital One", "ats": "workday",
     "host": "capitalone.wd12.myworkdayjobs.com", "tenant": "capitalone", "site": "Capital_One"},
    {"name": "us-bank", "employer": "U.S. Bank", "ats": "workday",
     "host": "usbank.wd1.myworkdayjobs.com", "tenant": "usbank", "site": "US_Bank_Careers"},
    {"name": "state-street", "employer": "State Street", "ats": "workday",
     "host": "statestreet.wd1.myworkdayjobs.com", "tenant": "statestreet", "site": "Global"},
    {"name": "northern-trust", "employer": "Northern Trust", "ats": "workday",
     "host": "ntrs.wd1.myworkdayjobs.com", "tenant": "ntrs", "site": "northerntrust"},
    {"name": "fidelity", "employer": "Fidelity Investments", "ats": "workday",
     "host": "fmr.wd1.myworkdayjobs.com", "tenant": "fmr", "site": "FidelityCareers"},
    {"name": "blackrock", "employer": "BlackRock", "ats": "workday",
     "host": "blackrock.wd1.myworkdayjobs.com", "tenant": "blackrock", "site": "BlackRock_Professional"},
    {"name": "mastercard", "employer": "Mastercard", "ats": "workday",
     "host": "mastercard.wd1.myworkdayjobs.com", "tenant": "mastercard", "site": "CorporateCareers"},
    {"name": "sp-global", "employer": "S&P Global", "ats": "workday",
     "host": "spgi.wd5.myworkdayjobs.com", "tenant": "spgi", "site": "SPGI_Careers"},

    # --- Greenhouse (boards-api.greenhouse.io) ---
    {"name": "stripe", "employer": "Stripe", "ats": "greenhouse", "board": "stripe"},
    {"name": "coinbase", "employer": "Coinbase", "ats": "greenhouse", "board": "coinbase"},
    {"name": "robinhood", "employer": "Robinhood", "ats": "greenhouse", "board": "robinhood"},
    {"name": "point72", "employer": "Point72", "ats": "greenhouse", "board": "point72"},

    # --- Ashby (api.ashbyhq.com posting API) ---
    {"name": "ramp", "employer": "Ramp", "ats": "ashby", "board": "ramp"},
    {"name": "plaid", "employer": "Plaid", "ats": "ashby", "board": "plaid"},

    # --- Lever (api.lever.co postings API) ---
    {"name": "palantir", "employer": "Palantir", "ats": "lever", "board": "palantir"},

    # --- SmartRecruiters (api.smartrecruiters.com posting API) ---
    {"name": "experian", "employer": "Experian", "ats": "smartrecruiters", "board": "Experian"},

    # --- Added 2026-11-30 for the six watched metros (watcher/area.py) ---
    # Workday. Citi's board reports exactly 2,000 postings (Workday's counting
    # cap), so it is read with its "United States" country filter (~1,400).
    {"name": "citi", "employer": "Citi", "ats": "workday",
     "host": "citi.wd5.myworkdayjobs.com", "tenant": "citi", "site": "2",
     "facets": {"Country_and_Jurisdiction": ["bc33aa3152ec42d4995f4791a106ed09"]}},
    {"name": "texas-capital", "employer": "Texas Capital", "ats": "workday",
     "host": "texascapitalbank.wd12.myworkdayjobs.com", "tenant": "texascapitalbank", "site": "Careers"},
    {"name": "umb", "employer": "UMB", "ats": "workday",
     "host": "umb.wd1.myworkdayjobs.com", "tenant": "umb", "site": "UMBExternal"},
    {"name": "american-century", "employer": "American Century Investments", "ats": "workday",
     "host": "americancentury.wd5.myworkdayjobs.com", "tenant": "americancentury",
     "site": "AmericanCenturyInvestments"},
    {"name": "federal-reserve", "employer": "Federal Reserve", "ats": "workday",
     "host": "rb.wd5.myworkdayjobs.com", "tenant": "rb", "site": "FRS"},
    {"name": "cme-group", "employer": "CME Group", "ats": "workday",
     "host": "cmegroup.wd1.myworkdayjobs.com", "tenant": "cmegroup", "site": "cme_careers"},
    {"name": "morningstar", "employer": "Morningstar", "ats": "workday",
     "host": "morningstar.wd5.myworkdayjobs.com", "tenant": "morningstar", "site": "Morningstar"},
    {"name": "tiaa-nuveen", "employer": "TIAA / Nuveen", "ats": "workday",
     "host": "tiaa.wd1.myworkdayjobs.com", "tenant": "tiaa", "site": "Search"},
    {"name": "baird", "employer": "Baird", "ats": "workday",
     "host": "baird.wd1.myworkdayjobs.com", "tenant": "baird", "site": "Careers"},
    # Houlihan Lokey keeps three boards: campus, lateral (experienced) and corporate.
    {"name": "houlihan-lokey-campus", "employer": "Houlihan Lokey", "ats": "workday",
     "host": "hl.wd1.myworkdayjobs.com", "tenant": "hl", "site": "Campus"},
    {"name": "houlihan-lokey-lateral", "employer": "Houlihan Lokey", "ats": "workday",
     "host": "hl.wd1.myworkdayjobs.com", "tenant": "hl", "site": "Lateral"},
    {"name": "houlihan-lokey-corporate", "employer": "Houlihan Lokey", "ats": "workday",
     "host": "hl.wd1.myworkdayjobs.com", "tenant": "hl", "site": "Corporate"},
    # Greenhouse.
    {"name": "william-blair", "employer": "William Blair", "ats": "greenhouse", "board": "williamblair"},
    {"name": "lincoln-international", "employer": "Lincoln International", "ats": "greenhouse",
     "board": "lincolninternational"},

    # --- Added 2026-11-30 (second round): employers with openings in the six metros ---
    # Wealth management and investment banking.
    {"name": "ameriprise", "employer": "Ameriprise Financial", "ats": "workday",
     "host": "ameriprise.wd5.myworkdayjobs.com", "tenant": "ameriprise", "site": "Ameriprise"},
    {"name": "moelis", "employer": "Moelis & Company", "ats": "workday",
     "host": "moelis.wd1.myworkdayjobs.com", "tenant": "moelis", "site": "Experienced-Hires"},
    {"name": "pjt-partners", "employer": "PJT Partners", "ats": "workday",
     "host": "pjtpartners.wd1.myworkdayjobs.com", "tenant": "pjtpartners", "site": "Careers"},
    {"name": "guggenheim-investments", "employer": "Guggenheim Investments", "ats": "workday",
     "host": "guggenheiminvestment.wd5.myworkdayjobs.com", "tenant": "guggenheiminvestment",
     "site": "External"},
    {"name": "guggenheim-partners", "employer": "Guggenheim Partners", "ats": "workday",
     "host": "guggenheim.wd1.myworkdayjobs.com", "tenant": "guggenheim", "site": "Guggenheim_Partners"},
    {"name": "stout", "employer": "Stout", "ats": "workday",
     "host": "stout.wd5.myworkdayjobs.com", "tenant": "stout", "site": "Stout-Careers"},
    {"name": "invesco", "employer": "Invesco", "ats": "workday",
     "host": "invesco.wd1.myworkdayjobs.com", "tenant": "invesco", "site": "IVZ"},
    {"name": "wintrust", "employer": "Wintrust", "ats": "workday",
     "host": "wintrust.wd1.myworkdayjobs.com", "tenant": "wintrust", "site": "Search"},
    {"name": "ally", "employer": "Ally", "ats": "workday",
     "host": "ally.wd1.myworkdayjobs.com", "tenant": "ally", "site": "Ally"},
    # Large employers with finance and data teams in the metros.
    {"name": "toyota", "employer": "Toyota North America", "ats": "workday",
     "host": "toyota.wd503.myworkdayjobs.com", "tenant": "toyota", "site": "TMNA"},
    {"name": "att", "employer": "AT&T", "ats": "workday",
     "host": "att.wd1.myworkdayjobs.com", "tenant": "att", "site": "ATTGeneral"},
    {"name": "att-college", "employer": "AT&T", "ats": "workday",
     "host": "att.wd1.myworkdayjobs.com", "tenant": "att", "site": "ATTcollege"},
    {"name": "vistra", "employer": "Vistra", "ats": "workday",
     "host": "vst.wd5.myworkdayjobs.com", "tenant": "vst", "site": "vistra_careers"},
    {"name": "occidental", "employer": "Occidental", "ats": "workday",
     "host": "oxy.wd5.myworkdayjobs.com", "tenant": "oxy", "site": "Corporate"},
    {"name": "occidental-university", "employer": "Occidental", "ats": "workday",
     "host": "oxy.wd5.myworkdayjobs.com", "tenant": "oxy", "site": "UniversityRelations"},
    {"name": "conocophillips", "employer": "ConocoPhillips", "ats": "workday",
     "host": "conocophillips.wd1.myworkdayjobs.com", "tenant": "conocophillips", "site": "External"},
    {"name": "centene", "employer": "Centene", "ats": "workday",
     "host": "centene.wd5.myworkdayjobs.com", "tenant": "centene", "site": "centene_external"},
    {"name": "ameren", "employer": "Ameren", "ats": "workday",
     "host": "ameren.wd1.myworkdayjobs.com", "tenant": "ameren", "site": "External"},
    {"name": "allstate", "employer": "Allstate", "ats": "workday",
     "host": "allstate.wd5.myworkdayjobs.com", "tenant": "allstate", "site": "allstate_careers"},
    {"name": "motorola-solutions", "employer": "Motorola Solutions", "ats": "workday",
     "host": "motorolasolutions.wd5.myworkdayjobs.com", "tenant": "motorolasolutions", "site": "Careers"},
    {"name": "huron", "employer": "Huron", "ats": "workday",
     "host": "huron.wd1.myworkdayjobs.com", "tenant": "huron", "site": "huroncareers"},
    # Chicago and Texas fintech and trading.
    {"name": "jump-trading", "employer": "Jump Trading", "ats": "greenhouse", "board": "jumptrading"},
    {"name": "imc", "employer": "IMC Trading", "ats": "greenhouse", "board": "imc"},
    {"name": "optiver", "employer": "Optiver", "ats": "greenhouse", "board": "optiverus"},
    {"name": "enova", "employer": "Enova", "ats": "greenhouse", "board": "enova"},
    {"name": "chime", "employer": "Chime", "ats": "greenhouse", "board": "chime"},
    {"name": "sofi", "employer": "SoFi", "ats": "greenhouse", "board": "sofi"},
    {"name": "sprout-social", "employer": "Sprout Social", "ats": "greenhouse", "board": "sproutsocial"},
    {"name": "match-group", "employer": "Match Group", "ats": "lever", "board": "matchgroup"},

    # --- Adzuna (api.adzuna.com): many employers, searched by title and city ---
    # Needs a free key (developer.adzuna.com) in ADZUNA_APP_ID / ADZUNA_APP_KEY;
    # without them the source is skipped. The key lives only on the home PC, so
    # only the home fetch (home.py) reads Adzuna. Each posting keeps its own
    # employer, and every Adzuna posting shown on the site links to Adzuna, as
    # Adzuna's terms require.
    {"name": "adzuna", "employer": "Adzuna", "ats": "adzuna", "board_url": "https://www.adzuna.com",
     "needs_env": ["ADZUNA_APP_ID", "ADZUNA_APP_KEY"]},
]

# What the Adzuna source asks for: each title search, in each metro, within
# distance_km of it, for postings up to max_days_old days old. A search with more
# results than max_pages * 50 makes the source fail (an incomplete listing would
# mark postings as removed), so narrow it rather than raising max_pages a lot.
ADZUNA = {
    "country": "us",
    "where": {"Dallas": "Dallas, Texas", "Austin": "Austin, Texas", "Houston": "Houston, Texas",
              "Kansas City": "Kansas City, Missouri", "St. Louis": "St. Louis, Missouri",
              "Chicago": "Chicago, Illinois"},
    "titles": ["data analyst", "financial analyst", "fp&a", "investment banking", "wealth",
               "client associate", "private banker", "financial advisor"],
    "distance_km": 40,
    "max_days_old": 30,
    "max_pages": 4,
    "pause_seconds": 2.5,  # stays under 25 requests a minute
}

# Boards read by the home fetch (home.py) from a home connection: Workday has
# refused GitHub's servers since 2026-11-16 (HTTP 429), and Adzuna's key is
# kept on the home PC.
HOME_ATS = ("workday", "adzuna")
