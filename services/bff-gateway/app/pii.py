"""Che thông tin cá nhân trước khi gửi ra Cloud AI và khôi phục ở câu trả lời."""
import re

PATTERNS = [
    ("EMAIL", re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")),
    ("CCCD", re.compile(r"(?<!\d)\d{12}(?!\d)")),
    ("SDT", re.compile(r"(?<!\d)0[35789]\d{8}(?!\d)")),
    ("TAIKHOAN", re.compile(r"(?<![\d.])\d{9,16}(?![\d.])")),
]


def mask_pii(text: str) -> tuple[str, dict[str, str]]:
    mapping: dict[str, str] = {}
    counts: dict[str, int] = {}
    out = text
    for kind, rx in PATTERNS:
        def sub(m, kind=kind):
            val = m.group(0)
            for k, v in mapping.items():
                if v == val:
                    return k
            counts[kind] = counts.get(kind, 0) + 1
            token = f"[{kind}_{counts[kind]}]"
            mapping[token] = val
            return token
        out = rx.sub(sub, out)
    return out, mapping


def unmask_pii(text: str, mapping: dict[str, str]) -> str:
    for token, val in mapping.items():
        text = text.replace(token, val)
    return text
