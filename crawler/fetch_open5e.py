"""
Fetches 5e14 Bestiary (monsters) and supplementary Magic Items from Open5e API (SRD 5.1 + OGL),
merges unique magic items into data/5e14/magic_items.json, writes data/5e14/bestiary.json,
writes data/5e14/manifest.json, and builds compact offline JSON bundles into public/data/.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data" / "5e14"
PUBLIC_DATA = ROOT / "public" / "data"
HEADERS = {"User-Agent": "Mult-eClass-Personal-Study-Crawler/1.0"}

CR_TO_XP = {
    "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700,
    "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900,
    "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000,
    "17": 18000, "18": 20000, "19": 22000, "20": 25000, "21": 33000, "22": 41000,
    "23": 50000, "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000,
    "29": 135000, "30": 155000,
}

RARITY_PRICES_GP = {
    "common": 75,
    "uncommon": 350,
    "rare": 2500,
    "very rare": 20000,
    "legendary": 100000,
    "artifact": 250000,
    "varies": 1000,
}


def cr_to_float(cr: str) -> float:
    s = str(cr).strip()
    if "/" in s:
        a, b = s.split("/", 1)
        return float(a) / float(b)
    try:
        return float(s)
    except ValueError:
        return 0.0


def fmt_speed(spd: Any) -> str:
    if isinstance(spd, dict):
        parts = []
        for k, v in spd.items():
            if k == "walk":
                parts.append(f"{v} ft.")
            elif isinstance(v, (int, float)):
                parts.append(f"{k} {v} ft.")
            elif v is True:
                parts.append(f"({k})")
        return ", ".join(parts) or "30 ft."
    return str(spd or "30 ft.")


def fmt_saves(m: dict[str, Any]) -> str:
    saves = []
    for k, lbl in [
        ("strength_save", "STR"), ("dexterity_save", "DEX"), ("constitution_save", "CON"),
        ("intelligence_save", "INT"), ("wisdom_save", "WIS"), ("charisma_save", "CHA"),
    ]:
        val = m.get(k)
        if val is not None:
            sign = "+" if val >= 0 else ""
            saves.append(f"{lbl} {sign}{val}")
    return ", ".join(saves)


def fmt_skills(sk: Any) -> str:
    if isinstance(sk, dict):
        return ", ".join(
            f"{k.replace('_', ' ').title()} {'+' if v >= 0 else ''}{v}"
            for k, v in sk.items()
            if isinstance(v, (int, float))
        )
    return ""


def fetch_paginated(url: str, max_items: int = 800) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    next_url: str | None = url
    while next_url and len(results) < max_items:
        r = requests.get(next_url, headers=HEADERS, timeout=30)
        r.raise_for_status()
        data = r.json()
        batch = data.get("results", [])
        results.extend(batch)
        next_url = data.get("next")
    return results[:max_items]


def map_actions(raw_list: Any) -> list[dict[str, str]]:
    if not isinstance(raw_list, list):
        return []
    out = []
    for a in raw_list:
        if isinstance(a, dict) and a.get("name"):
            out.append({"name": str(a["name"]), "desc": str(a.get("desc", "")).strip()})
    return out


def main():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)

    print("1) Fetching 5e14 SRD Bestiary + expanded OGL creatures from Open5e...")
    srd_monsters = fetch_paginated("https://api.open5e.com/v1/monsters/?document__slug=wotc-srd&limit=100", max_items=500)
    print(f"   Fetched {len(srd_monsters)} 5e14 SRD monsters.")

    # Supplement with extra well-known creatures from Open5e (Menagerie / Tome of Beasts) for richer DM variety
    extra_monsters = fetch_paginated("https://api.open5e.com/v1/monsters/?document__slug=menagerie&limit=100", max_items=200)
    print(f"   Fetched {len(extra_monsters)} supplementary OGL monsters.")

    seen_names: set[str] = set()
    bestiary: list[dict[str, Any]] = []
    for m in srd_monsters + extra_monsters:
        name = str(m.get("name", "")).strip()
        if not name or name.lower() in seen_names:
            continue
        seen_names.add(name.lower())
        cr = str(m.get("challenge_rating", "0")).strip()
        bestiary.append({
            "id": str(m.get("slug") or re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")),
            "name": name,
            "size": str(m.get("size", "Medium")),
            "type": str(m.get("type", "Humanoid")).title(),
            "subtype": str(m.get("subtype", "") or ""),
            "alignment": str(m.get("alignment", "unaligned")),
            "ac": int(m.get("armor_class") or 10),
            "acDesc": str(m.get("armor_desc") or ""),
            "hp": int(m.get("hit_points") or 1),
            "hitDice": str(m.get("hit_dice") or ""),
            "speed": fmt_speed(m.get("speed")),
            "str": int(m.get("strength") or 10),
            "dex": int(m.get("dexterity") or 10),
            "con": int(m.get("constitution") or 10),
            "int": int(m.get("intelligence") or 10),
            "wis": int(m.get("wisdom") or 10),
            "cha": int(m.get("charisma") or 10),
            "saves": fmt_saves(m),
            "skills": fmt_skills(m.get("skills")),
            "vulnerabilities": str(m.get("damage_vulnerabilities") or ""),
            "resistances": str(m.get("damage_resistances") or ""),
            "immunities": str(m.get("damage_immunities") or ""),
            "conditionImmunities": str(m.get("condition_immunities") or ""),
            "senses": str(m.get("senses") or ""),
            "languages": str(m.get("languages") or "—"),
            "cr": cr,
            "crNum": cr_to_float(cr),
            "xp": CR_TO_XP.get(cr, 0),
            "source": str(m.get("document__title") or "5e14 SRD"),
            "traits": map_actions(m.get("special_abilities")),
            "actions": map_actions(m.get("actions")),
            "bonusActions": map_actions(m.get("bonus_actions")),
            "reactions": map_actions(m.get("reactions")),
            "legendaryActions": map_actions(m.get("legendary_actions")),
        })

    bestiary.sort(key=lambda x: (x["crNum"], x["name"]))
    (DATA_DIR / "bestiary.json").write_text(json.dumps(bestiary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"   Saved {len(bestiary)} monsters to data/5e14/bestiary.json")

    # 2) Fetch supplementary Magic Items from Open5e and merge any missing entries into magic_items.json
    print("2) Fetching supplementary Magic Items from Open5e...")
    open5e_items = fetch_paginated("https://api.open5e.com/v1/magicitems/?limit=100", max_items=600)
    mi_path = DATA_DIR / "magic_items.json"
    existing_items: list[dict[str, Any]] = json.loads(mi_path.read_text(encoding="utf-8")) if mi_path.exists() else []
    existing_mi_names = {re.sub(r"[^a-z0-9]", "", i["name"].lower()) for i in existing_items}

    added_mi = 0
    for item in open5e_items:
        name = str(item.get("name", "")).strip()
        norm = re.sub(r"[^a-z0-9]", "", name.lower())
        if not name or norm in existing_mi_names:
            continue
        existing_mi_names.add(norm)
        rarity = str(item.get("rarity", "Uncommon")).strip().title()
        item_type = str(item.get("type", "Wondrous Item")).strip()
        att = str(item.get("requires_attunement", "") or "").strip() or "No"
        price = RARITY_PRICES_GP.get(rarity.lower(), 500)
        if "potion" in item_type.lower() or "scroll" in item_type.lower():
            price = max(25, int(price * 0.4))
        existing_items.append({
            "id": f"open5e-{item.get('slug', norm)}",
            "name": name,
            "itemType": item_type,
            "rarity": rarity,
            "attunement": att,
            "suggestedPriceGp": price,
            "source": str(item.get("document__title") or "Open5e 5e14"),
            "description": str(item.get("desc", "")).strip(),
        })
        added_mi += 1

    existing_items.sort(key=lambda x: x["name"])
    mi_path.write_text(json.dumps(existing_items, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"   Merged +{added_mi} Open5e magic items -> total {len(existing_items)} magic items.")

    # 3) Write manifest and compact minified bundles into public/data/ for instant offline APK loading
    bundle_files = [
        "spells.json",
        "classes.json",
        "races.json",
        "feats.json",
        "backgrounds.json",
        "magic_items.json",
        "equipment.json",
        "bestiary.json",
        "extras.json",
    ]
    counts: dict[str, Any] = {}
    total_bytes = 0
    for bf in bundle_files:
        src = DATA_DIR / bf
        if not src.exists():
            continue
        obj = json.loads(src.read_text(encoding="utf-8"))
        minified = json.dumps(obj, separators=(",", ":"), ensure_ascii=False)
        dst = PUBLIC_DATA / bf
        dst.write_text(minified, encoding="utf-8")
        total_bytes += dst.stat().st_size
        if isinstance(obj, list):
            counts[bf.replace(".json", "")] = len(obj)
        elif isinstance(obj, dict):
            counts[bf.replace(".json", "")] = {k: len(v) if isinstance(v, list) else 1 for k, v in obj.items()}

    manifest = {
        "ruleset": "D&D 5e (2014 / 5e14)",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sources": [
            "https://dnd5e.wikidot.com/ (2014 5e14 pages)",
            "https://api.open5e.com/ (SRD 5.1 & OGL Bestiary + supplementary Magic Items)",
        ],
        "counts": counts,
        "offlineBundleSizeMB": round(total_bytes / (1024 * 1024), 2),
    }
    (DATA_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    (PUBLIC_DATA / "manifest.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    print(f"3) Built compact offline app data bundles in public/data/ ({manifest['offlineBundleSizeMB']} MB total).")
    print(json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
