/* ============================================================
   SkinCore Generator — Skin Add-on builder for Minecraft Bedrock
   100% client-side. Infinity slots. System-managed manifests.
   ============================================================ */
"use strict";

const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

/* ---------------- 1. helpers ---------------- */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function fmtSize(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}
function uuid4() {
  if (isBrowser && crypto?.randomUUID) return crypto.randomUUID();
  const b = new Uint8Array(16);
  if (isBrowser && crypto?.getRandomValues) crypto.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function newUid() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function slugify(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "skincore";
}
function b64ToBytes(b64) {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function dataUrlToBytes(dataUrl) { return b64ToBytes(String(dataUrl).split(",")[1] || ""); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function nextFrame() { return new Promise(r => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => r()) : setTimeout(r, 16))); }
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

/* ---------------- 2. constants ---------------- */
const NS = "skincore";
const MAX_FILE = 4 * 1024 * 1024;
const PACK_VERSION = [1, 0, 0];
const MIN_ENGINE = [1, 26, 0];
const SYSTEM_IDENTITY = {
  name: "SkinCore Pack",
  description: "Redefine Your Character. Beyond Vanilla.",
  author: "SkinCore Generator"
};
const SCRIPT_DEPS = [
  { module_name: "@minecraft/server", version: "2.11.0" },
  { module_name: "@minecraft/server-ui", version: "2.3.0" }
];
const BP_DIR = "SkinCore_BP", RP_DIR = "SkinCore_RP";

/* ---------------- 3. i18n ---------------- */
const I18N = {
  id: {
    "app.tagline": "Redefine Your Character. Beyond Vanilla.",
    "app.help": "Bantuan", "app.export": "Ekspor .mcaddon",
    "save.saved": "Tersimpan", "save.saving": "Menyimpan…", "save.error": "Gagal menyimpan",
    "project.title": "Proyek Add-on", "project.name": "Nama Pack", "project.desc": "Deskripsi", "project.author": "Pembuat",
    "project.manifestNote": "Manifest & UUID dikelola penuh oleh sistem dan tidak dapat diubah. Struktur mengikuti standar Minecraft Bedrock.",
    "project.viewManifest": "Lihat Manifest", "project.reset": "Reset Proyek",
    "stats.title": "Ringkasan", "stats.skins": "Skin", "stats.wide": "Wide", "stats.slim": "Slim", "stats.size": "Estimasi",
    "val.title": "Validasi",
    "val.okStructure": "Struktur BP + RP standar Bedrock",
    "val.okManifest": "Manifest & UUID dibuat otomatis",
    "val.okGeo": "Model SkinCoreWide & SkinCoreSlim disertakan",
    "val.noSkins": "Belum ada skin — tambahkan minimal satu.",
    "val.noName": "Skin #{slot}: nama belum diisi.",
    "val.noTexture": "Skin \"{name}\": texture wajib diunggah.",
    "val.badTexture": "Skin \"{name}\": dimensi texture tidak standar ({w}×{h}).",
    "val.badModel": "Skin \"{name}\": file model bukan geometry JSON yang valid.",
    "val.badAnim": "Skin \"{name}\": file animation bukan JSON animasi yang valid.",
    "val.dupName": "Nama skin duplikat: \"{name}\".",
    "val.hdTexture": "Skin \"{name}\": texture HD {w}×{h} (didukung, ukuran file lebih besar).",
    "val.missingBones": "Skin \"{name}\": model kustom kekurangan bone standar (head/body) — preview mungkin tidak lengkap.",
    "val.manySkins": "{n} skin dalam satu add-on — waktu impor di Minecraft bisa lebih lama.",
    "grid.searchPh": "Cari skin…", "grid.add": "Tambah Skin",
    "grid.count": "{n} skin", "grid.countFiltered": "{n} dari {total} skin",
    "grid.noMatch": "Tidak ada skin yang cocok dengan pencarian.",
    "card.preview": "Preview", "card.edit": "Edit", "card.delete": "Hapus",
    "card.standard": "Geo standar", "card.model": "Model kustom", "card.anim": "Animasi",
    "empty.title": "Belum ada skin",
    "empty.body": "Tambahkan skin pertama Anda: unggah texture, pilih ukuran wide/slim, dan biarkan SkinCore membangun add-on Bedrock lengkap secara otomatis.",
    "editor.addTitle": "Tambah Skin", "editor.editTitle": "Edit Skin",
    "editor.name": "Nama Skin", "editor.namePh": "mis. Knight Crimson",
    "editor.size": "Ukuran Badan", "editor.wide": "Wide (Steve)", "editor.slim": "Slim (Alex)",
    "editor.texture": "Texture Skin", "editor.model": "Model", "editor.animation": "Animation",
    "editor.optional": "opsional", "editor.required": "wajib",
    "editor.dzTexture": "Unggah texture skin (PNG)", "editor.dzTextureSub": "64×64, 64×32, atau HD (128–2048) · wajib",
    "editor.dzModel": "Unggah model kustom (.geo.json)", "editor.dzModelSub": "Kosongkan untuk memakai SkinCoreWide/Slim",
    "editor.dzAnim": "Unggah animation (.animation.json)", "editor.dzAnimSub": "Animasi idle kustom · opsional",
    "editor.previewHint": "Seret untuk memutar · scroll untuk zoom",
    "editor.fileInfo": "Informasi File",
    "editor.save": "Simpan", "editor.saveAdd": "Simpan + Tambah Lagi", "editor.delete": "Hapus", "editor.cancel": "Batal",
    "editor.errName": "Nama skin wajib diisi.",
    "editor.errTexture": "Texture skin wajib diunggah (PNG).",
    "editor.errModel": "Model tidak valid: {msg}",
    "editor.errAnim": "Animation tidak valid: {msg}",
    "editor.saved": "Skin \"{name}\" diperbarui.", "editor.added": "Skin \"{name}\" ditambahkan di slot #{slot}.",
    "editor.deleted": "Skin \"{name}\" dihapus.",
    "editor.badFile": "Format file tidak didukung untuk {kind}.", "editor.tooBig": "File melebihi batas 4 MB.",
    "preview.title": "Preview Skin", "preview.slot": "Slot / Variant", "preview.size": "Ukuran",
    "preview.texture": "Texture", "preview.model": "Model", "preview.animation": "Animation",
    "preview.none": "—", "preview.hint": "Seret untuk memutar · scroll untuk zoom",
    "manifest.title": "Manifest (Sistem)", "manifest.bp": "Behavior Pack", "manifest.rp": "Resource Pack",
    "manifest.note": "Manifest bersifat sistem: nama, deskripsi, pembuat, versi, UUID, modul & dependensi dibuat otomatis dan tidak dapat diubah pengguna. UUID tetap sama antar-ekspor agar add-on ter-update, bukan terduplikat.",
    "manifest.copy": "Salin JSON", "manifest.copied": "JSON manifest disalin.",
    "export.title": "Ekspor Add-on", "export.checking": "Memvalidasi proyek…",
    "export.step1": "Mengumpulkan aset & texture", "export.step2": "Membangun Behavior Pack",
    "export.step3": "Membangun Resource Pack", "export.step4": "Mengompresi .mcaddon", "export.step5": "Menyelesaikan paket",
    "export.done": "Add-on siap!", "export.doneBody": "Impor file .mcaddon ke Minecraft Bedrock, aktifkan BP & RP di dunia, lalu buka Mirror dengan perintah /skincore:menu.",
    "export.files": "{n} file", "export.size": "Ukuran", "export.download": "Unduh .mcaddon", "export.again": "Unduh Lagi", "export.close": "Tutup",
    "export.errTitle": "Ekspor dibatalkan", "export.errBody": "Perbaiki masalah berikut sebelum ekspor:",
    "help.title": "Bantuan & Panduan",
    "help.h1": "1. Membuat skin", "help.p1": "Klik <b>Tambah Skin</b> atau kartu (+). Isi nama, pilih ukuran <b>Wide</b> (lengan 4px, model Steve) atau <b>Slim</b> (lengan 3px, model Alex), lalu unggah <b>texture PNG</b>. Model & animation bersifat opsional.",
    "help.h2": "2. Slot infinity", "help.p2": "Tidak ada batas jumlah skin. Setiap skin mendapat nomor slot (= variant Minecraft) otomatis dan berurutan. Menghapus skin akan menomori ulang slot agar tetap rapat. Gunakan kolom pencarian untuk menelusuri koleksi besar.",
    "help.h3": "3. Model & animasi kustom", "help.p3": "Unggah <code>.geo.json</code> untuk mengganti geometri bawaan skin tersebut; identifier diubah otomatis menjadi <code>geometry.skincore_&lt;slot&gt;</code>. Unggah <code>.animation.json</code> untuk animasi idle kustom yang hanya aktif saat skin itu dipakai (<code>query.variant == slot</code>). Model bawaan <code>SkinCoreWide.geo.json</code> & <code>SkinCoreSlim.geo.json</code> selalu disertakan dalam ekspor.",
    "help.h4": "4. Cara kerja di Minecraft", "help.p4": "Add-on menimpa entitas <code>minecraft:player</code>: tag <code>skin_N</code> memicu event yang mengubah <code>minecraft:variant</code>; render controller RP memilih texture & geometry berdasarkan variant. Buka Mirror dengan <code>/skincore:menu</code> (alias lama <code>/un:menu_skin</code> tetap bekerja) lalu putar pilihan dengan panah kiri/kanan. Pilihan tersimpan di tag pemain sehingga bertahan setelah respawn.",
    "help.h5": "5. Manifest sistem", "help.p5": "Manifest BP/RP, UUID, modul Script API, dan dependensi dibuat otomatis oleh sistem dan <b>tidak dapat diubah</b>. UUID persisten selama proyek belum di-reset, sehingga ekspor ulang memperbarui add-on yang sama.",
    "help.h6": "6. Ekspor & pemasangan", "help.p6": "Klik <b>Ekspor .mcaddon</b>; validator memeriksa kelengkapan sebelum kompresi. Impor file ke Minecraft Bedrock (klik dua kali / buka dengan Minecraft), aktifkan Behavior Pack dan Resource Pack pada dunia, lalu masuk ke dunia dan jalankan perintah Mirror.",
    "confirm.resetTitle": "Reset proyek?", "confirm.resetBody": "Seluruh skin akan dihapus dan UUID pack dibuat ulang. Tindakan ini tidak dapat dibatalkan.", "confirm.resetLabel": "Reset Sekarang",
    "confirm.deleteTitle": "Hapus skin?", "confirm.deleteBody": "Skin akan dihapus dari proyek dan slot dinomori ulang.", "confirm.deleteLabel": "Hapus",
    "action.cancel": "Batal", "action.close": "Tutup",
    "toast.resetDone": "Proyek di-reset dengan UUID baru.",
    "misc.variant": "variant"
  },
  en: {
    "app.tagline": "Redefine Your Character. Beyond Vanilla.",
    "app.help": "Help", "app.export": "Export .mcaddon",
    "save.saved": "Saved", "save.saving": "Saving…", "save.error": "Save failed",
    "project.title": "Add-on Project", "project.name": "Pack Name", "project.desc": "Description", "project.author": "Author",
    "project.manifestNote": "Manifests & UUIDs are fully system-managed and cannot be edited. Structure follows the Minecraft Bedrock standard.",
    "project.viewManifest": "View Manifests", "project.reset": "Reset Project",
    "stats.title": "Summary", "stats.skins": "Skins", "stats.wide": "Wide", "stats.slim": "Slim", "stats.size": "Estimate",
    "val.title": "Validation",
    "val.okStructure": "Standard Bedrock BP + RP structure",
    "val.okManifest": "Manifests & UUIDs auto-generated",
    "val.okGeo": "SkinCoreWide & SkinCoreSlim models included",
    "val.noSkins": "No skins yet — add at least one.",
    "val.noName": "Skin #{slot}: name is empty.",
    "val.noTexture": "Skin \"{name}\": texture is required.",
    "val.badTexture": "Skin \"{name}\": non-standard texture dimensions ({w}×{h}).",
    "val.badModel": "Skin \"{name}\": model file is not valid geometry JSON.",
    "val.badAnim": "Skin \"{name}\": animation file is not valid animation JSON.",
    "val.dupName": "Duplicate skin name: \"{name}\".",
    "val.hdTexture": "Skin \"{name}\": HD texture {w}×{h} (supported, larger file).",
    "val.missingBones": "Skin \"{name}\": custom model lacks standard bones (head/body) — preview may be incomplete.",
    "val.manySkins": "{n} skins in one add-on — Minecraft import may take longer.",
    "grid.searchPh": "Search skins…", "grid.add": "Add Skin",
    "grid.count": "{n} skins", "grid.countFiltered": "{n} of {total} skins",
    "grid.noMatch": "No skins match your search.",
    "card.preview": "Preview", "card.edit": "Edit", "card.delete": "Delete",
    "card.standard": "Standard geo", "card.model": "Custom model", "card.anim": "Animation",
    "empty.title": "No skins yet",
    "empty.body": "Add your first skin: upload a texture, pick wide/slim size, and let SkinCore build a complete Bedrock add-on automatically.",
    "editor.addTitle": "Add Skin", "editor.editTitle": "Edit Skin",
    "editor.name": "Skin Name", "editor.namePh": "e.g. Knight Crimson",
    "editor.size": "Body Size", "editor.wide": "Wide (Steve)", "editor.slim": "Slim (Alex)",
    "editor.texture": "Skin Texture", "editor.model": "Model", "editor.animation": "Animation",
    "editor.optional": "optional", "editor.required": "required",
    "editor.dzTexture": "Upload skin texture (PNG)", "editor.dzTextureSub": "64×64, 64×32, or HD (128–2048) · required",
    "editor.dzModel": "Upload custom model (.geo.json)", "editor.dzModelSub": "Leave empty to use SkinCoreWide/Slim",
    "editor.dzAnim": "Upload animation (.animation.json)", "editor.dzAnimSub": "Custom idle animation · optional",
    "editor.previewHint": "Drag to rotate · scroll to zoom",
    "editor.fileInfo": "File Information",
    "editor.save": "Save", "editor.saveAdd": "Save + Add Another", "editor.delete": "Delete", "editor.cancel": "Cancel",
    "editor.errName": "Skin name is required.",
    "editor.errTexture": "A skin texture (PNG) is required.",
    "editor.errModel": "Invalid model: {msg}",
    "editor.errAnim": "Invalid animation: {msg}",
    "editor.saved": "Skin \"{name}\" updated.", "editor.added": "Skin \"{name}\" added at slot #{slot}.",
    "editor.deleted": "Skin \"{name}\" deleted.",
    "editor.badFile": "Unsupported file format for {kind}.", "editor.tooBig": "File exceeds the 4 MB limit.",
    "preview.title": "Skin Preview", "preview.slot": "Slot / Variant", "preview.size": "Size",
    "preview.texture": "Texture", "preview.model": "Model", "preview.animation": "Animation",
    "preview.none": "—", "preview.hint": "Drag to rotate · scroll to zoom",
    "manifest.title": "Manifests (System)", "manifest.bp": "Behavior Pack", "manifest.rp": "Resource Pack",
    "manifest.note": "Manifests are system-owned: name, description, authors, version, UUIDs, modules & dependencies are generated automatically and cannot be edited. UUIDs persist across exports so re-exporting updates the same add-on instead of duplicating it.",
    "manifest.copy": "Copy JSON", "manifest.copied": "Manifest JSON copied.",
    "export.title": "Export Add-on", "export.checking": "Validating project…",
    "export.step1": "Collecting assets & textures", "export.step2": "Building Behavior Pack",
    "export.step3": "Building Resource Pack", "export.step4": "Compressing .mcaddon", "export.step5": "Finalizing package",
    "export.done": "Add-on ready!", "export.doneBody": "Import the .mcaddon into Minecraft Bedrock, enable BP & RP on a world, then open the Mirror with /skincore:menu.",
    "export.files": "{n} files", "export.size": "Size", "export.download": "Download .mcaddon", "export.again": "Download Again", "export.close": "Close",
    "export.errTitle": "Export cancelled", "export.errBody": "Fix the following issues before exporting:",
    "help.title": "Help & Guide",
    "help.h1": "1. Creating a skin", "help.p1": "Click <b>Add Skin</b> or the (+) card. Enter a name, pick <b>Wide</b> (4px arms, Steve model) or <b>Slim</b> (3px arms, Alex model), then upload a <b>PNG texture</b>. Model & animation are optional.",
    "help.h2": "2. Infinity slots", "help.p2": "There is no skin count limit. Each skin gets an automatic sequential slot number (= Minecraft variant). Deleting a skin renumbers slots to stay contiguous. Use the search box to browse large collections.",
    "help.h3": "3. Custom models & animations", "help.p3": "Upload a <code>.geo.json</code> to replace that skin's default geometry; the identifier is rewritten to <code>geometry.skincore_&lt;slot&gt;</code>. Upload a <code>.animation.json</code> for a custom idle animation active only while that skin is worn (<code>query.variant == slot</code>). The built-in <code>SkinCoreWide.geo.json</code> & <code>SkinCoreSlim.geo.json</code> models are always included in exports.",
    "help.h4": "4. How it works in Minecraft", "help.p4": "The add-on overrides the <code>minecraft:player</code> entity: a <code>skin_N</code> tag triggers an event that sets <code>minecraft:variant</code>; the RP render controller picks texture & geometry by variant. Open the Mirror with <code>/skincore:menu</code> (legacy alias <code>/un:menu_skin</code> still works) and cycle with the left/right arrows. The choice is stored in player tags so it survives respawn.",
    "help.h5": "5. System manifests", "help.p5": "BP/RP manifests, UUIDs, Script API modules and dependencies are generated automatically and <b>cannot be edited</b>. UUIDs persist until the project is reset, so re-exporting updates the same add-on.",
    "help.h6": "6. Export & install", "help.p6": "Click <b>Export .mcaddon</b>; the validator checks completeness before compression. Import the file into Minecraft Bedrock (double-click / open with Minecraft), enable the Behavior Pack and Resource Pack on a world, join it and run the Mirror command.",
    "confirm.resetTitle": "Reset project?", "confirm.resetBody": "All skins will be removed and pack UUIDs regenerated. This cannot be undone.", "confirm.resetLabel": "Reset Now",
    "confirm.deleteTitle": "Delete skin?", "confirm.deleteBody": "The skin will be removed from the project and slots renumbered.", "confirm.deleteLabel": "Delete",
    "action.cancel": "Cancel", "action.close": "Close",
    "toast.resetDone": "Project reset with fresh UUIDs.",
    "misc.variant": "variant"
  }
};
let lang = "id";
function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(String(v));
  return s;
}

/* ---------------- 4. parsing & rewriting ---------------- */
function parseModel(text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { throw new Error("JSON: " + e.message); }
  const geos = j["minecraft:geometry"];
  if (!Array.isArray(geos) || !geos.length) throw new Error("minecraft:geometry[] missing");
  const g = geos[0];
  const desc = g.description || {};
  if (!Array.isArray(g.bones) || !g.bones.length) throw new Error("bones[] missing");
  return { identifier: desc.identifier || "geometry.custom", bones: g.bones, tw: desc.texture_width || 64, th: desc.texture_height || 64, raw: g };
}
function rewriteModel(parsed, slot) {
  const g = clone(parsed.raw);
  g.description = g.description || {};
  g.description.identifier = `geometry.${NS}_${slot}`;
  g.description.texture_width = g.description.texture_width || parsed.tw;
  g.description.texture_height = g.description.texture_height || parsed.th;
  return { format_version: "1.12.0", "minecraft:geometry": [g] };
}
function parseAnimation(text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { throw new Error("JSON: " + e.message); }
  const anims = j.animations;
  if (!anims || typeof anims !== "object" || !Object.keys(anims).length) throw new Error("animations{} missing");
  return { anims, raw: j };
}
function rewriteAnimations(parsed, slot) {
  const out = { format_version: parsed.raw.format_version || "1.10.0", animations: {} };
  const keys = [];
  for (const [k, v] of Object.entries(parsed.anims)) {
    const seg = k.split(".").pop();
    const nk = `animation.${NS}.${slot}.${seg}`;
    out.animations[nk] = v;
    keys.push(nk);
  }
  return { file: out, keys };
}
function isPow2(n) { return n > 0 && (n & (n - 1)) === 0; }
function textureOk(w, h) {
  return (w === h && isPow2(w) && w >= 64 && w <= 2048) || (w === 2 * h && isPow2(h) && h >= 32 && h <= 1024);
}
function baseGeoParsed(T, size) {
  const g = (size === "slim" ? T.geoSlim : T.geoWide)["minecraft:geometry"][0];
  const d = g.description || {};
  return { identifier: d.identifier, bones: g.bones, tw: d.texture_width || 64, th: d.texture_height || 64, raw: g };
}

/* ---------------- 5. manifests (system-only) ---------------- */
function makeManifests(state) {
  const u = state.uuids;
  const meta = () => ({ authors: [SYSTEM_IDENTITY.author], product_type: "addon", generated_with: { skincore_generator: [1, 0, 0] } });
  const bp = {
    format_version: 2,
    header: { name: `${SYSTEM_IDENTITY.name} [BP]`, description: SYSTEM_IDENTITY.description, uuid: u.bpHeader, version: PACK_VERSION.slice(), min_engine_version: MIN_ENGINE.slice() },
    modules: [
      { type: "data", uuid: u.bpData, version: PACK_VERSION.slice(), description: SYSTEM_IDENTITY.description },
      { type: "script", language: "javascript", uuid: u.bpScript, version: PACK_VERSION.slice(), entry: "scripts/main.js" }
    ],
    dependencies: [{ uuid: u.rpHeader, version: PACK_VERSION.slice() }, ...SCRIPT_DEPS.map(d => ({ ...d }))],
    metadata: meta()
  };
  const rp = {
    format_version: 2,
    header: { name: `${SYSTEM_IDENTITY.name} [RP]`, description: SYSTEM_IDENTITY.description, uuid: u.rpHeader, version: PACK_VERSION.slice(), min_engine_version: MIN_ENGINE.slice() },
    modules: [{ type: "resources", uuid: u.rpModule, version: PACK_VERSION.slice(), description: SYSTEM_IDENTITY.description }],
    metadata: meta()
  };
  return { bp, rp };
}

/* ---------------- 6. addon builder ---------------- */
function buildPlayerBP(state, T) {
  const base = clone(T.playerBP);
  const ent = base["minecraft:entity"];
  const skins = sortedSkins(state);
  const names = skins.map(s => `skin_${s.slot}`);
  const sensor = ent.components["minecraft:environment_sensor"];
  for (const s of skins) {
    const tag = `skin_${s.slot}`;
    sensor.triggers.push({ filters: { test: "has_tag", subject: "self", value: tag }, event: `event:${tag}` });
    ent.component_groups[tag] = { "minecraft:variant": { value: s.slot } };
    ent.events[`event:${tag}`] = {
      add: { component_groups: [tag] },
      remove: { component_groups: ["default", ...names.filter(n => n !== tag)] }
    };
  }
  ent.events["event:default"].remove.component_groups = names.slice();
  return base;
}
function buildPlayerRP(state, T, geoBySlot, animBySlot) {
  const base = clone(T.playerRP);
  const d = base["minecraft:client_entity"].description;
  for (const s of sortedSkins(state)) {
    d.textures[`skin_${s.slot}`] = `textures/skins/skin_${s.slot}`;
    d.geometry[`skin_${s.slot}`] = geoBySlot[s.slot];
    for (const key of (animBySlot[s.slot] || [])) {
      d.animations[key] = key;
      d.scripts.animate.push({ [key]: `query.variant == ${s.slot}` });
    }
  }
  return base;
}
function buildRenderControllers(state, T) {
  const skins = sortedSkins(state);
  const texArr = ["Texture.default", ...skins.map(s => `Texture.skin_${s.slot}`)];
  const geoArr = ["Geometry.default", ...skins.map(s => `Geometry.skin_${s.slot}`)];
  const mk = parts => ({
    arrays: { textures: { "Array.skins": texArr.slice() }, geometries: { "Array.geos": geoArr.slice() } },
    geometry: "Array.geos[query.variant]",
    materials: [{ "*": "Material.default" }],
    textures: ["Array.skins[query.variant]"],
    part_visibility: clone(parts)
  });
  return {
    format_version: "1.8.0",
    render_controllers: {
      "controller.render.skincore.third_person": mk(T.rcParts.third),
      "controller.render.skincore.first_person": mk(T.rcParts.first),
      "controller.render.skincore.map": mk(T.rcParts.map)
    }
  };
}
function sortedSkins(state) { return [...(state.skins || [])].sort((a, b) => a.slot - b.slot); }
function renumber(state) { sortedSkins(state).forEach((s, i) => { s.slot = i + 1; }); }

function buildAddon(state, deps) {
  const T = deps.templates, A = deps.assets;
  const skins = sortedSkins(state);
  const files = [];
  const warnings = [];
  const push = (path, data) => files.push({ path, data });
  const json = (path, obj) => push(path, JSON.stringify(obj, null, 2));
  const icon = b64ToBytes(A.pack_icon);
  const manifests = makeManifests(state);

  const geoBySlot = {}, animBySlot = {};
  for (const s of skins) {
    if (s.model) {
      const parsed = parseModel(s.model.text);
      geoBySlot[s.slot] = `geometry.${NS}_${s.slot}`;
      json(`${RP_DIR}/models/entity/${NS}_${s.slot}.geo.json`, rewriteModel(parsed, s.slot));
      const boneNames = new Set(parsed.bones.map(b => b.name));
      if (!boneNames.has("head") || !boneNames.has("body")) warnings.push({ key: "val.missingBones", vars: { name: s.name } });
    } else {
      geoBySlot[s.slot] = s.size === "slim" ? "geometry.SkinCoreSlim" : "geometry.SkinCoreWide";
    }
    if (s.animation) {
      const parsed = parseAnimation(s.animation.text);
      const { file, keys } = rewriteAnimations(parsed, s.slot);
      animBySlot[s.slot] = keys;
      json(`${RP_DIR}/animations/${NS}_${s.slot}.animation.json`, file);
    }
    if (s.texture && s.texture.w > 128) warnings.push({ key: "val.hdTexture", vars: { name: s.name, w: s.texture.w, h: s.texture.h } });
  }
  if (skins.length > 150) warnings.push({ key: "val.manySkins", vars: { n: skins.length } });

  /* Behavior Pack */
  json(`${BP_DIR}/manifest.json`, manifests.bp);
  push(`${BP_DIR}/pack_icon.png`, icon);
  json(`${BP_DIR}/entities/player.json`, buildPlayerBP(state, T));
  const registry = [{ id: 0, name: "Default", enabled: true }, ...skins.map(s => ({ id: s.slot, name: s.name, enabled: true }))];
  push(`${BP_DIR}/scripts/config.js`, T.scripts.config.replace("__SKINS_JSON__", JSON.stringify(registry, null, 2)));
  push(`${BP_DIR}/scripts/skinManager.js`, T.scripts.skinManager);
  push(`${BP_DIR}/scripts/commands.js`, T.scripts.commands);
  push(`${BP_DIR}/scripts/mirrorUi.js`, T.scripts.mirrorUi);
  push(`${BP_DIR}/scripts/main.js`, T.scripts.main);
  const langFor = (tpl, pack) => tpl.replace("__PACKNAME__", `${SYSTEM_IDENTITY.name} [${pack}]`).replace("__DESC__", SYSTEM_IDENTITY.description);
  push(`${BP_DIR}/texts/en_US.lang`, langFor(T.langEn, "BP"));
  push(`${BP_DIR}/texts/id_ID.lang`, langFor(T.langId, "BP"));

  /* Resource Pack */
  json(`${RP_DIR}/manifest.json`, manifests.rp);
  push(`${RP_DIR}/pack_icon.png`, icon);
  json(`${RP_DIR}/entity/player.entity.json`, buildPlayerRP(state, T, geoBySlot, animBySlot));
  json(`${RP_DIR}/models/entity/SkinCoreWide.geo.json`, T.geoWide);
  json(`${RP_DIR}/models/entity/SkinCoreSlim.geo.json`, T.geoSlim);
  json(`${RP_DIR}/render_controllers/skincore.player.render_controllers.json`, buildRenderControllers(state, T));
  for (const s of skins) push(`${RP_DIR}/textures/skins/skin_${s.slot}.png`, dataUrlToBytes(s.texture.dataUrl));
  push(`${RP_DIR}/ui/_ui_defs.json`, T.ui.uiDefs);
  push(`${RP_DIR}/ui/server_form.json`, T.ui.serverForm);
  push(`${RP_DIR}/ui/skincore_mirror.json`, T.ui.mirror);
  push(`${RP_DIR}/textures/ui/skincore/arrow_left.png`, b64ToBytes(A.arrow_left));
  push(`${RP_DIR}/textures/ui/skincore/arrow_right.png`, b64ToBytes(A.arrow_right));
  push(`${RP_DIR}/textures/ui/skincore/mirror_frame.png`, b64ToBytes(A.mirror_frame));
  push(`${RP_DIR}/textures/ui/skincore/tutup_btn.png`, b64ToBytes(A.tutup_btn));
  push(`${RP_DIR}/texts/en_US.lang`, langFor(T.langEn, "RP"));
  push(`${RP_DIR}/texts/id_ID.lang`, langFor(T.langId, "RP"));

  return { files, warnings, manifests, skinCount: skins.length };
}

/* ---------------- 7. validation ---------------- */
function validateProject(state) {
  const items = [];
  const err = (key, vars) => items.push({ level: "error", key, vars });
  const warn = (key, vars) => items.push({ level: "warn", key, vars });
  const skins = sortedSkins(state);
  if (!skins.length) err("val.noSkins");
  const seen = new Map();
  for (const s of skins) {
    if (!(s.name || "").trim()) err("val.noName", { slot: s.slot });
    if (!s.texture) err("val.noTexture", { name: s.name || "#" + s.slot });
    else if (!textureOk(s.texture.w, s.texture.h)) err("val.badTexture", { name: s.name, w: s.texture.w, h: s.texture.h });
    else if (s.texture.w > 128) warn("val.hdTexture", { name: s.name, w: s.texture.w, h: s.texture.h });
    if (s.model) {
      try {
        const p = parseModel(s.model.text);
        const bn = new Set(p.bones.map(b => b.name));
        if (!bn.has("head") || !bn.has("body")) warn("val.missingBones", { name: s.name });
      } catch (e) { err("val.badModel", { name: s.name }); }
    }
    if (s.animation) { try { parseAnimation(s.animation.text); } catch (e) { err("val.badAnim", { name: s.name }); } }
    const key = (s.name || "").trim().toLowerCase();
    if (key) {
      if (seen.has(key)) warn("val.dupName", { name: s.name });
      seen.set(key, true);
    }
  }
  return items;
}

/* ---------------- 8. state & persistence ---------------- */
function defaultState() {
  return {
    skins: [],
    uuids: { bpHeader: uuid4(), bpData: uuid4(), bpScript: uuid4(), rpHeader: uuid4(), rpModule: uuid4() },
    lang: "id"
  };
}
let state = defaultState();
let query = "";

const IDB_NAME = "skincore-gen", IDB_STORE = "kv", IDB_KEY = "project", LS_KEY = "skinCoreProject";
function idbOpen() {
  return new Promise((res, rej) => {
    if (!isBrowser || !window.indexedDB) return rej(new Error("no idb"));
    const rq = indexedDB.open(IDB_NAME, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(IDB_STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
async function loadState() {
  let raw = null;
  try {
    const db = await idbOpen();
    raw = await new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(IDB_KEY);
      tx.onsuccess = () => res(tx.result); tx.onerror = () => rej(tx.error);
    });
  } catch (e) { /* fall through */ }
  if (!raw) { try { raw = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { raw = null; } }
  return sanitizeLoaded(raw);
}
function sanitizeLoaded(s) {
  if (!s || typeof s !== "object" || !Array.isArray(s.skins)) return null;
  const d = defaultState();
  s.uuids = { ...d.uuids, ...(s.uuids || {}) };
  for (const k of Object.keys(d.uuids)) if (!/^[0-9a-f-]{36}$/i.test(s.uuids[k] || "")) s.uuids[k] = uuid4();
  s.lang = s.lang === "en" ? "en" : "id";
  s.skins = s.skins.filter(x => x && typeof x === "object").map(x => ({
    uid: x.uid || newUid(),
    slot: Number.isInteger(x.slot) ? x.slot : 0,
    name: String(x.name || ""),
    size: x.size === "slim" ? "slim" : "wide",
    texture: x.texture && x.texture.dataUrl ? x.texture : null,
    model: x.model && x.model.text ? x.model : null,
    animation: x.animation && x.animation.text ? x.animation : null
  }));
  renumber(s);
  return s;
}
const persist = debounce(async () => {
  setSaveIndicator("saving");
  const snapshot = JSON.stringify(state);
  try {
    const db = await idbOpen();
    await new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, "readwrite").objectStore(IDB_STORE).put(snapshot, IDB_KEY);
      tx.onsuccess = res; tx.onerror = () => rej(tx.error);
    });
  } catch (e) { /* localStorage fallback below */ }
  try { localStorage.setItem(LS_KEY, snapshot); } catch (e) { /* quota */ }
  setSaveIndicator("saved");
}, 550);
function setSaveIndicator(mode) {
  if (!isBrowser) return;
  const el = document.getElementById("saveState");
  if (!el) return;
  el.className = "save-state" + (mode === "saving" ? " saving" : mode === "error" ? " error" : "");
  el.textContent = t(mode === "saving" ? "save.saving" : mode === "error" ? "save.error" : "save.saved");
}

/* ---------------- 9. UI infrastructure ---------------- */
function toast(msg, type = "info", ms = 4200) {
  if (!isBrowser) return;
  const root = document.getElementById("toasts");
  const el = document.createElement("div");
  el.className = "toast " + type;
  const icon = type === "ok" ? "i-check" : type === "err" ? "i-alert" : type === "warn" ? "i-alert" : "i-info";
  el.innerHTML = `<svg class="ic"><use href="#${icon}"/></svg><span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 350); }, ms);
}
function openModal({ title, titleIcon = "i-sparkles", badge = "", body, foot, size = "", dismissable = true, onClose }) {
  const root = document.getElementById("modalRoot");
  const back = document.createElement("div");
  back.className = "modal-backdrop";
  back.innerHTML = `
    <div class="modal ${size}" role="dialog" aria-modal="true">
      <div class="modal-head">
        <svg class="ic"><use href="#${titleIcon}"/></svg>
        <h2>${esc(title)}</h2>
        ${badge ? `<span class="badge">${esc(badge)}</span>` : ""}
        ${dismissable ? `<button class="modal-x" type="button" data-act="x" aria-label="close"><svg class="ic"><use href="#i-x"/></svg></button>` : ""}
      </div>
      <div class="modal-body"></div>
      <div class="modal-foot"></div>
    </div>`;
  const bodyEl = back.querySelector(".modal-body");
  const footEl = back.querySelector(".modal-foot");
  if (typeof body === "string") bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
  if (typeof foot === "string") footEl.innerHTML = foot; else if (foot) footEl.appendChild(foot);
  if (!foot || (typeof foot === "string" && !foot.trim()) || (foot.nodeType && !foot.childNodes.length)) footEl.style.display = "none";
  root.appendChild(back);
  const close = () => { back.remove(); onClose && onClose(); document.removeEventListener("keydown", onKey); };
  const onKey = e => { if (e.key === "Escape" && dismissable) close(); };
  document.addEventListener("keydown", onKey);
  if (dismissable) {
    back.addEventListener("pointerdown", e => { if (e.target === back) close(); });
    back.querySelector("[data-act='x']")?.addEventListener("click", close);
  }
  return { el: back, bodyEl, footEl, close };
}
function confirmModal({ title, body, name, confirmLabel, danger = true, onConfirm }) {
  const bodyHtml = `<p class="confirm-text">${body}</p>${name ? `<p class="confirm-name">${esc(name)}</p>` : ""}`;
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
function applyI18n() {
  if (!isBrowser) return;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  const ll = document.getElementById("langLabel");
  if (ll) ll.textContent = lang === "id" ? "EN" : "ID";
}

/* ---------------- 10. 3D preview engine ---------------- */
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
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
    return [r[0] * p[0] + r[1] * p[1] + r[2] * p[2], r[3] * p[0] + r[4] * p[1] + r[5] * p[2], r[6] * p[0] + r[7] * p[1] + r[8] * p[2]];
  },
  trans: (x, y, z) => ({ r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [x, y, z] }),
  rot(axis, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    if (axis === 0) return { r: [1, 0, 0, 0, c, -s, 0, s, c], t: [0, 0, 0] };
    if (axis === 1) return { r: [c, 0, s, 0, 1, 0, -s, 0, c], t: [0, 0, 0] };
    return { r: [c, -s, 0, s, c, 0, 0, 0, 1], t: [0, 0, 0] };
  },
  rotXYZ(rot) { return M3.mul(M3.rot(2, rot[2] || 0), M3.mul(M3.rot(1, rot[1] || 0), M3.rot(0, rot[0] || 0))); },
  pivotRot(pivot, rot) {
    const p = pivot || [0, 0, 0];
    return M3.mul(M3.trans(p[0], p[1], p[2]), M3.mul(M3.rotXYZ(rot || [0, 0, 0]), M3.trans(-p[0], -p[1], -p[2])));
  }
};
class ModelPreview {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d");
    this.faces = []; this.tex = null;
    this.yaw = -0.65; this.pitch = 0.32; this.dist = 60; this.fitDist = 60;
    this.center = [0, 12, 0]; this.autoRotate = true; this.running = false; this.dragging = false;
    this._lastT = 0; this._raf = 0; this._bind();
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
    this._onWheel = e => { e.preventDefault(); this.dist = Math.max(this.fitDist * 0.3, Math.min(this.fitDist * 4, this.dist * Math.exp(e.deltaY * 0.0012))); };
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
    this.faces = []; this.tex = null;
    if (!parsed) { this.render(); return; }
    this._buildFaces(parsed);
    if (textureDataUrl) { const img = new Image(); img.onload = () => { this.tex = img; }; img.src = textureDataUrl; }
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
      mats.set(b.name, m); return m;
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
        const P = (x, y, z) => { const p = M3.apply(cm, [x, y, z]); return [-p[0], p[1], p[2]]; };
        const c = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
        for (const p of c) for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; }
        const w = x1 - x0, h = y1 - y0, d = z1 - z0;
        let uvRects;
        if (Array.isArray(cube.uv)) {
          const u = cube.uv[0], v = cube.uv[1];
          uvRects = { up: [u + d, v, w, d], down: [u + d + w, v, w, d], west: [u, v + d, d, h], north: [u + d, v + d, w, h], east: [u + d + w, v + d, d, h], south: [u + d + w + d, v + d, w, h] };
        } else if (cube.uv && typeof cube.uv === "object") {
          uvRects = {};
          for (const f of ["north", "south", "east", "west", "up", "down"]) {
            const fu = cube.uv[f];
            if (fu && Array.isArray(fu.uv)) uvRects[f] = [fu.uv[0], fu.uv[1], (fu.uv_size || [w, h])[0], (fu.uv_size || [w, h])[1]];
          }
        } else uvRects = {};
        const defs = { north: [1, 0, 3, 2], south: [4, 5, 6, 7], west: [0, 4, 7, 3], east: [5, 1, 2, 6], up: [7, 6, 2, 3], down: [0, 1, 5, 4] };
        for (const f of Object.keys(defs)) {
          const rect = uvRects[f];
          if (!rect) continue;
          const [u, v, uw, vh] = rect;
          const uvs = [[u, v + vh], [u + uw, v + vh], [u + uw, v], [u, v]];
          const pts = defs[f].map(i => c[i]);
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
    this.running = true; this._lastT = performance.now();
    const loop = now => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this._lastT) / 1000); this._lastT = now;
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
    const proj = p => { const d = this.dist - p[2]; return [W / 2 + p[0] * f / d, H / 2 - p[1] * f / d, d]; };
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
    const gx = (p0[0] + p1[0] + p2[0]) / 3, gy = (p0[1] + p1[1] + p2[1]) / 3;
    const ex = p => { const dx = p[0] - gx, dy = p[1] - gy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 0.6, p[1] + dy / l * 0.6]; };
    const q0 = ex(p0), q1 = ex(p1), q2 = ex(p2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
    ctx.closePath(); ctx.clip();
    if (img) {
      const iw = img.width, ih = img.height;
      const u0 = t0[0] * iw, v0 = t0[1] * ih, u1 = t1[0] * iw, v1 = t1[1] * ih, u2 = t2[0] * iw, v2 = t2[1] * ih;
      const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (Math.abs(den) > 1e-6) {
        const a = ((p1[0] - p0[0]) * (v2 - v0) - (p2[0] - p0[0]) * (v1 - v0)) / den;
        const b = ((p1[1] - p0[1]) * (v2 - v0) - (p2[1] - p0[1]) * (v1 - v0)) / den;
        const c = ((p2[0] - p0[0]) * (u1 - u0) - (p1[0] - p0[0]) * (u2 - u0)) / den;
        const e = ((p2[1] - p0[1]) * (u1 - u0) - (p1[1] - p0[1]) * (u2 - u0)) / den;
        const tx = p0[0] - a * u0 - c * v0, ty = p0[1] - b * u0 - e * v0;
        ctx.transform(a, b, c, e, tx, ty);
        ctx.drawImage(img, 0, 0);
      } else { ctx.fillStyle = "#7a1030"; ctx.fill(); }
    } else { ctx.fillStyle = "#7a1030"; ctx.fill(); }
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

/* ---------------- 11. rendering ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function decodeDeps() {
  return { templates: window.SKINCORE_TEMPLATES, assets: window.SKINCORE_ASSETS };
}
function drawThumb(canvas, skin) {
  const ctx = canvas.getContext("2d");
  const S = 96;
  canvas.width = S; canvas.height = S;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, S, S);
  if (!skin.texture) {
    ctx.fillStyle = "#241620";
    ctx.fillRect(28, 12, 40, 40); ctx.fillRect(20, 54, 56, 34);
    return;
  }
  const img = new Image();
  img.onload = () => {
    const f = img.width / 64;
    ctx.drawImage(img, 8 * f, 8 * f, 8 * f, 8 * f, 0, 0, S, S);
    ctx.drawImage(img, 40 * f, 8 * f, 8 * f, 8 * f, 0, 0, S, S);
  };
  img.src = skin.texture.dataUrl;
}
function renderGrid() {
  const grid = $("#skinGrid");
  const skins = sortedSkins(state);
  const q = query.trim().toLowerCase();
  const filtered = q ? skins.filter(s => (s.name || "").toLowerCase().includes(q) || s.size.includes(q) || String(s.slot) === q) : skins;
  $("#emptyState").hidden = skins.length !== 0;
  grid.style.display = skins.length === 0 ? "none" : "";
  $("#gridCount").textContent = q ? t("grid.countFiltered", { n: filtered.length, total: skins.length }) : t("grid.count", { n: skins.length });
  grid.innerHTML = "";
  if (skins.length && !filtered.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:34px 16px"><svg class="ic big"><use href="#i-search"/></svg><p>${esc(t("grid.noMatch"))}</p></div>`;
  }
  for (const s of filtered) {
    const card = document.createElement("article");
    card.className = "skin-card";
    card.dataset.uid = s.uid;
    card.innerHTML = `
      <div class="thumb-wrap">
        <canvas class="thumb" width="96" height="96"></canvas>
        <span class="slot-badge">#${s.slot}</span>
        <span class="size-badge ${s.size === "slim" ? "slim" : ""}">${s.size.toUpperCase()}</span>
      </div>
      <div class="card-body">
        <h3 title="${esc(s.name)}">${esc(s.name || "—")}</h3>
        <div class="chips">
          <span class="chip ${s.model ? "on" : ""}">${esc(t(s.model ? "card.model" : "card.standard"))}</span>
          ${s.animation ? `<span class="chip on">${esc(t("card.anim"))}</span>` : ""}
        </div>
      </div>
      <div class="card-actions">
        <button class="btn ghost sm icon-only" type="button" data-act="preview" title="${esc(t("card.preview"))}"><svg class="ic"><use href="#i-eye"/></svg></button>
        <button class="btn ghost sm icon-only" type="button" data-act="edit" title="${esc(t("card.edit"))}"><svg class="ic"><use href="#i-edit"/></svg></button>
        <button class="btn ghost sm danger icon-only" type="button" data-act="delete" title="${esc(t("card.delete"))}"><svg class="ic"><use href="#i-trash"/></svg></button>
      </div>`;
    grid.appendChild(card);
    drawThumb(card.querySelector("canvas"), s);
  }
  if (skins.length) {
    const add = document.createElement("button");
    add.type = "button";
    add.className = "add-tile";
    add.dataset.act = "add";
    add.innerHTML = `<svg class="ic"><use href="#i-plus"/></svg><span>${esc(t("grid.add"))}</span>`;
    grid.appendChild(add);
  }
}
function estimateSize() {
  let n = 0;
  for (const s of state.skins) {
    n += (s.texture?.size || 0) + (s.model?.size || 0) + (s.animation?.size || 0);
  }
  const T = window.SKINCORE_TEMPLATES, A = window.SKINCORE_ASSETS;
  n += JSON.stringify(T.playerBP).length + JSON.stringify(T.playerRP).length + 60000;
  n += Object.values(A).reduce((a, b) => a + b.length * 0.75, 0);
  return n;
}
function renderSidebar() {
  $("#sysName").textContent = SYSTEM_IDENTITY.name;
  $("#sysDesc").textContent = SYSTEM_IDENTITY.description;
  $("#sysAuthor").textContent = SYSTEM_IDENTITY.author;
  const skins = state.skins;
  $("#statCount").textContent = skins.length;
  $("#statWide").textContent = skins.filter(s => s.size === "wide").length;
  $("#statSlim").textContent = skins.filter(s => s.size === "slim").length;
  $("#statSize").textContent = fmtSize(estimateSize());
  renderValidation();
}
function renderValidation() {
  const list = $("#valList");
  const items = validateProject(state);
  const errs = items.filter(i => i.level === "error");
  const warns = items.filter(i => i.level === "warn");
  list.innerHTML = "";
  const add = (level, icon, text) => {
    const li = document.createElement("li");
    li.className = level;
    li.innerHTML = `<svg class="ic"><use href="#${icon}"/></svg><span>${esc(text)}</span>`;
    list.appendChild(li);
  };
  for (const e of errs) add("err", "i-alert", t(e.key, e.vars));
  for (const w of warns) add("warn", "i-alert", t(w.key, w.vars));
  if (!errs.length) {
    add("ok", "i-check", t("val.okStructure"));
    add("ok", "i-check", t("val.okManifest"));
    add("ok", "i-check", t("val.okGeo"));
  }
}
function renderAll() { renderGrid(); renderSidebar(); }

/* ---------------- 12. file readers ---------------- */
function readAsDataUrl(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
}
function readAsText(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file); });
}
function imageDims(dataUrl) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight }); img.onerror = () => rej(new Error("image decode")); img.src = dataUrl; });
}

/* ---------------- 13. editor ---------------- */
function openEditor({ mode, skin }) {
  const T = window.SKINCORE_TEMPLATES;
  const draft = skin ? clone(skin) : { uid: newUid(), slot: 0, name: "", size: "wide", texture: null, model: null, animation: null };
  const body = document.createElement("div");
  body.innerHTML = `
    <div class="ed-grid">
      <div class="ed-form">
        <label class="field">
          <span class="field-label">${esc(t("editor.name"))} <span style="color:var(--accent)">*</span></span>
          <input type="text" id="edName" maxlength="48" autocomplete="off" placeholder="${esc(t("editor.namePh"))}">
        </label>
        <div class="field">
          <span class="field-label">${esc(t("editor.size"))}</span>
          <div class="seg" id="edSize">
            <button type="button" data-size="wide">${esc(t("editor.wide"))}</button>
            <button type="button" data-size="slim" class="gold">${esc(t("editor.slim"))}</button>
          </div>
        </div>
        <div id="edZones"></div>
        <p class="ed-error" id="edError" hidden></p>
      </div>
      <div class="ed-preview">
        <canvas id="edCanvas"></canvas>
        <span class="preview-hint">${esc(t("editor.previewHint"))}</span>
        <span class="field-label" style="margin-top:6px">${esc(t("editor.fileInfo"))}</span>
        <ul class="file-info" id="edInfo"></ul>
      </div>
    </div>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `
    ${mode === "edit" ? `<button class="btn danger" type="button" data-act="del" style="margin-right:auto">${esc(t("editor.delete"))}</button>` : ""}
    <button class="btn ghost" type="button" data-act="cancel">${esc(t("editor.cancel"))}</button>
    <button class="btn ghost" type="button" data-act="saveadd">${esc(t("editor.saveAdd"))}</button>
    <button class="btn primary" type="button" data-act="save">${esc(t("editor.save"))}</button>`;
  const m = openModal({
    title: t(mode === "edit" ? "editor.editTitle" : "editor.addTitle"),
    titleIcon: "i-sparkles",
    badge: mode === "edit" ? `#${skin.slot}` : `#${state.skins.length + 1}`,
    body, foot, size: "lg",
    onClose: () => preview.destroy()
  });
  const preview = new ModelPreview(body.querySelector("#edCanvas"));
  const nameInput = body.querySelector("#edName");
  nameInput.value = draft.name;
  nameInput.addEventListener("input", () => { draft.name = nameInput.value; });

  function renderSeg() {
    body.querySelectorAll("#edSize button").forEach(b => b.classList.toggle("on", b.dataset.size === draft.size));
  }
  body.querySelectorAll("#edSize button").forEach(b => b.addEventListener("click", () => { draft.size = b.dataset.size; renderSeg(); refreshPreview(); }));
  renderSeg();

  const zones = [
    { kind: "texture", icon: "i-image", accept: "image/png,.png", label: t("editor.dzTexture"), sub: t("editor.dzTextureSub"), required: true },
    { kind: "model", icon: "i-cube", accept: ".json,application/json", label: t("editor.dzModel"), sub: t("editor.dzModelSub"), required: false },
    { kind: "animation", icon: "i-film", accept: ".json,application/json", label: t("editor.dzAnim"), sub: t("editor.dzAnimSub"), required: false }
  ];
  const zonesRoot = body.querySelector("#edZones");
  function zoneInfo(kind, f) {
    if (!f) return "";
    if (kind === "texture") return `${f.w}×${f.h} · ${fmtSize(f.size)}`;
    return fmtSize(f.size);
  }
  function renderZone(def) {
    const f = draft[def.kind];
    const el = document.createElement("div");
    el.className = "dz" + (f ? " filled" : "");
    el.innerHTML = `
      <svg class="ic"><use href="#${f ? "i-check" : def.icon}"/></svg>
      <div class="dz-info">
        <b>${esc(f ? f.name : def.label)}</b>
        <span>${esc(f ? zoneInfo(def.kind, f) : def.sub)}</span>
      </div>
      ${f && def.kind === "texture" ? `<img class="dz-thumb" src="${f.dataUrl}" alt="">` : ""}
      ${f ? `<button class="dz-x" type="button" title="${esc(t("card.delete"))}"><svg class="ic"><use href="#i-x"/></svg></button>` : ""}
      <input type="file" accept="${def.accept}" hidden>`;
    const input = el.querySelector("input");
    el.addEventListener("click", e => { if (!e.target.closest(".dz-x")) input.click(); });
    el.addEventListener("dragover", e => { e.preventDefault(); el.classList.add("over"); });
    el.addEventListener("dragleave", () => el.classList.remove("over"));
    el.addEventListener("drop", e => { e.preventDefault(); el.classList.remove("over"); if (e.dataTransfer.files[0]) handleFile(def, e.dataTransfer.files[0]); });
    input.addEventListener("change", () => { if (input.files[0]) handleFile(def, input.files[0]); input.value = ""; });
    el.querySelector(".dz-x")?.addEventListener("click", () => { draft[def.kind] = null; renderZones(); refreshPreview(); });
    return el;
  }
  function renderZones() {
    zonesRoot.innerHTML = "";
    for (const def of zones) zonesRoot.appendChild(renderZone(def));
    renderInfo();
  }
  async function handleFile(def, file) {
    if (file.size > MAX_FILE) { toast(t("editor.tooBig"), "err"); return; }
    try {
      if (def.kind === "texture") {
        if (!/png$/i.test(file.type) && !/\.png$/i.test(file.name)) { toast(t("editor.badFile", { kind: "texture" }), "err"); return; }
        const dataUrl = await readAsDataUrl(file);
        const { w, h } = await imageDims(dataUrl);
        draft.texture = { name: file.name, size: file.size, dataUrl, w, h };
        if (!textureOk(w, h)) toast(t("val.badTexture", { name: draft.name || file.name, w, h }), "warn");
      } else {
        const text = await readAsText(file);
        if (def.kind === "model") parseModel(text); else parseAnimation(text);
        draft[def.kind] = { name: file.name, size: file.size, text };
      }
    } catch (e) {
      toast(t(def.kind === "model" ? "editor.errModel" : def.kind === "animation" ? "editor.errAnim" : "editor.badFile", { msg: e.message, kind: def.kind }), "err");
      return;
    }
    renderZones(); refreshPreview();
  }
  function renderInfo() {
    const ul = body.querySelector("#edInfo");
    const rows = [
      [t("preview.texture"), draft.texture ? `${draft.texture.name} (${draft.texture.w}×${draft.texture.h})` : t("preview.none")],
      [t("preview.model"), draft.model ? draft.model.name : (draft.size === "slim" ? "SkinCoreSlim.geo.json" : "SkinCoreWide.geo.json")],
      [t("preview.animation"), draft.animation ? draft.animation.name : t("preview.none")]
    ];
    ul.innerHTML = rows.map(([k, v]) => `<li><span>${esc(k)}</span><b title="${esc(v)}">${esc(v)}</b></li>`).join("");
  }
  function refreshPreview() {
    let parsed = null;
    try { parsed = draft.model ? parseModel(draft.model.text) : baseGeoParsed(T, draft.size); } catch (e) { parsed = baseGeoParsed(T, draft.size); }
    preview.setModel(parsed, draft.texture?.dataUrl);
    renderInfo();
  }
  function showError(msg) {
    const el = body.querySelector("#edError");
    el.hidden = !msg;
    el.innerHTML = msg ? `<svg class="ic"><use href="#i-alert"/></svg>${esc(msg)}` : "";
  }
  function validateDraft() {
    if (!draft.name.trim()) return t("editor.errName");
    if (!draft.texture) return t("editor.errTexture");
    if (draft.model) { try { parseModel(draft.model.text); } catch (e) { return t("editor.errModel", { msg: e.message }); } }
    if (draft.animation) { try { parseAnimation(draft.animation.text); } catch (e) { return t("editor.errAnim", { msg: e.message }); } }
    return "";
  }
  function commit() {
    draft.name = draft.name.trim();
    if (mode === "edit") {
      const i = state.skins.findIndex(s => s.uid === draft.uid);
      if (i >= 0) state.skins[i] = draft; else state.skins.push(draft);
    } else {
      draft.slot = state.skins.length + 1;
      state.skins.push(draft);
    }
    renumber(state);
    persist(); renderAll();
    return draft;
  }
  function trySave(addAnother) {
    const msg = validateDraft();
    showError(msg);
    if (msg) return;
    const saved = commit();
    toast(t(mode === "edit" ? "editor.saved" : "editor.added", { name: saved.name, slot: saved.slot }), "ok");
    m.close();
    if (addAnother) openEditor({ mode: "add" });
  }
  m.footEl.querySelector('[data-act="save"]').addEventListener("click", () => trySave(false));
  m.footEl.querySelector('[data-act="saveadd"]').addEventListener("click", () => trySave(true));
  m.footEl.querySelector('[data-act="cancel"]').addEventListener("click", m.close);
  m.footEl.querySelector('[data-act="del"]')?.addEventListener("click", () => {
    confirmModal({
      title: t("confirm.deleteTitle"), body: t("confirm.deleteBody"), name: draft.name,
      confirmLabel: t("confirm.deleteLabel"),
      onConfirm: () => { deleteSkin(draft); m.close(); }
    });
  });
  renderZones(); refreshPreview(); preview.start();
  setTimeout(() => nameInput.focus(), 60);
  return m;
}
function deleteSkin(skin) {
  state.skins = state.skins.filter(s => s.uid !== skin.uid);
  renumber(state);
  persist(); renderAll();
  toast(t("editor.deleted", { name: skin.name }), "ok");
}
function openPreview(skin) {
  const T = window.SKINCORE_TEMPLATES;
  const body = document.createElement("div");
  body.innerHTML = `
    <div class="ed-preview">
      <canvas id="pvCanvas" style="aspect-ratio:16/11"></canvas>
      <span class="preview-hint">${esc(t("preview.hint"))}</span>
    </div>
    <ul class="file-info" style="margin-top:12px">
      <li><span>${esc(t("preview.slot"))}</span><b>#${skin.slot} (${esc(t("misc.variant"))} ${skin.slot})</b></li>
      <li><span>${esc(t("preview.size"))}</span><b>${skin.size.toUpperCase()}</b></li>
      <li><span>${esc(t("preview.texture"))}</span><b>${esc(skin.texture ? `${skin.texture.name} · ${skin.texture.w}×${skin.texture.h} · ${fmtSize(skin.texture.size)}` : t("preview.none"))}</b></li>
      <li><span>${esc(t("preview.model"))}</span><b>${esc(skin.model ? skin.model.name : (skin.size === "slim" ? "SkinCoreSlim.geo.json" : "SkinCoreWide.geo.json"))}</b></li>
      <li><span>${esc(t("preview.animation"))}</span><b>${esc(skin.animation ? skin.animation.name : t("preview.none"))}</b></li>
    </ul>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn ghost" type="button" data-act="edit">${esc(t("card.edit"))}</button><button class="btn primary" type="button" data-act="close">${esc(t("action.close"))}</button>`;
  const m = openModal({ title: `${t("preview.title")} — ${skin.name}`, titleIcon: "i-eye", badge: `#${skin.slot}`, body, foot, onClose: () => pv.destroy() });
  const pv = new ModelPreview(body.querySelector("#pvCanvas"));
  let parsed;
  try { parsed = skin.model ? parseModel(skin.model.text) : baseGeoParsed(T, skin.size); } catch (e) { parsed = baseGeoParsed(T, skin.size); }
  pv.setModel(parsed, skin.texture?.dataUrl);
  pv.start();
  m.footEl.querySelector('[data-act="close"]').addEventListener("click", m.close);
  m.footEl.querySelector('[data-act="edit"]').addEventListener("click", () => { m.close(); openEditor({ mode: "edit", skin }); });
}

/* ---------------- 14. manifest viewer (read-only) ---------------- */
function highlightJson(obj) {
  const s = JSON.stringify(obj, null, 2);
  return esc(s).replace(/(&quot;.*?&quot;)(\s*:)?|\b(true|false|null)\b|-?\d+(\.\d+)?([eE][+-]?\d+)?/g, (m, str, colon, bool) => {
    if (str) return colon ? `<span class="k">${str}</span>${colon}` : `<span class="s">${str}</span>`;
    if (bool) return `<span class="b">${m}</span>`;
    return `<span class="n">${m}</span>`;
  });
}
function openManifestViewer() {
  const manifests = makeManifests(state);
  let tab = "bp";
  const body = document.createElement("div");
  body.innerHTML = `
    <p class="mini-note" style="margin:0 0 12px"><svg class="ic"><use href="#i-lock"/></svg><span>${esc(t("manifest.note"))}</span></p>
    <div class="tabs">
      <button type="button" data-tab="bp" class="on">${esc(t("manifest.bp"))}</button>
      <button type="button" data-tab="rp">${esc(t("manifest.rp"))}</button>
    </div>
    <pre class="json" id="mfPre"></pre>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn ghost" type="button" data-act="copy"><svg class="ic"><use href="#i-copy"/></svg>${esc(t("manifest.copy"))}</button><button class="btn primary" type="button" data-act="close">${esc(t("action.close"))}</button>`;
  const m = openModal({ title: t("manifest.title"), titleIcon: "i-lock", body, foot, size: "lg" });
  const pre = body.querySelector("#mfPre");
  function refresh() {
    pre.innerHTML = highlightJson(manifests[tab]);
    body.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  }
  body.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; refresh(); }));
  m.footEl.querySelector('[data-act="copy"]').addEventListener("click", async () => {
    const txt = JSON.stringify(manifests[tab], null, 2);
    try { await navigator.clipboard.writeText(txt); } catch (e) {
      const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e2) { /* ignore */ }
      ta.remove();
    }
    toast(t("manifest.copied"), "ok");
  });
  m.footEl.querySelector('[data-act="close"]').addEventListener("click", m.close);
  refresh();
}

/* ---------------- 15. export ---------------- */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function runExport() {
  const items = validateProject(state);
  const errs = items.filter(i => i.level === "error");
  if (errs.length) {
    const body = `<p class="confirm-text">${esc(t("export.errBody"))}</p><ul class="val-list">${errs.map(e => `<li class="err"><svg class="ic"><use href="#i-alert"/></svg><span>${esc(t(e.key, e.vars))}</span></li>`).join("")}</ul>`;
    const foot = document.createElement("div");
    foot.style.display = "contents";
    foot.innerHTML = `<button class="btn primary" type="button" data-act="close">${esc(t("action.close"))}</button>`;
    const m = openModal({ title: t("export.errTitle"), titleIcon: "i-alert", body, foot, size: "sm" });
    m.footEl.querySelector('[data-act="close"]').addEventListener("click", m.close);
    return;
  }
  const steps = [1, 2, 3, 4, 5].map(i => t("export.step" + i));
  const body = document.createElement("div");
  body.innerHTML = `
    <ul class="prog-steps">${steps.map((s, i) => `<li data-i="${i}"><svg class="ic"><use href="#i-reset"/></svg><span>${esc(s)}</span></li>`).join("")}</ul>
    <div class="prog-bar"><i id="progFill"></i></div>
    <div class="prog-pct" id="progPct">0%</div>
    <div class="result-box" id="progResult" hidden>
      <svg class="ic big"><use href="#i-check"/></svg>
      <h3>${esc(t("export.done"))}</h3>
      <p>${esc(t("export.doneBody"))}</p>
      <div class="result-meta" id="resultMeta"></div>
    </div>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn ghost" type="button" data-act="close">${esc(t("export.close"))}</button><button class="btn primary" type="button" data-act="dl" hidden><svg class="ic"><use href="#i-download"/></svg>${esc(t("export.download"))}</button>`;
  const m = openModal({ title: t("export.title"), titleIcon: "i-download", body, foot, dismissable: false });
  const lis = [...body.querySelectorAll(".prog-steps li")];
  const fill = body.querySelector("#progFill");
  const pct = body.querySelector("#progPct");
  const setStep = i => lis.forEach((li, k) => { li.className = k < i ? "done" : k === i ? "active" : ""; li.querySelector("use").setAttribute("href", k < i ? "#i-check" : "#i-reset"); });
  const setPct = p => { fill.style.width = p + "%"; pct.textContent = Math.round(p) + "%"; };
  let blob = null, built = null;
  try {
    setStep(0); setPct(4); await nextFrame();
    const deps = decodeDeps();
    await sleep(120);
    setStep(1); setPct(16); await nextFrame();
    built = buildAddon(state, deps);
    await sleep(120);
    setStep(2); setPct(34); await nextFrame();
    await sleep(120);
    setStep(3); setPct(46); await nextFrame();
    const zip = new JSZip();
    for (const f of built.files) {
      const isPng = /\.png$/i.test(f.path);
      zip.file(f.path, f.data, isPng ? { compression: "STORE" } : { compression: "DEFLATE", compressionOptions: { level: 6 } });
    }
    blob = await zip.generateAsync({ type: "blob", mimeType: "application/octet-stream" }, meta => setPct(46 + meta.percent * 0.5));
    setStep(4); setPct(100); await sleep(160);
    lis.forEach(li => { li.className = "done"; li.querySelector("use").setAttribute("href", "#i-check"); });
    body.querySelector(".prog-steps").style.display = "none";
    body.querySelector(".prog-bar").style.display = "none";
    pct.style.display = "none";
    const result = body.querySelector("#progResult");
    result.hidden = false;
    body.querySelector("#resultMeta").innerHTML = `
      <span><b>SkinCore.mcaddon</b></span>
      <span>${esc(t("export.files", { n: built.files.length }))}</span>
      <span>${esc(t("export.size"))}: <b>${fmtSize(blob.size)}</b></span>
      <span>${built.skinCount} skin</span>`;
    const dl = m.footEl.querySelector('[data-act="dl"]');
    dl.hidden = false;
    dl.innerHTML = `<svg class="ic"><use href="#i-download"/></svg>${esc(t("export.download"))}`;
    dl.addEventListener("click", () => downloadBlob(blob, "SkinCore.mcaddon"));
    downloadBlob(blob, "SkinCore.mcaddon");
    m.footEl.querySelector('[data-act="close"]').addEventListener("click", m.close);
    toast(t("export.done"), "ok");
  } catch (e) {
    m.close();
    toast("Export error: " + e.message, "err", 7000);
    console.error(e);
  }
}

/* ---------------- 16. help ---------------- */
function openHelpModal() {
  const body = `<div class="help">${[1, 2, 3, 4, 5, 6].map(i => `<h3>${esc(t("help.h" + i))}</h3><p>${t("help.p" + i)}</p>`).join("")}</div>`;
  const foot = document.createElement("div");
  foot.style.display = "contents";
  foot.innerHTML = `<button class="btn primary" type="button" data-act="close">${esc(t("action.close"))}</button>`;
  const m = openModal({ title: t("help.title"), titleIcon: "i-help", body, foot, size: "lg" });
  m.footEl.querySelector('[data-act="close"]').addEventListener("click", m.close);
}

/* ---------------- 17. events & boot ---------------- */
function setLang(l) {
  lang = l; state.lang = l;
  applyI18n(); renderAll(); persist();
}
function bindEvents() {
  $("#btnLang").addEventListener("click", () => setLang(lang === "id" ? "en" : "id"));
  $("#btnHelp").addEventListener("click", openHelpModal);
  $("#btnExport").addEventListener("click", runExport);
  $("#btnManifest").addEventListener("click", openManifestViewer);
  $("#btnAdd").addEventListener("click", () => openEditor({ mode: "add" }));
  $("#btnAddEmpty").addEventListener("click", () => openEditor({ mode: "add" }));
  $("#searchInput").addEventListener("input", e => { query = e.target.value; renderGrid(); });
  $("#btnReset").addEventListener("click", () => confirmModal({
    title: t("confirm.resetTitle"), body: t("confirm.resetBody"),
    confirmLabel: t("confirm.resetLabel"),
    onConfirm: () => {
      const l = state.lang;
      state = defaultState(); state.lang = l;
      persist(); renderAll();
      toast(t("toast.resetDone"), "ok");
    }
  }));
  $("#skinGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "add") { openEditor({ mode: "add" }); return; }
    const card = e.target.closest(".skin-card");
    if (!card) return;
    const skin = state.skins.find(s => s.uid === card.dataset.uid);
    if (!skin) return;
    if (act === "preview") openPreview(skin);
    else if (act === "edit") openEditor({ mode: "edit", skin });
    else if (act === "delete") confirmModal({
      title: t("confirm.deleteTitle"), body: t("confirm.deleteBody"), name: skin.name,
      confirmLabel: t("confirm.deleteLabel"), onConfirm: () => deleteSkin(skin)
    });
  });
}
async function boot() {
  const loaded = await loadState();
  if (loaded) state = loaded;
  lang = state.lang;
  applyI18n(); renderAll(); bindEvents();
  setSaveIndicator("saved");
}
if (isBrowser) {
  window.SkinCoreApp = {
    get state() { return state; },
    set state(v) { state = v; },
    buildAddon, validateProject, makeManifests, openEditor, openPreview, runExport,
    parseModel, parseAnimation, rewriteModel, rewriteAnimations, textureOk, renumber,
    SYSTEM_IDENTITY, defaultState
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    buildAddon, validateProject, makeManifests, defaultState, sanitizeLoaded,
    parseModel, rewriteModel, parseAnimation, rewriteAnimations, textureOk,
    buildPlayerBP, buildPlayerRP, buildRenderControllers, sortedSkins, renumber,
    SYSTEM_IDENTITY, PACK_VERSION, MIN_ENGINE, b64ToBytes, dataUrlToBytes, uuid4, slugify,
    ModelPreview, baseGeoParsed
  };
}
