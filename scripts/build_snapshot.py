from __future__ import annotations

import html
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
SOURCE_HOME = ROOT / "source-home.html"
PUBLIC_DATA = ROOT / "public" / "data"


def load_json(path: Path) -> Any | None:
    if not path.exists():
        return None
    text = path.read_text(encoding="utf-8", errors="replace")
    if not text.lstrip().startswith("{") and not text.lstrip().startswith("["):
        return None
    return json.loads(text)


def next_data_from_home() -> dict[str, Any]:
    html_text = SOURCE_HOME.read_text(encoding="utf-8")
    match = re.search(
        r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
        html_text,
    )
    if not match:
        raise RuntimeError("__NEXT_DATA__ was not found in source-home.html")
    return json.loads(html.unescape(match.group(1)))


def flatten_menu(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    flattened: list[dict[str, Any]] = []

    def visit(item: dict[str, Any], parent: str | None = None, depth: int = 0) -> None:
        flattened.append(
            {
                "id": item.get("id"),
                "name": item.get("name"),
                "slug": item.get("slug"),
                "url": item.get("url"),
                "parent": parent,
                "depth": depth,
                "childrenCount": len(item.get("children") or []),
            }
        )
        for child in item.get("children") or []:
            visit(child, item.get("slug"), depth + 1)

    for item in items:
        visit(item)
    return flattened


def read_next_file(stem: str) -> dict[str, Any] | None:
    candidates = list((ROOT / "audit" / "next-data-test").glob(f"*{stem}*"))
    for candidate in sorted(candidates, key=lambda p: len(p.name)):
        data = load_json(candidate)
        if isinstance(data, dict) and "pageProps" in data:
            return data
    return None


def combine_news() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    news: list[dict[str, Any]] = []
    meta: dict[str, Any] = {}
    for path in sorted((ROOT / "audit" / "next-data-test").glob("*news.json*")):
        data = load_json(path)
        if not isinstance(data, dict):
            continue
        page_data = data.get("pageProps", {}).get("newsPerPage", {})
        meta = page_data.get("meta") or meta
        for item in page_data.get("articles") or []:
            if not any(existing.get("id") == item.get("id") for existing in news):
                news.append(item)
    news.sort(key=lambda item: item.get("publish_date") or "", reverse=True)
    return news, meta


def combine_events() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    events: list[dict[str, Any]] = []
    meta: dict[str, Any] = {}
    for path in sorted((ROOT / "audit" / "next-data-test").glob("*events.json*")):
        data = load_json(path)
        if not isinstance(data, dict):
            continue
        page_data = data.get("pageProps", {}).get("eventsPerPage", {})
        meta = page_data.get("meta") or meta
        for item in page_data.get("events") or []:
            if not any(existing.get("id") == item.get("id") for existing in events):
                events.append(item)
    events.sort(key=lambda item: item.get("date_from") or "", reverse=True)
    return events, meta


def category_snapshot() -> dict[str, Any]:
    snapshots: dict[str, Any] = {}
    for path in (ROOT / "audit" / "next-data-test").glob("*category*"):
        data = load_json(path)
        if not isinstance(data, dict):
            continue
        props = data.get("pageProps", {})
        if "data" not in props:
            continue
        snapshot_id = str(props.get("id"))
        current = snapshots.setdefault(
            snapshot_id,
            {
                "id": props.get("id"),
                "slug": props.get("slug"),
                "name": props.get("name"),
                "fullPath": props.get("fullPath") or [],
                "meta": props.get("data", {}).get("meta") or {},
                "items": [],
            },
        )
        current["meta"] = props.get("data", {}).get("meta") or current["meta"]
        for item in props.get("data", {}).get("static_contents") or []:
            if not any(existing.get("id") == item.get("id") for existing in current["items"]):
                current["items"].append(item)
    for snapshot in snapshots.values():
        snapshot["items"].sort(
            key=lambda item: item.get("active_date") or item.get("publish_date") or item.get("created_at") or "",
            reverse=True,
        )
    return snapshots


def main() -> None:
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)

    home_data = next_data_from_home()
    home_props = home_data["props"]["pageProps"]
    categories = load_json(ROOT / "audit" / "api-test" / "blagoevgrad.bg_api_categories")
    if not categories:
        categories = home_props.get("headerItems") or []

    news, news_meta = combine_news()
    events, events_meta = combine_events()
    contacts_data = read_next_file("contacts-registry")
    contact_registry = contacts_data.get("pageProps", {}).get("registry", []) if contacts_data else []

    category_data = category_snapshot()
    announcements = (
        category_data.get("8", {}).get("items")
        or home_props.get("announcementsData", {}).get("static_contents")
        or []
    )
    announcement_meta = (
        category_data.get("8", {}).get("meta")
        or home_props.get("announcementsData", {}).get("meta")
        or {}
    )

    snapshot = {
        "meta": {
            "source": "https://blagoevgrad.bg/",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "buildId": home_data.get("buildId"),
            "note": "Public snapshot from the official Blagoevgrad municipality website. Original Bulgarian source content is preserved where no official English translation was available.",
        },
        "assets": {
            "logo": "public/assets/original/blagoevgrad.bg__next_static_media_logo-2.873d055d.png",
            "favicon": "public/assets/original/blagoevgrad.bg_images_mini-logo.png",
            "hero": "public/assets/original/blagoevgrad.bg_images_homev2.jpg",
            "projectHero": "public/assets/original/blagoevgrad.bg_ckeditor_assets_pictures_41871_original_DJI_0567.jpg",
            "mayor": "public/assets/original/blagoevgrad.bg_ckeditor_assets_pictures_46591_original_kmet.jpg",
            "gis": "public/assets/original/blagoevgrad.bg_images_gis.png",
            "schools": "public/assets/original/blagoevgrad.bg_images_schoolblg.png",
            "portal": "public/assets/original/blagoevgrad.bg_images_portal-info-tickets.png",
            "garden": "public/assets/original/blagoevgrad.bg_images_garden.jpg",
            "cameras": "public/assets/original/blagoevgrad.bg_images_kameri_8.jpg",
        },
        "navigation": {
            "tree": categories,
            "flat": flatten_menu(categories),
        },
        "home": {
            "slider": home_props.get("sliderInfo"),
            "accents": home_props.get("accents") or [],
            "introNews": home_props.get("introNews") or {},
            "introEvents": home_props.get("introEvents") or {},
            "introGalleries": home_props.get("introGalleries") or {},
            "mayor": (home_props.get("position") or [None])[0],
            "cityFacts": [
                {"labelBg": "Население", "labelEn": "Population", "value": "68 000"},
                {"labelBg": "Територия", "labelEn": "Territory", "value": "620 km2"},
                {"labelBg": "Зелена площ", "labelEn": "Green areas", "value": "1 383 964 m2"},
                {"labelBg": "Място по население", "labelEn": "Population rank", "value": "15"},
            ],
        },
        "content": {
            "news": {"meta": news_meta, "items": news},
            "events": {"meta": events_meta, "items": events},
            "announcements": {"meta": announcement_meta, "items": announcements},
            "categories": category_data,
            "contactsRegistry": contact_registry,
        },
        "links": {
            "electronicServices": [
                {"bg": "Профил на купувача", "en": "Buyer profile", "url": "https://app.eop.bg/buyer/16007"},
                {"bg": "Портал за електронни услуги", "en": "Electronic services portal", "url": "https://auslugi.com/public/home/blagoevgrad/index"},
                {"bg": "Деловодна справка", "en": "Registry reference", "url": "https://blagoevgrad.bg:8089/acsdocrep/Home/Login"},
                {"bg": "Справка и плащане на местни данъци и такси", "en": "Local taxes and fees payment", "url": "https://imeon.blagoevgrad.bg"},
                {"bg": "Адм. услуги в Административния регистър", "en": "Administrative services register", "url": "https://egov.bg/wps/portal/egov/dostavchitsi%20na%20uslugi/obshtinski%20administratsii/uslugi/obshtina?mId=252"},
                {"bg": "Подай сигнал", "en": "Submit a signal", "url": "https://signalin.blagoevgrad.bg/"},
                {"bg": "Оцени административно обслужване", "en": "Rate administrative service", "url": "https://kazva.bg/adminobsluzhvaneblg?s=blagoevgradbg"},
            ],
            "quickLinks": [
                {"bg": "Геопортал Благоевград", "en": "Blagoevgrad Geoportal", "url": "https://gis.blagoevgrad.bg/", "asset": "gis"},
                {"bg": "Електронен прием в детски градини и ясли", "en": "Online admission for kindergartens and nurseries", "url": "https://priem-blagoevgrad.bg/", "asset": "portal"},
                {"bg": "Електронен прием в 1-ви клас", "en": "Online admission for first grade", "url": "https://schoolblg.uslugi.io/", "asset": "schools"},
                {"bg": "Социални услуги", "en": "Social services", "url": "https://socialservices-blagoevgrad.bg/"},
                {"bg": "Интегриран градски транспорт", "en": "Integrated urban transport", "url": "https://blgtraffic.bg/bg"},
                {"bg": "Карта за фини прахови частици", "en": "Fine particulate matter map", "url": "https://map.purpleair.com/1/l/mEUAQI/a60/p604800/cALT%7C3#13.14/42.00808/23.09683"},
                {"bg": "Карта на зелените площи", "en": "Green areas map", "url": "https://blagoevgrad.bg/green-areas-map", "asset": "garden"},
                {"bg": "Камери за видеонаблюдение", "en": "Video surveillance cameras", "url": "https://blagoevgrad.bg/cameras-map", "asset": "cameras"},
            ],
            "officialUseful": [
                {"bg": "Президент на Р. България", "en": "President of Bulgaria", "url": "https://www.president.bg/"},
                {"bg": "Народно събрание на Р. България", "en": "National Assembly", "url": "https://www.parliament.bg/bg"},
                {"bg": "Министерски съвет на Р. България", "en": "Council of Ministers", "url": "https://www.government.bg/"},
                {"bg": "Министерство на електронното управление", "en": "Ministry of e-Government", "url": "https://egov.government.bg/wps/portal/ministry-meu/home"},
                {"bg": "Министерство на вътрешните работи", "en": "Ministry of Interior", "url": "https://www.mvr.bg/"},
                {"bg": "Министерство на финансите", "en": "Ministry of Finance", "url": "https://www.minfin.bg/"},
                {"bg": "Министерство на регионалното развитие и благоустройството", "en": "Ministry of Regional Development", "url": "https://www.mrrb.bg/"},
                {"bg": "Министерство на труда и социалната политика", "en": "Ministry of Labour and Social Policy", "url": "https://www.mlsp.government.bg/"},
                {"bg": "Министерство на образованието и науката", "en": "Ministry of Education and Science", "url": "https://mon.bg/"},
                {"bg": "Министерство на здравеопазването", "en": "Ministry of Health", "url": "https://www.mh.government.bg/bg/"},
                {"bg": "Министерство на околната среда и водите", "en": "Ministry of Environment and Water", "url": "https://www.moew.government.bg/"},
                {"bg": "Национална агенция за приходите", "en": "National Revenue Agency", "url": "https://nra.bg/wps/portal/nra/nachalo"},
                {"bg": "Областна администрация - Благоевград", "en": "Regional Administration Blagoevgrad", "url": "https://www.blagoevgrad.government.bg/bg/"},
                {"bg": "Регионална здравна инспекция", "en": "Regional Health Inspectorate", "url": "https://www.rzibl.org/"},
                {"bg": "Районен съд Благоевград", "en": "District Court Blagoevgrad", "url": "https://blagoevgrad-rs.justice.bg/"},
                {"bg": "ОД на МВР Благоевград", "en": "Regional Directorate of Interior Blagoevgrad", "url": "https://www.mvr.bg/blagoevgrad"},
                {"bg": "ВиК Благоевград", "en": "Water Supply and Sewerage Blagoevgrad", "url": "https://vikblg.com/"},
                {"bg": "Общинска банка", "en": "Municipal Bank", "url": "https://www.municipalbank.bg/"},
            ],
        },
        "contact": {
            "nameBg": "Община Благоевград",
            "nameEn": "Municipality of Blagoevgrad",
            "addressBg": "Благоевград, 2700, пл. \"Георги Измирлиев\" №1",
            "addressEn": "1 Georgi Izmirliev Sq., 2700 Blagoevgrad, Bulgaria",
            "email": "delo@blagoevgrad.bg",
            "phone": "073/ 867703",
            "serviceHoursBg": "Център за обслужване на граждани: Пон - Пет 8:00 - 18:00",
            "serviceHoursEn": "Citizen Service Center: Mon - Fri 8:00 - 18:00",
            "adminHoursBg": "Администрация: Пон - Пет 8:30 - 17:30",
            "adminHoursEn": "Administration: Mon - Fri 8:30 - 17:30",
            "emergencyPhones": ["073/88 44 06", "073/86 77 69", "073/88 56 20"],
        },
    }

    (PUBLIC_DATA / "site-data.json").write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Wrote {PUBLIC_DATA / 'site-data.json'}")
    print(f"News snapshot items: {len(news)} / reported {news_meta.get('count')}")
    print(f"Events snapshot items: {len(events)} / reported {events_meta.get('count')}")
    print(f"Announcements snapshot items: {len(announcements)} / reported {announcement_meta.get('count')}")


if __name__ == "__main__":
    main()
