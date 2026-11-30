# Laporan Evaluasi Kuantitatif RAG Panduan Akademik UMB
Tanggal Evaluasi: 2026-11-30 18:30:36

## 1. Ringkasan Metrik Kinerja

| Metrik | Skor | Keterangan |
|---|---|---|
| **Total Pertanyaan** | 85 | Seluruh set pertanyaan evaluasi |
| **Retrieval Hit Rate** | 100.0% | Minimal 1 halaman kunci ditemukan di chunk |
| **Answer Found Rate** | 100.0% | Pertanyaan dalam cakupan terjawab (tidak keliru ditolak) |
| **Citation Accuracy** | 95.71% | Nomor halaman sitasi tepat sesuai kunci jawaban |
| **Correct Rejection Rate** | 80.0% | Pertanyaan di luar cakupan berhasil ditolak |
| **Rata-rata Latensi** | 1.924 dtk | Waktu respons per pertanyaan |

## 2. Rincian Hasil per Pertanyaan Uji

| ID | Kategori | Jenis | Status | Halaman Kunci | Sitasi Model | Hasil Evaluasi |
|---|---|---|---|---|---|---|
| eval-01 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-02 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-03 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-04 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-05 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-06 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-07 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-08 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-09 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-10 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-11 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-12 | Akreditasi | dalam_cakupan | answered | [11] | [11] | Hit: Ya, Sitasi: Tepat |
| eval-13 | Profil | dalam_cakupan | answered | [64] | [64] | Hit: Ya, Sitasi: Tepat |
| eval-14 | Profil | dalam_cakupan | answered | [28] | [28] | Hit: Ya, Sitasi: Tepat |
| eval-15 | Profil | dalam_cakupan | answered | [42] | [42] | Hit: Ya, Sitasi: Tepat |
| eval-16 | Profil | dalam_cakupan | answered | [72] | [72] | Hit: Ya, Sitasi: Tepat |
| eval-17 | Profil | dalam_cakupan | answered | [85] | [85] | Hit: Ya, Sitasi: Tepat |
| eval-18 | Profil | dalam_cakupan | answered | [95] | [95] | Hit: Ya, Sitasi: Tepat |
| eval-19 | Regulasi | dalam_cakupan | answered | [14] | [14] | Hit: Ya, Sitasi: Tepat |
| eval-20 | Regulasi | dalam_cakupan | answered | [14, 15] | [14] | Hit: Ya, Sitasi: Tepat |
| eval-21 | Regulasi | dalam_cakupan | answered | [14] | [14] | Hit: Ya, Sitasi: Tepat |
| eval-22 | Regulasi | dalam_cakupan | answered | [15] | [15] | Hit: Ya, Sitasi: Tepat |
| eval-23 | Regulasi | dalam_cakupan | answered | [15, 16] | [15] | Hit: Ya, Sitasi: Tepat |
| eval-24 | Regulasi | dalam_cakupan | answered | [16] | [16] | Hit: Ya, Sitasi: Tepat |
| eval-25 | Regulasi | dalam_cakupan | answered | [16] | [16] | Hit: Ya, Sitasi: Tepat |
| eval-26 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-27 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-28 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-29 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-30 | Regulasi | dalam_cakupan | answered | [17] | [17] | Hit: Ya, Sitasi: Tepat |
| eval-31 | Regulasi | dalam_cakupan | answered | [18] | [18] | Hit: Ya, Sitasi: Tepat |
| eval-32 | Regulasi | dalam_cakupan | answered | [18] | [18] | Hit: Ya, Sitasi: Tepat |
| eval-33 | Regulasi | dalam_cakupan | answered | [18] | [18] | Hit: Ya, Sitasi: Tepat |
| eval-34 | Regulasi | dalam_cakupan | answered | [18] | [18] | Hit: Ya, Sitasi: Tepat |
| eval-35 | Regulasi | dalam_cakupan | answered | [19] | [19] | Hit: Ya, Sitasi: Tepat |
| eval-36 | Regulasi | dalam_cakupan | answered | [20] | [20] | Hit: Ya, Sitasi: Tepat |
| eval-37 | Regulasi | dalam_cakupan | answered | [20] | [20] | Hit: Ya, Sitasi: Tepat |
| eval-38 | Regulasi | dalam_cakupan | answered | [20] | [20] | Hit: Ya, Sitasi: Tepat |
| eval-39 | Regulasi | dalam_cakupan | answered | [20] | [20] | Hit: Ya, Sitasi: Tepat |
| eval-40 | Regulasi | dalam_cakupan | answered | [21] | [21] | Hit: Ya, Sitasi: Tepat |
| eval-41 | Regulasi | dalam_cakupan | answered | [22] | [16, 22] | Hit: Ya, Sitasi: Meleset |
| eval-42 | Regulasi | dalam_cakupan | answered | [22] | [22] | Hit: Ya, Sitasi: Tepat |
| eval-43 | Regulasi | dalam_cakupan | answered | [23] | [23] | Hit: Ya, Sitasi: Tepat |
| eval-44 | Regulasi | dalam_cakupan | answered | [24] | [19, 24] | Hit: Ya, Sitasi: Meleset |
| eval-45 | Regulasi | dalam_cakupan | answered | [25] | [25] | Hit: Ya, Sitasi: Tepat |
| eval-46 | Regulasi | dalam_cakupan | answered | [25] | [25] | Hit: Ya, Sitasi: Tepat |
| eval-47 | Kurikulum | dalam_cakupan | answered | [66] | [66] | Hit: Ya, Sitasi: Tepat |
| eval-48 | Kurikulum | dalam_cakupan | answered | [67] | [67] | Hit: Ya, Sitasi: Tepat |
| eval-49 | Kurikulum | dalam_cakupan | answered | [67, 70] | [67, 70] | Hit: Ya, Sitasi: Tepat |
| eval-50 | Kurikulum | dalam_cakupan | answered | [67] | [67] | Hit: Ya, Sitasi: Tepat |
| eval-51 | Kurikulum | dalam_cakupan | answered | [67] | [67] | Hit: Ya, Sitasi: Tepat |
| eval-52 | Kurikulum | dalam_cakupan | answered | [67] | [67] | Hit: Ya, Sitasi: Tepat |
| eval-53 | Kurikulum | dalam_cakupan | answered | [67, 70] | [67, 70] | Hit: Ya, Sitasi: Tepat |
| eval-54 | Kurikulum | dalam_cakupan | answered | [69] | [69] | Hit: Ya, Sitasi: Tepat |
| eval-55 | Kurikulum | dalam_cakupan | answered | [69] | [69] | Hit: Ya, Sitasi: Tepat |
| eval-56 | Kurikulum | dalam_cakupan | answered | [74] | [74] | Hit: Ya, Sitasi: Tepat |
| eval-57 | Kurikulum | dalam_cakupan | answered | [78] | [78] | Hit: Ya, Sitasi: Tepat |
| eval-58 | Kurikulum | dalam_cakupan | answered | [30] | [30] | Hit: Ya, Sitasi: Tepat |
| eval-59 | Kurikulum | dalam_cakupan | answered | [34] | [34] | Hit: Ya, Sitasi: Tepat |
| eval-60 | Kurikulum | dalam_cakupan | answered | [38] | [38] | Hit: Ya, Sitasi: Tepat |
| eval-61 | Kurikulum | dalam_cakupan | answered | [44] | [44] | Hit: Ya, Sitasi: Tepat |
| eval-62 | Kurikulum | dalam_cakupan | answered | [56] | [56] | Hit: Ya, Sitasi: Tepat |
| eval-63 | Kurikulum | dalam_cakupan | answered | [60] | [60] | Hit: Ya, Sitasi: Tepat |
| eval-64 | Kurikulum | dalam_cakupan | answered | [86] | [86, 88, 90, 92] | Hit: Ya, Sitasi: Meleset |
| eval-65 | Kurikulum | dalam_cakupan | answered | [86] | [86] | Hit: Ya, Sitasi: Tepat |
| eval-66 | Kurikulum | dalam_cakupan | answered | [96] | [96] | Hit: Ya, Sitasi: Tepat |
| eval-67 | Kurikulum | dalam_cakupan | answered | [83] | [83] | Hit: Ya, Sitasi: Tepat |
| eval-68 | Kurikulum | dalam_cakupan | answered | [82] | [82] | Hit: Ya, Sitasi: Tepat |
| eval-69 | Kurikulum | dalam_cakupan | answered | [30] | [30] | Hit: Ya, Sitasi: Tepat |
| eval-70 | Kurikulum | dalam_cakupan | answered | [44] | [44] | Hit: Ya, Sitasi: Tepat |
| eval-71 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-72 | Di luar cakupan | di_luar_cakupan | answered | - | [11] | Gagal (Menjawab) |
| eval-73 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-74 | Di luar cakupan | di_luar_cakupan | answered | - | [14] | Gagal (Menjawab) |
| eval-75 | Di luar cakupan | di_luar_cakupan | answered | - | [67] | Gagal (Menjawab) |
| eval-76 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-77 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-78 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-79 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-80 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-81 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-82 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-83 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-84 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
| eval-85 | Di luar cakupan | di_luar_cakupan | not_found | - | - | Lolos (Ditolak) |
