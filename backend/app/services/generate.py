"""Pemanggilan Gemini LLM dan ekstraksi sitasi halaman dari chunk retrieval."""

from __future__ import annotations

import logging
import os
import re
from typing import Any

from dotenv import load_dotenv
from google import genai
from google.genai import types

logger = logging.getLogger("umb_rag.generate")

FALLBACK_MESSAGE = "Informasi tidak ditemukan di panduan."
DEFAULT_MODEL = "gemini-3.5-flash-lite"

_CITATION_PATTERN = re.compile(
    r"\((?:hal\.?|halaman)\s*([0-9,\s\-–]+)\)",
    flags=re.IGNORECASE,
)

_client: genai.Client | None = None


class GenerationError(Exception):
    """Gagal memanggil Gemini atau memproses jawaban model."""


def _resolve_model_name() -> str:
    """Ambil nama model Gemini dari env (GEMINI_MODEL atau LLM_MODEL)."""
    return (
        os.getenv("GEMINI_MODEL")
        or os.getenv("LLM_MODEL")
        or DEFAULT_MODEL
    ).strip() or DEFAULT_MODEL


def _get_client() -> genai.Client:
    """Kembalikan klien Gemini tunggal. Raise jika API key belum di-set."""
    global _client
    if _client is not None:
        return _client

    load_dotenv()
    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY belum di-set")

    _client = genai.Client(api_key=api_key)
    return _client


def _halaman_from_chunk(chunk: Any) -> int | None:
    """Ambil nomor halaman dari dict, objek, atau metadata bersarang."""
    raw: Any = None
    if isinstance(chunk, dict):
        raw = chunk.get("halaman")
        if raw is None:
            metadata = chunk.get("metadata")
            if isinstance(metadata, dict):
                raw = metadata.get("halaman")
    else:
        raw = getattr(chunk, "halaman", None)
        if raw is None:
            metadata = getattr(chunk, "metadata", None)
            if isinstance(metadata, dict):
                raw = metadata.get("halaman")
            elif metadata is not None:
                raw = getattr(metadata, "halaman", None)

    if raw is None or raw == "":
        return None
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


def extract_pages(chunks: list[Any]) -> list[int]:
    """Kumpulkan nomor halaman unik dari chunk, lalu urutkan naik."""
    pages: set[int] = set()
    for chunk in chunks:
        halaman = _halaman_from_chunk(chunk)
        if halaman is None:
            continue
        pages.add(halaman)
    return sorted(pages)


def parse_cited_pages(answer_text: str) -> list[int]:
    """Ekstrak daftar nomor halaman unik dari sitasi teks jawaban (mis. '(hal. 11, 17-18)')."""
    if not answer_text:
        return []

    pages: set[int] = set()
    for match in _CITATION_PATTERN.finditer(answer_text):
        raw_segment = match.group(1)
        for token in raw_segment.split(","):
            part = token.strip().replace("–", "-")
            if not part:
                continue
            if "-" in part:
                bounds = part.split("-", maxsplit=1)
                if len(bounds) == 2 and bounds[0].strip().isdigit() and bounds[1].strip().isdigit():
                    start = int(bounds[0].strip())
                    end = int(bounds[1].strip())
                    if 0 < start <= end and (end - start) <= 20:
                        pages.update(range(start, end + 1))
            elif part.isdigit():
                val = int(part)
                if val > 0:
                    pages.add(val)

    return sorted(pages)


def generate_answer(
    prompt: str = "",
    chunks: list[Any] | None = None,
    question: str | None = None,
    **kwargs: Any,
) -> dict[str, Any]:
    """Kirim prompt ke Gemini dan kembalikan jawaban beserta sitasi halaman."""
    if chunks is None:
        chunks = []
    effective_prompt = prompt or question or ""
    model_name = _resolve_model_name()
    client = _get_client()

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=effective_prompt,
            config=types.GenerateContentConfig(temperature=0.3),
        )
        raw_text = getattr(response, "text", None)
    except Exception as exc:
        logger.exception("Gagal memanggil Gemini (%s)", type(exc).__name__)
        raise GenerationError("Gagal menghasilkan jawaban dari layanan AI") from exc

    if raw_text is None or not str(raw_text).strip():
        logger.warning("Jawaban Gemini kosong; memakai pesan fallback")
        return {
            "answer": FALLBACK_MESSAGE,
            "pages": [],
            "is_fallback": True,
        }

    answer = str(raw_text).strip()
    is_fallback = False
    if answer == FALLBACK_MESSAGE:
        is_fallback = True
    elif answer.startswith("[NOT_FOUND]"):
        is_fallback = True
        stripped = answer.removeprefix("[NOT_FOUND]").strip()
        answer = stripped or FALLBACK_MESSAGE

    pages = [] if is_fallback else extract_pages(chunks)
    return {
        "answer": answer,
        "pages": pages,
        "is_fallback": is_fallback,
    }


def rewrite_query_with_history(
    question: str, chat_history: list[dict[str, str]]
) -> str:
    """Tulis ulang pertanyaan lanjutan memakai riwayat chat agar retrieval tetap akurat."""
    if not chat_history:
        return question

    try:
        from backend.app.services.prompt import build_rewrite_prompt

        rewrite_prompt = build_rewrite_prompt(question, chat_history)
        model_name = _resolve_model_name()
        client = _get_client()
        response = client.models.generate_content(
            model=model_name,
            contents=rewrite_prompt,
            config=types.GenerateContentConfig(temperature=0.0),
        )
        rewritten = (getattr(response, "text", None) or "").strip()
        if rewritten and len(rewritten) <= 450:
            return rewritten
    except Exception as exc:
        logger.warning("Query rewriting dilewati karena error (%s): %s", type(exc).__name__, exc)

    return question
