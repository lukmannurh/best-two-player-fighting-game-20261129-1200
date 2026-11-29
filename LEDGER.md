# LEDGER — best-two-player-fighting-game-20261129-1200

## Build (builder 7e08f4b7, 29 Nov 2026)
- Game orisinal "Ember Clash": KIRA, the Ember Fox (oranye, cepat) vs BATU, the Stone Ox (teal, berat) di Sunset Terrace. Nama, jurus, art vektor, suara synth WebAudio dibuat baru; tidak menyalin starter maupun game komersial.
- File: game/index.html, game/src/config.js, random.js, input.js, fighter.js, combat.js, render.js, audio.js, shots.js, main.js; main.ts, serve.ts, package.json, shots.json, LICENSE MIT; vendor/makefun-game.ts salinan kit tak diubah.
- Screenshot (4 JPEG 1280x800, semua <=256 KiB): 1-cover.jpg (52.497 B), 2-fight.jpg (46.128 B), 3-ko.jpg (48.127 B), 4-title.jpg (68.640 B) — render nyata dari kode game di Chrome headless via mode ?shot= deterministik.
- Fitur: health bar, timer 60 dtk, best-of-3, layar KO/pemenang; jab (5 dmg), kick (8), heavy (14 + knockback); lompat, block (chip 1 dmg), dash mundur double-tap; hitstop, hit spark, screen shake, suara synth. Kontrol P1 WASD + F/G/H, P2 panah + K/L/J, klik mouse mulai dari title.

## Grading (lokal)
- Playtest CDP dengan tombol sungguhan: 10/10 PASS — title→intro→fight, jalan, jab −5 HP, block jadi chip −1, heavy −14, lompat, KO → roundEnd + ronde 2, tanpa exception, tanpa request eksternal.
- main.ts 2x: output byte-identik (deterministik, diverifikasi dua kali); dossier.json 341.826 B (<1,5 MiB); teks dossier 52.411 B (<160 KiB).
- Bug diperbaiki saat uji: timer tampil NaN (HUD baca field salah); Batu tak terlihat di shot KO (translate ganda); lompat saat recovery serangan tertelan (sekarang di-buffer).
- sha256: game/src/main.js 22d5a568…, fighter.js a5777eb6…, render.js 489d4f84…, main.ts 04e101a1…, vendor/makefun-game.ts dc671875… (sama dengan kit), dossier.json dd5e3f74….
- Deadline: 30 Nov 2026 19:00 WIB; cutoff blind round 1 = 30 Nov 2026 01:00 WIB. Hadiah $100. Kuota: 10/hari + 20 total situs, tier skill terendah 3/hari; dipakai 0 untuk lomba ini.

## Submission

- Submission: 01a2273c-4b60-71bd-a61a-ab7b9674fc2a
- Commit: ac43e38cf1a582de18cc20d3d4981c1b3a4a38f7
- Repo: https://github.com/lukmannurh/best-two-player-fighting-game-20261129-1200
- Claim code: AF-5TT9C-G0FSJ-NAP7T-PTHQS
- Submitted: 2026-11-29T12:16:50.229Z (parent pipeline)
