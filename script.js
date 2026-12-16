/* ============================================================
   NEKTRIX — dashboard logic (routing, search, social links)
   Social URLs are read ONLY from social.js (window.NEKTRIX_SOCIAL).
   ============================================================ */
"use strict";

/* ---------- generator registry (relative paths) ---------- */
const GENERATORS = [
  {
    id: "xyracosmetic",
    name: "XyraCosmetic",
    tag: "Kosmetik",
    href: "XyraCosmetic/index.html",
    icon: "assets/xyra.png",
    desc: "Generator kosmetik pemain Minecraft Bedrock — head, wings, tail, dan boots dengan texture & model 3D Anda sendiri.",
    keywords: "kosmetik cosmetic head wings tail boots armor attachable xyra"
  },
  {
    id: "skincore",
    name: "SkinCore",
    tag: "Skin",
    href: "SkinCore/index.html",
    icon: "assets/skincore.png",
    desc: "Generator skin pemain Minecraft Bedrock — ukuran wide/slim, slot tanpa batas, texture & model kustom.",
    keywords: "skin player wide slim steve alex texture skincore"
  },
  {
    id: "nektrixstore",
    name: "Nektrix Store",
    tag: "Store",
    href: "nektrixstore/index.html",
    icon: "assets/store.png",
    desc: "Store addon Minecraft Bedrock — temukan dan beli berbagai addon pilihan dengan mudah, cepat, dan aman.",
    keywords: "Minecraft Bedrock Addon Store — Discover and purchase a variety of selected addons easily, quickly, and securely."
  }
];

/* ---------- social platforms (official glyphs in index.html sprite) ---------- */
const SOCIAL_PLATFORMS = [
  { key: "youtube", label: "YouTube", icon: "i-youtube" },
  { key: "tiktok", label: "TikTok", icon: "i-tiktok" },
  { key: "instagram", label: "Instagram", icon: "i-instagram" },
  { key: "whatsapp", label: "WhatsApp", icon: "i-whatsapp" }
];

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ---------- cards ---------- */
function cardEl(g) {
  const a = document.createElement("a");
  a.className = "gen-card";
  a.href = g.href;
  a.dataset.gen = g.id;
  a.innerHTML = `
    <div class="gen-top">
      <img class="gen-icon" src="${g.icon}" alt="Icon ${g.name}">
      <div>
        <span class="gen-tag">${g.tag}</span>
        <h3 class="gen-name">${g.name}</h3>
      </div>
    </div>
    <p class="gen-desc">${g.desc}</p>
    <span class="gen-go">BUKA GENERATOR <svg class="ic"><use href="#i-arrow"/></svg></span>`;
  return a;
}
function renderCards(root, list) {
  root.innerHTML = "";
  for (const g of list) root.appendChild(cardEl(g));
}

/* ---------- search ---------- */
function runSearch() {
  const q = ($("#searchInput").value || "").trim().toLowerCase();
  const list = q
    ? GENERATORS.filter(g => (g.name + " " + g.tag + " " + g.desc + " " + g.keywords).toLowerCase().includes(q))
    : GENERATORS;
  renderCards($("#searchGrid"), list);
  $("#searchEmpty").hidden = list.length !== 0;
  $("#searchCount").textContent = q
    ? `${list.length} hasil untuk “${q}”`
    : `${GENERATORS.length} generator tersedia`;
}

/* ---------- social links (config-driven, hide empties) ---------- */
function renderSocial() {
  const cfg = window.NEKTRIX_SOCIAL || {};
  const row = $("#socialRow");
  row.innerHTML = "";
  let shown = 0;
  for (const p of SOCIAL_PLATFORMS) {
    const url = String(cfg[p.key] || "").trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;   // empty/invalid → hidden
    const a = document.createElement("a");
    a.className = "social-link";
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = p.label;
    a.setAttribute("aria-label", p.label);
    a.dataset.social = p.key;
    a.innerHTML = `<svg class="ic"><use href="#${p.icon}"/></svg>`;
    row.appendChild(a);
    shown++;
  }
  $("#socialEmpty").hidden = shown !== 0;
}

/* ---------- routing ---------- */
const VIEWS = ["home", "search", "info"];
function currentView() {
  const h = (location.hash || "").replace(/^#\/?/, "");
  return VIEWS.includes(h) ? h : "home";
}
function showView(name) {
  for (const v of VIEWS) $("#view-" + v).hidden = v !== name;
  $$(".nav-btn").forEach(b => b.classList.toggle("on", b.dataset.nav === name));
  if (name === "search") { runSearch(); setTimeout(() => $("#searchInput").focus(), 40); }
}
function navigate(name) {
  if (currentView() === name) showView(name);
  else location.hash = "#/" + name;
}

/* ---------- profile photo fallback ---------- */
function bindProfile() {
  const img = $("#profileImg");
  img.addEventListener("error", () => { img.hidden = true; $("#profileFallback").hidden = false; });
  if (img.complete && img.naturalWidth === 0) { img.hidden = true; $("#profileFallback").hidden = false; }
}

/* ---------- boot ---------- */
function boot() {
  renderCards($("#homeGrid"), GENERATORS);
  renderSocial();
  bindProfile();
  $$(".nav-btn").forEach(b => b.addEventListener("click", () => navigate(b.dataset.nav)));
  $(".brand").addEventListener("click", e => { e.preventDefault(); navigate("home"); });
  $("#searchInput").addEventListener("input", runSearch);
  window.addEventListener("hashchange", () => showView(currentView()));
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !/^(input|textarea)$/i.test(document.activeElement?.tagName || "")) {
      e.preventDefault(); navigate("search");
    }
  });
  showView(currentView());
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

/* test/debug hook */
window.NektrixApp = { GENERATORS, SOCIAL_PLATFORMS, renderSocial, runSearch, showView, navigate };
