"""The city rule (watcher/area.py): which watched metro a location names."""
import pytest

from watcher.area import METROS, metro_of


@pytest.mark.parametrize("location, metro", [
    ("Chicago, IL", "Chicago"),
    ("Chicago", "Chicago"),
    ("Chicago IL 10", "Chicago"),
    ("US-Remote, US-Chicago", "Chicago"),
    ("Seattle, San Francisco, New York, Chicago, Atlanta, Remote in the US", "Chicago"),
    ("New York, NY; Chicago, IL or San Francisco, CA", "Chicago"),
    ("47 E Chicago Ave, Naperville IL", "Chicago"),
    ("Riverwoods, IL", "Chicago"),
    ("Deerfield, IL", "Chicago"),
    ("Addison IL", "Chicago"),
    ("Plano, TX", "Dallas"),
    ("Westlake, TX", "Dallas"),
    ("Denver, CO; Westlake, TX", "Dallas"),
    ("One Destiny Way, Westlake TX", "Dallas"),
    ("Dallas TX 1445", "Dallas"),
    ("Us Tx Dallas 5430 Lbj Freeway", "Dallas"),
    ("8411 PRESTON ROAD Dallas TX", "Dallas"),
    ("Recruiting: Coppell, TX", "Dallas"),
    ("Ft. Worth, TX", "Dallas"),
    ("Austin, TX", "Austin"),
    ("Round Rock Tx", "Austin"),
    ("Houston", "Houston"),
    ("Us - Tx - Houston", "Houston"),
    ("The Woodlands Tx", "Houston"),
    ("Spring, TX", "Houston"),
    ("Kansas City, MO", "Kansas City"),
    ("Kansas City, Kansas", "Kansas City"),
    ("Overland Park, KS", "Kansas City"),
    ("Leawood Ks", "Kansas City"),
    ("North Kansas City, MO", "Kansas City"),
    ("O'Fallon, MO", "St. Louis"),
    ("OFallon Missouri", "St. Louis"),
    ("Saint Louis", "St. Louis"),
    ("St. Louis, MO", "St. Louis"),
    ("Clayton MO", "St. Louis"),
    ("Chesterfield, MO", "St. Louis"),
    ("St. Charles, MO", "St. Louis"),
    ("St. Charles, IL", "Chicago"),
    ("Dallas, TX; Chicago, IL", "Dallas"),  # the first watched metro named
])
def test_metro_of(location, metro):
    assert metro_of(location) == metro


@pytest.mark.parametrize("location", [
    "", "New York, NY", "Remote", "US-Remote", "Texas",
    "Arlington, VA", "Arlington Va", "Arlington",          # strict: needs TX
    "Upper Arlington", "Westlake OH", "Westlake Village CA 2829", "Westlake",
    "Saint Louis Park, MN", "Louisville, KY", "Silver Spring, MD", "Big Spring, TX",
    "Spring Hill, TN", "Spring", "Deerfield Beach, FL", "Dallas, GA", "Clayton, NC", "Clayton",
    "Chesterfield, VA", "Austin, MN", "Addison", "Colorado Springs, CO",
])
def test_not_a_watched_metro(location):
    assert metro_of(location) == ""


def test_six_metros():
    assert list(METROS) == ["Dallas", "Austin", "Houston", "Kansas City", "St. Louis", "Chicago"]
