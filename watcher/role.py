"""The title rule: is a posting one of the watched roles, at entry level?

Four roles are watched. A title gets the first one that fits, in this order:

  ib       Investment banking. The title names the function ("investment
           banking", "M&A", "mergers & acquisitions", "leveraged finance",
           "equity / debt capital markets", "ECM", "DCM"), is an analyst or
           intern title, and is not a support job inside the bank (operations,
           credit, talent, legal, compliance, risk, marketing, engineering,
           support) or a sales and trading job (sales, trading, global markets).
           Industry groups such as "Technology" or "Healthcare" are coverage
           teams and stay in.
  wealth   Wealth management, any of:
             - "wealth" with analyst, associate, planner or strategist;
             - client associate, or client service in a wealth setting
               (wealth, private bank / client / wealth, financial advisor,
               Merrill, registered);
             - a financial advisor trainee track: associate financial
               advisor, advisor trainee, advisor development program;
             - private banker, or a relationship manager / client advisor /
               client manager in a wealth setting.
           Support jobs (legal, compliance, engineering, technology, audit,
           recruiting) are left out.
  finance  Contains "analyst" and names finance: "financial analyst",
           "finance analyst", "analyst, finance", "financial analysis",
           "financial planning", "FP&A", "finance & strategy",
           "financial reporting".
  data     Contains "analyst" and names data: "data", "analytics",
           "business intelligence", "BI".

"Finance" on its own is not enough, because banks name business lines with it
("Public Finance - Analyst", "Trade Finance - Client Service Analyst").

Every role leaves out
  * specialties that share the words: crime (financial crimes), AML, KYC /
    know your customer, security / cyber, data center, data entry;
  * titles above entry level: senior / sr, lead, principal, staff, manager,
    director, vice president / VP / AVP, head, chief, managing, supervisor,
    and levels III / 3 and up. A wealth relationship
    manager or client manager is not a "manager" level.

In a role:   Financial Analyst; Data Analyst, Intern; FP&A Analyst;
             Investment Banking Analyst; Wealth Management Client Associate;
             Associate Financial Advisor; Private Banker
Not in one:  Senior Data Analyst; Investment Banking Associate; Credit Analyst;
             Corporate & Investment Banking - Trade Operations - Analyst;
             Private Wealth Advisor; Financial Crimes Analyst
"""
import re

ROLES = {
    "ib": "Investment banking",
    "wealth": "Wealth management",
    "finance": "Financial analyst",
    "data": "Data analytics",
}


def _rx(pattern: str) -> re.Pattern:
    return re.compile(pattern, re.I)


ANALYST = _rx(r"\banalysts?\b")
FINANCE = _rx(
    r"\bfinancial analy|\bfinance analyst|\banalysts?\W+finance\b|\bfinancial planning"
    r"|\bfp\s*&\s*a\b|\bfinance\s*(&|and)\s*strategy\b|\bfinancial reporting\b")
DATA = _rx(r"\bdata\b|\banalytics\b|\bbusiness intelligence\b|\bbi\b")
EXCLUDE = _rx(r"crime|\baml\b|\bkyc\b|know your customer|security|cyber|data cent(er|re)"
              r"|data entry")

ABOVE_ENTRY = _rx(
    r"\bsenior\b|\bsr\b|\blead\b|\bprincipal\b|\bstaff\b|\bmanagers?\b|\bdirectors?\b"
    r"|\bvice president\b|\b[aes]?vp\b|\bhead\b|\bchief\b|\bmanaging\b|\bsupervisor\b"
    r"|\b(iii|iv|v|vi)\b|\b(analyst|associate|advis[eo]r|banker|planner|level)\s*[3-9]\b")
# A wealth "relationship manager" or "client manager" is a job, not a manager level.
NOT_A_LEVEL = _rx(r"\b(relationship|client) managers?\b")

IB_FUNCTION = _rx(
    r"\binvestment banking\b|\bm\s*&\s*a\b|\bmergers?\s*(&|and)\s*acquisitions?\b"
    r"|\bleveraged finance\b|\b(equity|debt) capital markets\b|\b[ed]cm\b")
IB_LEVEL = _rx(r"\banalysts?\b|\bintern(s|ship|ships)?\b")
IB_SUPPORT = _rx(
    r"\boperations?\b|\bops\b|\bcredit\b|\btalent\b|\brecruit|\bhuman resources\b|\bhr\b"
    r"|\bcounsel\b|\blegal\b|\bcompliance\b|\brisk\b|\bcontrols?\b|\bcontroller\b"
    r"|\bmarketing\b|\bsoftware\b|\bengineer|\bdeveloper\b|\barchitect\b|\badministrat"
    r"|\bassistant\b|\bspecialist\b|\bsupport\b|\bsales\b|\btrading\b|\bglobal markets\b")

WEALTH = _rx(r"\bwealth\b")
WEALTH_SETTING = _rx(r"\bwealth\b|\bprivate (bank|banking|banker|client|wealth)\b"
                     r"|\bfinancial advis[eo]r|\bmerrill\b|\bregistered\b")
WEALTH_JOB = _rx(r"\b(analyst|associate|planner|planning|strategist)s?\b")
CLIENT_ASSOCIATE = _rx(r"\bclient associates?\b")
CLIENT_SERVICE = _rx(r"\bclient service")
ADVISOR_TRAINEE = _rx(
    r"\b(associate|trainee|apprentice)\b[^,;]*\bfinancial advis[eo]r|\bfinancial advis[eo]r\b[^,;]*"
    r"\b(associate|trainee|training|development|apprentice|resident)\b"
    r"|\badvis[eo]r (development|training|trainee)\b")
PRIVATE_BANKER = _rx(r"\bprivate bankers?\b")
WEALTH_RM = _rx(r"\brelationship (manager|associate)s?\b|\bclient (advis[eo]r|manager)s?\b")
WEALTH_SUPPORT = _rx(
    r"\bcounsel\b|\blegal\b|\bcompliance\b|\baudit|\brecruit|\btalent\b|\bsoftware\b"
    r"|\bengineer|\bdeveloper\b|\barchitect\b|\btechnology\b")


def _is_ib(t: str) -> bool:
    return bool(IB_FUNCTION.search(t) and IB_LEVEL.search(t) and not IB_SUPPORT.search(t))


def _is_wealth(t: str) -> bool:
    if WEALTH_SUPPORT.search(t):
        return False
    return bool(
        (WEALTH.search(t) and WEALTH_JOB.search(t))
        or CLIENT_ASSOCIATE.search(t)
        or (CLIENT_SERVICE.search(t) and WEALTH_SETTING.search(t))
        or ADVISOR_TRAINEE.search(t)
        or PRIVATE_BANKER.search(t)
        or (WEALTH_RM.search(t) and WEALTH_SETTING.search(t)))


def role_of(title: str) -> str:
    """The watched role a title names ('ib', 'wealth', 'finance', 'data'), or ''."""
    t = title or ""
    if EXCLUDE.search(t) or ABOVE_ENTRY.search(NOT_A_LEVEL.sub(" ", t)):
        return ""
    if _is_ib(t):
        return "ib"
    if _is_wealth(t):
        return "wealth"
    if ANALYST.search(t) and FINANCE.search(t):
        return "finance"
    if ANALYST.search(t) and DATA.search(t):
        return "data"
    return ""


def in_role(title: str) -> bool:
    return bool(role_of(title))
