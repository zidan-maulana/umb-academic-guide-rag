"""Pengujian unit untuk orkestrasi pipeline (filter sitasi, chitchat) dan health check API."""

from contextlib import contextmanager
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.schemas.chat import ChatFilter, ChatMessage, ChatRequest, RetrievedChunk
from backend.app.services import pipeline as pipeline_mod


def test_pipeline_filters_sources_by_cited_pages() -> None:
    """Pastikan sources hanya menyimpan halaman yang benar-benar dikutip jawaban LLM."""
    mock_chunks = [
        RetrievedChunk(
            id="mk-67",
            konten="Capstone Project, kode W152500037, 5 SKS, Semester 7, Teknik Informatika.",
            halaman=67,
            bagian="Kurikulum",
            jenis_konten="mata_kuliah",
            fakultas="Fasilkom",
            program_studi="Teknik Informatika",
            similarity=0.82,
        ),
        RetrievedChunk(
            id="mk-70",
            konten="Capstone Project, kode W182500037, 5 SKS, Semester 7, Sistem Informasi.",
            halaman=70,
            bagian="Kurikulum",
            jenis_konten="mata_kuliah",
            fakultas="Fasilkom",
            program_studi="Sistem Informasi",
            similarity=0.80,
        ),
        RetrievedChunk(
            id="mk-40",
            konten="Final Project DKV.",
            halaman=40,
            bagian="Kurikulum",
            jenis_konten="mata_kuliah",
            fakultas="FDSK",
            program_studi="Desain Komunikasi Visual",
            similarity=0.61,
        ),
    ]

    mock_gen = {
        "answer": "Capstone Project ada di Teknik Informatika (hal. 67) dan Sistem Informasi (hal. 70).",
        "pages": [40, 67, 70],
        "is_fallback": False,
    }

    with (
        patch.object(pipeline_mod, "retrieve_chunks", return_value=mock_chunks),
        patch("backend.app.services.generate.generate_answer", return_value=mock_gen),
    ):
        resp = pipeline_mod.run_rag_pipeline(ChatRequest(question="syarat buat capstone project apaan?"))

    assert resp.status == "answered"
    assert [s.halaman for s in resp.sources] == [67, 70]
    assert 40 not in [s.halaman for s in resp.sources]


def test_pipeline_casual_chitchat_skips_retrieval() -> None:
    """Sapaan santai tidak menjalankan vector search dan mengembalikan sources kosong."""
    with (
        patch.object(pipeline_mod, "retrieve_chunks") as mock_ret,
        patch(
            "backend.app.services.generate.generate_answer",
            return_value={"answer": "Halo! Ada yang bisa saya bantu?", "pages": [], "is_fallback": False},
        ),
    ):
        resp = pipeline_mod.run_rag_pipeline(ChatRequest(question="woi"))

    mock_ret.assert_not_called()
    assert resp.status == "answered"
    assert resp.sources == []
    assert "Halo" in resp.answer


def test_health_endpoint_checks_database() -> None:
    """Endpoint /api/v1/health mengembalikan 200 saat DB terhubung dan 503 saat DB gagal."""
    mock_cur = MagicMock()
    mock_cur.fetchone.return_value = (1,)
    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cur

    @contextmanager
    def _ok_conn():
        yield mock_conn

    @contextmanager
    def _fail_conn():
        raise RuntimeError("DB down")
        yield  # pragma: no cover

    with (
        patch("backend.app.main.init_db_pool"),
        patch("backend.app.main.close_db_pool"),
        patch("backend.app.api.router.get_db_connection", _ok_conn),
    ):
        with TestClient(app) as client:
            r_ok = client.get("/api/v1/health")
            assert r_ok.status_code == 200
            assert r_ok.json() == {"status": "healthy", "database": "connected"}

    with (
        patch("backend.app.main.init_db_pool"),
        patch("backend.app.main.close_db_pool"),
        patch("backend.app.api.router.get_db_connection", _fail_conn),
    ):
        with TestClient(app) as client:
            r_fail = client.get("/api/v1/health")
            assert r_fail.status_code == 503
            assert r_fail.json() == {"status": "unhealthy", "database": "disconnected"}


def test_pipeline_triggers_clarification_for_ambiguous_curriculum() -> None:
    """Pertanyaan kurikulum umum lintas >= 3 prodi tanpa menyebut prodi memicu needs_clarification."""
    ambiguous_chunks = [
        RetrievedChunk(
            id="rs-1",
            konten="Daftar MK Semester 3 Teknik Informatika",
            halaman=67,
            bagian="Kurikulum",
            jenis_konten="ringkasan_semester",
            program_studi="Teknik Informatika",
            similarity=0.75,
        ),
        RetrievedChunk(
            id="rs-2",
            konten="Daftar MK Semester 3 Sistem Informasi",
            halaman=70,
            bagian="Kurikulum",
            jenis_konten="ringkasan_semester",
            program_studi="Sistem Informasi",
            similarity=0.74,
        ),
        RetrievedChunk(
            id="rs-3",
            konten="Daftar MK Semester 3 Manajemen",
            halaman=75,
            bagian="Kurikulum",
            jenis_konten="ringkasan_semester",
            program_studi="Manajemen",
            similarity=0.73,
        ),
    ]

    with patch.object(pipeline_mod, "retrieve_chunks", return_value=ambiguous_chunks):
        resp = pipeline_mod.run_rag_pipeline(
            ChatRequest(question="Apa saja mata kuliah semester 3?")
        )

    assert resp.status == "needs_clarification"
    assert resp.sources == []
    assert resp.clarification is not None
    assert resp.clarification.field == "program_studi"
    assert resp.clarification.options == ["Teknik Informatika", "Sistem Informasi", "Manajemen"]


def test_pipeline_rewrites_query_with_history() -> None:
    """Pertanyaan lanjutan dengan history memanggil query rewriting sebelum retrieval."""
    mock_chunk = RetrievedChunk(
        id="rs-ti-5",
        konten="Daftar MK Semester 5 Teknik Informatika",
        halaman=67,
        bagian="Kurikulum",
        jenis_konten="ringkasan_semester",
        program_studi="Teknik Informatika",
        similarity=0.82,
    )
    history = [
        ChatMessage(role="user", content="Apa mata kuliah semester 4 Teknik Informatika?"),
        ChatMessage(role="assistant", content="Daftar MK semester 4 Teknik Informatika (hal. 67)."),
    ]

    with (
        patch(
            "backend.app.services.generate.rewrite_query_with_history",
            return_value="Apa mata kuliah semester 5 Teknik Informatika?",
        ) as mock_rw,
        patch.object(pipeline_mod, "retrieve_chunks", return_value=[mock_chunk]) as mock_ret,
        patch(
            "backend.app.services.generate.generate_answer",
            return_value={
                "answer": "Semester 5 Teknik Informatika memuat Deep Learning (hal. 67).",
                "pages": [67],
                "is_fallback": False,
            },
        ),
    ):
        resp = pipeline_mod.run_rag_pipeline(
            ChatRequest(
                question="Kalau semester 5-nya?",
                filters=ChatFilter(program_studi="Teknik Informatika"),
                history=history,
            )
        )

    mock_rw.assert_called_once()
    mock_ret.assert_called_once_with(
        query="Apa mata kuliah semester 5 Teknik Informatika?",
        filters=ChatFilter(program_studi="Teknik Informatika"),
    )
    assert resp.status == "answered"
    assert [s.halaman for s in resp.sources] == [67]


def test_pipeline_warns_user_on_filter_mismatch() -> None:
    """Ketika filter Fasilkom aktif tapi topik ditemukan di FT, bot memberi tahu filter yang benar."""
    ft_chunk = RetrievedChunk(
        id="mk-56",
        konten="Rangkaian Listrik 1, kode W142500002, 3 SKS, Semester 1, Program Studi Teknik Elektro.",
        halaman=56,
        bagian="Kurikulum",
        jenis_konten="mata_kuliah",
        fakultas="FT",
        program_studi="Teknik Elektro",
        similarity=0.78,
    )

    with patch.object(pipeline_mod, "retrieve_chunks", side_effect=[[], [ft_chunk]]):
        resp = pipeline_mod.run_rag_pipeline(
            ChatRequest(
                question="matakuliah teknik elektro apa aja?",
                filters=ChatFilter(fakultas="Fasilkom"),
            )
        )

    assert resp.status == "not_found"
    assert resp.sources == []
    assert "Fasilkom" in resp.answer
    assert "FT" in resp.answer
    assert "Teknik Elektro" in resp.answer


def test_pipeline_does_not_contaminate_standalone_topic_with_history() -> None:
    """Pertanyaan baru yang berdiri sendiri tidak boleh dicangkokkan prodi dari riwayat."""
    ti_chunk = RetrievedChunk(
        id="mata_kuliah-67-05",
        konten="Machine Learning, kode W152500023, 3 SKS, Semester 4, Program Studi Teknik Informatika.",
        halaman=67,
        bagian="Kurikulum",
        jenis_konten="mata_kuliah",
        fakultas="Fasilkom",
        program_studi="Teknik Informatika",
        similarity=0.82,
    )
    old_history = [
        ChatMessage(role="user", content="matakuliah teknik elektro apa aja?"),
        ChatMessage(role="assistant", content="Daftar MK Teknik Elektro..."),
    ]

    with (
        patch("backend.app.services.generate.rewrite_query_with_history") as mock_rw,
        patch.object(pipeline_mod, "retrieve_chunks", return_value=[ti_chunk]) as mock_ret,
        patch(
            "backend.app.services.generate.generate_answer",
            return_value={
                "answer": "Machine Learning berbobot 3 SKS di Teknik Informatika (hal. 67).",
                "pages": [67],
                "is_fallback": False,
            },
        ),
    ):
        resp = pipeline_mod.run_rag_pipeline(
            ChatRequest(
                question="matkul machine learning berapa sks?",
                history=old_history,
            )
        )

    mock_rw.assert_not_called()
    mock_ret.assert_called_once_with(query="matkul machine learning berapa sks?", filters=None)
    assert resp.status == "answered"
    assert "Teknik Informatika" in resp.answer
