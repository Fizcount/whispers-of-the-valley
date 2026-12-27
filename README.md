# Whispers of the Valley

RPG petualangan santai dalam satu file HTML (teks game berbahasa Inggris).
6 lokasi, 12 bab cerita, 6 side quest, 10 ending.

## Main
Unduh `index.html`, lalu buka di browser.

Kontrol: WASD / panah atau klik untuk jalan, `E` untuk interaksi, `I` tas, `C` craft,
`J` jurnal, `M` peta. Di HP ada joystick dan tombol aksi.

## Build
Edit file di `src/`, lalu jalankan `python3 build.py` untuk membuat ulang `index.html`.

## Tes
Perlu Playwright untuk Python:

    python3 tests/playthrough.py
    python3 tests/fishing_combat.py

## Kredit
Lihat [CREDITS.md](CREDITS.md).
