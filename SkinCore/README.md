# SkinCore Generator

**Redefine Your Character. Beyond Vanilla.**
Web tool 100% client-side untuk membuat, mengelola, dan mengekspor **Skin Add-on Minecraft Bedrock Edition** (`.mcaddon`) — tanpa backend, siap deploy ke GitHub Pages.

A fully client-side web tool to create, manage and export **Minecraft Bedrock Skin Add-ons** (`.mcaddon`) — no backend, GitHub Pages ready.

---

## Fitur / Features

- **Nama skin** + unggah **Texture (PNG, wajib)**, **Model (opsional)**, **Animation (opsional)**.
- **Slot infinity** — tanpa batas jumlah skin; nomor slot (= variant Minecraft) otomatis & berurutan; pencarian untuk koleksi besar.
- **Ukuran Wide (Steve, lengan 4px) / Slim (Alex, lengan 3px)** per skin.
- Tombol **(+)** untuk menambah banyak skin beruntun ("Simpan + Tambah Lagi").
- **Edit / hapus / preview 3D** setiap skin (seret untuk memutar, scroll untuk zoom) + informasi file.
- **Generate otomatis**: Behavior Pack + Resource Pack, manifest + UUID, struktur folder standar Bedrock, icon pack dari aset bawaan website.
- **Manifest bersifat sistem** — tidak dapat diubah pengguna; UUID persisten antar-ekspor (add-on ter-update, bukan terduplikat).
- Model bawaan **`SkinCoreWide.geo.json`** dan **`SkinCoreSlim.geo.json`** selalu disertakan dalam ekspor.
- **Validasi** format & kelengkapan sebelum ekspor; hasil `.mcaddon` dapat diimpor ke Minecraft Bedrock.
- UI modern & responsif (Android / tablet / desktop), **Bahasa Indonesia & English**, notifikasi, loading, progress generator, konfirmasi tindakan.
- **Autosave** (IndexedDB + fallback localStorage) — data bertahan setelah reload.

## Cara kerja add-on di Minecraft / How the add-on works

1. BP menimpa entitas `minecraft:player`: tag `skin_N` → `minecraft:environment_sensor` → event `event:skin_N` → komponen `minecraft:variant = N`.
2. RP `entity/player.entity.json` + render controller `controller.render.skincore.*` memilih texture (`textures/skins/skin_N.png`) dan geometry berdasarkan `query.variant`.
3. Geometri per skin: model kustom (`geometry.skincore_<slot>`) bila diunggah; jika tidak, `geometry.SkinCoreWide` / `geometry.SkinCoreSlim`.
4. Animasi kustom hanya aktif saat skin dipakai (`query.variant == slot`).
5. Buka **Mirror** dengan perintah `/skincore:menu` (alias lama `/un:menu_skin` tetap bekerja); panah kiri/kanan memutar pilihan skin; pilihan tersimpan di tag pemain (bertahan setelah respawn).
6. UI Mirror kustom (live player renderer + bingkai cermin) dipasang lewat `ui/server_form.json` + `ui/skincore_mirror.json` dengan flag judul `skincore:mirror`.

## Struktur proyek / Project structure

```
index.html          halaman utama
style.css           tema & layout responsif
script.js           seluruh logika generator (ES6+)
templates.js        template add-on + aset base64 (auto-built dari referensi SkinCore)
vendor/jszip.min.js kompresi .mcaddon (JSZip 3.10.1, lokal)
Icon Pack/          pack_icon.png (aset bawaan website)
```

## Deploy / Deployment

1. Ekstrak ZIP, push seluruh isi ke repositori GitHub.
2. Settings → Pages → deploy from branch (root). Selesai — atau buka `index.html` langsung secara lokal.
3. Di website: tambah skin → **Ekspor .mcaddon** → impor file ke Minecraft Bedrock → aktifkan BP & RP di dunia → `/skincore:menu`.

## Catatan teknis / Technical notes

- Manifest: `format_version 2`, `min_engine_version [1,26,0]`, modul Script API `@minecraft/server 2.11.0` + `@minecraft/server-ui 2.3.0`, dependensi BP↔RP otomatis.
- Texture mendukung 64×64, 64×32 (legacy), dan HD 128–2048 (kelipatan pangkat dua).
- Batas unggah 4 MB per file; PNG disimpan tanpa kompresi ulang di dalam ZIP.
- Tidak ada permintaan jaringan saat runtime: seluruh library & aset dibundel lokal.
