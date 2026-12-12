# XyraCosmetic Generator v3

**Bahasa Indonesia** · [English below](#english)

Generator berbasis web untuk membuat, mengelola, dan mengekspor **Cosmetic Add-on Minecraft Bedrock Edition** (`.mcaddon`) — 100% client-side, tanpa backend, siap GitHub Pages.

![XyraCosmetic](Icon%20Pack/logo_96.png)

## Fitur

- **Slot 1–21 per kategori** (Head, Wings, Tail, Boots) — sama persis dengan grid UI di dalam game.
- Tambah banyak cosmetic lewat tombol **(+)**, lengkap dengan **edit, duplikat, hapus**.
- Upload **Icon** (PNG), **Texture** (PNG), **Model** (JSON geometry Bedrock), dan **Animation** (JSON, opsional).
- **Preview 3D** model + texture langsung di browser (putar, zoom).
- **Identitas sistem terkunci (v3)**: nama, deskripsi, dan pembuat/author **dipatenkan ke nilai bawaan sistem** dan ditampilkan read-only (ikon gembok) — tidak dapat diubah dari panel Proyek maupun Editor Manifest.
- **Editor Manifest**: yang dapat diatur hanyalah **versi pack** dan **`min_engine_version`** per pack (BP/RP) dengan pratinjau JSON langsung. UUID, modul Script API & dependensi BP↔RP tetap dikelola sistem (tersedia tombol acak UUID). UUID persisten antar-ekspor sehingga add-on ter-*update*, bukan terduplikat.
- **Validasi** format & kelengkapan file sebelum ekspor.
- **Behavior Pack + Resource Pack** dibuat otomatis mengikuti standar Minecraft Bedrock, termasuk:
  - item wearable + varian `_p<N>` penjaga poin armor,
  - attachable, geometry, animasi, `item_texture.json`,
  - **Script UI 21 slot** (kategori, panah halaman, preview mirror) + perintah `/xyra:cosmetic` dan `/xyra:cosmeticoff`,
  - sistem penyimpanan armor aman (armor asli kembali saat cosmetic dilepas).
- **Icon pack bawaan** website dipakai otomatis untuk kedua pack.
- UI modern & responsif (Android / tablet / desktop), **dwibahasa ID/EN**, notifikasi, progress generator, konfirmasi tindakan.
- **Autosave** ke IndexedDB — data aman saat halaman dimuat ulang.

## Struktur Proyek

```
XyraCosmetic-Generator/
├── index.html          # halaman utama
├── style.css           # desain UI (dark crimson, responsif)
├── script.js           # logika aplikasi + generator .mcaddon + preview 3D
├── templates.js        # template inti add-on & aset biner (ter-embed, offline-ready)
├── vendor/
│   └── jszip.min.js    # JSZip 3.10.1 (kompresi ZIP/.mcaddon, MIT)
├── Icon Pack/
│   ├── pack_icon.png   # icon pack bawaan (BP & RP)
│   ├── logo_96.png     # logo website
│   └── logo.svg        # logo vektor
└── README.md
```

## Menjalankan

Tidak perlu build/install apa pun.

- **Langsung**: buka `index.html` di browser modern (Chrome/Edge/Firefox/Safari).
- **Server statis**: `python3 -m http.server 8080` lalu buka `http://localhost:8080`.
- **GitHub Pages**:
  1. Push seluruh isi folder ini ke repository GitHub.
  2. Buka **Settings → Pages → Build and deployment → Deploy from a branch**, pilih branch `main` dan folder `/ (root)`.
  3. Situs aktif di `https://<user>.github.io/<repo>/`.

## Cara Membuat Add-on

1. Isi **Nama Add-on** (deskripsi & author opsional) di panel kanan.
2. Pilih kategori, klik slot kosong atau **(+)**.
3. Isi nama cosmetic, upload **Icon**, **Texture**, **Model** (dari Blockbench: *File → Export → Export Bedrock Geometry*), dan **Animation** bila ada (*Export Animations*).
4. Ulangi untuk cosmetic lain (maks. 21 per kategori).
5. Klik **Download .mcaddon**.

## Editor Manifest & Identitas Terkunci (v3)

Klik **Edit Manifest** di panel Proyek:

- Tab **Behavior Pack / Resource Pack** — pengaturan per pack.
- **Terkunci (read-only, ikon gembok)**: Nama Pack, Deskripsi, Pembuat/Author — identitas sistem, tidak dapat diubah dari mana pun.
- **Dapat diatur**: **Versi Pack** (major.minor.patch) dan **min_engine_version**; pratinjau JSON diperbarui langsung dan dipakai saat ekspor.
- **Reset Versi ke Default Sistem** mengembalikan versi/min_engine ke `[1,0,0]` / bawaan sistem.
- Bagian sistem lain tetap terkunci demi kompatibilitas: `format_version`, modul (data/script/resources), dependensi BP↔RP (versi dependensi otomatis mengikuti versi RP), dan modul Script API. **Acak UUID Baru** membuat identitas pack baru bila diperlukan.
- Panel **Proyek Add-on** menampilkan identitas sistem sebagai informasi read-only.

## Cara Pasang di Minecraft

1. Buka file `.mcaddon` dengan Minecraft Bedrock (Android: *open with Minecraft*; Windows: klik dua kali) — kedua pack terimpor otomatis.
2. Di pengaturan dunia, aktifkan **Behavior Pack** dan **Resource Pack** XyraCosmetic. Tidak perlu toggle Experimental (memakai Script API stabil `@minecraft/server 2.1.0` + `@minecraft/server-ui 2.0.0`).
3. Masuk dunia, ketik **`/xyra:cosmetic`** → menu 21 slot terbuka. Klik cosmetic untuk memakai/melepas.
   - `/xyra:cosmetic head|wings|tail|boots` membuka kategori tertentu.
   - `/xyra:cosmeticoff` melepas semua cosmetic.
4. Armor asli disimpan otomatis saat cosmetic dipakai dan dikembalikan saat dilepas — poin armor tidak berubah.

> Gunakan Minecraft Bedrock versi terbaru sesuai `min_engine_version` pada manifest.

## Teknologi

HTML5 · CSS3 · JavaScript ES6+ · [JSZip](https://stuk.github.io/jszip/) (vendor lokal) · IndexedDB · Canvas 2D.
Tidak ada permintaan jaringan saat runtime — semua template & aset ter-embed, sehingga berfungsi offline dan dari `file://`.

---

<a name="english"></a>
## English

Web-based generator that builds, manages and exports **Minecraft Bedrock Edition Cosmetic Add-ons** (`.mcaddon`) — fully client-side, no backend, GitHub Pages ready.

**Features**: 21 slots per category (Head/Wings/Tail/Boots) mirroring the in-game UI · add/edit/duplicate/delete cosmetics · upload Icon/Texture/Model (PNG/PNG/Bedrock geometry JSON) + optional Animation JSON · live textured 3D preview · system-locked pack identity (name/description/authors read-only everywhere) with adjustable per-pack version & min_engine_version, live JSON preview, and system-managed persistent UUIDs & dependencies · full file validation · auto-generated Behavior + Resource packs (wearable items with armor-point `_p<N>` variants, attachables, animations, `item_texture.json`, 21-slot Script UI, `/xyra:cosmetic` & `/xyra:cosmeticoff` commands, armor-safe stash system) · built-in pack icons · bilingual ID/EN responsive UI · toasts, progress, confirmations · IndexedDB autosave.

**Run**: open `index.html`, serve the folder statically, or deploy to GitHub Pages (Settings → Pages → deploy from branch root). No build step.

**Install the add-on**: open the exported `.mcaddon` with Minecraft Bedrock, activate both packs on your world (no Experimental toggles needed — stable Script API), then type `/xyra:cosmetic`. Your real armor is stored while a cosmetic is worn and restored on removal; armor points stay identical.

**Stack**: HTML5, CSS3, ES6+, vendored JSZip 3.10.1 (MIT), IndexedDB, Canvas 2D. Zero runtime network requests — works offline and from `file://`.
