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
    "misa", "chatgpt", "openai", "gemini", "ollama", "prompt injection",
)

_THH_INTERNAL_MARKERS = (
    "sao khue", "an phuc", "bac nam", "phuong dong", "bach mai", "an linh",
    "cos-bod", "st-01", "hc-05", "hc-19", "thh",
)

_FOLLOWUP_ANAPHORA = (
    "trong so do", "khach hang do", "email tren", "email nay", "uu tien so 1",
    "chi dao do", "muc do", "muc tren", "nhu tren", "noi dung tren",
    "doan tren", "ket qua tren", "phieu tren", "theo muc do", "cong ty do",
)

_NON_WEB_CREATIVE_MARKERS = (
    "cau do", "ke chuyen", "an mon gi", "nau an", "mon ngon", "dich sang",
    "dich chi dao", "viet email", "soan email", "rut gon", "goi y 3 cuon sach",
)

_WIKI_STOP = {
    "cong", "ty", "gi", "ai", "nao", "la", "va", "cua", "cho", "co", "noi", "bat",
    "tin", "tuc", "moi", "nhat", "hom", "nay", "the", "nao", "o", "dau", "ve", "cach",
}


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
    has_history: bool = False,
) -> bool:
    if wants_draft or wants_task or wants_catalog:
        return False
    nm = normalize(raw_msg)
    if has_history and any(a in nm for a in _FOLLOWUP_ANAPHORA):
        return False
    if local_targets and any(k in nm for k in _THH_INTERNAL_MARKERS):
        return False
    if any(m in nm for m in _EXPLICIT_WEB_MARKERS):
        return True
    if any(c in nm for c in _NON_WEB_CREATIVE_MARKERS):
        return False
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
    nq = normalize(q)
    q_words = [w for w in re.findall(r"\w+", nq) if len(w) >= 3 and w not in _WIKI_STOP]
    if not q_words:
        return []
    r = await cl.get(
        f"https://{lang}.wikipedia.org/w/api.php",
        params={
            "action": "query",
            "generator": "search",
            "gsrsearch": q,
            "gsrlimit": 3,
            "prop": "extracts|info",
            "inprop": "url",
            "exintro": 1,
            "explaintext": 1,
            "exchars": 320,
            "format": "json",
        },
        headers={"User-Agent": _WIKI_UA},
        timeout=5.0,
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
        nt = normalize(title)
        ne = normalize(ext[:240])
        title_hit = any(w in nt for w in q_words)
        ext_hits = sum(1 for w in q_words if w in ne)
        if not (title_hit or ext_hits >= 2):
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


async def search_internet(raw_msg: str, max_results: int = 3) -> list[dict]:
    q = _clean_search_query(raw_msg)
    if len(q) < 2:
        return []
    nq = normalize(q)
    is_definitional = len(q.split()) <= 8 or any(k in nq for k in ("la gi", "la ai", "cong ty", "khai niem", "hoat dong"))

    async with httpx.AsyncClient(follow_redirects=True) as cl:
        tasks = [
            _search_bing_news(cl, q),
            _search_google_news(cl, q),
        ]
        if is_definitional:
            tasks.append(_search_wikipedia(cl, q, "vi"))
        results = await asyncio.gather(*tasks, return_exceptions=True)

    bing_res = results[0] if isinstance(results[0], list) else []
    gnews_res = results[1] if isinstance(results[1], list) else []
    wiki_res = results[2] if (len(results) > 2 and isinstance(results[2], list)) else []

    candidates: list[dict] = []
    if any(k in nq for k in ("la gi", "la ai")):
        candidates.extend(wiki_res[:1])
        candidates.extend(bing_res)
        candidates.extend(wiki_res[1:2])
        candidates.extend(gnews_res)
    else:
        candidates.extend(bing_res)
        candidates.extend(wiki_res[:1])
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
