"""Layanan temu balik dokumen (retrieval) berbasis pgvector dan filter metadata (docs/sdd.md)."""

import logging
import time
from typing import List, Optional

import psycopg

logger = logging.getLogger("umb_rag.retrieval")

from backend.app.config import settings
from backend.app.db import get_db_connection
from backend.app.schemas.chat import ChatFilter, RetrievedChunk
from backend.app.services.embedding import embed_query


RETRIEVAL_QUERY_SQL = """
WITH candidates AS (
    SELECT
        id, konten, halaman, bagian, jenis_konten, topik,
        fakultas, program_studi, jenjang, kode_mk,
        1 - (embedding <=> %(vector)s::vector) AS similarity,
        (
            ts_rank_cd(
                to_tsvector(
                    'simple',
                    COALESCE(kode_mk, '') || ' ' ||
                    COALESCE(mata_kuliah, '') || ' ' ||
                    COALESCE(topik, '') || ' ' ||
                    konten
                ),
                plainto_tsquery('simple', %(query_text)s)
            )
            + CASE
                WHEN kode_mk IS NOT NULL AND POSITION(UPPER(kode_mk) IN UPPER(%(query_text)s)) > 0
                THEN 2.0
                ELSE 0.0
              END
        ) AS kw_score
    FROM chunks
    WHERE (%(bagian)s::text IS NULL OR bagian = %(bagian)s)
      AND (%(fakultas)s::text IS NULL OR fakultas = %(fakultas)s)
      AND (%(program_studi)s::text IS NULL OR program_studi = %(program_studi)s)
      AND (%(jenjang)s::text IS NULL OR jenjang = %(jenjang)s)
      AND (
          1 - (embedding <=> %(vector)s::vector) >= %(min_score)s
          OR (kode_mk IS NOT NULL AND POSITION(UPPER(kode_mk) IN UPPER(%(query_text)s)) > 0)
      )
),
ranked AS (
    SELECT
        *,
        ROW_NUMBER() OVER (ORDER BY similarity DESC) AS vec_rank,
        ROW_NUMBER() OVER (ORDER BY kw_score DESC, similarity DESC) AS kw_rank
    FROM candidates
)
SELECT
    id, konten, halaman, bagian, jenis_konten, topik,
    fakultas, program_studi, jenjang, similarity,
    (
        1.0 / (60.0 + vec_rank)
        + CASE WHEN kw_score > 0 THEN 1.0 / (60.0 + kw_rank) ELSE 0.0 END
    ) AS rrf_score
FROM ranked
ORDER BY rrf_score DESC, similarity DESC
LIMIT %(limit)s;
"""


def retrieve_chunks(
    query: str,
    filters: Optional[ChatFilter] = None,
    top_k: Optional[int] = None,
    threshold: Optional[float] = None,
) -> List[RetrievedChunk]:
    """Cari potongan dokumen paling relevan menggunakan Hybrid Search (pgvector + FTS RRF) dan filter metadata."""
    query_vector = embed_query(query)

    limit = top_k if top_k is not None else settings.top_k
    min_score = threshold if threshold is not None else settings.similarity_threshold

    filter_dict = filters.model_dump() if filters else {}
    params = {
        "vector": query_vector,
        "query_text": query.strip(),
        "bagian": filter_dict.get("bagian"),
        "fakultas": filter_dict.get("fakultas"),
        "program_studi": filter_dict.get("program_studi"),
        "jenjang": filter_dict.get("jenjang"),
        "min_score": min_score,
        "limit": limit,
    }

    results: List[RetrievedChunk] = []

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            t0 = time.perf_counter()
            cur.execute(RETRIEVAL_QUERY_SQL, params)
            rows = cur.fetchall()
            elapsed_ms = (time.perf_counter() - t0) * 1000
            logger.info("Hybrid SQL: %d baris dalam %.1f ms", len(rows), elapsed_ms)

            for row in rows:
                score = float(row[9])
                results.append(
                    RetrievedChunk(
                        id=row[0],
                        konten=row[1],
                        halaman=row[2],
                        bagian=row[3],
                        jenis_konten=row[4],
                        topik=row[5],
                        fakultas=row[6],
                        program_studi=row[7],
                        jenjang=row[8],
                        similarity=round(score, 4),
                    )
                )

    return results
