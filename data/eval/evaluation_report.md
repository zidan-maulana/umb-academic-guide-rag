# Laporan Evaluasi Kuantitatif RAG Panduan Akademik UMB
Tanggal Evaluasi: 2026-11-29 18:29:08

## 1. Ringkasan Metrik Kinerja

| Metrik | Skor | Keterangan |
|---|---|---|
| **Total Pertanyaan** | 8 | Seluruh set pertanyaan evaluasi |
| **Retrieval Hit Rate** | 100.0% | Minimal 1 halaman kunci ditemukan di chunk |
| **Citation Accuracy** | 100.0% | Nomor halaman sitasi tepat sesuai kunci jawaban |
| **Correct Rejection Rate** | 100.0% | Pertanyaan di luar cakupan berhasil ditolak |
| **Rata-rata Latensi** | 0.0 dtk | Waktu respons per pertanyaan |

## 2. Rincian Hasil per Pertanyaan Uji

| ID | Kategori | Jenis | Status | Halaman Kunci | Sitasi Model | Hasil Evaluasi |
|---|---|---|---|---|---|---|
| eval-01 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-02 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-03 | Profil | dalam_cakupan | answered | [64] | [64] | Hit: Ya, Sitasi: Tepat |
| eval-04 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-05 | Regulasi | dalam_cakupan | answered | [18] | [18] | Hit: Ya, Sitasi: Tepat |
| eval-06 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-07 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-08 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
