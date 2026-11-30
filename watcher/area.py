"""The city rule: which watched metro area, if any, is a posting in?

Six metro areas are watched. Each lists its main city and the suburbs where
employers put offices (Plano and Westlake for Dallas, Clayton and O'Fallon for
St. Louis, Overland Park for Kansas City, and so on).

metro_of(location) finds every place name in the board's location text and
keeps one only when the text around it agrees:

  * a US state written next to the place (after it: "Westlake, TX",
    "Dallas TX 1445", "OFallon Missouri"; or before it: "Us - Tx - Houston")
    must be one of that metro's states, so "Westlake OH", "Arlington, VA",
    "Dallas, GA" and "Clayton, NC" are not matched;
  * a place marked strict (a name shared with towns elsewhere: Westlake,
    Arlington, Spring, Clayton, Chesterfield, Addison...) needs that state;
  * a place that is only part of a longer name is not matched: "Saint Louis
    Park", "Westlake Village", "Silver Spring", "Upper Arlington",
    "Deerfield Beach", "Chicago Ave".

A posting listed in several places gets the first watched metro its text
names. Remote-only postings get none. Workday shows a posting open in
several places only under its primary location, so a posting whose primary
location is elsewhere is not matched even if one of its other locations is.
"""
from __future__ import annotations

import re
from functools import lru_cache

from .normalize import US_STATES

# metro -> (its states, places). A place is "name", "name!" (strict: needs
# the state written next to it), or "name!@ST" (strict, with its own state).
METROS: dict[str, tuple[set[str], list[str]]] = {
    "Dallas": ({"TX"}, [
        "dallas", "dfw", "plano", "irving", "las colinas", "frisco", "richardson", "fort worth",
        "coppell", "grapevine", "southlake", "mckinney", "lewisville", "farmers branch",
        "flower mound", "the colony", "grand prairie", "euless", "keller", "trophy club",
        "westlake!", "addison!", "arlington!", "allen!", "carrollton!", "garland!", "mesquite!",
        "denton!", "roanoke!", "bedford!", "hurst!", "balch springs"]),
    "Austin": ({"TX"}, [
        "austin", "round rock", "cedar park", "pflugerville", "bee cave", "dripping springs",
        "georgetown!", "san marcos!", "kyle!"]),
    "Houston": ({"TX"}, [
        "houston", "the woodlands", "woodlands", "sugar land", "katy", "pearland", "baytown",
        "conroe", "league city", "tomball", "kingwood",
        "spring!", "pasadena!", "humble!", "cypress!", "stafford!", "bellaire!"]),
    "Kansas City": ({"MO", "KS"}, [
        "kansas city", "overland park", "leawood", "olathe", "lenexa", "lees summit",
        "prairie village", "blue springs",
        "merriam!", "mission!", "shawnee!", "independence!", "liberty!", "riverside!",
        "gladstone!"]),
    "St. Louis": ({"MO", "IL"}, [
        "st louis", "creve coeur", "ofallon", "maryland heights", "earth city", "ballwin",
        "des peres", "ladue", "florissant", "webster groves",
        "clayton!", "chesterfield!", "town and country!", "st charles!@MO", "kirkwood!",
        "brentwood!", "fenton!", "edwardsville!", "belleville!", "hazelwood!",
        "sunset hills!"]),
    "Chicago": ({"IL"}, [
        "chicago", "chicagoland", "evanston", "oak brook", "oakbrook", "oakbrook terrace",
        "naperville", "schaumburg", "northbrook", "lisle", "downers grove", "lombard", "itasca",
        "riverwoods", "rosemont", "glenview", "skokie", "arlington heights", "hoffman estates",
        "warrenville", "wheaton", "elk grove village", "lincolnshire", "bannockburn", "mettawa",
        "hinsdale", "rolling meadows", "vernon hills", "buffalo grove", "libertyville",
        "joliet", "bolingbrook", "romeoville", "oak lawn", "chicago heights", "west chicago",
        "north chicago", "lake zurich", "burr ridge", "westmont", "wood dale", "bensenville",
        "des plaines", "park ridge", "morton grove", "waukegan", "gurnee",
        "deerfield!", "lake forest!", "northfield!", "oak park!", "westchester!", "aurora!",
        "elgin!", "niles!", "addison!", "st charles!@IL"]),
}

STATE_CODES = set(US_STATES.values()) | {"DC"}
# Words that make a place name part of a longer one ("Silver Spring", "Westlake Village").
LONGER_BEFORE = {"upper", "lower", "silver", "big", "little", "new", "old", "lake", "mount", "mt",
                 "palm"}
LONGER_AFTER = {"village", "hill", "hills", "park", "beach", "lake", "springs", "heights", "grove",
                "falls", "valley", "ridge", "terrace", "ave", "avenue", "street", "rd", "road",
                "blvd", "creek"}


def _places():
    """[(metro, compiled name, states, strict)], longest names first."""
    out = []
    for metro, (states, places) in METROS.items():
        for spec in places:
            name, _, own = spec.partition("@")
            strict = name.endswith("!")
            name = name.rstrip("!")
            pattern = r"\s+".join(re.escape(w) for w in name.split())
            out.append((metro, re.compile(rf"(?<![A-Za-z]){pattern}(?![A-Za-z])", re.I),
                        {own} if own else states, strict, len(name)))
    out.sort(key=lambda p: -p[4])
    return [p[:4] for p in out]


PLACES = _places()
# "New York" and "Washington" are left out: in a list of places they are cities.
_STATE_NAMES = sorted((n for n in US_STATES if n not in {"new york", "washington"}),
                      key=len, reverse=True)


def _tidy(text: str) -> str:
    """Spell places one way: Saint/St. -> St, O'Fallon -> OFallon, Ft. -> Fort."""
    t = text.replace("’", "'").replace("'", "")
    t = re.sub(r"\bsaint\b", "St", t, flags=re.I)
    t = re.sub(r"\bst\.\s*", "St ", t, flags=re.I)
    t = re.sub(r"\bft\.?\s+", "Fort ", t, flags=re.I)
    t = re.sub(r"\bo\s+fallon\b", "OFallon", t, flags=re.I)
    return t


def _code(token: str) -> str | None:
    """A 2-letter token is a state code unless written in lower case ('or', 'in')."""
    if token.islower():
        return None
    code = token.upper()
    return code if code in STATE_CODES else None


def _state_after(text: str) -> str | None:
    m = re.match(r"\s*[,\-–/(]?\s*([A-Za-z]{2})(?![A-Za-z])", text)
    if m and _code(m.group(1)):
        return _code(m.group(1))
    for name in _STATE_NAMES:
        if re.match(rf"\s*[,\-–/(]?\s*{name}(?![A-Za-z])", text, re.I):
            return US_STATES[name]
    return None


def _state_before(text: str) -> str | None:
    m = re.search(r"(?<![A-Za-z])([A-Za-z]{2})\s*[,\-–/]?\s*$", text)
    if m and _code(m.group(1)):
        return _code(m.group(1))
    for name in _STATE_NAMES:
        if re.search(rf"(?<![A-Za-z]){name}\s*[,\-–/]?\s*$", text, re.I):
            return US_STATES[name]
    return None


def _word(pattern: str, text: str) -> str:
    m = re.search(pattern, text)
    return m.group(1).lower() if m else ""


@lru_cache(maxsize=None)
def metro_of(location: str) -> str:
    """The watched metro area the location text names first, or ''."""
    text = _tidy(location or "")
    best = None  # (position, metro)
    taken: list[tuple[int, int]] = []  # spans already used by a longer name
    for metro, rx, states, strict in PLACES:
        for m in rx.finditer(text):
            start, end = m.span()
            if any(s <= start < e for s, e in taken):
                continue
            before, after = text[:start], text[end:]
            if (_word(r"([A-Za-z]+)\s*$", before) in LONGER_BEFORE
                    or _word(r"^\s+([A-Za-z]+)", after) in LONGER_AFTER):
                continue
            state = _state_after(after) or _state_before(before)
            if (state and state not in states) or (strict and not state):
                continue
            taken.append((start, end))
            if best is None or start < best[0]:
                best = (start, metro)
    return best[1] if best else ""
