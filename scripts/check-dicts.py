#!/usr/bin/env python3
"""Check static language catalogs against en.json."""
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "assets" / "i18n"
BUNDLED = [
    "es", "fa-AF", "ps", "ru", "ur", "hi", "zh-CN", "zh-TW", "ar", "fr", "de",
    "it", "pt", "fa", "tr", "ja", "ko", "nl", "pl", "uk", "vi", "th", "id", "ms",
]
FACTS = [
    "€350", "(832) 430-1032", "+34 911 677 963", "+34 691 582 624",
    "hello@talkserveai.net", "TalkServe AI", "Tolo Kabab House", "Du Liban",
    "{tz}", "{date}", "{time}", "{id}",
]
# Short labels and names that can legitimately stay in English.
ALLOW_SAME = {
    "hero.whatsapp", "hero.chatName", "trusted.tolo", "demo.tolo", "demo.du",
    "price.starter", "price.growth", "price.g2", "live.houston", "live.madrid",
    "cmp.ai", "foot.aviso", "modal.phPhone", "partners.toloLoc", "trust.h5",
    "book.switchTo",
}

def main():
    en = json.loads((DIR / "en.json").read_text())
    groups = defaultdict(list)
    for key, value in en.items():
        if "<" not in value:
            groups[value].append(key)
    failed = False
    for code in BUNDLED:
        path = DIR / f"{code}.json"
        if not path.exists():
            print(f"MISSING {code}")
            failed = True
            continue
        data = json.loads(path.read_text())
        if set(data) != set(en):
            print(f"{code} key mismatch missing={sorted(set(en)-set(data))[:8]} extra={sorted(set(data)-set(en))[:8]}")
            failed = True
            continue
        for key, value in en.items():
            if any(fact in value and fact not in data[key] for fact in FACTS):
                print(f"{code} lost a fact in {key}")
                failed = True
                break
        else:
            for value, keys in groups.items():
                if len(keys) < 2:
                    continue
                translations = {data[key] for key in keys}
                if len(translations) > 1:
                    print(f"{code} inconsistent duplicates {keys}")
                    failed = True
                    break
        english_left = [
            key for key in en
            if data[key] == en[key] and key not in ALLOW_SAME and len(en[key]) > 24 and "<" not in en[key]
        ]
        if len(english_left) > 12:
            print(f"{code} still has {len(english_left)} long English strings, e.g. {english_left[:5]}")
            failed = True
        else:
            print(f"{code} ok")
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()
