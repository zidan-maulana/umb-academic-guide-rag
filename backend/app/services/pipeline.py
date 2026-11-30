"""Orkestrasi pipeline RAG menghubungkan retrieval, konteks, dan pembentukan respons (docs/sdd.md)."""

import logging
import re
from typing import List, Optional

from backend.app.schemas.chat import (
    ChatFilter,
    ChatRequest,
    ChatResponse,
    CitationSource,
    ClarificationInfo,
    RetrievedChunk,
)
from backend.app.services.retrieval import retrieve_chunks

logger = logging.getLogger("umb_rag.pipeline")

_CASUAL_CHITCHAT_RE = re.compile(
    r"^\s*(?:"
    r"woi+|woy+|oy+|uy+|hey+|hei+|hai+|halo+|hallo+|hello+|hi+|p+|tes+|test+"
    r"|permisi|assalamu\s*['’]?alaikum|assalamualaikum|waalaikumsalam"
    r"|selamat\s+(?:pagi|siang|sore|malam)|pagi+|siang+|sore+|malam+"
    r"|makasih(?:\s+(?:banyak|ya|min|kak|bro|gan))?|terima\s*kasih(?:\s+banyak)?"
    r"|thanks?|thank\s*you|oke+|ok+|sip+|mantap+|siap+"
    r"|apa\s*kabar|gimana\s*kabar(?:nya)?|kabarnya\s*gimana"
    r"|kamu\s*siapa|siapa\s*(?:kamu|anda|ini)|lu\s*siapa|bisa\s*(?:bantu|ngapain)\s*apa"
    r"|(?:(?:hai|halo)\s+mibu,?\s*)?kenalan(?:\s+yuk)?"
    r"(?:[!.,?\s]*(?:kamu\s*siapa(?:\s+dan\s+bisa\s+bantu\s+apa)?))?"
    r")\s*[!?.,]*\s*$",
    flags=re.IGNORECASE,
)

_DEFAULT_CASUAL_REPLY = (
    "Halo! Ada yang bisa saya bantu seputar Panduan Akademik UMB 2025/2026? "
    "Silakan tanyakan informasi mengenai akreditasi prodi, daftar mata kuliah, "
    "aturan perkuliahan, atau syarat kelulusan."
)

_DEFAULT_NOT_FOUND_REPLY = (
    "Maaf, informasi tersebut belum tercantum di dalam Panduan Akademik UMB 2025/2026, "
    "atau berada di luar konteks panduan akademik. Silakan tanyakan topik seputar "
    "aturan perkuliahan, kurikulum, visi misi, atau akreditasi program studi."
)


def _format_filter_summary(flt: ChatFilter) -> str:
    """Susun deskripsi singkat filter yang aktif untuk pesan panduan ke pengguna."""
    parts = []
    if flt.bagian:
        parts.append(f"Bagian {flt.bagian}")
    if flt.fakultas:
        parts.append(f"Fakultas {flt.fakultas}")
    if flt.program_studi:
        parts.append(f"Program Studi {flt.program_studi}")
    if flt.jenjang:
        parts.append(f"Jenjang {flt.jenjang}")
    return ", ".join(parts) if parts else "filter aktif"


def _build_filter_mismatch_reply(
    query: str, active_mode: ChatFilter
) -> Optional[str]:
    """Cek apakah topik ditemukan di bagian/fakultas lain saat filter aktif kosong/tidak cocok."""
    try:
        unfiltered = retrieve_chunks(query=query, filters=None, top_k=5)
    except Exception as exc:
        logger.warning("Gagal mengecek retrieval tanpa filter: %s", exc)
        return None

    if not unfiltered:
        return None

    top_sim = unfiltered[0].similarity
    min_relevant_sim = top_sim - 0.08
    seen_targets: set[tuple[str, Optional[str], Optional[str]]] = set()
    target_lines: List[str] = []

    for chunk in unfiltered:
        if chunk.similarity < min_relevant_sim:
            continue
        differs_bagian = bool(active_mode.bagian and chunk.bagian != active_mode.bagian)
        differs_fakultas = bool(
            active_mode.fakultas and chunk.fakultas != active_mode.fakultas
        )
        differs_prodi = bool(
            active_mode.program_studi and chunk.program_studi != active_mode.program_studi
        )
        if not (differs_bagian or differs_fakultas or differs_prodi):
            continue

        key = (chunk.bagian, chunk.fakultas, chunk.program_studi)
        if key in seen_targets:
            continue
        seen_targets.add(key)

        parts = [f"Bagian **{chunk.bagian}**"]
        if chunk.fakultas:
            parts.append(f"Fakultas **{chunk.fakultas}**")
        if chunk.program_studi:
            parts.append(f"Program Studi **{chunk.program_studi}**")
        target_lines.append(" · ".join(parts))

        if len(target_lines) >= 3:
            break

    if not target_lines:
        return None

    active_desc = _format_filter_summary(active_mode)
    if len(target_lines) == 1:
        location_text = f"Topik terkait justru ditemukan pada {target_lines[0]}."
    else:
        bullet_list = "\n".join(f"- {loc}" for loc in target_lines)
        location_text = f"Topik terkait justru ditemukan pada:\n{bullet_list}"

    return (
        f"Maaf, informasi yang Anda tanyakan tidak ditemukan pada filter **{active_desc}** "
        f"yang sedang aktif. {location_text}\n\n"
        "Silakan sesuaikan filter bagian/fakultas tersebut atau klik **Reset filter**, "
        "lalu kirim ulang pertanyaan Anda ya!"
    )


_FOLLOWUP_REFERENCE_RE = re.compile(
    r"(?:\b(?:kalau|kalo|trus|terus|lalu|nah|itu|tersebut|tadi|sebelumnya|berikutnya|selanjutnya|selain\s+itu|sama\s+kayak)\b"
    r"|[a-z]+nya\b)",
    flags=re.IGNORECASE,
)


def _needs_history_rewrite(question: str) -> bool:
    """Deteksi apakah pertanyaan bergantung pada konteks obrolan sebelumnya (anaphora/follow-up)."""
    words = question.strip().split()
    if len(words) <= 3:
        return True
    return bool(_FOLLOWUP_REFERENCE_RE.search(question))


def _build_friendly_not_found_reply(question: str) -> str:
    """Hasilkan respons penolakan ramah untuk pertanyaan tanpa hasil di panduan."""
    try:
        from backend.app.services.prompt import build_not_found_prompt
        from backend.app.services.generate import generate_answer

        nf_prompt = build_not_found_prompt(question)
        gen_result = generate_answer(prompt=nf_prompt, chunks=[])
        reply = (gen_result.get("answer") or "").strip()
        if reply and reply != "Informasi tidak ditemukan di panduan.":
            return reply
    except Exception as exc:
        logger.warning("Fallback penolakan statis karena gagal memanggil LLM: %s", exc)
    return _DEFAULT_NOT_FOUND_REPLY


def _is_casual_chitchat(question: str) -> bool:
    """Deteksi sapaan, terima kasih, atau basa-basi singkat di luar kueri fakta."""
    return bool(_CASUAL_CHITCHAT_RE.match(question))


_PRODI_ALIAS_KEYWORDS = (
    "informatika",
    "sistem informasi",
    "dkv",
    "ilkom",
    "komunikasi",
    "manajemen",
    "akuntansi",
    "psikologi",
    "sipil",
    "arsitektur",
    "mesin",
    "elektro",
    "industri",
    "desain produk",
    "desain interior",
    "fasilkom",
    "fdsk",
    "feb",
    "fikom",
    "fpsi",
)


def _detect_ambiguous_prodi(
    query: str,
    chunks: List[RetrievedChunk],
    filters: Optional[ChatFilter],
) -> Optional[ClarificationInfo]:
    """Deteksi pertanyaan daftar mata kuliah semester yang ambigu lintas >= 3 prodi tanpa menyebut prodi."""
    if filters and (filters.program_studi or filters.fakultas):
        return None
    if re.search(r"\b[A-Z]\d{6,}\b", query, flags=re.IGNORECASE):
        return None

    q_lower = query.lower()
    if any(alias in q_lower for alias in _PRODI_ALIAS_KEYWORDS):
        return None

    top_chunks = chunks[:5]
    semester_chunks = [
        c for c in top_chunks if c.jenis_konten == "ringkasan_semester"
    ]
    if len(semester_chunks) < 3:
        return None

    distinct_prodis: List[str] = []
    for c in semester_chunks:
        if c.program_studi and c.program_studi not in distinct_prodis:
            distinct_prodis.append(c.program_studi)

    if len(distinct_prodis) < 3:
        return None

    if any(p.lower() in q_lower for p in distinct_prodis):
        return None

    return ClarificationInfo(
        message="Informasi kurikulum tersebut tersedia di beberapa program studi. Pilih program studi yang Anda maksud:",
        field="program_studi",
        options=distinct_prodis[:6],
    )


def format_citations(chunks: List[RetrievedChunk]) -> List[CitationSource]:
    """Ubah chunk yang relevan menjadi daftar sitasi sumber resmi untuk antarmuka pengguna."""
    citations: List[CitationSource] = []
    for c in chunks:
        quote = c.konten if len(c.konten) <= 200 else c.konten[:197] + "..."
        citations.append(
            CitationSource(
                id=c.id,
                halaman=c.halaman,
                bagian=c.bagian,
                kutipan=quote,
                jenis_konten=c.jenis_konten,
                topik=c.topik,
                fakultas=c.fakultas,
                program_studi=c.program_studi,
                similarity=c.similarity,
            )
        )
    return citations


def run_rag_pipeline(request: ChatRequest) -> ChatResponse:
    """Jalankan alur temu balik informasi (retrieval) dan susun respons akhir."""
    active_mode = request.filters or ChatFilter()
    has_active_filters = any(active_mode.model_dump().values())
    history_dicts = (
        [{"role": m.role, "content": m.content} for m in request.history]
        if request.history
        else []
    )

    if not has_active_filters and _is_casual_chitchat(request.question):
        try:
            from backend.app.services.prompt import build_casual_prompt
            from backend.app.services.generate import generate_answer

            casual_prompt = build_casual_prompt(
                request.question, chat_history=history_dicts
            )
            gen_result = generate_answer(prompt=casual_prompt, chunks=[])
            casual_answer = (gen_result.get("answer") or "").strip()
            if casual_answer and casual_answer != "Informasi tidak ditemukan di panduan.":
                return ChatResponse(
                    status="answered",
                    answer=casual_answer,
                    sources=[],
                    mode=active_mode,
                )
        except Exception as exc:
            logger.warning("Fallback sapaan statis karena gagal memanggil LLM: %s", exc)

        return ChatResponse(
            status="answered",
            answer=_DEFAULT_CASUAL_REPLY,
            sources=[],
            mode=active_mode,
        )

    effective_query = request.question
    use_history_context = bool(history_dicts) and _needs_history_rewrite(request.question)
    if use_history_context:
        try:
            from backend.app.services.generate import rewrite_query_with_history

            effective_query = rewrite_query_with_history(
                request.question, history_dicts
            )
            if effective_query != request.question:
                logger.info(
                    "Query rewritten: '%s' -> '%s'",
                    request.question[:60],
                    effective_query[:80],
                )
        except Exception as exc:
            logger.warning("Gagal menulis ulang kueri: %s", exc)

    chunks = retrieve_chunks(
        query=effective_query,
        filters=request.filters,
    )

    logger.info(
        "Retrieval selesai: pertanyaan='%s', chunks=%d, skor=%s",
        effective_query[:80],
        len(chunks),
        [f"{c.id}:{c.similarity}" for c in chunks],
    )

    if not chunks:
        if has_active_filters:
            mismatch_msg = _build_filter_mismatch_reply(effective_query, active_mode)
            if mismatch_msg:
                return ChatResponse(
                    status="not_found",
                    answer=mismatch_msg,
                    sources=[],
                    mode=active_mode,
                )
        return ChatResponse(
            status="not_found",
            answer=_build_friendly_not_found_reply(request.question),
            sources=[],
            mode=active_mode,
        )

    clarification = _detect_ambiguous_prodi(effective_query, chunks, request.filters)
    if clarification is not None:
        return ChatResponse(
            status="needs_clarification",
            answer=clarification.message,
            sources=[],
            mode=active_mode,
            clarification=clarification,
        )

    sources = format_citations(chunks)

    try:
        from backend.app.services.prompt import (
            ChunkData,
            RAGPromptInput,
            build_rag_prompt,
        )
        from backend.app.services.generate import generate_answer, parse_cited_pages

        prompt_chunks = [
            ChunkData(
                id=c.id,
                konten=c.konten,
                halaman=c.halaman,
                bagian=c.bagian,
                jenis_konten=c.jenis_konten,
                fakultas=c.fakultas,
                program_studi=c.program_studi,
            )
            for c in chunks
        ]
        prompt = build_rag_prompt(
            RAGPromptInput(
                context_chunks=prompt_chunks,
                user_query=request.question,
                chat_history=history_dicts if use_history_context else [],
            )
        )
        gen_result = generate_answer(prompt=prompt, chunks=chunks)

        if (
            gen_result.get("is_fallback")
            or gen_result.get("answer") == "Informasi tidak ditemukan di panduan."
        ):
            if has_active_filters:
                mismatch_msg = _build_filter_mismatch_reply(effective_query, active_mode)
                if mismatch_msg:
                    return ChatResponse(
                        status="not_found",
                        answer=mismatch_msg,
                        sources=[],
                        mode=active_mode,
                    )
            llm_answer = (gen_result.get("answer") or "").strip()
            friendly_answer = (
                llm_answer
                if llm_answer and llm_answer != "Informasi tidak ditemukan di panduan."
                else _DEFAULT_NOT_FOUND_REPLY
            )
            return ChatResponse(
                status="not_found",
                answer=friendly_answer,
                sources=[],
                mode=active_mode,
            )

        answer = gen_result.get("answer") or ""
        cited_pages = parse_cited_pages(answer)
        if cited_pages:
            filtered_sources = [s for s in sources if s.halaman in cited_pages]
            if filtered_sources:
                sources = filtered_sources
    except Exception as exc:
        logger.warning("Gagal memanggil generate_answer, fallback ke top chunk: %s", exc)
        top_chunk = chunks[0]
        answer = (
            f"Berdasarkan Panduan Akademik UMB (Halaman {top_chunk.halaman}):\n"
            f"{top_chunk.konten}"
        )

    return ChatResponse(
        status="answered",
        answer=answer,
        sources=sources,
        mode=active_mode,
    )
