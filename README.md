# UMB Academic Guide RAG

Chatbot tanya jawab **Panduan Akademik Universitas Mercu Buana (UMB) Tahun Akademik 2025/2026** berbasis **Retrieval-Augmented Generation (RAG)**. Sistem ini menjawab pertanyaan mahasiswa seputar regulasi akademik, kurikulum, profil fakultas, dan akreditasi program studi dengan rujukan langsung ke isi buku panduan beserta sitasi nomor halaman PDF resmi.

Proyek Kelompok Mata Kuliah **Natural Language Processing** — Program Studi S1 Teknik Informatika, Universitas Mercu Buana.

---

## Fitur Utama

- **Hybrid Search (`pgvector` + Full-Text Search)**: Menggabungkan pencarian semantik *dense embedding* (`gemini-embedding-2`, 768 dimensi) dengan pencocokan kata kunci PostgreSQL (`ts_rank_cd`) dan pencocokan kode mata kuliah eksak menggunakan *Reciprocal Rank Fusion* (RRF).
- **Sitasi Halaman Presisi**: Setiap jawaban faktual dilengkapi sitasi halaman `(hal. XX)` serta badge sumber interaktif di UI yang hanya menampilkan halaman yang benar-benar dirujuk oleh jawaban model.
- **Percakapan Natural & *Multi-Turn Memory***: Mendukung pertanyaan lanjutan (*follow-up*) melalui *query rewriting* yang dilengkapi *anaphora gate* agar topik baru tidak terkontaminasi oleh riwayat obrolan sebelumnya.
- **Klarifikasi Prodi Otomatis (`needs_clarification`)**: Mendeteksi pertanyaan daftar mata kuliah semester yang masih ambigu lintas program studi dan menampilkan tombol pilihan prodi di antarmuka chat.
- **Deteksi Salah Filter & Penolakan Ramah**: Mengingatkan pengguna ketika topik yang dicari berada di bagian atau fakultas lain di luar filter yang sedang aktif, serta menolak pertanyaan di luar cakupan panduan secara sopan tanpa mengarang fakta.
- **Antarmuka Web Modern**: Web app SPA berbasis HTML5, CSS3, dan ES6 Modules dengan *landing page*, *dark/light mode*, filter Bagian & Fakultas, animasi pengetikan, dan modal kutipan sumber.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Offline["1. Persiapan Data (Offline)"]
        PDF["PDF Panduan (Hal. 11, 14-98)"] --> Ext["extract.py & clean.py"]
        Ext --> Chk["chunk.py (1.315 chunks)"]
        Chk --> Ing["ingest.py + gemini-embedding-2"]
        Ing --> DB[("PostgreSQL 16 + pgvector")]
    end

    subgraph Online["2. Alur Tanya Jawab (Real-time)"]
        UI["Frontend Web (:5500)"] -->|"POST /api/v1/chat"| API["FastAPI Backend (:8000)"]
        API --> Route{"Chitchat?"}
        Route -->|"Ya"| Casual["Gemini Casual Prompt"]
        Route -->|"Tidak"| Rewrite["Anaphora Gate + Query Rewrite"]
        Rewrite --> Search["Hybrid Search (Vector + FTS RRF)"]
        DB <--> Search
        Search --> Ambig{"Ambigu >= 3 Prodi?"}
        Ambig -->|"Ya"| Clarify["needs_clarification + Opsi Prodi"]
        Ambig -->|"Tidak"| Gen["Gemini 3.5 Flash Lite + Guardrails"]
        Gen --> FilterCite["Filter Sitasi (parse_cited_pages)"]
        FilterCite --> UI
        Casual --> UI
        Clarify --> UI
    end
```

---

## Teknologi yang Digunakan

| Komponen | Teknologi |
|---|---|
| **Backend & API** | Python 3.13, FastAPI, Uvicorn, Pydantic v2 |
| **Database Vektor** | PostgreSQL 16 + `pgvector`, `psycopg` v3 & `psycopg_pool` |
| **Embedding & LLM** | Google Gemini API (`gemini-embedding-2` 768d & `gemini-3.5-flash-lite`) via `google-genai` |
| **Frontend Web** | Vanilla HTML5, CSS3 (Design Tokens), JavaScript ES6 Modules |
| **Infrastruktur & Uji** | Docker Compose, `pytest`, `httpx` (`TestClient`) |

---

## Korpus Data & Hasil Evaluasi

### Ringkasan Korpus
Dokumen sumber (`3_-Buku-Panduan-Program-Sarjana-Reguler-1-Ganjil-2025-2026.pdf`, tidak disertakan di repositori) diproses dengan cakupan halaman **14–98** dan tabel akreditasi **halaman 11** menjadi **1.315 chunk** tervalidasi pada `data/chunks/academic_guide_chunks.jsonl`:

- `mata_kuliah`: 1.109 chunk
- `ringkasan_semester`: 142 chunk
- `akreditasi`: 31 chunk
- `aturan`: 27 chunk
- `visi_misi`: 6 chunk

### Hasil Evaluasi Kuantitatif
Pengujian pipeline dijalankan menggunakan `scripts/evaluate.py` terhadap **85 pertanyaan uji** terverifikasi PDF (`data/eval/test_qa.jsonl`: 70 pertanyaan dalam cakupan dan 15 pertanyaan di luar cakupan), dengan hasil tersimpan di [`data/eval/evaluation_report.md`](data/eval/evaluation_report.md):

| Metrik | Skor | Keterangan |
|---|---:|---|
| **Retrieval Hit Rate** | **100.0%** | Halaman kunci ditemukan pada kandidat *Top-K* |
| **Answer Found Rate** | **100.0%** | Seluruh pertanyaan dalam cakupan terjawab (0% *false rejection*) |
| **Citation Accuracy** | **95.71%** | Sitasi halaman keluaran model sesuai halaman kunci |
| **Correct Rejection Rate** | **80.0%** | Penolakan pertanyaan di luar cakupan panduan |
| **Rata-rata Latensi** | **1.924 dtk** | Waktu respons rata-rata *end-to-end* |

---

## Struktur Repositori

```text
umb-academic-guide-rag/
├── backend/
│   ├── app/
│   │   ├── api/router.py          # Endpoint HTTP (/api/v1/chat, /api/v1/health)
│   │   ├── schemas/chat.py        # Skema Pydantic request/response & filter
│   │   ├── services/
│   │   │   ├── embedding.py       # Layanan Gemini Embedding & batch retry
│   │   │   ├── retrieval.py       # Hybrid Search (pgvector + PostgreSQL FTS RRF)
│   │   │   ├── prompt.py          # System prompt anti-halusinasi & rewriting
│   │   │   ├── generate.py        # Integrasi Gemini LLM & parser sitasi
│   │   │   └── pipeline.py        # Orkestrasi pipeline RAG end-to-end
│   │   ├── config.py              # Konfigurasi terpusat berbasis .env
│   │   ├── db.py                  # Connection pool PostgreSQL + pgvector
│   │   ├── main.py                # Entrypoint FastAPI & konfigurasi CORS
│   │   └── schema.sql             # Skema DDL tabel chunks & indeks metadata
│   ├── tests/                     # Unit & integration tests (test_api, test_generate, test_pipeline)
│   └── requirements.txt           # Daftar dependensi Python backend
├── frontend/
│   ├── assets/icons/              # Ikon SVG sprite
│   ├── css/                       # Stylesheet modular (base, components, layout, pages)
│   ├── js/                        # Modul ES6 (components, core, pages, services, state, utils)
│   └── index.html                 # Halaman utama aplikasi web chat
├── data/
│   ├── raw/                       # PDF sumber & teks mentah (diabaikan oleh Git)
│   ├── clean/                     # Teks bersih hasil normalisasi per halaman
│   ├── chunks/                    # Korpus JSON Lines siap ingest (1.315 chunk)
│   └── eval/                      # Dataset uji 85 soal & laporan evaluasi Markdown
├── scripts/
│   ├── extract.py                 # Ekstraksi teks PDF per halaman
│   ├── clean.py                   # Pembersihan header/footer tanpa merusak istilah resmi
│   ├── chunk.py                   # Segmentasi logis & pelabelan metadata + validasi
│   ├── ingest.py                  # Batch embedding & upsert ke pgvector dengan auto-resume
│   └── evaluate.py                # Skrip benchmark kuantitatif pipeline RAG
├── docs/                          # PRD, SDD, API contract, data spec, evaluation plan
├── docker-compose.yml             # Container PostgreSQL 16 + pgvector
└── .env.example                   # Template variabel lingkungan
```

---

## Cara Menjalankan Proyek

### Prasyarat
- Python 3.11+
- Docker Desktop (untuk PostgreSQL + `pgvector` lokal) atau instance PostgreSQL/Supabase dengan ekstensi `vector`
- API Key Google Gemini ([Google AI Studio](https://aistudio.google.com/))

### 1. Clone Repositori & Setup Environment Python
```bash
git clone https://github.com/zidan-maulana/umb-academic-guide-rag.git
cd umb-academic-guide-rag

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r backend/requirements.txt
```

### 2. Konfigurasi Variabel Lingkungan (`.env`)
Salin `.env.example` menjadi `.env`, lalu isi kredensial Anda (**jangan pernah meng-commit `.env`**):

| Variabel | Default / Contoh | Keterangan |
|---|---|---|
| `GEMINI_API_KEY` | *(wajib diisi)* | API Key Google Gemini |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model LLM Gemini untuk penyusunan jawaban |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/umb_academic_rag` | String koneksi PostgreSQL |
| `EMBEDDING_MODEL` | `gemini-embedding-2` | Model embedding vektor |
| `EMBEDDING_DIM` | `768` | Dimensi vektor (harus sama dengan `schema.sql`) |
| `TOP_K` | `7` | Jumlah chunk teratas yang diambil per kueri |
| `SIMILARITY_THRESHOLD` | `0.55` | Ambang kemiripan kosinus minimum |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Daftar origin CORS yang diizinkan |

### 3. Jalankan Database & Ingest Korpus
```bash
# 1. Jalankan PostgreSQL 16 + pgvector
docker compose up -d

# 2. Inisialisasi skema tabel (Windows PowerShell)
Get-Content backend/app/schema.sql | docker exec -i umb_academic_rag_db psql -U postgres -d umb_academic_rag
# (Linux/macOS: docker exec -i umb_academic_rag_db psql -U postgres -d umb_academic_rag < backend/app/schema.sql)

# 3. Ingest 1.315 chunk (mendukung batching & auto-resume)
python -m scripts.ingest --file data/chunks/academic_guide_chunks.jsonl
```

### 4. Jalankan Aplikasi (Backend & Frontend)
Buka dua terminal terpisah:

- **Terminal 1 — Backend API (`:8000`)**:
  ```bash
  uvicorn backend.app.main:app --reload --port 8000
  ```
  Swagger UI dapat diakses di `http://localhost:8000/docs`.

- **Terminal 2 — Frontend Web (`:5500`)**:
  ```bash
  cd frontend
  python -m http.server 5500
  ```
  Buka **`http://localhost:5500`** di browser Anda.

---

## Pengujian & Evaluasi

```bash
# Jalankan seluruh automated test (membutuhkan database aktif untuk test_api.py)
python -m pytest backend/tests/ -v

# Jalankan evaluasi kuantitatif live (dengan jeda rate-limit 1.5 detik)
python scripts/evaluate.py --delay 1.5

# Jalankan evaluasi simulasi offline (tanpa koneksi database/API)
python scripts/evaluate.py --mock
```

---

## Ringkasan API

| Metode | Endpoint | Deskripsi |
|---|---|---|
| `POST` | `/api/v1/chat` | Mengirim pertanyaan, filter metadata opsional, dan riwayat percakapan; mengembalikan `status`, `answer`, `sources`, `mode`, dan `clarification`. |
| `GET` | `/api/v1/health` | Memeriksa kesehatan layanan dan konektivitas aktual ke PostgreSQL (`SELECT 1`). |
| `GET` | `/` | Informasi status dasar layanan API. |

Rincian skema JSON dan kode error tersedia di [Kontrak API](docs/api-contract.md).

---

## Tim Pengembang

| Anggota | Peran | Fokus & Cakupan Kerja |
|---|---|---|
| **Nauval** | Data Preprocessing & Corpus Engineer | Ekstraksi PDF 2 kolom & tabel akreditasi, pembersihan teks, segmentasi korpus & metadata (`scripts/extract.py`, `clean.py`, `chunk.py`, `data/`) |
| **Zidan Maulana** | Backend Core, Database & Retrieval Engineer | Setup PostgreSQL + pgvector, layanan embedding batch, Hybrid Search (RRF), orkestrasi FastAPI & ingest (`backend/`, `docker-compose.yml`, `scripts/ingest.py`) |
| **Devi Prajna** | Prompt Engineering, NLG, Evaluation & UI | Desain prompt anti-halusinasi, integrasi LLM generate, evaluasi kuantitatif, dan antarmuka web (`prompt.py`, `generate.py`, `scripts/evaluate.py`, `frontend/`) |

---

## Dokumentasi Proyek

- [Product Requirements Document (PRD)](docs/prd.md)
- [Software Design Document (SDD)](docs/sdd.md)
- [Kontrak API](docs/api-contract.md)
- [Spesifikasi Data & Skema Chunk](docs/data-spec.md)
- [Rencana Evaluasi](docs/evaluation-plan.md)
- [Catatan Keputusan Teknis](docs/decisions.md)
- [Konteks Proyek Menyeluruh](docs/project-context.md)
