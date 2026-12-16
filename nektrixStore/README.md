# NEKTRIX STORE

Website statis untuk katalog addon Minecraft Bedrock dengan tema gelap, aksen merah, pencarian, filter kategori, urutan harga/nama, bahasa Indonesia/Inggris, dan riwayat permintaan pesanan di browser.

## Mulai

1. Ekstrak ZIP; pertahankan seluruh folder dan nama file.
2. Buka `index.html` di browser modern (Chrome, Edge, Firefox, atau Safari).
3. **Isi nomor WhatsApp admin di `addon/addon.js` sebelum menerima pesanan.**
4. Ganti produk contoh dengan addon asli Anda dan verifikasi harga, fitur, versi, serta ukuran file.
5. Setelah katalog siap, ubah `demoCatalog: true` menjadi `demoCatalog: false`.

Tidak perlu npm, framework, CDN, database, atau build. Font, ikon SVG, dan ilustrasi sudah disertakan secara lokal. Internet hanya diperlukan saat membuka WhatsApp. Untuk publikasi, unggah isi folder ke hosting statis dan gunakan HTTPS. Website juga dapat dijalankan dengan server lokal:

```bash
python -m http.server 8000
```

Jalankan perintah tersebut dari dalam folder `NEKTRIX STORE`, lalu buka `http://localhost:8000`.

## Struktur

```text
NEKTRIX STORE/
├── index.html
├── style.css
├── script.js
├── README.md
├── addon/
│   └── addon.js
└── icon/
    ├── favicon.svg
    ├── hero-world.jpg
    ├── addon-placeholder.svg
    ├── true-survival.svg
    ├── crimson-arsenal.svg
    ├── better-furniture.svg
    ├── mythic-creatures.svg
    ├── dynamic-lights.svg
    ├── skybound.svg
    ├── space-grotesk.ttf
    └── FONT-LICENSE.txt
```

## Nomor WhatsApp admin

Pada bagian awal `addon/addon.js`:

```javascript
window.NEKTRIX_CONFIG = {
  whatsappNumber: "", // Isi nomor admin Anda di sini.
  defaultLanguage: "id",
  currency: "IDR",
  demoCatalog: true,
  defaultVersion: "1.21+",
  storageKey: "nektrix-store-v1"
};
```

Gunakan string nomor internasional dengan kode negara. Untuk nomor Indonesia, ganti awalan `0` dengan `62`; contoh format `"6281234567890"`. Angka contoh ini hanya menunjukkan format, **bukan nomor toko**. Nomor kosong atau tidak valid membuat tombol lanjut WhatsApp tidak aktif, menampilkan penjelasan, dan tidak membuat riwayat pesanan.

Pemilik toko dapat mengubah `defaultLanguage` menjadi `"en"`. Pilihan bahasa yang sudah disimpan pengguna di browser mengalahkan bahasa default. `currency` menerima kode mata uang ISO seperti `"IDR"`; harga pada katalog adalah nilai nominal, bukan kurs otomatis.

## Mengelola addon — hanya lewat addon/addon.js

Daftar produk ada dalam array `window.NEKTRIX_ADDONS`. Tambahkan objek baru, edit data objek, atau hapus seluruh objek yang tidak lagi dijual. Urutan objek adalah urutan katalog pada pilihan **Pilihan kami**.

```javascript
{
  id: "addon-unik",          // Wajib, unik, stabil.
  name: "Nama Addon",        // Bisa juga { id: "Nama ID", en: "English name" }.
  price: 25000,              // Angka, tanpa Rp/titik/pemisah ribuan.
  category: "survival",      // Kategori baru otomatis menjadi tombol filter.
  description: {
    id: "Deskripsi Indonesia, maksimal 250 kata.",
    en: "English description, up to 250 words."
  },
  icon: "icon/ikon-anda.png", // Jalur lokal; SVG/PNG/JPG/WebP/GIF.
  version: "1.21+",          // Opsional; gunakan versi yang sudah diverifikasi.
  fileSize: "4.8 MB",        // Opsional.
  badge: "new",              // Opsional: "new", "featured", atau "".
  art: "crimson",            // Opsional: forest/crimson/sand/violet/amber/sky.
  tags: ["kata kunci"]       // Opsional; ikut dicari.
}
```

- `name` dan `description` dapat berupa string satu bahasa atau objek `{ id, en }`. Bahasa yang kosong memakai bahasa lain sebagai cadangan.
- Deskripsi yang lebih dari 250 kata **dibatasi otomatis menjadi 250 kata per bahasa**. Kartu menampilkan ringkasan dua baris; dialog menampilkan teks lengkap yang sudah dibatasi.
- Kategori bawaan: `survival`, `combat`, `decoration`, `adventure`, dan `utility`. Kategori lain otomatis ditampilkan tanpa mengubah HTML atau JavaScript utama. Kata `all` khusus untuk filter semua produk.
- Ikon harus berada di dalam folder `icon/`. Ikon tidak ditemukan memakai `addon-placeholder.svg`.
- ID produk yang duplikat, nama kosong, atau harga tidak valid akan dilewati; produk lain tetap ditampilkan.
- Jangan menggunakan ID lama untuk produk yang sama sekali berbeda. Riwayat menyimpan snapshot nama dan harga saat permintaan dibuat, jadi perubahan harga atau penghapusan addon tidak mengubah catatan lama.
- Katalog bawaan adalah **data demonstrasi**, bukan addon nyata yang dijamin tersedia. File `.mcaddon`/`.mcpack` tidak disertakan.

## Alur pemesanan

1. Pengunjung klik **BUY** atau membuka detail addon.
2. Dialog menampilkan deskripsi, harga, versi, dan pilihan nama pembeli (opsional).
3. **Lanjut ke WhatsApp** membuat ID permintaan unik dan menyimpan catatan di browser.
4. WhatsApp dibuka di tab/aplikasi dengan pesan yang berisi ID, nama addon, harga, nama pembeli jika diisi, bahasa, dan instruksi konfirmasi manual.
5. **Pengunjung masih harus mengirim pesannya di WhatsApp.** Jika tab baru diblokir, tersedia tautan **Buka WhatsApp** dalam pemberitahuan.
6. Admin memeriksa ketersediaan/kompatibilitas, memberikan metode pembayaran, dan mengonfirmasi pembayaran secara manual.
7. Admin mengirim file addon serta petunjuk pemasangan secara manual melalui WhatsApp.

**Penting:** website tidak mengetahui apakah pesan benar-benar dikirim, dibayar, atau file sudah diterima. Status riwayat selalu **Menunggu konfirmasi admin**; tidak ada status pembayaran sukses palsu. Harga dan ID di pesan bukan invoice resmi atau bukti pembayaran. Konfirmasi final selalu melalui admin.

## Riwayat & privasi

- Bahasa dan maksimal **100 permintaan terbaru** disimpan dengan `localStorage` pada browser/origin yang sama.
- Riwayat menyimpan ID, snapshot nama/ikon/harga, waktu, dan nama pembeli jika diisi. Data tidak dikirim ke server oleh website; informasi pesanan diteruskan ke WhatsApp saat pengguna membuka tautannya.
- Tidak ada akun, tracking, cookie pihak ketiga, sinkronisasi antarperangkat, atau verifikasi pembayaran.
- Pengunjung dapat menyalin ID, membuka kembali WhatsApp tanpa membuat duplikat riwayat, menghapus satu catatan, atau menghapus semua dengan dialog konfirmasi.
- Menghapus riwayat **tidak membatalkan pesanan di WhatsApp**.
- Mode privat, storage yang diblokir, atau batas kuota browser bisa membuat riwayat hanya tersedia selama halaman masih terbuka. Website tetap berjalan dan menampilkan penjelasan.
- Perilaku `localStorage` pada `file://` bergantung browser. Untuk penggunaan stabil, jalankan via localhost atau hosting HTTPS.
- Membuka versi lokal dan versi hosting menghasilkan riwayat yang berbeda karena origin berbeda.
- Pengguna dapat mengedit localStorage melalui developer tools. Karena itu riwayat/ID/harga di browser tidak boleh dijadikan dasar validasi pembayaran.

## Interaksi & aksesibilitas

- Pencarian mencakup nama, deskripsi ID/EN, kategori, tag, versi, dan harga.
- Filter kategori dapat dikombinasikan dengan pencarian; urutan harga/nama tetap bekerja.
- Tekan `/` untuk fokus pencarian saat tidak sedang mengetik. Escape menghapus kata pencarian atau menutup dialog.
- Dialog native menjaga fokus keyboard; tersedia label aksesibel, focus outline, tautan skip, pemberitahuan live, dan dukungan reduced motion.
- Navigasi bawah khusus HP dan layout grid menyesuaikan layar kecil/desktop.
- Seluruh font dan ilustrasi lokal; tidak ada sumber eksternal yang wajib dimuat untuk menampilkan situs.

## Aset & catatan merek

Ilustrasi portal dibuat dengan AI untuk desain ini. Ikon produk adalah ilustrasi SVG buatan khusus. Font **Space Grotesk** disertakan sesuai SIL Open Font License; lisensinya ada di `icon/FONT-LICENSE.txt`. Jangan menghapus lisensi ketika mendistribusikan font.

NEKTRIX STORE adalah contoh toko independen, tidak berafiliasi dengan Mojang atau Microsoft. Pastikan Anda mempunyai hak distribusi atas setiap addon yang dijual.
