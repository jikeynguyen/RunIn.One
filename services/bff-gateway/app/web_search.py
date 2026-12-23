"""Zero-cost, PII-safe Internet Web Search for RunIn.One (Bing News RSS + Wikipedia + Google News RSS)."""
from __future__ import annotations

import asyncio
import html
import re
import urllib.parse
import xml.etree.ElementTree as ET

import httpx

from .pii import mask_pii
from .routers.workspace import normalize

_UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)
_WIKI_UA = "RunInOneWorkspace/1.0 (https://runin.one)"

_EXPLICIT_WEB_MARKERS = (
    "tim tren mang", "tim kiem", "internet", "google", "moi nhat", "hom nay",
    "tin tuc", "bao chi", "luat ", "nghi dinh", "thong tu", "gia vang",
    "ty gia", "chung khoan", "thi truong", "doi thu", "xu huong", "cong nghe",
    "la ai", "la gi", "o dau", "fpt", "viettel", "vingroup", "vnpt",
    "misa", "chatgpt", "openai", "gemini", "ollama",
)

_THH_INTERNAL_MARKERS = (
    "sao khue", "an phuc", "bac nam", "phuong dong", "bach mai", "an linh",
    "cos-bod", "st-01", "hc-05", "hc-19", "thh",
)


def _clean_search_query(raw_msg: str) -> str:
    s = re.sub(r"@[A-Za-zÀ-ỹ0-9_.-]+", " ", raw_msg or "")
    masked, _ = mask_pii(s)
    masked = re.sub(r"\[PII_[A-Z0-9_]+\]", " ", masked)
    masked = re.sub(
        r"^(cho tôi hỏi|cho mình hỏi|tìm giúp tôi|hãy tìm|cho biết|tìm trên mạng|tra cứu trên mạng)\s+",
        "",
        masked.strip(),
        flags=re.IGNORECASE,
    )
    masked = re.sub(r"\s+", " ", masked).strip(" ?.!,:;")
    return masked[:140]


def should_auto_search_web(
    raw_msg: str,
    internal_citations: list[dict],
    local_targets: list[str],
    wants_draft: bool,
    wants_task: bool,
    wants_catalog: bool,
) -> bool:
    if wants_draft or wants_task or wants_catalog:
        return False
    nm = normalize(raw_msg)
    if local_targets and any(k in nm for k in _THH_INTERNAL_MARKERS):
        return False
    if any(m in nm for m in _EXPLICIT_WEB_MARKERS):
        return True
    if not internal_citations and not local_targets:
        return True
    return False


def _strip_html(text: str) -> str:
    cleaned = re.sub(r"<[^>]+>", " ", html.unescape(text or ""))
    return re.sub(r"\s+", " ", cleaned).strip()


async def _search_bing_news(cl: httpx.AsyncClient, q: str) -> list[dict]:
    r = await cl.get(
        "https://www.bing.com/news/search",
        params={"q": q, "format": "rss", "mkt": "vi-VN"},
        headers={"User-Agent": _UA, "Accept-Language": "vi-VN,vi;q=0.9"},
        timeout=6.0,
    )
    if r.status_code != 200 or not r.text.strip():
        return []
    root = ET.fromstring(r.text)
    out: list[dict] = []
    for it in root.findall(".//item")[:5]:
        title = _strip_html(it.findtext("title") or "")
        raw_link = (it.findtext("link") or "").strip()
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(raw_link).query)
        real_url = (qs.get("url", [raw_link])[0] or raw_link).strip()
        if not title or not real_url.startswith("http"):
            continue
        domain = urllib.parse.urlparse(real_url).netloc.replace("www.", "") or "bing.com"
        desc = _strip_html(it.findtext("description") or "")
        pub = (it.findtext("pubDate") or "").strip()
        out.append({"title": title, "url": real_url, "source": domain, "snippet": desc, "published": pub})
    return out


async def _search_wikipedia(cl: httpx.AsyncClient, q: str, lang: str = "vi") -> list[dict]:
    r = await cl.get(
        f"https://{lang}.wikipedia.org/w/api.php",
        params={
            "action": "query",
            "generator": "search",
            "gsrsearch": q,
            "gsrlimit": 2,
            "prop": "extracts|info",
            "inprop": "url",
            "exintro": 1,
            "explaintext": 1,
            "exchars": 360,
            "format": "json",
        },
        headers={"User-Agent": _WIKI_UA},
        timeout=6.0,
    )
    if r.status_code != 200:
        return []
    pages = (r.json().get("query") or {}).get("pages") or {}
    out: list[dict] = []
    for p in pages.values():
        url = (p.get("fullurl") or "").strip()
        title = (p.get("title") or "").strip()
        ext = re.sub(r"\s+", " ", (p.get("extract") or "").strip())
        if not url or not title or not ext:
            continue
        out.append({
            "title": f"{title} — Wikipedia",
            "url": url,
            "source": f"{lang}.wikipedia.org",
            "snippet": ext,
            "published": "",
        })
    return out


async def _search_google_news(cl: httpx.AsyncClient, q: str) -> list[dict]:
    r = await cl.get(
        "https://news.google.com/rss/search",
        params={"q": q, "hl": "vi", "gl": "VN", "ceid": "VN:vi"},
        headers={"User-Agent": _UA, "Accept-Language": "vi-VN,vi;q=0.9"},
        timeout=6.0,
    )
    if r.status_code != 200 or not r.text.strip():
        return []
    root = ET.fromstring(r.text)
    out: list[dict] = []
    for it in root.findall(".//item")[:5]:
        title = _strip_html(it.findtext("title") or "")
        url = (it.findtext("link") or "").strip()
        src_el = it.find("source")
        src = (src_el.text or "").strip() if src_el is not None else "Google News"
        pub = (it.findtext("pubDate") or "").strip()
        if not title or not url.startswith("http"):
            continue
        out.append({"title": title, "url": url, "source": src or "Google News", "snippet": title, "published": pub})
    return out


async def search_internet(raw_msg: str, max_results: int = 4) -> list[dict]:
    q = _clean_search_query(raw_msg)
    if len(q) < 2:
        return []
    async with httpx.AsyncClient(follow_redirects=True) as cl:
        wiki_res, bing_res, gnews_res = await asyncio.gather(
            _search_wikipedia(cl, q, "vi"),
            _search_bing_news(cl, q),
            _search_google_news(cl, q),
            return_exceptions=True,
        )
    candidates: list[dict] = []
    if isinstance(wiki_res, list):
        candidates.extend(wiki_res[:2])
    if isinstance(bing_res, list):
        candidates.extend(bing_res)
    if isinstance(gnews_res, list):
        candidates.extend(gnews_res)

    deduped: list[dict] = []
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()
    for item in candidates:
        u = item["url"]
        tk = normalize(item["title"])[:48]
        if u in seen_urls or tk in seen_titles:
            continue
        seen_urls.add(u)
        seen_titles.add(tk)
        deduped.append(item)
        if len(deduped) >= max_results:
            break
    return deduped
