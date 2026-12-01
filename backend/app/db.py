"""Modul koneksi dan pooling database PostgreSQL + pgvector (docs/sdd.md)."""

from contextlib import contextmanager
import os
from typing import Generator, Optional

from pgvector.psycopg import register_vector
import psycopg
from psycopg_pool import ConnectionPool

from backend.app.config import settings

_pool: Optional[ConnectionPool] = None


def _use_direct_connection() -> bool:
    """Gunakan koneksi per-request tanpa pool lokal pada Vercel serverless atau external pooler."""
    url = (settings.database_url or "").lower()
    return bool(os.getenv("VERCEL")) or "-pooler" in url or "pooler." in url or ":6543" in url


def init_db_pool() -> Optional[ConnectionPool]:
    """Inisialisasi pool koneksi lokal, atau lewati saat memakai pooler eksternal."""
    global _pool
    if _use_direct_connection():
        return None
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=settings.database_url,
            min_size=1,
            max_size=10,
            open=True,
            configure=lambda conn: register_vector(conn),
        )
    return _pool


def close_db_pool() -> None:
    """Tutup seluruh koneksi di dalam pool saat aplikasi berhenti."""
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_db_connection() -> Generator[psycopg.Connection, None, None]:
    """Sediakan koneksi database yang kompatibel dengan Docker lokal maupun Neon pooler."""
    if _use_direct_connection():
        # prepare_threshold=None wajib untuk PgBouncer transaction-mode pooler (Neon).
        with psycopg.connect(settings.database_url, prepare_threshold=None) as conn:
            register_vector(conn)
            yield conn
        return

    pool = init_db_pool()
    if pool is None:
        raise RuntimeError("Pool database gagal diinisialisasi")
    with pool.connection() as conn:
        yield conn
