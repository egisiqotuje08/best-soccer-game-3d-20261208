# Soccer Live Rank-1 Comparison — 8 Des 2026 15:24–15:58 WIB

Kompetisi: best-soccer-game-20261207-1600 (juara 1 $20 / total $100 / paid 50; final 23:00 WIB).
Entry kita: 01a254be-1e97-7510-b0c3-2e3085b2fd9a "Frank Cipher RXD1Y" (R10, commit 409cfb3, submit 15:21 WIB, stage scored, counts_from_round 3).

## 1. Papan live = BLIND (bukti API persis, diukur 15:25–15:26 WIB)
- GET /leaderboard → HTTP 200, `"scores_visible": false, "placements_held": true, "metrics_withheld": true, "entries": []`, blind_rounds_note: "Blind rounds: no one's rank or score shows here until the results are published, your own included."
- GET /rounds/board → `"board": "hidden", "entries": [], "total": 12101`, round 2 judged (field 12.105), schedule R3 2026-12-08T10:00Z (17:00 WIB), final 16:00Z (23:00 WIB).
- GET /rounds → entry kita `counts_from_round: 3`, results [] — belum ada rank/skor ronde untuk kita.
- GET /submissions/01a254be.../breakdown?phase=dev → HTTP 403 "placements stay hidden until the competition's results are published".
- Konsekuensi: rank 1 live + skor + tie-break TIDAK bisa dilihat siapa pun saat ini; top-10 hosting makefun.gg juga tidak teridentifikasi dari API publik. Perbandingan memakai refs lapangan terkuat yang bisa diakses (artefak screenshot publik via API submissions).

## 2. Refs terkuat yang bisa diakses (sampel 2.500 submission terakhir, 2.467 finished)
Disaring visual dari kandidat build-cost tertinggi; terkuat: deysumbrella "Sundown Sevens" (01a254a5), davisstake774 "Golden Boot '26 r6" (01a25477), quiet-wren-45-9198 "Garuda Kickoff" (01a2549d), lucky-comet-87 "Gol Kilat 3D" (01a25449), + ref lama miltrone2026 "Emberfall Cup: Night League" (01a252dd).
Screenshot ref terkuat: rank1-live-1524.jpg (Sundown Sevens — BUKAN rank 1 terkonfirmasi, papan blind). Berdampingan: live-compare-1524.jpg.

## 3. Duel head-to-head (juri GPT independen, kriteria kit persis, 2 arah)
Model juri: multos/openai-gpt6-luna-standard (tuntas 5 game) + multos/openai-gpt6-astra (parsial: Sundown AB kalah margin 3, BA tidak terparse; Golden Boot AB menang margin 2 — dihentikan karena latensi).
Skor game (0,5+0,1×margin per call, rata-rata 2 arah; >0,5 = kita menang):
- Luna: Sundown 0,20 KALAH (margin 3 dua arah) · Golden Boot 0,50 seri · Garuda 0,50 seri · Gol Kilat 0,80 MENANG · Emberfall 0,45 kalah tipis. **BT Luna = 0,49.**
- Alasan decisif Luna vs Sundown: "deeper gameplay through varied passing, third-man runs, pressing, shooting, stamina, formations, and tactical feedback."
Bukti: live-duel-1524.json.

## 4. Prejudge absolut (Luna, sheet saja; c5 estimasi tanpa outline — total tidak sebanding dengan prejudge 97 lama yang memakai outline)
- Kita: c1 18, c2 17, c3 16, c4 18 (subtotal c1–c4 = 69/80), prediksi 2–5.
- Sundown: c1 20, c2 19, c3 19, c4 20 (subtotal 78/80), prediksi 1.
- Gap c1–c4 = −9 (c3 −3, c2 −2, c4 −2, c1 −2). Bukti: live-prejudge-1524.json.

## 5. Vonis + perbaikan penutup gap sebelum 23:00
Kita KALAH dari ref terkuat yang bisa diakses (Sundown) di kedua juri; seri vs Golden Boot/Garuda; menang vs Gol Kilat. Gap decisif = c2/c3: bukti mekanik taktik di screenshot (third-man run, passing lanes berlabel, radar, replay, stamina/press feedback terbaca sekilas) + c4 finish visual.
Perbaikan spesifik (satu ronde, ±1–2 jam): (a) cover staging third-man run berlabel (PASS→WALL→THROUGH + panah lane) menggantikan momen top-corner generik; (b) radar mini + chip stamina/shot pemain terpilih di cover; (c) replay strip kecil "REPLAY" di screenshot goal; (d) perbesar figur pemain + kurangi overlay teks atas. Target: menutup c2/c3 −2/−3. Submit pengganti masih boleh (kuota can_submit=true, entries_made 1) sebelum 23:00; entry R3 kita dinilai ronde 3 (17:00) — pengganti sesudah 17:00 masuk final heat sebagai entry tak-terating ronde (eligible, tanpa kursi 200).
