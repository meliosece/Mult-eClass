"""
Mult-eClass 5e14 Wikidot Crawler & Structured Parser
Crawls https://dnd5e.wikidot.com/ (2014 5e14 ruleset only; excludes 2024:* and site meta pages),
caches HTML locally in crawler/.cache/ for resumability, and exports structured JSON into data/5e14/.
"""
from __future__ import annotations

import hashlib
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup, Tag

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / "crawler" / ".cache"
DATA_DIR = ROOT / "data" / "5e14"
BASE = "https://dnd5e.wikidot.com"
HEADERS = {
    "User-Agent": "Mult-eClass-Personal-Study-Crawler/1.0 (+offline personal DnD 5e14 toolkit)"
}

SKIP_PREFIXES = {
    "2024", "system", "forum", "nav", "css", "legal", "help", "main", "home",
    "admin", "search", "7pack-barbarian", "component", "include", "sandbox",
}

CORE_CLASSES = [
    "artificer", "barbarian", "bard", "blood-hunter", "cleric", "druid",
    "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard",
]

CLASS_META: dict[str, dict[str, Any]] = {
    "artificer": {"hitDie": "d8", "primaryAbility": "Intelligence", "savingThrows": ["CON", "INT"], "multiclassPrereq": "Intelligence 13", "spellcastingType": "artificer"},
    "barbarian": {"hitDie": "d12", "primaryAbility": "Strength", "savingThrows": ["STR", "CON"], "multiclassPrereq": "Strength 13", "spellcastingType": "none"},
    "bard": {"hitDie": "d8", "primaryAbility": "Charisma", "savingThrows": ["DEX", "CHA"], "multiclassPrereq": "Charisma 13", "spellcastingType": "full"},
    "blood-hunter": {"hitDie": "d10", "primaryAbility": "Strength or Dexterity, Intelligence or Wisdom", "savingThrows": ["DEX", "INT"], "multiclassPrereq": "STR or DEX 13, and INT or WIS 13", "spellcastingType": "none"},
    "cleric": {"hitDie": "d8", "primaryAbility": "Wisdom", "savingThrows": ["WIS", "CHA"], "multiclassPrereq": "Wisdom 13", "spellcastingType": "full"},
    "druid": {"hitDie": "d8", "primaryAbility": "Wisdom", "savingThrows": ["INT", "WIS"], "multiclassPrereq": "Wisdom 13", "spellcastingType": "full"},
    "fighter": {"hitDie": "d10", "primaryAbility": "Strength or Dexterity", "savingThrows": ["STR", "CON"], "multiclassPrereq": "Strength 13 or Dexterity 13", "spellcastingType": "none"},
    "monk": {"hitDie": "d8", "primaryAbility": "Dexterity & Wisdom", "savingThrows": ["STR", "DEX"], "multiclassPrereq": "Dexterity 13 and Wisdom 13", "spellcastingType": "none"},
    "paladin": {"hitDie": "d10", "primaryAbility": "Strength & Charisma", "savingThrows": ["WIS", "CHA"], "multiclassPrereq": "Strength 13 and Charisma 13", "spellcastingType": "half"},
    "ranger": {"hitDie": "d10", "primaryAbility": "Dexterity & Wisdom", "savingThrows": ["STR", "DEX"], "multiclassPrereq": "Dexterity 13 and Wisdom 13", "spellcastingType": "half"},
    "rogue": {"hitDie": "d8", "primaryAbility": "Dexterity", "savingThrows": ["DEX", "INT"], "multiclassPrereq": "Dexterity 13", "spellcastingType": "none"},
    "sorcerer": {"hitDie": "d6", "primaryAbility": "Charisma", "savingThrows": ["CON", "CHA"], "multiclassPrereq": "Charisma 13", "spellcastingType": "full"},
    "warlock": {"hitDie": "d8", "primaryAbility": "Charisma", "savingThrows": ["WIS", "CHA"], "multiclassPrereq": "Charisma 13", "spellcastingType": "pact"},
    "wizard": {"hitDie": "d6", "primaryAbility": "Intelligence", "savingThrows": ["INT", "WIS"], "multiclassPrereq": "Intelligence 13", "spellcastingType": "full"},
}

RARITY_PRICES_GP = {
    "common": 75,
    "uncommon": 350,
    "rare": 2500,
    "very rare": 20000,
    "legendary": 100000,
    "artifact": 250000,
    "varies": 1000,
    "unknown": 500,
}

SESSION = requests.Session()
SESSION.headers.update(HEADERS)
ADAPTER = requests.adapters.HTTPAdapter(pool_connections=20, pool_maxsize=20)
SESSION.mount("https://", ADAPTER)
SESSION.mount("http://", ADAPTER)


def cache_path(slug: str) -> Path:
    safe = re.sub(r"[^a-zA-Z0-9._-]", "__", slug)
    if len(safe) > 120:
        safe = safe[:90] + "_" + hashlib.md5(slug.encode()).hexdigest()[:12]
    return CACHE_DIR / f"{safe}.html"


def fetch_slug(slug: str) -> tuple[str, str | None]:
    cp = cache_path(slug)
    if cp.exists() and cp.stat().st_size > 200:
        return slug, cp.read_text(encoding="utf-8", errors="ignore")

    url = f"{BASE}/{slug}"
    for attempt in range(3):
        try:
            r = SESSION.get(url, timeout=20)
            if r.status_code == 200:
                cp.write_text(r.text, encoding="utf-8")
                return slug, r.text
            if r.status_code == 404:
                return slug, None
            time.sleep(0.4 * (attempt + 1))
        except Exception:
            time.sleep(0.6 * (attempt + 1))
    return slug, None


def clean_soup_content(html: str) -> tuple[str, BeautifulSoup | None]:
    soup = BeautifulSoup(html, "lxml")
    title_el = soup.select_one(".page-title")
    title = title_el.get_text(" ", strip=True) if title_el else ""
    pc = soup.select_one("#page-content")
    if not pc:
        return title, None
    # Strip table-of-contents, hover popup spans (e.g. Value:5sp Weight:3lbs), scripts, ads
    for sel in ["#toc", ".toc", "script", "style", ".page-tags", ".hover > span"]:
        for el in pc.select(sel):
            el.decompose()
    return title, pc


def clean_text(text: str) -> str:
    text = text.replace("\xa0", " ")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def element_to_readable_text(pc: Tag) -> str:
    lines: list[str] = []
    for child in pc.children:
        if not isinstance(child, Tag):
            txt = str(child).strip()
            if txt:
                lines.append(txt)
            continue
        tag = child.name.lower()
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            lines.append(f"\n### {child.get_text(' ', strip=True)}")
        elif tag == "p":
            t = child.get_text(" ", strip=True)
            if t:
                lines.append(t)
        elif tag in {"ul", "ol"}:
            for li in child.select("li"):
                t = li.get_text(" ", strip=True)
                if t:
                    lines.append(f"• {t}")
        elif tag == "table":
            rows = []
            for tr in child.select("tr"):
                cells = [c.get_text(" ", strip=True) for c in tr.select("th, td")]
                if any(cells):
                    rows.append(" | ".join(cells))
            if rows:
                lines.append("\n".join(rows))
        elif tag in {"div", "blockquote"}:
            inner = element_to_readable_text(child)
            if inner:
                lines.append(inner)
    return clean_text("\n\n".join(lines))


def parse_gp_cost(cost_str: str) -> float:
    s = cost_str.lower().replace(",", "").strip()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(pp|gp|ep|sp|cp)", s)
    if not m:
        return 0.0
    val = float(m.group(1))
    unit = m.group(2)
    mult = {"pp": 10.0, "gp": 1.0, "ep": 0.5, "sp": 0.1, "cp": 0.01}[unit]
    return round(val * mult, 3)


def parse_spell(slug: str, html: str) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    raw = clean_text(pc.get_text("\n", strip=True))
    if "Casting Time:" not in raw and "Range:" not in raw:
        return None

    source = "5e14"
    m_src = re.search(r"Source:\s*([^\n]+)", raw)
    if m_src:
        source = m_src.group(1).strip()

    level = 0
    school = "Evocation"
    ritual = False
    m_cantrip = re.search(r"\b(Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation)\s+cantrip", raw, re.I)
    m_lvl = re.search(r"(\d+)(?:st|nd|rd|th)-level\s+(abjuration|conjuration|divination|enchantment|evocation|illusion|necromancy|transmutation)(\s*\(ritual\))?", raw, re.I)
    if m_cantrip:
        level = 0
        school = m_cantrip.group(1).capitalize()
    elif m_lvl:
        level = int(m_lvl.group(1))
        school = m_lvl.group(2).capitalize()
        ritual = bool(m_lvl.group(3))
    if "(ritual)" in raw.lower():
        ritual = True

    def grab_field(label: str) -> str:
        m = re.search(rf"{label}:\s*\n?\s*([^\n]+)", raw)
        return m.group(1).strip() if m else ""

    casting_time = grab_field("Casting Time")
    rng = grab_field("Range")
    components = grab_field("Components")
    duration = grab_field("Duration")
    concentration = "concentration" in duration.lower()

    # Extract classes from Spell Lists line
    classes: list[str] = []
    m_cls = re.search(r"Spell Lists\.?\s*\n?(.*)$", raw, re.S)
    if m_cls:
        cls_block = m_cls.group(1)
        for c in ["Artificer", "Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"]:
            if re.search(rf"\b{c}\b", cls_block, re.I):
                classes.append(c)

    # Extract description body between Duration line and Spell Lists
    body_text = element_to_readable_text(pc)
    # Strip leading metadata paragraphs cleanly
    paras = [p.strip() for p in body_text.split("\n\n") if p.strip()]
    desc_paras: list[str] = []
    higher_levels = ""
    past_meta = False
    for p in paras:
        if p.startswith("Source:") or p.startswith("Spell Lists."):
            continue
        if "Casting Time:" in p and "Duration:" in p:
            past_meta = True
            continue
        if not past_meta and (
            re.search(r"(cantrip|\d+(st|nd|rd|th)-level)", p, re.I)
            or p.startswith("Casting Time:")
            or p.startswith("Range:")
            or p.startswith("Components:")
            or p.startswith("Duration:")
        ):
            if p.startswith("Duration:"):
                past_meta = True
            continue
        past_meta = True
        if p.lower().startswith("at higher levels"):
            higher_levels = re.sub(r"^At Higher Levels\.?\s*", "", p, flags=re.I).strip()
        else:
            desc_paras.append(p)

    return {
        "id": slug.replace(":", "-"),
        "name": title,
        "level": level,
        "school": school,
        "castingTime": casting_time,
        "range": rng,
        "components": components,
        "duration": duration,
        "ritual": ritual,
        "concentration": concentration,
        "classes": classes,
        "source": source,
        "description": "\n\n".join(desc_paras).strip(),
        "atHigherLevels": higher_levels,
        "url": f"{BASE}/{slug}",
    }


def parse_magic_item(slug: str, html: str) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    body = element_to_readable_text(pc)
    paras = [p.strip() for p in body.split("\n\n") if p.strip()]
    source = "5e14"
    item_type = "Wondrous Item"
    rarity = "Uncommon"
    attunement = "No"

    desc_paras: list[str] = []
    meta_found = False
    for idx, p in enumerate(paras):
        if idx < 2 and p.lower().startswith("source:"):
            source = p.split(":", 1)[1].strip()
            continue
        if not meta_found and idx < 4 and any(
            r in p.lower() for r in ["common", "uncommon", "rare", "very rare", "legendary", "artifact", "rarity varies"]
        ):
            meta_found = True
            # e.g., "Wondrous item, rare (requires attunement by a spellcaster)"
            m_att = re.search(r"\((requires attunement[^)]*)\)", p, re.I)
            if m_att:
                attunement = m_att.group(1).strip()
            for r_key in ["very rare", "legendary", "artifact", "uncommon", "common", "rare"]:
                if re.search(rf"\b{r_key}\b", p, re.I):
                    rarity = r_key.title()
                    break
            if "rarity varies" in p.lower():
                rarity = "Varies"
            item_type = p.split(",")[0].strip()
            continue
        desc_paras.append(p)

    price = RARITY_PRICES_GP.get(rarity.lower(), 500)
    if "potion" in item_type.lower() or "scroll" in item_type.lower():
        price = max(25, int(price * 0.4))

    return {
        "id": slug.replace(":", "-"),
        "name": title,
        "itemType": item_type[:60],
        "rarity": rarity,
        "attunement": attunement,
        "suggestedPriceGp": price,
        "source": source,
        "description": "\n\n".join(desc_paras).strip() or body,
        "url": f"{BASE}/{slug}",
    }


def parse_feat(slug: str, html: str) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    body = element_to_readable_text(pc)
    paras = [p.strip() for p in body.split("\n\n") if p.strip()]
    source = "5e14"
    prereq = "None"
    desc_paras: list[str] = []
    for idx, p in enumerate(paras):
        if idx < 2 and p.lower().startswith("source:"):
            source = p.split(":", 1)[1].strip()
            continue
        if idx < 4 and p.lower().startswith("prerequisite:"):
            prereq = p.split(":", 1)[1].strip()
            continue
        desc_paras.append(p)
    desc = "\n\n".join(desc_paras).strip()
    summary = desc.split("\n")[0][:180] if desc else ""
    return {
        "id": slug.replace(":", "-"),
        "name": title,
        "source": source,
        "prerequisite": prereq,
        "summary": summary,
        "description": desc,
        "url": f"{BASE}/{slug}",
    }


def parse_background(slug: str, html: str) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    clean_title = re.sub(r"^Background:\s*", "", title, flags=re.I).strip()
    body = element_to_readable_text(pc)
    raw = clean_text(pc.get_text("\n", strip=True))

    def grab(pattern: str, default: str = "—") -> str:
        m = re.search(pattern, raw, re.I)
        return m.group(1).strip() if m else default

    source = grab(r"Source:\s*([^\n]+)", "5e14")
    skills = grab(r"Skill Proficiencies:\s*\n?\s*([^\n]+)")
    tools = grab(r"Tool Proficiencies:\s*\n?\s*([^\n]+)")
    langs = grab(r"Languages:\s*\n?\s*([^\n]+)")
    equip = grab(r"Equipment:\s*\n?\s*([^\n]+)")

    feat_name = ""
    feat_text = ""
    m_feat = re.search(r"###\s*Feature[s]?\s*\n+###\s*([^\n]+)\n+([^\n#]+)", body, re.I)
    if m_feat:
        feat_name = m_feat.group(1).strip()
        feat_text = m_feat.group(2).strip()
    else:
        m_f2 = re.search(r"Feature:\s*([^\n]+)\n+([^\n]+)", raw, re.I)
        if m_f2:
            feat_name = m_f2.group(1).strip()
            feat_text = m_f2.group(2).strip()

    return {
        "id": slug.replace(":", "-"),
        "name": clean_title,
        "source": source,
        "skillProficiencies": skills,
        "toolProficiencies": tools,
        "languages": langs,
        "equipment": equip,
        "featureName": feat_name,
        "featureText": feat_text,
        "description": body,
        "url": f"{BASE}/{slug}",
    }


def parse_race(slug: str, html: str, home_categories: dict[str, str]) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    body = element_to_readable_text(pc)
    raw = clean_text(pc.get_text("\n", strip=True))
    if len(body) < 80:
        return None

    def grab_trait(label: str) -> str:
        m = re.search(rf"{label}\.\s*\n?\s*([^\n]+)", raw, re.I)
        return m.group(1).strip() if m else ""

    asi = grab_trait("Ability Score Increase") or "Flexible (+2 / +1 or +1 / +1 / +1)"
    size = grab_trait("Size") or "Medium"
    speed = grab_trait("Speed") or "30 feet"
    darkvision = grab_trait("Darkvision")
    languages = grab_trait("Languages")

    # Find subraces from headings (h2/h3 that are not sourcebooks or generic labels)
    subraces: list[dict[str, str]] = []
    skip_headings = {
        "player's handbook", "mordenkainen presents: monsters of the multiverse",
        "unearthed arcana", "volo's guide to monsters", "mordenkainen's tome of foes",
        "traits", "features", "table of contents", "names", "age", "alignment",
        "size", "speed", "languages", "darkvision", "creature type",
    }
    sections = re.split(r"\n###\s+", "\n" + body)
    for sec in sections[1:]:
        parts = sec.split("\n", 1)
        h = parts[0].strip()
        txt = parts[1].strip() if len(parts) > 1 else ""
        if h.lower() in skip_headings or len(txt) < 40:
            continue
        if len(h) <= 48 and not h.lower().startswith("source"):
            subraces.append({"name": h, "traits": txt[:1400]})

    # Source guess
    m_src = re.search(r"Source[s]?:\s*([^\n]+)", raw, re.I)
    source = m_src.group(1).strip() if m_src else "5e14 Compendium"
    summary_line = ""
    for p in body.split("\n\n"):
        if not p.startswith("###") and len(p) > 40:
            summary_line = p[:220]
            break

    if title.lower() in {"all lineages", "lineages"}:
        return None
    cat = home_categories.get(slug, "Core Lineage")
    if "(ua)" in title.lower() or slug.endswith("-ua"):
        cat = "Unearthed Arcana"
    elif "(homebrew)" in title.lower() or "-hb" in slug:
        cat = "Partnered / Homebrew"
    elif "(" in title and ")" in title:
        cat = "Sourcebook Variant"

    return {
        "id": slug.replace(":", "-"),
        "name": title,
        "category": cat,
        "source": source,
        "abilityScoreIncrease": asi[:180],
        "size": size[:100],
        "speed": speed[:100],
        "darkvision": darkvision[:120] if darkvision else "",
        "languages": languages[:140] if languages else "",
        "summary": summary_line,
        "traits": body,
        "subraces": subraces[:12],
        "url": f"{BASE}/{slug}",
    }


def parse_class(slug: str, html: str, subclasses: list[dict[str, Any]]) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    meta = CLASS_META.get(slug, {
        "hitDie": "d8", "primaryAbility": "Varies", "savingThrows": [],
        "multiclassPrereq": "Varies", "spellcastingType": "none",
    })
    raw = clean_text(pc.get_text("\n", strip=True))
    body = element_to_readable_text(pc)

    # Extract main class level progression table
    table_headers: list[str] = []
    table_rows: list[list[str]] = []
    for tbl in pc.select("table"):
        trs = tbl.select("tr")
        if len(trs) >= 18:
            # Locate header row containing "Level"
            hdr_idx = 0
            for idx, tr in enumerate(trs[:4]):
                cells = [c.get_text(" ", strip=True) for c in tr.select("th, td")]
                if any(c.lower() == "level" for c in cells):
                    table_headers = cells
                    hdr_idx = idx
                    break
            for tr in trs[hdr_idx + 1:]:
                cells = [c.get_text(" ", strip=True) for c in tr.select("th, td")]
                if cells and re.match(r"^\d+(st|nd|rd|th)$", cells[0], re.I):
                    table_rows.append(cells)
            if table_rows:
                break

    def grab_prof(label: str) -> str:
        m = re.search(rf"{label}:\s*([^\n]+)", raw, re.I)
        return m.group(1).strip() if m else "See class description"

    # Extract key features by headings
    features: list[dict[str, str]] = []
    sections = re.split(r"\n###\s+", "\n" + body)
    intro = sections[0].strip() if sections else ""
    for sec in sections[1:]:
        parts = sec.split("\n", 1)
        fname = parts[0].strip()
        ftext = parts[1].strip() if len(parts) > 1 else ""
        if fname and ftext and not fname.lower().startswith("the "):
            features.append({"name": fname, "text": ftext[:2500]})

    return {
        "id": slug,
        "name": title,
        "source": "Player's Handbook" if slug not in {"artificer", "blood-hunter"} else ("Tasha's Cauldron of Everything" if slug == "artificer" else "Critical Role / DMs Guild"),
        "hitDie": meta["hitDie"],
        "primaryAbility": meta["primaryAbility"],
        "savingThrows": meta["savingThrows"],
        "armorProficiencies": grab_prof("Armor"),
        "weaponProficiencies": grab_prof("Weapons"),
        "multiclassPrereq": meta["multiclassPrereq"],
        "spellcastingType": meta["spellcastingType"],
        "description": intro[:900],
        "tableHeaders": table_headers,
        "tableRows": table_rows,
        "features": features[:30],
        "subclasses": sorted(subclasses, key=lambda x: x["name"]),
        "url": f"{BASE}/{slug}",
    }


def parse_subclass(slug: str, html: str) -> dict[str, Any] | None:
    title, pc = clean_soup_content(html)
    if not pc or not title:
        return None
    body = element_to_readable_text(pc)
    raw = clean_text(pc.get_text("\n", strip=True))
    m_src = re.search(r"Source[s]?:\s*([^\n]+)", raw, re.I)
    source = m_src.group(1).strip() if m_src else ("Unearthed Arcana" if slug.endswith("-ua") else "5e14")
    clean_name = re.sub(r"^[A-Za-z -]+:\s*", "", title).strip()
    summary = ""
    for p in body.split("\n\n"):
        if not p.startswith("###") and not p.lower().startswith("source") and len(p) > 30:
            summary = p[:220]
            break
    return {
        "id": slug.replace(":", "-"),
        "name": clean_name,
        "source": source,
        "summary": summary,
        "content": body,
        "url": f"{BASE}/{slug}",
    }


def parse_equipment_pages(pages: dict[str, str]) -> dict[str, Any]:
    weapons: list[dict[str, Any]] = []
    armor: list[dict[str, Any]] = []
    shop_items: list[dict[str, Any]] = []

    # 1. Weapons from /weapons (handles mid-table category subheaders like "Simple Ranged Weapons")
    if "weapons" in pages:
        _, pc = clean_soup_content(pages["weapons"])
        if pc:
            cur_cat = "Simple Melee"
            for el in pc.find_all(["h1", "h2", "h3", "h4", "table"]):
                if el.name in {"h1", "h2", "h3", "h4"}:
                    ht = el.get_text(" ", strip=True).lower()
                    if "simple melee" in ht:
                        cur_cat = "Simple Melee"
                    elif "simple ranged" in ht:
                        cur_cat = "Simple Ranged"
                    elif "martial melee" in ht:
                        cur_cat = "Martial Melee"
                    elif "martial ranged" in ht:
                        cur_cat = "Martial Ranged"
                    elif "setting" in ht or "eberron" in ht or "dragonlance" in ht or "forgotten realms" in ht:
                        cur_cat = "Special / Setting"
                elif el.name == "table":
                    trs = el.select("tr")
                    if len(trs) < 2:
                        continue
                    # Check if any of the first 3 rows has "damage" and "cost"
                    is_weapon_tbl = any(
                        "damage" in tr.get_text(" ", strip=True).lower()
                        and "cost" in tr.get_text(" ", strip=True).lower()
                        for tr in trs[:3]
                    )
                    if not is_weapon_tbl:
                        continue
                    for tr in trs:
                        cols = [c.get_text(" ", strip=True) for c in tr.select("td, th")]
                        if len(cols) == 1:
                            lbl = cols[0].lower()
                            if "simple melee" in lbl:
                                cur_cat = "Simple Melee"
                            elif "simple ranged" in lbl:
                                cur_cat = "Simple Ranged"
                            elif "martial melee" in lbl:
                                cur_cat = "Martial Melee"
                            elif "martial ranged" in lbl:
                                cur_cat = "Martial Ranged"
                            continue
                        if len(cols) < 5:
                            continue
                        name, cost, dmg, weight, props = cols[0], cols[1], cols[2], cols[3], cols[4]
                        # Clean inline footnote suffixes like "Hoopak * A hoopak is..."
                        if " *" in name:
                            name = name.split(" *", 1)[0].strip()
                        if not name or name.lower() == "name" or dmg.lower() == "damage":
                            continue
                        parts = dmg.split(" ", 1)
                        dmg_dice = parts[0]
                        dmg_type = parts[1] if len(parts) > 1 else "—"
                        prop_list = (
                            [p.strip() for p in props.split(",") if p.strip() and p.strip() not in {"—", "-"}]
                            if props else []
                        )
                        weapons.append({
                            "id": re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-"),
                            "name": name,
                            "category": cur_cat,
                            "cost": cost,
                            "costGp": parse_gp_cost(cost),
                            "damage": dmg_dice,
                            "damageType": dmg_type,
                            "weight": weight,
                            "properties": prop_list,
                        })

    # 2. Armor from /armor
    if "armor" in pages:
        _, pc = clean_soup_content(pages["armor"])
        if pc:
            don_map = {
                "Light": ("1 minute", "1 minute"),
                "Medium": ("5 minutes", "1 minute"),
                "Heavy": ("10 minutes", "5 minutes"),
                "Shield": ("1 action", "1 action"),
            }
            cur_cat = "Light"
            for el in pc.find_all(["h1", "h2", "h3", "h4", "table"]):
                if el.name in {"h1", "h2", "h3", "h4"}:
                    ht = el.get_text(" ", strip=True).lower()
                    if "light" in ht:
                        cur_cat = "Light"
                    elif "medium" in ht:
                        cur_cat = "Medium"
                    elif "heavy" in ht:
                        cur_cat = "Heavy"
                    elif "shield" in ht:
                        cur_cat = "Shield"
                elif el.name == "table":
                    trs = el.select("tr")
                    if not trs:
                        continue
                    hdrs = [c.get_text(" ", strip=True).lower() for c in trs[0].select("th, td")]
                    if "armor class" not in " ".join(hdrs):
                        continue
                    for tr in trs[1:]:
                        cols = [c.get_text(" ", strip=True) for c in tr.select("td, th")]
                        if len(cols) < 6:
                            continue
                        name, ac_s, str_s, stealth_s, weight, cost = cols[:6]
                        if not name or name.lower() == "name":
                            continue
                        m_ac = re.search(r"(\d+)", ac_s)
                        base_ac = int(m_ac.group(1)) if m_ac else 10
                        dex_cap: int | None = 0
                        if "max 2" in ac_s.lower():
                            dex_cap = 2
                        elif "dex" in ac_s.lower():
                            dex_cap = None
                        m_str = re.search(r"(\d+)", str_s)
                        str_req = int(m_str.group(1)) if m_str else 0
                        don, doff = don_map.get(cur_cat, ("1 minute", "1 minute"))
                        armor.append({
                            "id": re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-"),
                            "name": name,
                            "category": cur_cat,
                            "cost": cost,
                            "costGp": parse_gp_cost(cost),
                            "baseAc": base_ac,
                            "acDisplay": ac_s,
                            "dexCap": dex_cap,
                            "strengthReq": str_req,
                            "stealthDisadvantage": "disadvantage" in stealth_s.lower(),
                            "weight": weight,
                            "donTime": don,
                            "doffTime": doff,
                        })

    # 3. Shop items from /adventuring-gear, /tools, /mounts-vehicles, /firearms, /explosives
    def harvest_shop_tables(page_key: str, default_cat: str):
        if page_key not in pages:
            return
        _, pc = clean_soup_content(pages[page_key])
        if not pc:
            return
        cat = default_cat
        for el in pc.find_all(["h1", "h2", "h3", "h4", "table"]):
            if el.name in {"h1", "h2", "h3", "h4"}:
                ht = el.get_text(" ", strip=True)
                if ht and len(ht) < 55:
                    cat = ht
            elif el.name == "table":
                trs = el.select("tr")
                if len(trs) < 2:
                    continue
                hdrs = [c.get_text(" ", strip=True).lower() for c in trs[0].select("th, td")]
                cost_idx = next((i for i, h in enumerate(hdrs) if "cost" in h or "price" in h), -1)
                if cost_idx == -1:
                    continue
                weight_idx = next((i for i, h in enumerate(hdrs) if "weight" in h), -1)
                desc_idx = next((i for i, h in enumerate(hdrs) if "content" in h or "desc" in h or "speed" in h or "damage" in h or "capacity" in h), -1)
                for tr in trs[1:]:
                    cols = [c.get_text(" ", strip=True) for c in tr.select("td, th")]
                    if len(cols) <= cost_idx:
                        continue
                    name = cols[0]
                    cost = cols[cost_idx]
                    if not name or not cost or cost in {"—", "-", "Cost"}:
                        continue
                    gp = parse_gp_cost(cost)
                    if gp <= 0 and not re.search(r"\d", cost):
                        continue
                    weight = cols[weight_idx] if (weight_idx != -1 and weight_idx < len(cols)) else "—"
                    extra_bits = []
                    for i, cval in enumerate(cols):
                        if i not in {0, cost_idx, weight_idx} and cval and i < len(hdrs):
                            extra_bits.append(f"{hdrs[i].title()}: {cval}")
                    desc = cols[desc_idx] if (desc_idx != -1 and desc_idx < len(cols) and len(extra_bits) <= 1) else " • ".join(extra_bits)
                    shop_items.append({
                        "id": re.sub(r"[^a-z0-9]+", "-", f"{page_key}-{name}".lower()).strip("-"),
                        "name": name,
                        "category": cat,
                        "cost": cost,
                        "costGp": gp,
                        "weight": weight,
                        "description": desc[:400] or f"Standard 5e14 {cat} item.",
                    })

    harvest_shop_tables("adventuring-gear", "Adventuring Gear")
    harvest_shop_tables("tools", "Tools")
    harvest_shop_tables("mounts-vehicles", "Mounts & Vehicles")
    harvest_shop_tables("firearms", "Firearms")
    harvest_shop_tables("explosives", "Explosives")

    # Add PHB Lifestyle, Food/Drink/Lodging, Services & Trade Goods for a complete DM 5e14 shop!
    phb_services = [
        ("Inn Stay (Squalid)", "Services & Lodging", "7 cp", 0.07, "—", "Per night; crowded common room floor."),
        ("Inn Stay (Poor)", "Services & Lodging", "1 sp", 0.1, "—", "Per night; straw mat near the hearth."),
        ("Inn Stay (Modest)", "Services & Lodging", "5 sp", 0.5, "—", "Per night; clean small private room."),
        ("Inn Stay (Comfortable)", "Services & Lodging", "8 sp", 0.8, "—", "Per night; warm room with lock and linens."),
        ("Inn Stay (Wealthy)", "Services & Lodging", "2 gp", 2.0, "—", "Per night; fine suite with bath and service."),
        ("Inn Stay (Aristocratic)", "Services & Lodging", "4 gp", 4.0, "—", "Per night; luxury suite fit for nobility."),
        ("Ale (Mug)", "Food & Drink", "4 cp", 0.04, "—", "Standard tavern mug of ale."),
        ("Ale (Gallon)", "Food & Drink", "2 sp", 0.2, "—", "Full gallon jug of tavern ale."),
        ("Meal (Modest)", "Food & Drink", "3 sp", 0.3, "—", "Hearty stew, bread, and drink."),
        ("Meal (Wealthy)", "Food & Drink", "8 sp", 0.8, "—", "Roast meats, spices, and fine wine."),
        ("Banquet (per person)", "Food & Drink", "10 gp", 10.0, "—", "Lavish multi-course feast."),
        ("Wine (Common Pitcher)", "Food & Drink", "2 sp", 0.2, "—", "Table wine pitcher."),
        ("Wine (Fine Bottle)", "Food & Drink", "10 gp", 10.0, "—", "Aged vintage bottle of fine wine."),
        ("Hireling (Untrained)", "Services & Lodging", "2 sp", 0.2, "—", "Per day; laborer, porter, or torchbearer."),
        ("Hireling (Skilled)", "Services & Lodging", "2 gp", 2.0, "—", "Per day; artisan, scribe, mercenary, or guide."),
        ("Messenger (per mile)", "Services & Lodging", "2 cp", 0.02, "—", "Courier delivery fee per mile."),
        ("Coach Cab (Between Towns)", "Services & Lodging", "3 cp", 0.03, "—", "Per mile travel fare."),
        ("Ship's Passage", "Services & Lodging", "1 sp", 0.1, "—", "Per mile sea voyage fare."),
        ("Spellcasting Service (1st Level)", "Services & Lodging", "10 gp", 10.0, "—", "Typical temple/guild fee for a 1st-level spell (e.g., Cure Wounds, Identify)."),
        ("Spellcasting Service (2nd Level)", "Services & Lodging", "50 gp", 50.0, "—", "Typical temple fee for a 2nd-level spell (e.g., Lesser Restoration)."),
        ("Spellcasting Service (3rd Level)", "Services & Lodging", "150 gp", 150.0, "—", "Typical temple fee for a 3rd-level spell (e.g., Remove Curse, Revivify + components)."),
        ("Potion of Healing", "Adventuring Gear", "50 gp", 50.0, "1/2 lb.", "Restores 2d4 + 2 hit points when drunk as an action."),
        ("Spell Scroll (Cantrip)", "Arcane Goods", "25 gp", 25.0, "—", "Single-use scroll containing a 5e14 cantrip."),
        ("Spell Scroll (1st Level)", "Arcane Goods", "75 gp", 75.0, "—", "Single-use scroll containing a 1st-level spell."),
        ("Silvered Weapon Coating", "Services & Lodging", "100 gp", 100.0, "—", "Coats 1 weapon or 10 pieces of ammunition in silver to bypass resistance."),
        ("1 lb. of Salt", "Trade Goods", "5 cp", 0.05, "1 lb.", "Common trade commodity."),
        ("1 lb. of Iron", "Trade Goods", "1 sp", 0.1, "1 lb.", "Raw iron trade ingot."),
        ("1 lb. of Cinnamon / Ginger", "Trade Goods", "1 gp", 1.0, "1 lb.", "Valuable spice trade good."),
        ("1 lb. of Silver", "Trade Goods", "5 gp", 5.0, "1 lb.", "Precious metal bullion."),
        ("1 lb. of Gold", "Trade Goods", "50 gp", 50.0, "1 lb.", "Precious metal bullion."),
    ]
    existing_shop_names = {i["name"].lower() for i in shop_items}
    for name, cat, cost, gp, w, desc in phb_services:
        if name.lower() not in existing_shop_names:
            shop_items.append({
                "id": re.sub(r"[^a-z0-9]+", "-", f"phb-{name}".lower()).strip("-"),
                "name": name,
                "category": cat,
                "cost": cost,
                "costGp": gp,
                "weight": w,
                "description": desc,
            })

    # Deduplicate weapons, armor, shop_items by name+category
    def dedup(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen = set()
        out = []
        for it in items:
            key = (it["name"].lower(), it.get("category", "").lower())
            if key not in seen:
                seen.add(key)
                out.append(it)
        return out

    return {
        "weapons": dedup(weapons),
        "armor": dedup(armor),
        "shopItems": dedup(shop_items),
    }


def main():
    import sys
    cache_only = "--cache-only" in sys.argv
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    pages: dict[str, str] = {}
    home_lineage_cats: dict[str, str] = {}

    if cache_only:
        print("1) Loading all cached 5e14 wikidot HTML pages offline...")
        for f in sorted(CACHE_DIR.glob("*.html")):
            slug = f.stem.replace("__", ":")
            if slug == "":
                continue
            pages[slug] = f.read_text(encoding="utf-8", errors="ignore")
        print(f"   Loaded {len(pages)} cached pages.")
    else:
        print("1) Discovering all 5e14 URLs from dnd5e.wikidot.com sitemap + homepage...")
        r_sm = SESSION.get(f"{BASE}/sitemap_page_1.xml", timeout=30)
        r_sm.raise_for_status()
        locs = re.findall(r"<loc>(.*?)</loc>", r_sm.text)
        slugs: set[str] = set()
        for loc in locs:
            slug = loc.replace("https://dnd5e.wikidot.com/", "").replace("http://dnd5e.wikidot.com/", "").strip("/")
            if not slug:
                continue
            prefix = slug.split(":")[0] if ":" in slug else slug
            if prefix in SKIP_PREFIXES or slug.startswith("2024:"):
                continue
            slugs.add(slug)

        # Also grab homepage links (and lineage categories)
        _, home_html = fetch_slug("")
        if home_html:
            hsoup = BeautifulSoup(home_html, "lxml")
            pc = hsoup.select_one("#page-content") or hsoup
            for a in pc.select("a[href]"):
                href = a["href"].split("#")[0].strip("/")
                if not href or href.startswith("http") or href.startswith("javascript"):
                    continue
                prefix = href.split(":")[0] if ":" in href else href
                if prefix in SKIP_PREFIXES or href.startswith("2024:"):
                    continue
                slugs.add(href)

        # Filter out pure index/utility pages we don't need as duplicates
        slug_list = sorted(slugs)
        print(f"   Discovered {len(slug_list)} unique 5e14 pages to fetch/load from cache.")

        # 2) Concurrent fetch with local cache
        t0 = time.time()
        done = 0
        with ThreadPoolExecutor(max_workers=14) as ex:
            futures = {ex.submit(fetch_slug, s): s for s in slug_list}
            for fut in as_completed(futures):
                s, html = fut.result()
                if html:
                    pages[s] = html
                done += 1
                if done % 250 == 0 or done == len(slug_list):
                    print(f"   Progress: {done}/{len(slug_list)} ({len(pages)} ok) [{time.time()-t0:.1f}s]")

    print(f"2) Parsing {len(pages)} cached pages into structured 5e14 datasets...")

    # Classify lineage pages vs homepage race list
    # Grab official race links from homepage/lineage page to prioritize canonical races
    spells: list[dict[str, Any]] = []
    magic_items: list[dict[str, Any]] = []
    feats: list[dict[str, Any]] = []
    backgrounds: list[dict[str, Any]] = []
    races: list[dict[str, Any]] = []
    subclasses_by_class: dict[str, list[dict[str, Any]]] = {c: [] for c in CORE_CLASSES}
    extras: list[dict[str, Any]] = []
    raw_index: list[dict[str, str]] = []

    class_feature_extras = {
        "warlock:eldritch-invocations",
        "artificer:infusions",
        "fighter:battle-master:maneuvers",
        "monk:four-elements:disciplines",
        "blood-hunter:blood-curse",
        "blood-hunter:mutagens",
    }

    for slug, html in sorted(pages.items()):
        prefix = slug.split(":")[0] if ":" in slug else "(root)"
        if slug.startswith("spell:"):
            item = parse_spell(slug, html)
            if item:
                spells.append(item)
                raw_index.append({"slug": slug, "category": "spell", "name": item["name"]})
        elif slug.startswith("wondrous-items:"):
            item = parse_magic_item(slug, html)
            if item:
                magic_items.append(item)
                raw_index.append({"slug": slug, "category": "magic_item", "name": item["name"]})
        elif slug.startswith("feat:"):
            item = parse_feat(slug, html)
            if item:
                feats.append(item)
                raw_index.append({"slug": slug, "category": "feat", "name": item["name"]})
        elif slug.startswith("background:"):
            item = parse_background(slug, html)
            if item:
                backgrounds.append(item)
                raw_index.append({"slug": slug, "category": "background", "name": item["name"]})
        elif slug.startswith("lineage:"):
            item = parse_race(slug, html, home_lineage_cats)
            if item:
                races.append(item)
                raw_index.append({"slug": slug, "category": "race", "name": item["name"]})
        elif slug in class_feature_extras:
            title, pc = clean_soup_content(html)
            if pc and title:
                extras.append({
                    "id": slug.replace(":", "-"),
                    "category": "Class Options",
                    "name": title,
                    "source": "5e14 Wikidot",
                    "content": element_to_readable_text(pc),
                    "url": f"{BASE}/{slug}",
                })
                raw_index.append({"slug": slug, "category": "extra", "name": title})
        elif prefix in subclasses_by_class and ":" in slug:
            sub = parse_subclass(slug, html)
            if sub:
                subclasses_by_class[prefix].append(sub)
                raw_index.append({"slug": slug, "category": f"subclass:{prefix}", "name": sub["name"]})
        elif slug in CORE_CLASSES:
            pass  # parsed right after loop so subclasses are attached
        elif slug in {"weapons", "armor", "adventuring-gear", "tools", "mounts-vehicles", "firearms", "explosives"}:
            title, pc = clean_soup_content(html)
            if pc and title:
                extras.append({
                    "id": slug,
                    "category": "Equipment Reference",
                    "name": title,
                    "source": "5e14 Wikidot",
                    "content": element_to_readable_text(pc)[:18000],
                    "url": f"{BASE}/{slug}",
                })
        elif slug.startswith("spells:") or slug in {"spells", "wondrous-items", "lineage"}:
            continue  # pure index pages already expanded
        else:
            title, pc = clean_soup_content(html)
            if pc and title:
                body = element_to_readable_text(pc)
                if len(body) >= 120:
                    cat_label = "Rules & Options"
                    if slug.startswith("poisons"):
                        cat_label = "Poisons"
                    elif slug.startswith("siege-equipment"):
                        cat_label = "Siege Equipment"
                    elif slug.startswith("discipline"):
                        cat_label = "Mystic Disciplines"
                    elif slug.startswith("sidekick"):
                        cat_label = "Sidekicks"
                    elif slug in {"blessings", "charms", "dark-gifts", "draconic-gifts", "epic-boons", "supernatural-gifts"}:
                        cat_label = "Supernatural Gifts & Boons"
                    elif slug in {"trinkets", "madness", "currency", "spell-points", "this-is-your-life", "survivors"}:
                        cat_label = "DM & Character Rules"
                    extras.append({
                        "id": slug.replace(":", "-"),
                        "category": cat_label,
                        "name": title,
                        "source": "5e14 Wikidot",
                        "content": body[:16000],
                        "url": f"{BASE}/{slug}",
                    })
                    raw_index.append({"slug": slug, "category": cat_label, "name": title})

    # Parse core classes with their subclasses attached
    classes: list[dict[str, Any]] = []
    for c_slug in CORE_CLASSES:
        if c_slug in pages:
            c_obj = parse_class(c_slug, pages[c_slug], subclasses_by_class[c_slug])
            if c_obj:
                classes.append(c_obj)
                raw_index.append({"slug": c_slug, "category": "class", "name": c_obj["name"]})

    # Parse structured equipment (weapons, armor, shop items)
    equipment = parse_equipment_pages(pages)

    # Sort all lists cleanly by name
    spells.sort(key=lambda x: (x["level"], x["name"]))
    classes.sort(key=lambda x: x["name"])
    races.sort(key=lambda x: x["name"])
    feats.sort(key=lambda x: x["name"])
    backgrounds.sort(key=lambda x: x["name"])
    magic_items.sort(key=lambda x: x["name"])
    extras.sort(key=lambda x: (x["category"], x["name"]))

    # Save nicely indented JSON in data/5e14/ for teaching & research
    outputs = {
        "spells.json": spells,
        "classes.json": classes,
        "races.json": races,
        "feats.json": feats,
        "backgrounds.json": backgrounds,
        "magic_items.json": magic_items,
        "equipment.json": equipment,
        "extras.json": extras,
        "wikidot_index.json": raw_index,
    }
    for fname, payload in outputs.items():
        (DATA_DIR / fname).write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    print("3) Wikidot 5e14 crawl complete!")
    print(f"   Spells:       {len(spells)}")
    print(f"   Classes:      {len(classes)} (Subclasses: {sum(len(c['subclasses']) for c in classes)})")
    print(f"   Races:        {len(races)}")
    print(f"   Feats:        {len(feats)}")
    print(f"   Backgrounds:  {len(backgrounds)}")
    print(f"   Magic Items:  {len(magic_items)}")
    print(f"   Weapons:      {len(equipment['weapons'])}")
    print(f"   Armor:        {len(equipment['armor'])}")
    print(f"   Shop Items:   {len(equipment['shopItems'])}")
    print(f"   Extras:       {len(extras)}")


if __name__ == "__main__":
    main()
