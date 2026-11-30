"""The title rule (watcher/role.py): four roles, entry level only."""
import pytest

from watcher.role import ROLES, in_role, role_of


@pytest.mark.parametrize("title, role", [
    # finance
    ("Financial Analyst", "finance"),
    ("Associate Financial Analyst", "finance"),
    ("Finance Analyst", "finance"),
    ("Analyst, Finance", "finance"),
    ("Institutional Billing & Controllers, Analyst, Finance", "finance"),
    ("FP&A Analyst", "finance"),
    ("FP & A Analyst", "finance"),
    ("Analyst, Financial Planning & Analysis", "finance"),
    ("Analyst, Financial Analysis", "finance"),
    ("Financial Planning Analyst", "finance"),
    ("Finance & Strategy Analyst, Product", "finance"),
    ("Financial Reporting Analyst", "finance"),
    ("Structured Finance Analyst 2", "finance"),
    # data
    ("Data Analyst", "data"),
    ("Data Analyst, Intern", "data"),
    ("Data Insights Analyst", "data"),
    ("Analyst, Data Governance & Quality", "data"),
    ("Business Intelligence Analyst", "data"),
    ("BI Analyst", "data"),
    ("DATA ANALYST", "data"),
    ("Data Analysts - Talent Community", "data"),
    # investment banking
    ("Investment Banking Analyst", "ib"),
    ("Investment Banking - M&A and Corporate Finance - Analyst", "ib"),
    ("Global Investment Banking - ECM Analyst", "ib"),
    ("Investment Banking - Leveraged Finance - Analyst", "ib"),
    ("Investment Banking Analyst - Technology Group", "ib"),  # a coverage group, not IT
    ("2027 Investment Banking Summer Analyst", "ib"),
    ("M&A Banker - Analyst/Associate", "ib"),
    # wealth management
    ("Wealth Management Client Associate", "wealth"),
    ("Registered Client Service Associate", "wealth"),
    ("Client Associate", "wealth"),
    ("Wealth Management Associate", "wealth"),
    ("Wealth Management Analyst", "wealth"),
    ("Wealth Planner", "wealth"),
    ("Wealth Strategist", "wealth"),
    ("Associate Financial Advisor", "wealth"),
    ("Merrill Advisor Development Program - Financial Advisor: Greater Dallas Market", "wealth"),
    ("Private Banker", "wealth"),
    ("Private Wealth Relationship Manager", "wealth"),  # an RM job, not a manager level
    ("Private Client Advisor II", "wealth"),
    ("International Private Bank - Client Service - Associate", "wealth"),
])
def test_role_of(title, role):
    assert role_of(title) == role
    assert in_role(title)


@pytest.mark.parametrize("title", [
    "Data Scientist",                      # not an analyst title
    "Analytics Engineer",
    "Finance Manager",
    "Credit Analyst",                      # analyst, but another field
    "Business Analyst",
    "Public Finance - Investor Marketing - Analyst",     # 'finance' as a business line
    "Treasury & Trade Finance - Client Service Analyst",
    "Senior Analyst - Financial Institutions Ratings",
    "Financial Crimes Analyst",            # excluded specialties
    "AML Data Analyst",
    "Know Your Customer: Client Data Analyst",
    "Cybersecurity Data Analyst",
    "Data Security Analyst",
    "Data Center Analyst",
    "Data Entry Analyst",
    "Catalyst Program Manager",            # 'analyst' only as part of another word
    "",
    # above entry level
    "Senior Financial Analyst",
    "Sr. Data Analyst",
    "Principal Data Analyst",
    "Lead Data Analyst",
    "Strategy & Analytics Analyst, Assistant Vice President",
    "Vice President, Senior Data Analyst - SMA Solutions",
    "Financial Analyst III",
    "Wealth Management- Trust Associate 3",
    "Investment Banking Associate",        # IB associate is the post-analyst level
    "Investment Banking - Vice President",
    "Senior Registered Client Associate",
    "Private Wealth Director",
    "Data Analytics Manager",
    # support or other jobs that share the words
    "Corporate & Investment Banking - Trade Operations - Analyst",
    "Credit Analyst I/II - Global Corporate and Investment Banking - Power & Utilities",
    "Talent Consultant II - Global Corporate & Investment Banking (GCIB)",
    "Equity Capital Markets Support Team - Analyst",
    "2027 Commercial & Investment Banking - Global Markets - Off-cycle Internship - London",
    "2027 Commercial & Investment Banking - Sales - Off-cycle Internship - Paris",
    "Private Wealth Advisor",              # an experienced advisor, not a trainee track
    "Financial Advisor",
    "Software Engineer - Wealth Management",
    "Wealth Management Associate General Counsel",
    "Client Service Associate",            # client service with no wealth setting
])
def test_not_in_role(title):
    assert role_of(title) == ""
    assert not in_role(title)


def test_every_role_has_a_label():
    assert set(ROLES) == {"ib", "wealth", "finance", "data"}
