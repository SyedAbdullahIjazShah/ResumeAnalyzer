"""
Fetch a public job-posting page and extract readable plain text.

Uses trafilatura when possible; falls back to stripping HTML. Not suitable for pages that
render only in JavaScript with empty server HTML—those sites need a browser automation path.
"""

from __future__ import annotations

import ipaddress
import re
import socket
from urllib.parse import urlparse

import httpx
import trafilatura
from bs4 import BeautifulSoup

_USER_AGENT = (
    "Mozilla/5.0 (compatible; ResumeAnalyzer/1.0; +https://example.invalid/bot) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
_MAX_BYTES = 2_500_000
_MIN_TEXT_LEN = 80


class JobFetchError(Exception):
    """Raised when the URL cannot be fetched or yields insufficient text."""


def _normalize_url(raw: str) -> str:
    u = raw.strip()
    if not u:
        raise JobFetchError("URL is empty.")
    parsed = urlparse(u)
    if parsed.scheme not in ("http", "https"):
        raise JobFetchError("Only http and https URLs are allowed.")
    if not parsed.netloc:
        raise JobFetchError("Invalid URL.")
    return u


def _host_blocks_ssrf(hostname: str) -> None:
    host = hostname.strip().lower().split(":")[0]
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"):
        raise JobFetchError("That host is not allowed.")
    try:
        infos = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise JobFetchError(f"Could not resolve host: {exc}") from exc
    for info in infos:
        addr = info[4][0]
        try:
            ip = ipaddress.ip_address(addr)
        except ValueError:
            continue
        if ip.is_private or ip.is_loopback or ip.is_link_local:
            raise JobFetchError("That network address is not allowed.")
        if ip.version == 4 and ip.is_reserved:
            raise JobFetchError("That network address is not allowed.")


def _fallback_bs4(html: str) -> str:
    soup = BeautifulSoup(html, "lxml")
    for tag in soup(["script", "style", "noscript", "svg"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def fetch_job_description_text(url: str) -> str:
    """
    Download ``url`` and return extracted plain text suitable for analysis.

    Raises
    ------
    JobFetchError
        On validation, network, or extraction failure.
    """
    normalized = _normalize_url(url)
    parsed = urlparse(normalized)
    _host_blocks_ssrf(parsed.hostname or "")

    try:
        with httpx.Client(
            timeout=httpx.Timeout(25.0, connect=10.0),
            follow_redirects=True,
            headers={"User-Agent": _USER_AGENT, "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8"},
        ) as client:
            resp = client.get(normalized)
            resp.raise_for_status()
            raw = resp.content
            if len(raw) > _MAX_BYTES:
                raise JobFetchError("Page is too large to process.")
            charset = resp.encoding or "utf-8"
            html = raw.decode(charset, errors="replace")
    except httpx.HTTPStatusError as exc:
        raise JobFetchError(f"HTTP error {exc.response.status_code} while fetching page.") from exc
    except httpx.RequestError as exc:
        raise JobFetchError(f"Could not fetch URL: {exc}") from exc

    extracted = trafilatura.extract(html, include_comments=False, include_tables=True)
    text = (extracted or "").strip()
    if len(text) < _MIN_TEXT_LEN:
        text = _fallback_bs4(html)
    if len(text) < _MIN_TEXT_LEN:
        raise JobFetchError(
            "Very little text was extracted. The site may load the job description only in the browser "
            "(JavaScript). Try pasting the description manually, or use a page that returns HTML with the "
            "posting in the initial response.",
        )
    return text[:50_000]
