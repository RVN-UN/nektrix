/* ============================================================
   XyraCosmetic Generator — script.js
   Fully client-side generator for Minecraft Bedrock cosmetic
   add-ons (.mcaddon). ES6+, no backend, GitHub Pages ready.

   Sections:
     1. Constants & utilities
     2. i18n (Indonesia / English)
     3. Generator core (pure, node-testable)
     4. Persistence (IndexedDB + localStorage fallback)
     5. Toasts & modals
     6. 3D model preview engine (canvas, textured cubes)
     7. Application UI
     8. Boot / exports
   ============================================================ */
"use strict";

/* ============================================================
   1. CONSTANTS & UTILITIES
   ============================================================ */

const NS = "xyra_cos";                       // addon item namespace
const SLOTS_PER_CATEGORY = 21;               // 7 x 3 grid, matches in-game UI
const MAX_FILE_BYTES = 4 * 1024 * 1024;      // 4 MB per uploaded file
const PACK_VERSION = [1, 0, 1];             // version bump for the repaired exported packs
const MIN_ENGINE = [1, 26, 0];               // matches proven XyraCosmetic reference
const SCRIPT_MODULES = [
  { module_name: "@minecraft/server", version: "2.1.0" },
  { module_name: "@minecraft/server-ui", version: "2.0.0" }
];

const CATEGORIES = [
  { id: "head",  slot: "Head",  armorSlot: "slot.armor.head",  icon: "i-crown" },
  { id: "wings", slot: "Chest", armorSlot: "slot.armor.chest", icon: "i-wings" },
  { id: "tail",  slot: "Legs",  armorSlot: "slot.armor.legs",  icon: "i-tail"  },
  { id: "boots", slot: "Feet",  armorSlot: "slot.armor.feet",  icon: "i-boot"  }
];
const CAT_BY_ID = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

// Vanilla armor points per slot -> cosmetic item variants "_p<N>" keep the armor bar intact.
const ARMOR_VALUES = { Head: [1, 2, 3], Chest: [3, 4, 5, 6, 8], Legs: [2, 3, 4, 5, 6], Feet: [1, 2, 3] };

const isBrowser = typeof document !== "undefined";
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function fmtSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 KB";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}
function uuid4() {
  const c = typeof crypto !== "undefined" ? crypto : null;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && c.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function newUid() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function slugify(name) {
  const s = String(name || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return s || "cosmetic";
}
function b64ToBytes(b64) {
  if (typeof Buffer !== "undefined" && typeof atob === "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function dataUrlToBytes(dataUrl) {
  const i = dataUrl.indexOf(",");
  return b64ToBytes(dataUrl.slice(i + 1));
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function nextFrame() { return new Promise(r => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => r()) : setTimeout(r, 16))); }
function debounce(fn, ms) {
  let t = null;
  const wrapped = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  wrapped.flush = (...args) => { clearTimeout(t); fn(...args); };
  return wrapped;
}

/* ============================================================
   2. I18N
   ============================================================ */

const I18N = {
  id: {
    "app.tagline": "Generator Add-on Minecraft Bedrock",
    "nav.help": "Bantuan", "nav.reset": "Reset proyek",
    "save.saved": "Tersimpan", "save.saving": "Menyimpan…", "save.error": "Gagal menyimpan",
    "slots.title": "Slot Cosmetic",
    "slots.subtitle": "21 slot per kategori — tampil sebagai grid 7 × 3 di dalam game.",
    "slots.hint": "Nomor slot menentukan posisi cosmetic di menu dalam game.",
    "slots.addAria": "Tambah cosmetic di slot {n}",
    "stats.cosmetics": "cosmetic",
    "empty.title": "Belum ada cosmetic",
    "empty.body": "Klik slot kosong atau tombol (+) untuk menambahkan cosmetic pertama kamu.",
    "cat.head": "Head", "cat.wings": "Wings", "cat.tail": "Tail", "cat.boots": "Boots",
    "map.head": "Slot helm", "map.wings": "Slot chestplate", "map.tail": "Slot leggings", "map.boots": "Slot sepatu",
    "project.title": "Proyek Add-on",
    "project.name": "Nama Add-on", "project.namePh": "XyraCosmetic Pack",
    "project.desc": "Deskripsi", "project.descPh": "Deskripsi singkat add-on…",
    "project.author": "Author", "project.authorPh": "Nama kamu / tim", "project.optional": "opsional",
    "project.viewManifest": "Lihat manifest (sistem)",
    "project.editManifest": "Edit Manifest",
    "project.manifestNote": "Identitas pack (nama, deskripsi, pembuat) dikunci sistem — tidak dapat diubah. Versi & min_engine_version bisa diatur lewat Editor Manifest; UUID/modul/dependensi otomatis.",
    "export.title": "Ekspor",
    "export.download": "Download .mcaddon", "export.downloadShort": "Download .mcaddon",
    "export.contains": "Berisi Behavior Pack + Resource Pack siap impor.",
    "export.working": "Membuat add-on…",
    "info.title": "Cara Pakai di Game",
    "info.step1": "Impor file .mcaddon ke Minecraft Bedrock.",
    "info.step2": "Aktifkan Behavior Pack & Resource Pack di dunia kamu.",
    "info.step3": "Buka menu cosmetic dengan perintah:",
    "info.copy": "Salin perintah",
    "info.armor": "Armor asli disimpan otomatis saat cosmetic dipakai, dan kembali saat dilepas — poin armor tetap sama.",
    "footer.offline": "100% client-side — tanpa server", "footer.pages": "Siap GitHub Pages",
    "action.add": "Tambah", "action.cancel": "Batal", "action.save": "Simpan",
    "action.saveAdd": "Simpan + Tambah Lagi", "action.close": "Tutup", "action.delete": "Hapus",
    "action.edit": "Edit", "action.duplicate": "Duplikat", "action.copy": "Salin", "action.copied": "Disalin!",
    "action.done": "Selesai", "action.reset": "Reset Proyek",
    "editor.addTitle": "Tambah Cosmetic", "editor.editTitle": "Edit Cosmetic",
    "editor.name": "Nama Cosmetic", "editor.namePh": "cth. Demon Horns",
    "editor.category": "Kategori", "editor.slot": "Slot",
    "editor.icon": "Icon", "editor.texture": "Texture", "editor.model": "Model", "editor.animation": "Animation",
    "editor.required": "wajib", "editor.optional": "opsional",
    "editor.iconHint": "PNG · ikon item di inventory (disarankan 64×64)",
    "editor.textureHint": "PNG · texture untuk model 3D",
    "editor.modelHint": "JSON · geometry Bedrock (Blockbench → Export Bedrock Geometry)",
    "editor.animationHint": "JSON · animasi Bedrock (loop saat dipakai)",
    "editor.dropHint": "Klik atau seret file ke sini",
    "editor.useTexture": "Gunakan texture sebagai icon",
    "editor.preview": "Preview 3D", "editor.previewEmpty": "Upload model & texture untuk melihat preview 3D.",
    "editor.previewHint": "Seret untuk memutar · scroll untuk zoom",
    "editor.autoRotate": "Putar otomatis", "editor.resetView": "Reset kamera",
    "editor.animInfo": "Animasi: {n}", "editor.geoInfo": "{bones} bone · {cubes} kubus · {tw}×{th}",
    "editor.replace": "Ganti file", "editor.remove": "Hapus file",
    "err.nameRequired": "Nama cosmetic wajib diisi.",
    "err.slotTaken": "Slot sudah dipakai cosmetic lain.",
    "err.iconRequired": "Icon (PNG) wajib diupload.",
    "err.textureRequired": "Texture (PNG) wajib diupload.",
    "err.modelRequired": "Model (JSON) wajib diupload.",
    "err.fileTooBig": "File terlalu besar (maks 4 MB): {name}",
    "err.pngOnly": "Harus file PNG: {name}",
    "err.jsonOnly": "Harus file JSON: {name}",
    "err.pngInvalid": "File PNG tidak valid: {name}",
    "err.modelInvalidJson": "Model bukan JSON yang valid.",
    "err.modelNoGeometry": "Model tidak berisi geometry Bedrock.",
    "err.modelNoIdentifier": "Identifier geometry tidak ditemukan / tidak valid.",
    "err.modelNoCubes": "Model tidak memiliki kubus (bones/cubes kosong).",
    "err.animInvalidJson": "Animation bukan JSON yang valid.",
    "err.animEmpty": "File tidak berisi animations / animation_controllers.",
    "err.catFull": "Kategori {cat} penuh (21 slot). Hapus atau pindahkan cosmetic dulu.",
    "err.noFreeSlot": "Tidak ada slot kosong di kategori ini.",
    "toast.added": "Cosmetic “{name}” ditambahkan ke slot {slot}.",
    "toast.updated": "Cosmetic “{name}” diperbarui.",
    "toast.deleted": "Cosmetic “{name}” dihapus.",
    "toast.duplicated": "Cosmetic diduplikat ke slot {slot}.",
    "toast.reset": "Proyek direset. UUID baru dibuat.",
    "toast.langChanged": "Bahasa diubah ke Indonesia.",
    "toast.exported": "{file} berhasil dibuat ({size}).",
    "toast.exportFail": "Ekspor gagal: {msg}",
    "toast.fixErrors": "Perbaiki dulu {n} masalah sebelum ekspor.",
    "toast.saveError": "Penyimpanan otomatis gagal — data mungkin hilang saat reload.",
    "confirm.deleteTitle": "Hapus Cosmetic?",
    "confirm.deleteBody": "Cosmetic ini akan dihapus dari proyek. Tindakan ini tidak bisa dibatalkan.",
    "confirm.resetTitle": "Reset Proyek?",
    "confirm.resetBody": "Semua cosmetic & pengaturan akan dihapus, dan UUID pack baru akan dibuat. Tindakan ini tidak bisa dibatalkan.",
    "val.ready": "{n} cosmetic siap diekspor",
    "val.filesOk": "Semua file lengkap & valid",
    "val.slotsOk": "Slot unik (1–21 per kategori)",
    "val.manifestOk": "Manifest & UUID dibuat otomatis",
    "val.noName": "Nama add-on belum diisi",
    "val.empty": "Belum ada cosmetic — tambahkan minimal 1",
    "val.noCosName": "“{name}”: nama kosong",
    "val.noIcon": "“{name}”: icon belum ada",
    "val.noTexture": "“{name}”: texture belum ada",
    "val.noModel": "“{name}”: model belum ada",
    "val.badModel": "“{name}”: model tidak valid",
    "val.badAnim": "“{name}”: animation tidak valid",
    "val.badSlot": "“{name}”: nomor slot harus antara 1 dan 21",
    "val.dupSlot": "Slot {slot} ({cat}) dipakai lebih dari sekali",
    "val.dupSlug": "Nama mirip: identifier dibuat unik otomatis ({id})",
    "val.catFull": "Kategori {cat} melebihi 21 cosmetic",
    "prog.title": "Membuat Add-on",
    "prog.validate": "Memvalidasi proyek & file",
    "prog.rp": "Menyusun Resource Pack (model, texture, attachable, UI)",
    "prog.bp": "Menyusun Behavior Pack (item, script, manifest)",
    "prog.zip": "Mengompres .mcaddon",
    "prog.done": "Selesai — file diunduh",
    "prog.failed": "Gagal",
    "prog.install": "Impor file .mcaddon ke Minecraft, aktifkan kedua pack di dunia kamu, lalu ketik /xyra:cosmetic untuk membuka menu cosmetic.",
    "manifest.title": "Manifest (Sistem)",
    "manifest.note": "Nama, deskripsi & pembuat adalah identitas sistem yang terkunci. Yang dapat diatur di sini: versi pack & min_engine_version per pack. UUID & struktur modul tetap otomatis — ekspor ulang memakai UUID yang sama agar add-on ter-update, bukan terduplikat.",
    "manifest.bp": "Behavior Pack", "manifest.rp": "Resource Pack",
    "help.title": "Bantuan",
    "help.h1": "Cara memakai generator",
    "help.p1": "Isi nama add-on di panel Proyek, lalu tambahkan cosmetic lewat slot kosong atau tombol (+). Setiap cosmetic butuh <b>Icon</b> (PNG), <b>Texture</b> (PNG), dan <b>Model</b> (JSON geometry Bedrock). <b>Animation</b> (JSON) opsional — diputar berulang saat cosmetic dipakai.",
    "help.p2": "Data tersimpan otomatis di browser (IndexedDB), jadi aman saat halaman dimuat ulang. Tombol reset di kanan atas menghapus seluruh proyek.",
    "help.h2": "Pasang di Minecraft Bedrock",
    "help.s1": "Klik <b>Download .mcaddon</b> — berisi Behavior Pack + Resource Pack dengan manifest & UUID otomatis.",
    "help.s2": "Buka file .mcaddon di Minecraft (Android: buka dengan Minecraft; Windows: klik dua kali). Kedua pack terimpor otomatis.",
    "help.s3": "Di dunia kamu, aktifkan <b>kedua pack</b> (Behavior + Resource). Tidak perlu mengaktifkan Experimental — memakai Script API stabil.",
    "help.s4": "Masuk ke dunia, ketik <code>/xyra:cosmetic</code> → menu 21 slot per kategori terbuka. Klik cosmetic untuk memakai/melepas. <code>/xyra:cosmeticoff</code> melepas semua.",
    "help.h3": "Kategori & slot armor",
    "help.thCat": "Kategori", "help.thSlot": "Slot armor", "help.thVar": "Varian poin armor",
    "help.h4": "Sistem armor aman",
    "help.p3": "Saat cosmetic dipakai, armor asli kamu disimpan otomatis oleh script dan dikembalikan saat cosmetic dilepas. Varian item <code>_p&lt;N&gt;</code> menjaga bar armor tetap sama dengan armor aslinya — cosmetic tidak memberi keuntungan armor.",
    "help.h5": "Kompatibilitas",
    "help.p4": "Add-on mengikuti struktur standar Minecraft Bedrock (attachable + wearable item + Script UI) dan memakai modul stabil <code>@minecraft/server 2.1.0</code> & <code>@minecraft/server-ui 2.0.0</code>. Gunakan Minecraft Bedrock versi terbaru sesuai <code>min_engine_version</code> pada manifest.",
    "help.p5": "Website ini 100% client-side: bisa dijalankan dari GitHub Pages, server statis, atau langsung membuka index.html. Tidak ada data yang dikirim ke server mana pun.",
    "manifest.editTitle": "Editor Manifest",
    "manifest.identityLocked": "Identitas sistem — terkunci, tidak dapat diubah.",
    "manifest.name": "Nama Pack", "manifest.desc": "Deskripsi",
    "manifest.authors": "Pembuat (Author)", "manifest.authorsPh": "cth. XyraTeam, Budi",
    "manifest.version": "Versi Pack",
    "manifest.uuid": "UUID Header (sistem)",
    "manifest.regenUuid": "Acak UUID Baru",
    "manifest.regenConfirmTitle": "Acak UUID Pack?",
    "manifest.regenConfirmBody": "UUID baru akan dibuat untuk pack ini. Dunia yang sudah memakai add-on mungkin menganggapnya pack baru. Dependensi BP↔RP tetap disinkronkan otomatis.",
    "manifest.locked": "Bagian sistem (terkunci)",
    "manifest.lockedNote": "Modul, dependensi, dan format manifest dijaga otomatis agar add-on tetap bisa diimpor Minecraft.",
    "manifest.resetProject": "Reset Versi ke Default Sistem",
    "manifest.resetDone": "Versi kembali ke default sistem.",
    "manifest.customBadge": "diubah manual",
    "manifest.livePreview": "Pratinjau JSON langsung",
    "toast.uuidRegen": "UUID pack {pack} diperbarui.",
    "val.noPackName": "Nama pack {pack} kosong",
    "val.badVersion": "Versi pack {pack} tidak valid",
    "help.h6": "Manifest bisa diedit",
    "help.p6": "<b>Nama, deskripsi, dan pembuat</b> adalah identitas sistem yang <b>terkunci</b> — ditampilkan read-only di panel Proyek dan Editor Manifest. Yang dapat diatur lewat <b>Edit Manifest</b>: <b>versi pack</b> dan <code>min_engine_version</code> per pack (BP/RP), dengan pratinjau JSON langsung. UUID, modul Script API, dan dependensi BP↔RP tetap otomatis; tombol <b>Acak UUID Baru</b> tersedia bila ingin identitas pack baru.",
    "misc.slot": "Slot {n}", "misc.animBadge": "anim",
    "misc.bones": "bone", "misc.cubes": "kubus"
  },
  en: {
    "app.tagline": "Minecraft Bedrock Add-on Generator",
    "nav.help": "Help", "nav.reset": "Reset project",
    "save.saved": "Saved", "save.saving": "Saving…", "save.error": "Save failed",
    "slots.title": "Cosmetic Slots",
    "slots.subtitle": "21 slots per category — shown in a 7 × 3 grid in-game.",
    "slots.hint": "Slot numbers determine cosmetic positions in the in-game menu.",
    "slots.addAria": "Add cosmetic in slot {n}",
    "stats.cosmetics": "cosmetics",
    "empty.title": "No cosmetics yet",
    "empty.body": "Click an empty slot or the (+) button to add your first cosmetic.",
    "cat.head": "Head", "cat.wings": "Wings", "cat.tail": "Tail", "cat.boots": "Boots",
    "map.head": "Helmet slot", "map.wings": "Chestplate slot", "map.tail": "Leggings slot", "map.boots": "Boots slot",
    "project.title": "Add-on Project",
    "project.name": "Add-on Name", "project.namePh": "XyraCosmetic Pack",
    "project.desc": "Description", "project.descPh": "Short add-on description…",
    "project.author": "Author", "project.authorPh": "Your name / team", "project.optional": "optional",
    "project.viewManifest": "View manifests (system)",
    "project.editManifest": "Edit Manifests",
    "project.manifestNote": "Pack identity (name, description, authors) is system-locked — not editable. Version & min_engine_version can be set in the Manifest Editor; UUIDs/modules/dependencies stay automatic.",
    "export.title": "Export",
    "export.download": "Download .mcaddon", "export.downloadShort": "Download .mcaddon",
    "export.contains": "Contains Behavior Pack + Resource Pack, ready to import.",
    "export.working": "Building add-on…",
    "info.title": "How to Use in Game",
    "info.step1": "Import the .mcaddon file into Minecraft Bedrock.",
    "info.step2": "Activate the Behavior Pack & Resource Pack on your world.",
    "info.step3": "Open the cosmetic menu with the command:",
    "info.copy": "Copy command",
    "info.armor": "Your real armor is stored automatically while a cosmetic is worn, and restored when removed — armor points stay the same.",
    "footer.offline": "100% client-side — no server", "footer.pages": "GitHub Pages ready",
    "action.add": "Add", "action.cancel": "Cancel", "action.save": "Save",
    "action.saveAdd": "Save + Add Another", "action.close": "Close", "action.delete": "Delete",
    "action.edit": "Edit", "action.duplicate": "Duplicate", "action.copy": "Copy", "action.copied": "Copied!",
    "action.done": "Done", "action.reset": "Reset Project",
    "editor.addTitle": "Add Cosmetic", "editor.editTitle": "Edit Cosmetic",
    "editor.name": "Cosmetic Name", "editor.namePh": "e.g. Demon Horns",
    "editor.category": "Category", "editor.slot": "Slot",
    "editor.icon": "Icon", "editor.texture": "Texture", "editor.model": "Model", "editor.animation": "Animation",
    "editor.required": "required", "editor.optional": "optional",
    "editor.iconHint": "PNG · inventory item icon (64×64 recommended)",
    "editor.textureHint": "PNG · texture for the 3D model",
    "editor.modelHint": "JSON · Bedrock geometry (Blockbench → Export Bedrock Geometry)",
    "editor.animationHint": "JSON · Bedrock animation (loops while worn)",
    "editor.dropHint": "Click or drag a file here",
    "editor.useTexture": "Use texture as icon",
    "editor.preview": "3D Preview", "editor.previewEmpty": "Upload a model & texture to see the 3D preview.",
    "editor.previewHint": "Drag to rotate · scroll to zoom",
    "editor.autoRotate": "Auto-rotate", "editor.resetView": "Reset camera",
    "editor.animInfo": "Animations: {n}", "editor.geoInfo": "{bones} bones · {cubes} cubes · {tw}×{th}",
    "editor.replace": "Replace file", "editor.remove": "Remove file",
    "err.nameRequired": "Cosmetic name is required.",
    "err.slotTaken": "That slot is already used by another cosmetic.",
    "err.iconRequired": "Icon (PNG) is required.",
    "err.textureRequired": "Texture (PNG) is required.",
    "err.modelRequired": "Model (JSON) is required.",
    "err.fileTooBig": "File too large (max 4 MB): {name}",
    "err.pngOnly": "Must be a PNG file: {name}",
    "err.jsonOnly": "Must be a JSON file: {name}",
    "err.pngInvalid": "Invalid PNG file: {name}",
    "err.modelInvalidJson": "Model is not valid JSON.",
    "err.modelNoGeometry": "Model contains no Bedrock geometry.",
    "err.modelNoIdentifier": "Geometry identifier missing / invalid.",
    "err.modelNoCubes": "Model has no cubes (empty bones/cubes).",
    "err.animInvalidJson": "Animation is not valid JSON.",
    "err.animEmpty": "File contains no animations / animation_controllers.",
    "err.catFull": "Category {cat} is full (21 slots). Delete or move a cosmetic first.",
    "err.noFreeSlot": "No free slot in this category.",
    "toast.added": "Cosmetic “{name}” added to slot {slot}.",
    "toast.updated": "Cosmetic “{name}” updated.",
    "toast.deleted": "Cosmetic “{name}” deleted.",
    "toast.duplicated": "Cosmetic duplicated to slot {slot}.",
    "toast.reset": "Project reset. New UUIDs generated.",
    "toast.langChanged": "Language switched to English.",
    "toast.exported": "{file} created ({size}).",
    "toast.exportFail": "Export failed: {msg}",
    "toast.fixErrors": "Fix {n} issue(s) before exporting.",
    "toast.saveError": "Autosave failed — data may be lost on reload.",
    "confirm.deleteTitle": "Delete Cosmetic?",
    "confirm.deleteBody": "This cosmetic will be removed from the project. This cannot be undone.",
    "confirm.resetTitle": "Reset Project?",
    "confirm.resetBody": "All cosmetics & settings will be deleted and new pack UUIDs generated. This cannot be undone.",
    "val.ready": "{n} cosmetic(s) ready to export",
    "val.filesOk": "All files complete & valid",
    "val.slotsOk": "Unique slots (1–21 per category)",
    "val.manifestOk": "Manifests & UUIDs auto-generated",
    "val.noName": "Add-on name is empty",
    "val.empty": "No cosmetics yet — add at least 1",
    "val.noCosName": "“{name}”: name is empty",
    "val.noIcon": "“{name}”: icon missing",
    "val.noTexture": "“{name}”: texture missing",
    "val.noModel": "“{name}”: model missing",
    "val.badModel": "“{name}”: invalid model",
    "val.badAnim": "“{name}”: invalid animation",
    "val.badSlot": "“{name}”: slot number must be between 1 and 21",
    "val.dupSlot": "Slot {slot} ({cat}) used more than once",
    "val.dupSlug": "Similar names: identifiers made unique automatically ({id})",
    "val.catFull": "Category {cat} exceeds 21 cosmetics",
    "prog.title": "Building Add-on",
    "prog.validate": "Validating project & files",
    "prog.rp": "Building Resource Pack (models, textures, attachables, UI)",
    "prog.bp": "Building Behavior Pack (items, scripts, manifests)",
    "prog.zip": "Compressing .mcaddon",
    "prog.done": "Done — file downloaded",
    "prog.failed": "Failed",
    "prog.install": "Import the .mcaddon into Minecraft, activate both packs on your world, then type /xyra:cosmetic to open the cosmetic menu.",
    "manifest.title": "Manifests (System)",
    "manifest.note": "Name, description & authors are locked system identity. Adjustable here: pack version & min_engine_version per pack. UUIDs & module structure stay automatic — re-exporting reuses the same UUIDs so the add-on updates instead of duplicating.",
    "manifest.bp": "Behavior Pack", "manifest.rp": "Resource Pack",
    "help.title": "Help",
    "help.h1": "Using the generator",
    "help.p1": "Set the add-on name in the Project panel, then add cosmetics via empty slots or the (+) button. Each cosmetic needs an <b>Icon</b> (PNG), <b>Texture</b> (PNG) and <b>Model</b> (Bedrock geometry JSON). <b>Animation</b> (JSON) is optional — it loops while worn.",
    "help.p2": "Data is autosaved in your browser (IndexedDB), so reloading the page is safe. The reset button at the top right wipes the whole project.",
    "help.h2": "Install in Minecraft Bedrock",
    "help.s1": "Click <b>Download .mcaddon</b> — it contains a Behavior Pack + Resource Pack with auto manifests & UUIDs.",
    "help.s2": "Open the .mcaddon with Minecraft (Android: open with Minecraft; Windows: double-click). Both packs import automatically.",
    "help.s3": "On your world, activate <b>both packs</b> (Behavior + Resource). No Experimental toggle needed — stable Script API is used.",
    "help.s4": "Join the world and type <code>/xyra:cosmetic</code> → the 21-slot menu opens per category. Click a cosmetic to wear/remove it. <code>/xyra:cosmeticoff</code> removes all.",
    "help.h3": "Categories & armor slots",
    "help.thCat": "Category", "help.thSlot": "Armor slot", "help.thVar": "Armor-point variants",
    "help.h4": "Armor-safe system",
    "help.p3": "When a cosmetic is worn, your real armor is stored automatically by the script and restored when the cosmetic is removed. <code>_p&lt;N&gt;</code> item variants keep the armor bar identical to your real armor — cosmetics grant no armor advantage.",
    "help.h5": "Compatibility",
    "help.p4": "The add-on follows the standard Minecraft Bedrock structure (attachables + wearable items + Script UI) and uses stable modules <code>@minecraft/server 2.1.0</code> & <code>@minecraft/server-ui 2.0.0</code>. Use a recent Minecraft Bedrock version matching the manifest's <code>min_engine_version</code>.",
    "help.p5": "This website is 100% client-side: run it from GitHub Pages, any static server, or by opening index.html directly. No data ever leaves your device.",
    "manifest.editTitle": "Manifest Editor",
    "manifest.identityLocked": "System identity — locked, not editable.",
    "manifest.name": "Pack Name", "manifest.desc": "Description",
    "manifest.authors": "Authors", "manifest.authorsPh": "e.g. XyraTeam, Budi",
    "manifest.version": "Pack Version",
    "manifest.uuid": "Header UUID (system)",
    "manifest.regenUuid": "Regenerate UUIDs",
    "manifest.regenConfirmTitle": "Regenerate Pack UUIDs?",
    "manifest.regenConfirmBody": "New UUIDs will be generated for this pack. Worlds already using the add-on may treat it as a new pack. BP↔RP dependencies stay synced automatically.",
    "manifest.locked": "System parts (locked)",
    "manifest.lockedNote": "Modules, dependencies and manifest format are kept automatic so the add-on stays importable in Minecraft.",
    "manifest.resetProject": "Reset Version to System Default",
    "manifest.resetDone": "Version restored to system default.",
    "manifest.customBadge": "customized",
    "manifest.livePreview": "Live JSON preview",
    "toast.uuidRegen": "Pack {pack} UUIDs regenerated.",
    "val.noPackName": "Pack {pack} name is empty",
    "val.badVersion": "Invalid version for pack {pack}",
    "help.h6": "Editable manifests",
    "help.p6": "<b>Name, description and authors</b> are <b>locked</b> system identity — shown read-only in the Project panel and Manifest Editor. Adjustable via <b>Edit Manifests</b>: <b>pack version</b> and <code>min_engine_version</code> per pack (BP/RP), with live JSON preview. UUIDs, Script API modules and BP↔RP dependencies stay automatic; a <b>Regenerate UUIDs</b> button is available if you want a fresh pack identity.",
    "misc.slot": "Slot {n}", "misc.animBadge": "anim",
    "misc.bones": "bones", "misc.cubes": "cubes"
  }
};

let LANG = "id";
function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) || I18N.id[key] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll("{" + k + "}", String(vars[k]));
  return s;
}

/* ============================================================
   3. GENERATOR CORE (pure functions — also used by node tests)
   ============================================================ */

/** Parse & validate a Bedrock geometry file (modern 1.12+ or legacy 1.8). */
function parseModel(text) {
  let j;
  try { j = JSON.parse(text); } catch { throw new Error("modelInvalidJson"); }
  if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("modelInvalidJson");
  let identifier, tw = 64, th = 64, bones = [], format;
  if (Array.isArray(j["minecraft:geometry"]) && j["minecraft:geometry"].length) {
    format = "modern";
    const g = j["minecraft:geometry"][0] || {};
    const d = g.description || {};
    identifier = d.identifier;
    tw = Number(d.texture_width) || 64;
    th = Number(d.texture_height) || 64;
    bones = Array.isArray(g.bones) ? g.bones : [];
  } else {
    const key = Object.keys(j).find(k => k.startsWith("geometry."));
    if (!key) throw new Error("modelNoGeometry");
    format = "legacy";
    identifier = key;
    const g = j[key] || {};
    tw = Number(g.texturewidth) || 64;
    th = Number(g.textureheight) || 64;
    bones = Array.isArray(g.bones) ? g.bones : [];
  }
  if (typeof identifier !== "string" || !/^geometry\.[A-Za-z0-9_.\-]+$/.test(identifier)) throw new Error("modelNoIdentifier");
  const cubeCount = bones.reduce((n, b) => n + (Array.isArray(b.cubes) ? b.cubes.length : 0), 0);
  if (!bones.length || !cubeCount) throw new Error("modelNoCubes");
  return { json: j, format, identifier, tw, th, boneCount: bones.length, cubeCount, bones };
}

/** Rewrite geometry identifier so every cosmetic owns a unique, collision-free id. */
function rewriteModel(parsed, newIdentifier) {
  const j = JSON.parse(JSON.stringify(parsed.json));
  if (parsed.format === "modern") {
    const g = j["minecraft:geometry"][0];
    g.description = g.description || {};
    g.description.identifier = newIdentifier;
    j["minecraft:geometry"] = [g];
  } else {
    const body = j[parsed.identifier];
    delete j[parsed.identifier];
    j[newIdentifier] = body;
  }
  return j;
}

/** Parse & validate a Bedrock animation file. */
function parseAnimation(text) {
  let j;
  try { j = JSON.parse(text); } catch { throw new Error("animInvalidJson"); }
  if (!j || typeof j !== "object") throw new Error("animInvalidJson");
  const anims = Object.keys(j.animations || {}).filter(k => k.startsWith("animation."));
  const controllers = Object.keys(j.animation_controllers || {}).filter(k => k.startsWith("controller.animation."));
  if (!anims.length && !controllers.length) throw new Error("animEmpty");
  return { json: j, anims, controllers };
}

/** Rewrite animation/controller names into the addon namespace; returns attachable mapping. */
function rewriteAnimations(parsed, cosmeticId) {
  const seg = s => String(s).toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || "anim";
  const out = { format_version: parsed.json.format_version || "1.8.0" };
  const used = new Set();
  const animMap = {}, ctrlMap = {};
  if (parsed.anims.length) {
    out.animations = {};
    for (const full of parsed.anims) {
      let short = seg(full.split(".").pop()), i = 2;
      while (used.has(short)) short = seg(full.split(".").pop()) + "_" + i++;
      used.add(short);
      const newFull = `animation.${NS}.${cosmeticId}.${short}`;
      out.animations[newFull] = parsed.json.animations[full];
      animMap[short] = newFull;
    }
  }
  if (parsed.controllers.length) {
    out.animation_controllers = {};
    for (const full of parsed.controllers) {
      let short = seg(full.split(".").pop()), i = 2;
      while (used.has(short)) short = seg(full.split(".").pop()) + "_" + i++;
      used.add(short);
      const newFull = `controller.${NS}.${cosmeticId}.${short}`;
      out.animation_controllers[newFull] = parsed.json.animation_controllers[full];
      ctrlMap[short] = newFull;
    }
  }
  // Single plain animation -> use the reference addon's "idle" convention.
  let map = { ...animMap, ...ctrlMap };
  if (parsed.anims.length === 1 && !parsed.controllers.length) {
    const only = Object.keys(animMap)[0];
    map = { idle: animMap[only] };
  }
  const animate = Object.keys(ctrlMap).length ? Object.keys(ctrlMap) : Object.keys(map);
  return { json: out, map, animate };
}

/** Assign unique snake_case ids (auto-suffix on collision). Returns [{...cosmetic, id, warned}]. */
function assignIds(cosmetics) {
  const order = Object.fromEntries(CATEGORIES.map((c, i) => [c.id, i]));
  const sorted = [...cosmetics].sort((a, b) => (order[a.category] - order[b.category]) || (a.slot - b.slot));
  const taken = new Set();
  return sorted.map(c => {
    const base = slugify(c.name);
    let id = base, n = 2, warned = false;
    while (taken.has(id)) { id = `${base}_${n++}`; warned = true; }
    taken.add(id);
    return { ...c, id, warned };
  });
}

function validVer(v) {
  return Array.isArray(v) && v.length === 3 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 9999);
}
function manifestOverrides(state, which) {
  return (state.manifests && state.manifests[which]) || {};
}
/** Effective manifest fields. Identity (name/description/authors) is SYSTEM-LOCKED;
 *  only version & min_engine_version are adjustable per pack. */
function effectiveManifest(state, which) {
  const ov = manifestOverrides(state, which);
  const version = validVer(ov.version) ? ov.version.slice() : PACK_VERSION.slice();
  const minEngine = validVer(ov.minEngine) ? ov.minEngine.slice() : MIN_ENGINE.slice();
  return {
    name: `${SYSTEM_IDENTITY.name} [${which.toUpperCase()}]`,
    description: SYSTEM_IDENTITY.description,
    authors: [SYSTEM_IDENTITY.author],
    version, minEngine,
    custom: ov.version !== undefined || ov.minEngine !== undefined
  };
}
function makeManifests(state) {
  const b = effectiveManifest(state, "bp");
  const r = effectiveManifest(state, "rp");
  const metaOf = e => e.authors.length ? { metadata: { authors: e.authors } } : {};
  const bp = {
    format_version: 2,
    header: { name: b.name, description: b.description, uuid: state.uuids.bpHeader, version: b.version, min_engine_version: b.minEngine },
    modules: [
      { type: "data", uuid: state.uuids.bpData, version: b.version, description: "XyraCosmetic data" },
      { type: "script", language: "javascript", uuid: state.uuids.bpScript, version: b.version, entry: "scripts/main.js" }
    ],
    dependencies: [{ uuid: state.uuids.rpHeader, version: r.version }, ...SCRIPT_MODULES],
    ...metaOf(b)
  };
  const rp = {
    format_version: 2,
    header: { name: r.name, description: r.description, uuid: state.uuids.rpHeader, version: r.version, min_engine_version: r.minEngine },
    modules: [{ type: "resources", uuid: state.uuids.rpModule, version: r.version, description: "XyraCosmetic resources" }],
    ...metaOf(r)
  };
  return { bp, rp };
}

function itemJson(identifier, iconKey, armorSlot, protection) {
  return {
    format_version: "1.21.70",
    "minecraft:item": {
      description: { identifier, menu_category: { category: "none" } },
      components: {
        "minecraft:icon": { textures: { default: iconKey } },
        "minecraft:max_stack_size": 1,
        "minecraft:wearable": { slot: armorSlot, protection }
      }
    }
  };
}

function attachableJson(identifier, category, id, geoId, anim) {
  const d = {
    identifier,
    materials: { default: "armor", enchanted: "armor_enchanted" },
    textures: {
      default: `textures/xyra_cosmetic/cosmetic/${category}/${id}`,
      enchanted: "textures/misc/enchanted_item_glint"
    },
    geometry: { default: geoId },
    render_controllers: ["controller.render.armor"]
  };
  if (anim) {
    d.animations = anim.map;
    d.scripts = { animate: anim.animate };
  }
  return { format_version: "1.10.0", "minecraft:attachable": { description: d } };
}

function buildRegistryFile(list, lang, templates) {
  const tpl = templates["bp/scripts/data/cosmetics.js.tpl"];
  const raw = list.map(c => ({ id: c.id, category: c.category, name: c.name, slot: c.slot }));
  const names = lang === "en"
    ? { head: "HATS & MASKS", wings: "WINGS", tail: "TAILS", boots: "BOOTS" }
    : { head: "TOPI & TOPENG", wings: "SAYAP", tail: "EKOR", boots: "SEPATU" };
  return tpl
    .replace('"__CAT_HEAD__"', JSON.stringify(names.head))
    .replace('"__CAT_WINGS__"', JSON.stringify(names.wings))
    .replace('"__CAT_TAIL__"', JSON.stringify(names.tail))
    .replace('"__CAT_BOOTS__"', JSON.stringify(names.boots))
    .replace("__RAW__", () => JSON.stringify(raw, null, 2));
}

function buildLangFile(list, fullName, desc) {
  const oneLine = s => String(s).replace(/[\r\n]+/g, " ").trim();
  const lines = [`pack.name=${oneLine(fullName)}`, `pack.description=${oneLine(desc)}`];
  for (const c of list) {
    const cat = CAT_BY_ID[c.category];
    const nm = oneLine(c.name);
    lines.push(`item.${NS}:${c.id}=${nm}`);
    for (const p of ARMOR_VALUES[cat.slot]) lines.push(`item.${NS}:${c.id}_p${p}=${nm}`);
  }
  return lines.join("\n") + "\n";
}

/**
 * Build the complete .mcaddon file tree.
 * @param {object} state   project state (settings, uuids, cosmetics, lang)
 * @param {object} deps    { templates: {path: string}, assets: {path: Uint8Array} }
 * @returns {{files: Array<{path:string, data:string|Uint8Array}>, ids: Array, warnings: Array}}
 */
function buildAddon(state, deps) {
  const { templates, assets } = deps;
  const files = [];
  const add = (path, data) => files.push({ path, data });
  const addJson = (path, obj) => add(path, JSON.stringify(obj, null, 2) + "\n");

  const packName = (state.settings.name || "XyraCosmetic Pack").trim();
  const desc = (state.settings.description || "").trim() || "Generated with XyraCosmetic Generator";
  const packSlug = slugify(packName).replace(/_/g, "-") || "XyraCosmetic";
  const BP = `${packSlug}_BP`, RP = `${packSlug}_RP`;

  const list = assignIds(state.cosmetics);
  const warnings = list.filter(c => c.warned).map(c => ({ key: "val.dupSlug", vars: { id: `${NS}:${c.id}` } }));

  // ---- manifests + pack icons ----
  const { bp, rp } = makeManifests(state);
  addJson(`${BP}/manifest.json`, bp);
  addJson(`${RP}/manifest.json`, rp);
  add(`${BP}/pack_icon.png`, assets["pack_icon.png"]);
  add(`${RP}/pack_icon.png`, assets["pack_icon.png"]);

  // ---- static templates (proven core, rebranded) ----
  for (const [key, content] of Object.entries(templates)) {
    if (key.endsWith(".tpl")) continue;
    if (key.startsWith("bp/")) add(`${BP}/${key.slice(3)}`, content);
    else if (key.startsWith("rp/")) add(`${RP}/${key.slice(3)}`, content);
    else if (key === "texts/languages.json") { add(`${BP}/${key}`, content); add(`${RP}/${key}`, content); }
  }
  for (const [key, bytes] of Object.entries(assets)) {
    if (key.startsWith("textures/")) add(`${RP}/${key}`, bytes);
  }

  // ---- generated registry ----
  add(`${BP}/scripts/data/cosmetics.js`, buildRegistryFile(list, state.lang || "id", templates));

  // ---- per-cosmetic assets ----
  const textureData = {};
  for (const c of list) {
    const cat = CAT_BY_ID[c.category];
    if (!cat) throw new Error("unknownCategory:" + c.category);
    const geoId = `geometry.${NS}_${c.id}`;
    const iconKey = `${NS}_${c.id}`;
    const iconPath = `textures/xyra_cosmetic/icon/${c.category}/${c.id}`;

    // model (identifier rewritten, collision-free)
    const parsedModel = parseModel(c.model.text);
    addJson(`${RP}/models/entity/xyra_cosmetic/${c.category}/${c.id}.geo.json`, rewriteModel(parsedModel, geoId));

    // texture + icon
    add(`${RP}/textures/xyra_cosmetic/cosmetic/${c.category}/${c.id}.png`, dataUrlToBytes(c.texture.dataUrl));
    add(`${RP}/textures/xyra_cosmetic/icon/${c.category}/${c.id}.png`, dataUrlToBytes(c.icon.dataUrl));

    // animation (optional, names rewritten)
    let anim = null;
    if (c.animation && c.animation.text) {
      const parsedAnim = parseAnimation(c.animation.text);
      const rewritten = rewriteAnimations(parsedAnim, c.id);
      addJson(`${RP}/animations/xyra_cosmetic/${c.category}/${c.id}.animation.json`, rewritten.json);
      anim = rewritten;
    }

    // items + attachables: base (0 points) + armor-point variants
    const variants = [null, ...ARMOR_VALUES[cat.slot]];
    for (const p of variants) {
      const suffix = p === null ? "" : `_p${p}`;
      const itemId = `${NS}:${c.id}${suffix}`;
      addJson(`${BP}/items/xyra_cosmetic/${c.category}/${c.id}${suffix}.item.json`,
        itemJson(itemId, `${iconKey}${suffix}`, cat.armorSlot, p === null ? 0 : p));
      addJson(`${RP}/attachables/xyra_cosmetic/${c.category}/${c.id}${suffix}.attachable.json`,
        attachableJson(itemId, c.category, c.id, geoId, anim));
      textureData[`${iconKey}${suffix}`] = { textures: iconPath };
    }
  }

  // ---- item_texture.json ----
  addJson(`${RP}/textures/item_texture.json`, {
    resource_pack_name: packSlug.replace(/-/g, ""),
    texture_name: "atlas.items",
    texture_data: textureData
  });

  // ---- texts (follow the editable per-pack manifests) ----
  for (const which of ["BP", "RP"]) {
    const root = which === "BP" ? BP : RP;
    const eff = effectiveManifest(state, which.toLowerCase());
    const content = buildLangFile(list, eff.name, eff.description);
    add(`${root}/texts/en_US.lang`, content);
    add(`${root}/texts/id_ID.lang`, content);
  }

  return { files, ids: list, warnings, packSlug };
}

/** Validate the whole project; returns [{level:'error'|'warn', key, vars}]. */
function validateProject(state) {
  const issues = [];
  const err = (key, vars) => issues.push({ level: "error", key, vars });
  for (const w of ["bp", "rp"]) {
    const ov = manifestOverrides(state, w);
    if ((ov.version !== undefined && !validVer(ov.version)) || (ov.minEngine !== undefined && !validVer(ov.minEngine)))
      err("val.badVersion", { pack: w.toUpperCase() });
  }
  if (!state.cosmetics.length) err("val.empty");

  const seenSlot = new Set();
  const perCat = {};
  for (const c of state.cosmetics) {
    const label = c.name || "(unnamed)";
    perCat[c.category] = (perCat[c.category] || 0) + 1;
    if (!(c.name || "").trim()) err("val.noCosName", { name: label });
    if (!c.icon) err("val.noIcon", { name: label });
    if (!c.texture) err("val.noTexture", { name: label });
    if (!c.model) err("val.noModel", { name: label });
    else { try { parseModel(c.model.text); } catch { err("val.badModel", { name: label }); } }
    if (c.animation) { try { parseAnimation(c.animation.text); } catch { err("val.badAnim", { name: label }); } }
    if (!Number.isInteger(c.slot) || c.slot < 1 || c.slot > SLOTS_PER_CATEGORY) err("val.badSlot", { name: label });
    const sk = `${c.category}:${c.slot}`;
    if (seenSlot.has(sk)) err("val.dupSlot", { slot: c.slot, cat: c.category });
    seenSlot.add(sk);
  }
  for (const [cat, n] of Object.entries(perCat)) if (n > SLOTS_PER_CATEGORY) err("val.catFull", { cat });
  for (const w of assignIds(state.cosmetics).filter(c => c.warned)) {
    issues.push({ level: "warn", key: "val.dupSlug", vars: { id: `${NS}:${w.id}` } });
  }
  return issues;
}

/* ============================================================
   4. PERSISTENCE (IndexedDB, localStorage fallback)
   ============================================================ */

const DB_NAME = "xyra-cosmetic-gen", DB_STORE = "kv", STATE_KEY = "project";
const LS_KEY = "xyraGenProject";

// Pack identity is SYSTEM-LOCKED: not editable from the project panel nor the manifest editor.
const SYSTEM_IDENTITY = {
  name: "XyraCosmetic Pack",
  description: "Cosmetic add-on dibuat dengan XyraCosmetic Generator.",
  author: "XyraCosmetic Generator"
};

function defaultState() {
  return {
    v: 1,
    lang: "id",
    activeCat: "head",
    settings: { ...SYSTEM_IDENTITY },
    uuids: { bpHeader: uuid4(), bpData: uuid4(), bpScript: uuid4(), rpHeader: uuid4(), rpModule: uuid4() },
    manifests: { bp: {}, rp: {} },
    cosmetics: []
  };
}

function idbOpen() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === "undefined") return rej(new Error("no-idb"));
    const rq = indexedDB.open(DB_NAME, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(DB_STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error || new Error("idb-open"));
    rq.onblocked = () => rej(new Error("idb-blocked"));
  });
}
async function idbSet(key, val) {
  const db = await idbOpen();
  return new Promise((res, rej) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put(val, key);
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = () => { db.close(); rej(tx.error); };
    tx.onabort = () => { db.close(); rej(tx.error || new Error("idb-abort")); };
  });
}
async function idbGet(key) {
  const db = await idbOpen();
  return new Promise((res, rej) => {
    const tx = db.transaction(DB_STORE, "readonly");
    const rq = tx.objectStore(DB_STORE).get(key);
    rq.onsuccess = () => { db.close(); res(rq.result); };
    rq.onerror = () => { db.close(); rej(rq.error); };
  });
}

function sanitizeLoaded(s) {
  if (!s || typeof s !== "object" || s.v !== 1 || !Array.isArray(s.cosmetics)) return null;
  const d = defaultState();
  s.settings = { ...d.settings, ...(s.settings || {}) };
  s.uuids = { ...d.uuids, ...(s.uuids || {}) };
  for (const k of Object.keys(s.uuids)) if (typeof s.uuids[k] !== "string" || !s.uuids[k]) s.uuids[k] = uuid4();
  s.manifests = { bp: {}, rp: {}, ...(s.manifests || {}) };
  s.manifests.bp = s.manifests.bp || {};
  s.manifests.rp = s.manifests.rp || {};
  for (const w of ["bp", "rp"]) {           // identity is locked: drop legacy overrides
    delete s.manifests[w].name; delete s.manifests[w].description; delete s.manifests[w].authors;
  }
  s.settings = { ...SYSTEM_IDENTITY };
  s.lang = s.lang === "en" ? "en" : "id";
  s.activeCat = CAT_BY_ID[s.activeCat] ? s.activeCat : "head";
  s.cosmetics = s.cosmetics.filter(c => c && CAT_BY_ID[c.category] && c.uid);
  return s;
}

async function loadState() {
  try {
    const s = sanitizeLoaded(await idbGet(STATE_KEY));
    if (s) return s;
  } catch { /* fall through */ }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) { const s = sanitizeLoaded(JSON.parse(raw)); if (s) return s; }
  } catch { /* ignore */ }
  return defaultState();
}

let saveStateTimer = null;
async function persistNow() {
  if (!isBrowser) return;
  setSaveIndicator("saving");
  try {
    await idbSet(STATE_KEY, state);
    setSaveIndicator("saved");
  } catch {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
      setSaveIndicator("saved");
    } catch {
      setSaveIndicator("error");
      toast(t("toast.saveError"), "warn");
    }
  }
}
function persist() {
  if (!isBrowser) return;
  setSaveIndicator("saving");
  clearTimeout(saveStateTimer);
  saveStateTimer = setTimeout(persistNow, 550);
}
function setSaveIndicator(mode) {
  const el = $("#saveState");
  if (!el) return;
  el.dataset.state = mode;
  $("#saveStateText").textContent = t("save." + mode);
}

/* ============================================================
   5. TOASTS & MODALS
   ============================================================ */

function toast(msg, type = "info", ms = 4200) {
  const root = $("#toastRoot");
  if (!root) return;
  while (root.children.length >= 4) root.firstChild.remove();
  const icons = { success: "i-check", error: "i-alert", warn: "i-alert", info: "i-info" };
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.innerHTML = `<svg class="ic"><use href="#${icons[type] || "i-info"}"/></svg>
    <div class="toast-msg">${esc(msg)}</div>
    <button class="toast-x" type="button" aria-label="close"><svg class="ic"><use href="#i-x"/></svg></button>`;
  const kill = () => { el.classList.add("out"); setTimeout(() => el.remove(), 260); };
  el.querySelector(".toast-x").addEventListener("click", kill);
  root.appendChild(el);
  setTimeout(kill, ms);
}

const modalStack = [];
function openModal({ title, titleIcon = "i-sparkles", badge = "", body, foot, size = "", dismissable = true, onClose }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <h2 class="modal-title"><svg class="ic"><use href="#${titleIcon}"/></svg><span>${esc(title)}</span>${badge ? `<span class="badge-slot">${esc(badge)}</span>` : ""}</h2>
        <button class="icon-btn modal-x" type="button" aria-label="${esc(t("action.close"))}"><svg class="ic"><use href="#i-x"/></svg></button>
      </div>
      <div class="modal-body"></div>
      ${foot ? '<div class="modal-foot"></div>' : ""}
    </div>`;
  const bodyEl = overlay.querySelector(".modal-body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else if (body) bodyEl.appendChild(body);
  const footEl = overlay.querySelector(".modal-foot");
  if (footEl && foot) { if (typeof foot === "string") footEl.innerHTML = foot; else footEl.appendChild(foot); }

  const prevFocus = document.activeElement;
  const entry = { overlay, dismissable, close };
  function close() {
    const i = modalStack.indexOf(entry);
    if (i >= 0) modalStack.splice(i, 1);
    overlay.remove();
    document.body.style.overflow = modalStack.length ? "hidden" : "";
    if (onClose) onClose();
    if (prevFocus && prevFocus.focus) prevFocus.focus();
  }
  overlay.querySelector(".modal-x").addEventListener("click", () => { if (entry.dismissable) close(); });
  overlay.addEventListener("mousedown", e => { if (e.target === overlay && entry.dismissable) close(); });
  modalStack.push(entry);
  document.body.style.overflow = "hidden";
  document.body.appendChild(overlay);
  const focusTarget = overlay.querySelector("input, select, textarea, button:not(.modal-x)");
  if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
  return { overlay, close, bodyEl, footEl, entry };
}
if (isBrowser) {
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && modalStack.length) {
      const top = modalStack[modalStack.length - 1];
      if (top.dismissable) top.close();
    }
  });
}

function confirmModal({ title, body, name, confirmLabel, danger = true, onConfirm }) {
  const bodyHtml = `
    <div class="confirm-icon"><svg class="ic"><use href="#i-alert"/></svg></div>
    <p class="confirm-text">${body}</p>
    ${name ? `<p class="confirm-name">${esc(name)}</p>` : ""}`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `
    <button class="btn ghost" type="button" data-act="cancel">${esc(t("action.cancel"))}</button>
    <button class="btn ${danger ? "danger" : "primary"}" type="button" data-act="ok">${esc(confirmLabel)}</button>`;
  const m = openModal({ title, titleIcon: "i-alert", body: bodyHtml, foot, size: "sm" });
  m.footEl.querySelector('[data-act="cancel"]').addEventListener("click", m.close);
  m.footEl.querySelector('[data-act="ok"]').addEventListener("click", () => { m.close(); onConfirm(); });
  return m;
}

/* ============================================================
   6. 3D MODEL PREVIEW ENGINE
   Textured cube renderer on 2D canvas: bone hierarchy, box UV &
   per-face UV, painter's algorithm, orbit/zoom controls.
   ============================================================ */

const M3 = {
  ident: () => ({ r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }),
  mul(A, B) {
    const a = A.r, b = B.r, r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    const t = M3.apply(A, B.t);
    return { r, t: [t[0] + A.t[0], t[1] + A.t[1], t[2] + A.t[2]] };
  },
  apply(M, p) {
    const r = M.r;
    return [
      r[0] * p[0] + r[1] * p[1] + r[2] * p[2],
      r[3] * p[0] + r[4] * p[1] + r[5] * p[2],
      r[6] * p[0] + r[7] * p[1] + r[8] * p[2]
    ];
  },
  trans: (x, y, z) => ({ r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [x, y, z] }),
  rot(axis, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    if (axis === 0) return { r: [1, 0, 0, 0, c, -s, 0, s, c], t: [0, 0, 0] };
    if (axis === 1) return { r: [c, 0, s, 0, 1, 0, -s, 0, c], t: [0, 0, 0] };
    return { r: [c, -s, 0, s, c, 0, 0, 0, 1], t: [0, 0, 0] };
  },
  rotXYZ(rot) {
    // approximation of Bedrock bone rotation order (fine for previews)
    return M3.mul(M3.rot(2, rot[2] || 0), M3.mul(M3.rot(1, rot[1] || 0), M3.rot(0, rot[0] || 0)));
  },
  pivotRot(pivot, rot) {
    const p = pivot || [0, 0, 0];
    return M3.mul(M3.trans(p[0], p[1], p[2]), M3.mul(M3.rotXYZ(rot || [0, 0, 0]), M3.trans(-p[0], -p[1], -p[2])));
  }
};

class ModelPreview {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.faces = [];
    this.tex = null;
    this.yaw = -0.65; this.pitch = 0.32;
    this.dist = 60; this.fitDist = 60;
    this.center = [0, 12, 0];
    this.autoRotate = true;
    this.running = false;
    this.dragging = false;
    this._lastT = 0;
    this._raf = 0;
    this._bind();
  }
  _bind() {
    const cv = this.canvas;
    this._onDown = e => { this.dragging = true; this._px = e.clientX; this._py = e.clientY; cv.setPointerCapture?.(e.pointerId); };
    this._onMove = e => {
      if (!this.dragging) return;
      this.yaw += (e.clientX - this._px) * 0.011;
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + (e.clientY - this._py) * 0.011));
      this._px = e.clientX; this._py = e.clientY;
    };
    this._onUp = () => { this.dragging = false; };
    this._onWheel = e => {
      e.preventDefault();
      this.dist = Math.max(this.fitDist * 0.3, Math.min(this.fitDist * 4, this.dist * Math.exp(e.deltaY * 0.0012)));
    };
    cv.addEventListener("pointerdown", this._onDown);
    cv.addEventListener("pointermove", this._onMove);
    cv.addEventListener("pointerup", this._onUp);
    cv.addEventListener("pointercancel", this._onUp);
    cv.addEventListener("wheel", this._onWheel, { passive: false });
  }
  destroy() {
    this.stop();
    const cv = this.canvas;
    cv.removeEventListener("pointerdown", this._onDown);
    cv.removeEventListener("pointermove", this._onMove);
    cv.removeEventListener("pointerup", this._onUp);
    cv.removeEventListener("pointercancel", this._onUp);
    cv.removeEventListener("wheel", this._onWheel);
  }
  resetView() { this.yaw = -0.65; this.pitch = 0.32; this.dist = this.fitDist; }
  setModel(parsed, textureDataUrl) {
    this.faces = [];
    this.tex = null;
    if (!parsed) { this.render(); return; }
    this._buildFaces(parsed);
    if (textureDataUrl) {
      const img = new Image();
      img.onload = () => { this.tex = img; };
      img.src = textureDataUrl;
    }
    this.resetView();
  }
  _buildFaces(parsed) {
    const bones = parsed.bones || [];
    const byName = new Map(bones.map(b => [b.name, b]));
    const mats = new Map();
    const matOf = b => {
      if (mats.has(b.name)) return mats.get(b.name);
      const local = M3.pivotRot(b.pivot, b.rotation);
      const parent = b.parent && byName.get(b.parent) ? matOf(byName.get(b.parent)) : M3.ident();
      const m = M3.mul(parent, local);
      mats.set(b.name, m);
      return m;
    };
    const tw = parsed.tw || 64, th = parsed.th || 64;
    const faces = [];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];

    for (const b of bones) {
      const bm = matOf(b);
      for (const cube of (b.cubes || [])) {
        const inf = Array.isArray(cube.inflate) ? cube.inflate : [cube.inflate || 0, cube.inflate || 0, cube.inflate || 0];
        const o = cube.origin || [0, 0, 0], s = cube.size || [0, 0, 0];
        const x0 = o[0] - inf[0], y0 = o[1] - inf[1], z0 = o[2] - inf[2];
        const x1 = o[0] + s[0] + inf[0], y1 = o[1] + s[1] + inf[1], z1 = o[2] + s[2] + inf[2];
        let cm = bm;
        if (cube.rotation && cube.pivot) cm = M3.mul(bm, M3.pivotRot(cube.pivot, cube.rotation));
        // Bedrock model space is mirrored on X relative to the viewer.
        const P = (x, y, z) => { const p = M3.apply(cm, [x, y, z]); return [-p[0], p[1], p[2]]; };
        const c = [
          P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0),
          P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)
        ];
        for (const p of c) for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; }

        const w = x1 - x0, h = y1 - y0, d = z1 - z0;
        let uvRects;
        if (Array.isArray(cube.uv)) {
          const u = cube.uv[0], v = cube.uv[1];
          uvRects = {
            up: [u + d, v, w, d], down: [u + d + w, v, w, d],
            west: [u, v + d, d, h], north: [u + d, v + d, w, h],
            east: [u + d + w, v + d, d, h], south: [u + d + w + d, v + d, w, h]
          };
        } else if (cube.uv && typeof cube.uv === "object") {
          uvRects = {};
          for (const f of ["north", "south", "east", "west", "up", "down"]) {
            const fu = cube.uv[f];
            if (fu && Array.isArray(fu.uv)) uvRects[f] = [fu.uv[0], fu.uv[1], (fu.uv_size || [w, h])[0], (fu.uv_size || [w, h])[1]];
          }
        } else uvRects = {};

        // corner indices per face (outward winding) + uv corner order
        const defs = {
          north: [1, 0, 3, 2], south: [4, 5, 6, 7],
          west: [0, 4, 7, 3], east: [5, 1, 2, 6],
          up: [7, 6, 2, 3], down: [0, 1, 5, 4]
        };
        for (const f of Object.keys(defs)) {
          const rect = uvRects[f];
          if (!rect) continue;
          const [u, v, uw, vh] = rect;
          const uvs = [[u, v + vh], [u + uw, v + vh], [u + uw, v], [u, v]];
          const pts = defs[f].map(i => c[i]);
          // X-mirror flips winding, so negate the cross product to keep normals outward.
          const cr = cross(sub(pts[1], pts[0]), sub(pts[3], pts[0]));
          const n = [-cr[0], -cr[1], -cr[2]];
          faces.push({ pts, uvs: uvs.map(p => [p[0] / tw, p[1] / th]), n: norm(n), tw, th });
        }
      }
    }
    this.faces = faces;
    if (faces.length) {
      this.center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
      const radius = Math.max(4, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
      this.fitDist = radius / Math.sin(0.36) * 1.12;
      this.dist = this.fitDist;
    }
  }
  start() {
    if (this.running) return;
    this.running = true;
    this._lastT = performance.now();
    const loop = now => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this._lastT) / 1000);
      this._lastT = now;
      if (this.autoRotate && !this.dragging) this.yaw += dt * 0.55;
      this.render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  stop() { this.running = false; cancelAnimationFrame(this._raf); }
  render() {
    const cv = this.canvas, ctx = this.ctx;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth || 300, H = cv.clientHeight || 290;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!this.faces.length) return;
    ctx.imageSmoothingEnabled = false;

    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const rotOnly = p => {
      const x1 = cy * p[0] + sy * p[2], z1 = -sy * p[0] + cy * p[2];
      const y2 = cp * p[1] - sp * z1, z2 = sp * p[1] + cp * z1;
      return [x1, y2, z2];
    };
    const view = p => rotOnly([p[0] - this.center[0], p[1] - this.center[1], p[2] - this.center[2]]);
    const f = (H / 2) / Math.tan(0.36);
    const proj = p => {
      const d = this.dist - p[2];
      return [W / 2 + p[0] * f / d, H / 2 - p[1] * f / d, d];
    };
    const L = norm([0.45, 0.8, 0.55]);

    const draw = [];
    for (const face of this.faces) {
      const vp = face.pts.map(view);
      const n = rotOnly(face.n);
      const ctr = [(vp[0][0] + vp[1][0] + vp[2][0] + vp[3][0]) / 4, (vp[0][1] + vp[1][1] + vp[2][1] + vp[3][1]) / 4, (vp[0][2] + vp[1][2] + vp[2][2] + vp[3][2]) / 4];
      const toEye = [-ctr[0], -ctr[1], this.dist - ctr[2]];
      if (dot(n, toEye) <= 0) continue;
      const sp4 = vp.map(proj);
      if (sp4.some(p => p[2] <= 0.5)) continue;
      const bright = 0.5 + 0.5 * Math.max(0, dot(norm(n), L));
      draw.push({ sp: sp4, uvs: face.uvs, depth: this.dist - ctr[2], bright });
    }
    draw.sort((a, b) => b.depth - a.depth);

    for (const d of draw) {
      this._tri(ctx, d.sp[0], d.sp[1], d.sp[2], d.uvs[0], d.uvs[1], d.uvs[2], d.bright);
      this._tri(ctx, d.sp[0], d.sp[2], d.sp[3], d.uvs[0], d.uvs[2], d.uvs[3], d.bright);
    }
  }
  _tri(ctx, p0, p1, p2, t0, t1, t2, bright) {
    const img = this.tex;
    // expand the clip path ~0.6px from the centroid to hide seams between triangles
    const gx = (p0[0] + p1[0] + p2[0]) / 3, gy = (p0[1] + p1[1] + p2[1]) / 3;
    const ex = p => {
      const dx = p[0] - gx, dy = p[1] - gy, l = Math.hypot(dx, dy) || 1;
      return [p[0] + dx / l * 0.6, p[1] + dy / l * 0.6];
    };
    const q0 = ex(p0), q1 = ex(p1), q2 = ex(p2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
    ctx.closePath();
    ctx.clip();
    if (img) {
      const iw = img.width, ih = img.height;
      const u0 = t0[0] * iw, v0 = t0[1] * ih, u1 = t1[0] * iw, v1 = t1[1] * ih, u2 = t2[0] * iw, v2 = t2[1] * ih;
      const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (Math.abs(den) > 1e-6) {
        const a = ((p1[0] - p0[0]) * (v2 - v0) - (p2[0] - p0[0]) * (v1 - v0)) / den;
        const b = ((p1[1] - p0[1]) * (v2 - v0) - (p2[1] - p0[1]) * (v1 - v0)) / den;
        const c = ((p2[0] - p0[0]) * (u1 - u0) - (p1[0] - p0[0]) * (u2 - u0)) / den;
        const e = ((p2[1] - p0[1]) * (u1 - u0) - (p1[1] - p0[1]) * (u2 - u0)) / den;
        const tx = p0[0] - a * u0 - c * v0;
        const ty = p0[1] - b * u0 - e * v0;
        ctx.transform(a, b, c, e, tx, ty);
        ctx.drawImage(img, 0, 0);
      } else {
        ctx.fillStyle = "#8a2440"; ctx.fill();
      }
    } else {
      ctx.fillStyle = "#8a2440"; ctx.fill();
    }
    ctx.restore();
    if (bright < 0.98) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
      ctx.closePath();
      ctx.fillStyle = `rgba(8,5,12,${(1 - bright) * 0.72})`;
      ctx.fill();
      ctx.restore();
    }
  }
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

/* ============================================================
   7. APPLICATION UI
   ============================================================ */

let state = defaultState();
let deps = null;          // { templates, assets(bytes) }
let exporting = false;

function applyI18n() {
  document.documentElement.lang = LANG;
  $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $$("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
  $("#langId").classList.toggle("active", LANG === "id");
  $("#langEn").classList.toggle("active", LANG === "en");
}

function usedSlots(catId, exceptUid) {
  return new Set(state.cosmetics.filter(c => c.category === catId && c.uid !== exceptUid).map(c => c.slot));
}
function firstFreeSlot(catId, exceptUid) {
  const used = usedSlots(catId, exceptUid);
  for (let s = 1; s <= SLOTS_PER_CATEGORY; s++) if (!used.has(s)) return s;
  return null;
}
function cosmeticAt(catId, slot) {
  return state.cosmetics.find(c => c.category === catId && c.slot === slot);
}

function renderTabs() {
  const root = $("#catTabs");
  root.innerHTML = "";
  for (const cat of CATEGORIES) {
    const n = state.cosmetics.filter(c => c.category === cat.id).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cat-tab ${cat.id}` + (state.activeCat === cat.id ? " active" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", state.activeCat === cat.id ? "true" : "false");
    btn.innerHTML = `<svg class="ic"><use href="#${cat.icon}"/></svg><span>${esc(t("cat." + cat.id))}</span><span class="count">${n}</span>`;
    btn.addEventListener("click", () => { state.activeCat = cat.id; persist(); renderTabs(); renderGrid(); });
    root.appendChild(btn);
  }
}

function renderGrid() {
  const root = $("#slotGrid");
  root.innerHTML = "";
  const cat = CAT_BY_ID[state.activeCat];
  for (let s = 1; s <= SLOTS_PER_CATEGORY; s++) {
    const c = cosmeticAt(cat.id, s);
    if (!c) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot slot-empty";
      b.setAttribute("aria-label", t("slots.addAria", { n: s }));
      b.innerHTML = `<span class="slot-num">${String(s).padStart(2, "0")}</span>
        <svg class="ic"><use href="#i-plus"/></svg><span class="slot-label">${esc(t("action.add"))}</span>`;
      b.addEventListener("click", () => openEditor({ mode: "add", category: cat.id, slot: s }));
      root.appendChild(b);
    } else {
      const d = document.createElement("div");
      d.className = "slot slot-filled";
      d.style.setProperty("--cat", `var(--${cat.id})`);
      d.setAttribute("role", "button");
      d.tabIndex = 0;
      d.setAttribute("aria-label", `${c.name} — ${t("action.edit")}`);
      const thumb = c.icon
        ? `<img class="slot-thumb" src="${c.icon.dataUrl}" alt="" loading="lazy">`
        : `<span class="slot-thumb noimg"><svg class="ic"><use href="#i-image"/></svg></span>`;
      d.innerHTML = `
        <span class="slot-num">${String(s).padStart(2, "0")}</span>
        <span class="slot-cat-dot"></span>
        ${thumb}
        <span class="slot-name">${esc(c.name)}</span>
        ${c.animation ? `<span class="slot-anim"><svg class="ic"><use href="#i-film"/></svg>${esc(t("misc.animBadge"))}</span>` : ""}
        <span class="slot-actions">
          <button class="icon-btn" type="button" data-act="edit" title="${esc(t("action.edit"))}"><svg class="ic"><use href="#i-pencil"/></svg></button>
          <button class="icon-btn" type="button" data-act="dup" title="${esc(t("action.duplicate"))}"><svg class="ic"><use href="#i-copy"/></svg></button>
          <button class="icon-btn del" type="button" data-act="del" title="${esc(t("action.delete"))}"><svg class="ic"><use href="#i-trash"/></svg></button>
        </span>`;
      const openEdit = () => openEditor({ mode: "edit", cosmetic: c });
      d.addEventListener("click", e => { if (!e.target.closest("[data-act]")) openEdit(); });
      d.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !e.target.closest("[data-act]")) { e.preventDefault(); openEdit(); } });
      d.querySelector('[data-act="edit"]').addEventListener("click", e => { e.stopPropagation(); openEdit(); });
      d.querySelector('[data-act="dup"]').addEventListener("click", e => { e.stopPropagation(); duplicateCosmetic(c); });
      d.querySelector('[data-act="del"]').addEventListener("click", e => { e.stopPropagation(); deleteCosmetic(c); });
      root.appendChild(d);
    }
  }
  $("#emptyHint").hidden = state.cosmetics.length > 0;
}

function estimateSize() {
  let bytes = 0;
  if (deps) {
    for (const [k, v] of Object.entries(deps.assets)) if (k !== "logo_96.png") bytes += v.length * 1.0;
    for (const v of Object.values(deps.templates)) bytes += v.length;
  }
  for (const c of state.cosmetics) {
    bytes += (c.icon?.size || 0) + (c.texture?.size || 0);
    bytes += (c.model?.text?.length || 0) + (c.animation?.text?.length || 0);
    const nVar = 1 + (ARMOR_VALUES[CAT_BY_ID[c.category]?.slot] || []).length;
    bytes += nVar * 1900; // items + attachables + texture_data + lang overhead
  }
  return bytes;
}

function renderSidebar() {
  $("#statTotal").textContent = String(state.cosmetics.length);
  $("#statSize").textContent = "≈ " + fmtSize(estimateSize());
  renderValidation();
}

function renderValidation() {
  const list = $("#valList");
  const issues = validateProject(state);
  const errors = issues.filter(i => i.level === "error");
  const warns = issues.filter(i => i.level === "warn");
  list.innerHTML = "";
  const li = (cls, icon, text) => {
    const el = document.createElement("li");
    el.className = cls;
    el.innerHTML = `<svg class="ic"><use href="#${icon}"/></svg><span>${esc(text)}</span>`;
    list.appendChild(el);
  };
  if (!errors.length) {
    li("ok", "i-check", t("val.ready", { n: state.cosmetics.length }));
    li("ok", "i-check", t("val.filesOk"));
    li("ok", "i-check", t("val.slotsOk"));
    li("ok", "i-check", t("val.manifestOk"));
  } else {
    for (const e of errors.slice(0, 6)) li("err", "i-alert", t(e.key, e.vars));
    if (errors.length > 6) li("err", "i-alert", `+${errors.length - 6}…`);
  }
  for (const w of warns.slice(0, 2)) li("warn", "i-alert", t(w.key, w.vars));
  const disabled = exporting || errors.length > 0;
  $("#btnExport").disabled = disabled;
  $("#btnExportMobile").disabled = disabled;
}

function renderAll() {
  applyI18n();
  renderTabs();
  renderGrid();
  renderSidebar();
  $("#packName").value = SYSTEM_IDENTITY.name;
  $("#packDesc").value = SYSTEM_IDENTITY.description;
  $("#packAuthor").value = SYSTEM_IDENTITY.author;
}

/* ---------- cosmetic CRUD ---------- */

function duplicateCosmetic(c) {
  const slot = firstFreeSlot(c.category);
  if (slot === null) { toast(t("err.catFull", { cat: t("cat." + c.category) }), "warn"); return; }
  let name = c.name + " (2)", n = 3;
  const names = new Set(state.cosmetics.map(x => x.name));
  while (names.has(name)) name = `${c.name} (${n++})`;
  const copy = { ...c, uid: newUid(), slot, name, createdAt: Date.now() };
  state.cosmetics.push(copy);
  persist(); renderTabs(); renderGrid(); renderSidebar();
  toast(t("toast.duplicated", { slot }), "success");
}

function deleteCosmetic(c) {
  confirmModal({
    title: t("confirm.deleteTitle"),
    body: esc(t("confirm.deleteBody")),
    name: `${c.name} · ${t("cat." + c.category)} · ${t("misc.slot", { n: c.slot })}`,
    confirmLabel: t("action.delete"),
    onConfirm: () => {
      state.cosmetics = state.cosmetics.filter(x => x.uid !== c.uid);
      persist(); renderTabs(); renderGrid(); renderSidebar();
      toast(t("toast.deleted", { name: c.name }), "success");
    }
  });
}

/* ---------- file handling ---------- */

function readAsDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}
function readAsText(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsText(file);
  });
}
function imageDims(dataUrl) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => rej(new Error("pngInvalid"));
    img.src = dataUrl;
  });
}

async function ingestFile(kind, file) {
  if (file.size > MAX_FILE_BYTES) throw { key: "err.fileTooBig", vars: { name: file.name } };
  if (kind === "icon" || kind === "texture") {
    const isPng = file.type === "image/png" || /\.png$/i.test(file.name);
    if (!isPng) throw { key: "err.pngOnly", vars: { name: file.name } };
    const dataUrl = await readAsDataUrl(file);
    if (!dataUrl.startsWith("data:image/png")) throw { key: "err.pngOnly", vars: { name: file.name } };
    let dims;
    try { dims = await imageDims(dataUrl); } catch { throw { key: "err.pngInvalid", vars: { name: file.name } }; }
    return { name: file.name, size: file.size, dataUrl, w: dims.w, h: dims.h };
  }
  if (!/\.json$/i.test(file.name) && file.type !== "application/json") throw { key: "err.jsonOnly", vars: { name: file.name } };
  const text = await readAsText(file);
  if (kind === "model") {
    const p = parseModel(text); // throws Error with i18n code
    return { name: file.name, size: file.size, text, identifier: p.identifier, tw: p.tw, th: p.th, boneCount: p.boneCount, cubeCount: p.cubeCount, format: p.format };
  }
  const p = parseAnimation(text);
  return { name: file.name, size: file.size, text, anims: p.anims, controllers: p.controllers };
}

/* ---------- editor modal ---------- */

function openEditor({ mode, cosmetic, category, slot }) {
  const isEdit = mode === "edit";
  const draft = isEdit
    ? { ...cosmetic }
    : { uid: newUid(), name: "", category: category || state.activeCat, slot: slot ?? firstFreeSlot(category || state.activeCat), icon: null, texture: null, model: null, animation: null, createdAt: Date.now() };
  if (draft.slot == null) { toast(t("err.catFull", { cat: t("cat." + draft.category) }), "warn"); return; }

  const body = document.createElement("div");
  body.innerHTML = `
    <div class="editor-grid">
      <div class="editor-form">
        <label class="field">
          <span class="field-label">${esc(t("editor.name"))} <span class="req" style="color:var(--accent-2)">*</span></span>
          <input type="text" id="edName" maxlength="40" autocomplete="off" placeholder="${esc(t("editor.namePh"))}">
          <div class="char-count"><span id="edNameCount">0</span>/40</div>
        </label>
        <div class="form-row">
          <div class="field">
            <span class="field-label">${esc(t("editor.category"))}</span>
            <div class="seg" id="edCat"></div>
          </div>
          <label class="field">
            <span class="field-label">${esc(t("editor.slot"))}</span>
            <select id="edSlot"></select>
          </label>
        </div>
        <div id="edZones"></div>
        <div class="editor-errors" id="edErrors"></div>
      </div>
      <div class="editor-preview">
        <div class="preview-panel">
          <div class="preview-head">
            <span class="preview-title"><svg class="ic"><use href="#i-cube"/></svg>${esc(t("editor.preview"))}</span>
            <span class="preview-tools">
              <button class="icon-btn on" type="button" id="edRotate" title="${esc(t("editor.autoRotate"))}"><svg class="ic"><use href="#i-rotate"/></svg></button>
              <button class="icon-btn" type="button" id="edResetView" title="${esc(t("editor.resetView"))}"><svg class="ic"><use href="#i-refresh"/></svg></button>
            </span>
          </div>
          <div class="preview-canvas-wrap">
            <canvas id="previewCanvas"></canvas>
            <div class="preview-placeholder" id="edPreviewPh">
              <svg class="ic"><use href="#i-cube"/></svg>
              <span>${esc(t("editor.previewEmpty"))}</span>
            </div>
          </div>
          <p class="preview-hint">${esc(t("editor.previewHint"))}</p>
          <div class="preview-info" id="edPreviewInfo"></div>
        </div>
      </div>
    </div>`;

  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `
    <button class="btn ghost" type="button" data-act="cancel">${esc(t("action.cancel"))}</button>
    ${isEdit ? "" : `<button class="btn ghost" type="button" data-act="saveadd"><svg class="ic"><use href="#i-plus"/></svg>${esc(t("action.saveAdd"))}</button>`}
    <button class="btn primary" type="button" data-act="save"><svg class="ic"><use href="#i-check"/></svg>${esc(t("action.save"))}</button>`;

  let preview = null;
  const m = openModal({
    title: t(isEdit ? "editor.editTitle" : "editor.addTitle"),
    titleIcon: isEdit ? "i-pencil" : "i-plus",
    badge: `${t("cat." + draft.category)} · ${t("misc.slot", { n: draft.slot })}`,
    body, foot, size: "lg",
    onClose: () => { if (preview) preview.destroy(); }
  });
  const badgeEl = m.overlay.querySelector(".badge-slot");
  const updateBadge = () => { badgeEl.textContent = `${t("cat." + draft.category)} · ${t("misc.slot", { n: draft.slot })}`; };

  // name
  const nameInput = body.querySelector("#edName");
  nameInput.value = draft.name;
  const nameCount = body.querySelector("#edNameCount");
  nameCount.textContent = String(draft.name.length);
  nameInput.addEventListener("input", () => {
    draft.name = nameInput.value;
    nameCount.textContent = String(nameInput.value.length);
    nameInput.classList.remove("invalid");
  });

  // category segmented control
  const segRoot = body.querySelector("#edCat");
  function renderSeg() {
    segRoot.innerHTML = "";
    for (const cat of CATEGORIES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `seg-btn ${cat.id}` + (draft.category === cat.id ? " active" : "");
      b.innerHTML = `<svg class="ic"><use href="#${cat.icon}"/></svg><span>${esc(t("cat." + cat.id))}</span>`;
      b.addEventListener("click", () => {
        if (draft.category === cat.id) return;
        const free = firstFreeSlot(cat.id, isEdit ? draft.uid : undefined);
        if (free === null) { toast(t("err.catFull", { cat: t("cat." + cat.id) }), "warn"); return; }
        draft.category = cat.id;
        draft.slot = free;
        renderSeg(); renderSlotOptions(); updateBadge();
      });
      segRoot.appendChild(b);
    }
  }

  // slot select
  const slotSel = body.querySelector("#edSlot");
  function renderSlotOptions() {
    const used = usedSlots(draft.category, isEdit ? draft.uid : undefined);
    slotSel.innerHTML = "";
    for (let s = 1; s <= SLOTS_PER_CATEGORY; s++) {
      if (used.has(s)) continue;
      const o = document.createElement("option");
      o.value = String(s);
      o.textContent = t("misc.slot", { n: s });
      slotSel.appendChild(o);
    }
    slotSel.value = String(draft.slot);
  }
  slotSel.addEventListener("change", () => { draft.slot = Number(slotSel.value); updateBadge(); });
  renderSeg(); renderSlotOptions();

  // dropzones
  const zonesRoot = body.querySelector("#edZones");
  const zoneDefs = [
    { kind: "icon", icon: "i-image", required: true, hint: t("editor.iconHint"), accept: ".png,image/png" },
    { kind: "texture", icon: "i-image", required: true, hint: t("editor.textureHint"), accept: ".png,image/png" },
    { kind: "model", icon: "i-cube", required: true, hint: t("editor.modelHint"), accept: ".json,application/json" },
    { kind: "animation", icon: "i-film", required: false, hint: t("editor.animationHint"), accept: ".json,application/json" }
  ];
  const zoneEls = {};
  for (const def of zoneDefs) {
    const dz = document.createElement("label");
    dz.className = "dz";
    dz.dataset.kind = def.kind;
    dz.innerHTML = `
      <input type="file" accept="${def.accept}" tabindex="-1">
      <div class="dz-content"></div>`;
    zonesRoot.appendChild(dz);
    zoneEls[def.kind] = dz;
    const input = dz.querySelector("input");
    input.addEventListener("change", () => { if (input.files && input.files[0]) handleFile(def.kind, input.files[0]); input.value = ""; });
    dz.addEventListener("dragover", e => { e.preventDefault(); dz.classList.add("drag"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("drag"));
    dz.addEventListener("drop", e => {
      e.preventDefault(); dz.classList.remove("drag");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(def.kind, e.dataTransfer.files[0]);
    });
    renderZone(def);
  }

  function zoneInfo(kind, f) {
    if (kind === "icon" || kind === "texture") return `${f.w}×${f.h}px · ${fmtSize(f.size)}`;
    if (kind === "model") return `${esc(f.identifier)} · ${t("editor.geoInfo", { bones: f.boneCount, cubes: f.cubeCount, tw: f.tw, th: f.th })}`;
    const names = [...(f.anims || []), ...(f.controllers || [])].map(x => x.split(".").pop()).join(", ");
    return `${t("editor.animInfo", { n: (f.anims?.length || 0) + (f.controllers?.length || 0) })} · ${esc(names.slice(0, 48))} · ${fmtSize(f.size)}`;
  }
  function renderZone(def) {
    const dz = zoneEls[def.kind];
    const content = dz.querySelector(".dz-content");
    const f = draft[def.kind];
    dz.classList.toggle("filled", !!f);
    dz.classList.remove("error");
    if (!f) {
      content.innerHTML = `
        <div class="dz-empty">
          <svg class="ic"><use href="#${def.icon}"/></svg>
          <div>
            <div class="dz-title">${esc(t("editor." + def.kind))} ${def.required ? '<span class="req">*</span>' : `<span class="opt-tag">${esc(t("editor.optional"))}</span>`}</div>
            <div class="dz-hint">${esc(def.hint)} — ${esc(t("editor.dropHint"))}</div>
          </div>
        </div>`;
    } else {
      const thumb = (def.kind === "icon" || def.kind === "texture")
        ? `<img class="dz-thumb" src="${f.dataUrl}" alt="">`
        : `<span class="dz-thumb"><svg class="ic"><use href="#${def.icon}"/></svg></span>`;
      content.innerHTML = `
        <div class="dz-file">
          ${thumb}
          <div class="dz-meta">
            <div class="dz-name">${esc(f.name)}</div>
            <div class="dz-info">${zoneInfo(def.kind, f)}</div>
          </div>
          <button class="dz-remove" type="button" title="${esc(t("editor.remove"))}"><svg class="ic"><use href="#i-x"/></svg></button>
        </div>
        ${def.kind === "icon" && draft.texture ? `<button class="dz-quick" type="button" data-quick="tex"><svg class="ic"><use href="#i-image"/></svg>${esc(t("editor.useTexture"))}</button>` : ""}`;
      content.querySelector(".dz-remove").addEventListener("click", e => {
        e.preventDefault(); e.stopPropagation();
        draft[def.kind] = null;
        renderZone(def);
        if (def.kind === "texture") renderZone(zoneDefs[0]); // refresh "use texture" quick action
        refreshPreview();
      });
      const quick = content.querySelector('[data-quick="tex"]');
      if (quick) quick.addEventListener("click", e => {
        e.preventDefault(); e.stopPropagation();
        if (!draft.texture) return;
        draft.icon = { ...draft.texture };
        renderZone(zoneDefs[0]); refreshPreview();
      });
    }
  }

  async function handleFile(kind, file) {
    const def = zoneDefs.find(z => z.kind === kind);
    try {
      draft[kind] = await ingestFile(kind, file);
      renderZone(def);
      if (kind === "icon") renderZone(zoneDefs[0]);
      if (kind === "texture" && !draft.icon) renderZone(zoneDefs[0]); // show quick action
      if (kind === "texture") renderZone(zoneDefs[1]);
      refreshPreview();
    } catch (e2) {
      const key = e2 && e2.key ? e2.key : "err." + (e2 && e2.message ? e2.message : "pngInvalid");
      const msg = t(key, (e2 && e2.vars) || { name: file.name });
      zoneEls[kind].classList.add("error");
      toast(msg, "error");
    }
  }

  // preview
  const canvas = body.querySelector("#previewCanvas");
  preview = new ModelPreview(canvas);
  const ph = body.querySelector("#edPreviewPh");
  const infoRoot = body.querySelector("#edPreviewInfo");
  function refreshPreview() {
    const hasModel = !!draft.model;
    ph.style.display = hasModel ? "none" : "flex";
    infoRoot.innerHTML = "";
    if (hasModel) {
      let parsed = null;
      try { parsed = parseModel(draft.model.text); } catch { /* invalid -> placeholder */ }
      if (parsed) {
        preview.setModel(parsed, draft.texture ? draft.texture.dataUrl : null);
        infoRoot.innerHTML = `
          <span class="pi"><svg class="ic"><use href="#i-cube"/></svg><code>${esc(parsed.identifier)}</code></span>
          <span class="pi"><svg class="ic"><use href="#i-grid"/></svg>${esc(t("editor.geoInfo", { bones: parsed.boneCount, cubes: parsed.cubeCount, tw: parsed.tw, th: parsed.th }))}</span>
          ${draft.animation ? `<span class="pi"><svg class="ic"><use href="#i-film"/></svg>${esc(t("editor.animInfo", { n: (draft.animation.anims?.length || 0) + (draft.animation.controllers?.length || 0) }))}</span>` : ""}`;
      } else {
        preview.setModel(null, null);
        ph.style.display = "flex";
      }
    } else preview.setModel(null, null);
  }
  body.querySelector("#edRotate").addEventListener("click", e => {
    preview.autoRotate = !preview.autoRotate;
    e.currentTarget.classList.toggle("on", preview.autoRotate);
  });
  body.querySelector("#edResetView").addEventListener("click", () => preview.resetView());
  refreshPreview();
  preview.start();

  // errors + save
  const errBox = body.querySelector("#edErrors");
  function validateDraft() {
    const errs = [];
    if (!draft.name.trim()) errs.push(t("err.nameRequired"));
    const used = usedSlots(draft.category, isEdit ? draft.uid : undefined);
    if (used.has(draft.slot)) errs.push(t("err.slotTaken"));
    if (!draft.icon) errs.push(t("err.iconRequired"));
    if (!draft.texture) errs.push(t("err.textureRequired"));
    if (!draft.model) errs.push(t("err.modelRequired"));
    else { try { parseModel(draft.model.text); } catch (e2) { errs.push(t("err." + e2.message)); } }
    if (draft.animation) { try { parseAnimation(draft.animation.text); } catch (e2) { errs.push(t("err." + e2.message)); } }
    return errs;
  }
  function commit() {
    draft.name = draft.name.trim();
    if (isEdit) {
      const i = state.cosmetics.findIndex(x => x.uid === draft.uid);
      if (i >= 0) state.cosmetics[i] = { ...draft };
    } else state.cosmetics.push({ ...draft });
    persist(); renderTabs(); renderGrid(); renderSidebar();
  }
  function trySave(addAnother) {
    const errs = validateDraft();
    if (errs.length) {
      errBox.classList.add("show");
      errBox.innerHTML = `<ul>${errs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
      if (!draft.name.trim()) nameInput.classList.add("invalid");
      return;
    }
    errBox.classList.remove("show");
    commit();
    toast(t(isEdit ? "toast.updated" : "toast.added", { name: draft.name, slot: draft.slot }), "success");
    if (addAnother) {
      const next = firstFreeSlot(draft.category);
      if (next === null) { m.close(); toast(t("err.catFull", { cat: t("cat." + draft.category) }), "warn"); return; }
      // reset form in place for the next cosmetic
      draft.uid = newUid(); draft.name = ""; draft.slot = next;
      draft.icon = null; draft.texture = null; draft.model = null; draft.animation = null;
      draft.createdAt = Date.now();
      nameInput.value = ""; nameCount.textContent = "0";
      renderSlotOptions(); updateBadge();
      for (const def of zoneDefs) renderZone(def);
      refreshPreview();
      nameInput.focus();
    } else m.close();
  }
  m.footEl.querySelector('[data-act="cancel"]').addEventListener("click", m.close);
  m.footEl.querySelector('[data-act="save"]').addEventListener("click", () => trySave(false));
  const saveAdd = m.footEl.querySelector('[data-act="saveadd"]');
  if (saveAdd) saveAdd.addEventListener("click", () => trySave(true));
  nameInput.addEventListener("keydown", e => { if (e.key === "Enter") trySave(false); });
}

/* ---------- export flow ---------- */

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function runExport() {
  if (exporting) return;
  const issues = validateProject(state);
  const errors = issues.filter(i => i.level === "error");
  if (errors.length) {
    renderValidation();
    toast(t("toast.fixErrors", { n: errors.length }), "error");
    return;
  }
  exporting = true;
  renderValidation();
  const exportBtns = [$("#btnExport"), $("#btnExportMobile")];
  const oldHtml = exportBtns[0].innerHTML;
  exportBtns.forEach(b => { b.innerHTML = `<span class="spinner"></span><span>${esc(t("export.working"))}</span>`; });

  const stepsDef = [
    { id: "validate", label: t("prog.validate") },
    { id: "rp", label: t("prog.rp") },
    { id: "bp", label: t("prog.bp") },
    { id: "zip", label: t("prog.zip") },
    { id: "done", label: t("prog.done") }
  ];
  const body = document.createElement("div");
  body.innerHTML = `
    <ul class="prog-steps">${stepsDef.map((s, i) => `<li data-step="${s.id}"><span class="st">${i + 1}</span><span>${esc(s.label)}</span></li>`).join("")}</ul>
    <div class="prog-bar-wrap">
      <div class="prog-bar"><div class="prog-bar-fill" id="progFill"></div></div>
      <div class="prog-pct" id="progPct">0%</div>
    </div>
    <div class="prog-result" id="progResult">
      <div class="file-name" id="progFile"></div>
      <div class="file-size" id="progSize"></div>
      <div class="install-note">${esc(t("prog.install"))}</div>
    </div>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn primary" type="button" data-act="done" disabled>${esc(t("action.done"))}</button>`;
  const m = openModal({ title: t("prog.title"), titleIcon: "i-package", body, foot, size: "sm", dismissable: false });
  const doneBtn = m.footEl.querySelector('[data-act="done"]');
  doneBtn.addEventListener("click", m.close);

  const stepEl = id => m.bodyEl.querySelector(`[data-step="${id}"]`);
  const setStep = (id, cls) => {
    const el = stepEl(id);
    el.classList.remove("active", "done", "fail");
    if (cls) el.classList.add(cls);
    if (cls === "done") el.querySelector(".st").innerHTML = '<svg class="ic"><use href="#i-check"/></svg>';
    if (cls === "active") el.querySelector(".st").innerHTML = '<span class="spinner accent" style="width:12px;height:12px;border-width:2px"></span>';
    if (cls === "fail") el.querySelector(".st").innerHTML = '<svg class="ic"><use href="#i-x"/></svg>';
  };
  const setProgress = pct => {
    m.bodyEl.querySelector("#progFill").style.width = pct + "%";
    m.bodyEl.querySelector("#progPct").textContent = Math.round(pct) + "%";
  };

  try {
    setStep("validate", "active");
    await nextFrame(); await sleep(120);
    const built = buildAddon(state, deps);
    setStep("validate", "done");

    const zip = new JSZip();
    const rpFiles = built.files.filter(f => f.path.startsWith(built.packSlug + "_RP/") || f.path.includes("_RP/"));
    const bpFiles = built.files.filter(f => !rpFiles.includes(f));

    setStep("rp", "active");
    await nextFrame();
    for (const f of rpFiles) zip.file(f.path, f.data, { compression: f.path.endsWith(".png") ? "STORE" : "DEFLATE" });
    await sleep(140);
    setStep("rp", "done");

    setStep("bp", "active");
    await nextFrame();
    for (const f of bpFiles) zip.file(f.path, f.data, { compression: f.path.endsWith(".png") ? "STORE" : "DEFLATE" });
    await sleep(140);
    setStep("bp", "done");

    setStep("zip", "active");
    const blob = await zip.generateAsync(
      { type: "blob", mimeType: "application/octet-stream", compression: "DEFLATE", compressionOptions: { level: 6 } },
      meta => setProgress(meta.percent)
    );
    setProgress(100);
    setStep("zip", "done");

    const filename = `${built.packSlug}.mcaddon`;
    downloadBlob(blob, filename);
    setStep("done", "done");
    m.bodyEl.querySelector("#progFile").textContent = filename;
    m.bodyEl.querySelector("#progSize").textContent = fmtSize(blob.size) + " · " + built.files.length + " files";
    m.bodyEl.querySelector("#progResult").classList.add("show");
    doneBtn.disabled = false;
    m.entry.dismissable = true;
    toast(t("toast.exported", { file: filename, size: fmtSize(blob.size) }), "success", 6000);
  } catch (e) {
    console.error(e);
    const active = m.bodyEl.querySelector(".prog-steps li.active");
    if (active) setStep(active.dataset.step, "fail");
    m.entry.dismissable = true;
    doneBtn.disabled = false;
    toast(t("toast.exportFail", { msg: e && e.message ? e.message : String(e) }), "error", 7000);
  } finally {
    exporting = false;
    exportBtns.forEach(b => { b.innerHTML = oldHtml; });
    renderValidation();
  }
}

/* ---------- manifest viewer ---------- */

function highlightJson(obj) {
  const json = esc(JSON.stringify(obj, null, 2));
  return json
    .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/: (&quot;.*?&quot;)/g, ': <span class="s">$1</span>')
    .replace(/: (\d+)/g, ': <span class="n">$1</span>');
}

function openManifestEditor() {
  const body = document.createElement("div");
  body.innerHTML = `
    <div class="manifest-tabs">
      <button class="manifest-tab active" type="button" data-m="bp">${esc(t("manifest.bp"))}</button>
      <button class="manifest-tab" type="button" data-m="rp">${esc(t("manifest.rp"))}</button>
      <span class="mf-custom" id="mfCustom" hidden><svg class="ic"><use href="#i-pencil"/></svg>${esc(t("manifest.customBadge"))}</span>
    </div>
    <div class="mf-grid">
      <div class="mf-form">
        <label class="field locked"><span class="field-label"><svg class="ic lock-ic"><use href="#i-shield"/></svg>${esc(t("manifest.name"))}</span>
          <input type="text" id="mfName" readonly tabindex="-1" aria-readonly="true"></label>
        <label class="field locked"><span class="field-label"><svg class="ic lock-ic"><use href="#i-shield"/></svg>${esc(t("manifest.desc"))}</span>
          <textarea id="mfDesc" rows="2" readonly tabindex="-1" aria-readonly="true"></textarea></label>
        <label class="field locked"><span class="field-label"><svg class="ic lock-ic"><use href="#i-shield"/></svg>${esc(t("manifest.authors"))}</span>
          <input type="text" id="mfAuthors" readonly tabindex="-1" aria-readonly="true"></label>
        <p class="mini-note" style="margin:-4px 0 12px"><svg class="ic"><use href="#i-shield"/></svg>${esc(t("manifest.identityLocked"))}</p>
        <div class="form-row">
          <div class="field"><span class="field-label">${esc(t("manifest.version"))}</span><div class="ver-trio" id="mfVer"></div></div>
          <div class="field"><span class="field-label">min_engine_version</span><div class="ver-trio" id="mfEng"></div></div>
        </div>
        <div class="mf-uuid">
          <div class="mf-uuid-head"><svg class="ic"><use href="#i-shield"/></svg><span>${esc(t("manifest.uuid"))}</span></div>
          <code id="mfUuid"></code>
          <button class="btn ghost sm" type="button" id="mfRegen"><svg class="ic"><use href="#i-refresh"/></svg>${esc(t("manifest.regenUuid"))}</button>
        </div>
        <div class="mf-locked">
          <div class="mf-locked-head"><svg class="ic"><use href="#i-shield"/></svg>${esc(t("manifest.locked"))}</div>
          <ul id="mfLocked"></ul>
          <p class="mini-note">${esc(t("manifest.lockedNote"))}</p>
        </div>
        <button class="btn ghost sm block" type="button" id="mfReset"><svg class="ic"><use href="#i-refresh"/></svg>${esc(t("manifest.resetProject"))}</button>
      </div>
      <div class="mf-preview">
        <div class="preview-title" style="margin-bottom:8px"><svg class="ic"><use href="#i-code"/></svg>${esc(t("manifest.livePreview"))}</div>
        <pre class="manifest-pre" id="manifestPre"></pre>
      </div>
    </div>
    <p class="mini-note"><svg class="ic"><use href="#i-info"/></svg>${esc(t("manifest.note"))}</p>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn primary" type="button" data-act="done"><svg class="ic"><use href="#i-check"/></svg>${esc(t("action.done"))}</button>`;
  const m = openModal({ title: t("manifest.editTitle"), titleIcon: "i-pencil", body, foot, size: "lg" });
  let pack = "bp";
  const $id = id => body.querySelector("#" + id);

  function verTrio(root, value, onChange) {
    root.innerHTML = "";
    value.forEach((n, i) => {
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.max = "9999"; inp.value = String(n);
      inp.setAttribute("aria-label", ["major", "minor", "patch"][i]);
      inp.addEventListener("input", () => {
        const arr = [...root.querySelectorAll("input")].map(x => Math.max(0, Math.min(9999, parseInt(x.value, 10) || 0)));
        onChange(arr);
      });
      root.appendChild(inp);
    });
  }
  function refresh() {
    const { bp, rp } = makeManifests(state);
    $id("manifestPre").innerHTML = highlightJson(pack === "bp" ? bp : rp);
    $id("mfCustom").hidden = !effectiveManifest(state, pack).custom;
  }
  function load() {
    const e = effectiveManifest(state, pack);
    $id("mfName").value = e.name;
    $id("mfDesc").value = e.description;
    $id("mfAuthors").value = e.authors.join(", ");
    verTrio($id("mfVer"), e.version, arr => setOv("version", arr));
    verTrio($id("mfEng"), e.minEngine, arr => setOv("minEngine", arr));
    $id("mfUuid").textContent = pack === "bp" ? state.uuids.bpHeader : state.uuids.rpHeader;
    const man = pack === "bp" ? makeManifests(state).bp : makeManifests(state).rp;
    const locked = ["format_version: 2"];
    for (const mod of man.modules) locked.push(`${mod.type}${mod.entry ? " → " + mod.entry : ""} · ${mod.uuid.slice(0, 8)}…`);
    if (man.dependencies) for (const d of man.dependencies)
      locked.push(d.module_name ? `${d.module_name} ${d.version}` : `dependensi RP · ${String(d.uuid).slice(0, 8)}… · v${d.version.join(".")}`);
    $id("mfLocked").innerHTML = locked.map(x => `<li><svg class="ic"><use href="#i-shield"/></svg><code>${esc(x)}</code></li>`).join("");
    refresh();
  }
  function setOv(field, value) {
    state.manifests = state.manifests || { bp: {}, rp: {} };
    state.manifests[pack] = state.manifests[pack] || {};
    state.manifests[pack][field] = value;
    persist(); renderSidebar(); refresh();
  }
  // identity fields are read-only (system-locked); no listeners attached
  $id("mfRegen").addEventListener("click", () => {
    confirmModal({
      title: t("manifest.regenConfirmTitle"),
      body: esc(t("manifest.regenConfirmBody")),
      confirmLabel: t("manifest.regenUuid"),
      onConfirm: () => {
        if (pack === "bp") { state.uuids.bpHeader = uuid4(); state.uuids.bpData = uuid4(); state.uuids.bpScript = uuid4(); }
        else { state.uuids.rpHeader = uuid4(); state.uuids.rpModule = uuid4(); }
        persist(); renderSidebar(); load();
        toast(t("toast.uuidRegen", { pack: pack.toUpperCase() }), "success");
      }
    });
  });
  $id("mfReset").addEventListener("click", () => {
    state.manifests[pack] = {};
    persist(); renderSidebar(); load();
    toast(t("manifest.resetDone"), "success", 2200);
  });
  body.querySelectorAll(".manifest-tab").forEach(btn => btn.addEventListener("click", () => {
    body.querySelectorAll(".manifest-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    pack = btn.dataset.m;
    load();
  }));
  m.footEl.querySelector('[data-act="done"]').addEventListener("click", m.close);
  load();
}

/* ---------- help ---------- */

function openHelpModal() {
  const rows = CATEGORIES.map(c =>
    `<tr><td>${esc(t("cat." + c.id))}</td><td><code>${c.armorSlot}</code></td><td>${ARMOR_VALUES[c.slot].map(p => "_p" + p).join(", ")}</td></tr>`).join("");
  const body = `
    <div class="help-section"><h3><svg class="ic"><use href="#i-sparkles"/></svg>${esc(t("help.h1"))}</h3>
      <p>${t("help.p1")}</p><p>${t("help.p2")}</p></div>
    <div class="help-section"><h3><svg class="ic"><use href="#i-package"/></svg>${esc(t("help.h2"))}</h3>
      <ol><li>${t("help.s1")}</li><li>${t("help.s2")}</li><li>${t("help.s3")}</li><li>${t("help.s4")}</li></ol></div>
    <div class="help-section"><h3><svg class="ic"><use href="#i-shield"/></svg>${esc(t("help.h3"))}</h3>
      <table class="help-table"><thead><tr><th>${esc(t("help.thCat"))}</th><th>${esc(t("help.thSlot"))}</th><th>${esc(t("help.thVar"))}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="help-section"><h3><svg class="ic"><use href="#i-shield"/></svg>${esc(t("help.h4"))}</h3><p>${t("help.p3")}</p></div>
    <div class="help-section"><h3><svg class="ic"><use href="#i-globe"/></svg>${esc(t("help.h5"))}</h3><p>${t("help.p4")}</p><p>${t("help.p5")}</p></div>
    <div class="help-section"><h3><svg class="ic"><use href="#i-pencil"/></svg>${esc(t("help.h6"))}</h3><p>${t("help.p6")}</p></div>`;
  openModal({ title: t("help.title"), titleIcon: "i-help", body, size: "md" });
}

/* ---------- events & boot ---------- */

function bindEvents() {
  $("#langId").addEventListener("click", () => setLang("id"));
  $("#langEn").addEventListener("click", () => setLang("en"));
  $("#btnHelp").addEventListener("click", openHelpModal);
  $("#btnManifest").addEventListener("click", openManifestEditor);
  $("#btnReset").addEventListener("click", () => {
    confirmModal({
      title: t("confirm.resetTitle"),
      body: esc(t("confirm.resetBody")),
      confirmLabel: t("action.reset"),
      onConfirm: () => {
        const lang = state.lang;
        state = defaultState();
        state.lang = lang; LANG = lang;
        persistNow(); renderAll();
        toast(t("toast.reset"), "success");
      }
    });
  });
  // Pack identity is system-locked: the project panel is display-only (read-only inputs).
  $("#btnExport").addEventListener("click", runExport);
  $("#btnExportMobile").addEventListener("click", runExport);
  $("#btnAddMobile").addEventListener("click", () => {
    const slot = firstFreeSlot(state.activeCat);
    if (slot === null) { toast(t("err.catFull", { cat: t("cat." + state.activeCat) }), "warn"); return; }
    openEditor({ mode: "add", category: state.activeCat, slot });
  });
  $$(".copy-cmd").forEach(btn => btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.cmd); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = btn.dataset.cmd; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    toast(t("action.copied"), "success", 1600);
  }));
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearTimeout(saveStateTimer); persistNow(); } });
}

function setLang(lang) {
  if (LANG === lang) return;
  LANG = lang; state.lang = lang;
  while (modalStack.length) modalStack[modalStack.length - 1].close();
  persist(); renderAll();
  toast(t("toast.langChanged"), "info", 2200);
}

function decodeDeps() {
  const templates = (typeof XYRA_TEMPLATES !== "undefined" && XYRA_TEMPLATES) || {};
  const rawAssets = (typeof XYRA_ASSETS !== "undefined" && XYRA_ASSETS) || {};
  const assets = {};
  for (const [k, b64] of Object.entries(rawAssets)) assets[k] = b64ToBytes(b64);
  return { templates, assets };
}

async function boot() {
  deps = decodeDeps();
  state = await loadState();
  LANG = state.lang;
  // Use embedded brand art so the UI is intact even in sandboxed/file previews.
  const logoB64 = (typeof XYRA_ASSETS !== "undefined" && XYRA_ASSETS["logo_96.png"]) || null;
  if (logoB64) {
    const uri = "data:image/png;base64," + logoB64;
    $("#brandLogo").src = uri;
    let fav = document.querySelector('link[rel="icon"]');
    if (fav) fav.href = uri;
  }
  bindEvents();
  renderAll();
  setSaveIndicator("saved");
  // expose a tiny debug/test API (harmless, handy for automated smoke tests)
  window.XyraApp = {
    get state() { return state; },
    setLang, openEditor, openManifestEditor, runExport, buildAddon: () => buildAddon(state, deps),
    validate: () => validateProject(state), toast
  };
}

if (isBrowser) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}

/* node.js exports for automated tests */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    NS, SLOTS_PER_CATEGORY, CATEGORIES, ARMOR_VALUES, PACK_VERSION, MIN_ENGINE,
    slugify, parseModel, rewriteModel, parseAnimation, rewriteAnimations,
    assignIds, makeManifests, buildAddon, validateProject, buildRegistryFile, buildLangFile,
    defaultState, b64ToBytes, dataUrlToBytes, ModelPreview, M3,
    effectiveManifest, validVer, manifestOverrides, SYSTEM_IDENTITY
  };
}
