/* NEKTRIX STORE — vanilla JavaScript. Bisa dibuka langsung dari index.html.
   Tidak ada backend, payment gateway, atau pengiriman file otomatis. */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const config = Object.assign({
    whatsappNumber: "", defaultLanguage: "id", currency: "IDR",
    demoCatalog: true, defaultVersion: "1.21+", storageKey: "nektrix-store-v1"
  }, window.NEKTRIX_CONFIG || {});
  const storagePrefix = String(config.storageKey || "nektrix-store-v1");
  const keys = { language: `${storagePrefix}-language`, orders: `${storagePrefix}-orders` };
  const MAX_ORDERS = 100;
  const FALLBACK_ICON = "icon/addon-placeholder.svg";

  const translations = {
    id: {
      pageTitle: "NEKTRIX STORE — Level Up Your World",
      pageDescription: "Koleksi addon Minecraft Bedrock. Temukan addon favoritmu dan pesan langsung melalui WhatsApp.",
      skipLink: "Lewati ke katalog", mainNav: "Navigasi utama", mobileNav: "Navigasi mobile",
      navHome: "Home", navAddons: "Addon", navHistory: "Riwayat", languageLabel: "Pilih bahasa",
      heroEyebrow: "MINECRAFT BEDROCK ADDONS", heroLine1: "Dunia kamu.", heroLine2: "Level berikutnya.",
      heroDescription: "Bawa pengalaman Bedrock ke level baru. Temukan addon pilihan, pesan lewat WhatsApp, dan mulai petualangan versi kamu.",
      explore: "Jelajahi addon", howToBuy: "Cara pembelian", heroFootnote: "Bedrock Edition", noAccount: "Tanpa perlu akun",
      heroAlt: "Pulau voxel terapung dengan portal merah dan pepohonan", worldLabel: "Satu dunia. Kemungkinan baru.",
      storeBenefits: "Cara kerja toko", benefit1Title: "Buat duniamu berbeda", benefit1Text: "Addon untuk gaya main kamu.",
      benefit2Title: "Langsung ke WhatsApp", benefit2Text: "Pesan dan ngobrol dengan admin.",
      benefit3Title: "Pengiriman manual", benefit3Text: "Setelah pembayaran dikonfirmasi admin.",
      catalogEyebrow: "PILIH PETUALANGANMU", catalogTitle: "Koleksi addon.", catalogDescription: "Sedikit upgrade. Banyak kemungkinan.",
      searchLabel: "Cari addon", searchPlaceholder: "Cari addon favoritmu…", clearSearch: "Hapus pencarian",
      categoryLabel: "Filter kategori", category_all: "Semua addon", category_survival: "Survival",
      category_combat: "Pertempuran", category_decoration: "Dekorasi", category_adventure: "Petualangan", category_utility: "Utilitas",
      sortLabel: "Urutkan addon", sortFeatured: "Pilihan kami", sortPriceAsc: "Harga terendah", sortPriceDesc: "Harga tertinggi", sortName: "Nama A–Z",
      resultsAll: "{count} addon tersedia", resultsFiltered: "{count} dari {total} addon", demoNote: "Katalog demo · harga contoh",
      searchEmptyTitle: "Addon belum ditemukan", searchEmptyText: "Coba kata kunci lain atau lihat semua kategori.", resetFilters: "Reset pencarian",
      featured: "Pilihan", new: "Baru", price: "Harga", buyAria: "Beli {name}", detailsAria: "Lihat detail {name}", manualDelivery: "Kirim manual",
      howEyebrow: "SIMPLE. PERSONAL.", howTitle: "Tiga langkah. Dunia baru.",
      howIntro: "Tanpa checkout yang ribet. Admin membantu pesananmu dari awal sampai addon dikirim.",
      step1Title: "Pilih addon", step1Text: "Jelajahi koleksi, cek detail, lalu klik BUY pada addon yang kamu suka.",
      step2Title: "Pesan via WhatsApp", step2Text: "Kirim pesan pesanan yang sudah disiapkan. Konfirmasikan ketersediaan dan pembayaran dengan admin.",
      step3Title: "Terima & mainkan", step3Text: "Setelah pembayaran dikonfirmasi, admin mengirim file addon dan petunjuk pemasangan secara manual.",
      supportTitle: "Ada yang ingin ditanyakan?", supportText: "Cek kompatibilitas dan detail addon dengan admin sebelum membeli.", contactAdmin: "Tanya admin",
      faqTitle: "Catatan sebelum membeli", faq1Question: "Apakah addon langsung diunduh setelah klik BUY?",
      faq1Answer: "Tidak. Website ini membuka permintaan pesanan melalui WhatsApp. Pembayaran dikonfirmasi oleh admin, lalu file addon dikirim manual. Tidak ada pembayaran atau unduhan otomatis di website.",
      faq2Question: "Apakah riwayat merupakan bukti pembayaran?",
      faq2Answer: "Tidak. Riwayat hanya mencatat permintaan yang dibuka lewat website, bukan pesan yang sudah terkirim atau pembayaran yang berhasil. Data tersimpan di browser perangkat ini, tidak tersinkron ke perangkat lain, dan dapat dihapus.",
      faq3Question: "Apakah semua addon cocok dengan versi Bedrock saya?",
      faq3Answer: "Periksa versi pada detail addon dan tanyakan persyaratan pemasangan kepada admin. Data dalam mode demo hanyalah contoh; nama, harga, fitur, dan kompatibilitas harus diverifikasi dengan produk asli sebelum toko digunakan.",
      backToTop: "Kembali ke atas", rights: "Hak cipta dilindungi.", independent: "Toko independen, tidak berafiliasi dengan Mojang atau Microsoft.",
      checkoutEyebrow: "YOUR NEXT UPGRADE", checkoutTitle: "Detail pemesanan", closeDialog: "Tutup dialog",
      buyerLabel: "Nama pembeli (opsional)", buyerPlaceholder: "Nama panggilan kamu", totalPrice: "Total harga",
      configNotice: "Nomor WhatsApp admin belum diatur. Pemilik toko perlu mengisi whatsappNumber di addon/addon.js untuk mengaktifkan pemesanan.",
      checkoutDisclaimer: "Pembayaran & pengiriman manual oleh admin. Membuka WhatsApp tidak berarti pesanan sudah dibayar.",
      continueWhatsApp: "Lanjut ke WhatsApp", whatsAppNotSet: "WhatsApp belum diatur",
      checkoutDemo: "Ini produk dan harga contoh, bukan penawaran addon yang telah diverifikasi.",
      historyEyebrow: "YOUR ADVENTURE LOG", historyTitle: "Riwayat pembelian",
      historyHelp: "Catatan permintaan di browser ini, bukan bukti pembayaran. Pastikan pesan terkirim dan konfirmasikan status dengan admin.",
      historyStorageHelp: "Penyimpanan browser tidak tersedia. Riwayat hanya bertahan selama halaman ini terbuka dan bukan bukti pembayaran.",
      historyTotal: "{count} permintaan tersimpan", clearHistory: "Hapus semua",
      historyEmptyTitle: "Petualanganmu dimulai di sini", historyEmptyText: "Belum ada permintaan pesanan. Pilih addon favorit dan lanjutkan melalui WhatsApp.",
      orderStatus: "Menunggu konfirmasi admin", orderStatusHelp: "Permintaan dicatat saat WhatsApp dibuka. Website tidak dapat memastikan pesan terkirim atau pembayaran berhasil.",
      orderId: "ID", reopenOrder: "Lanjutkan di WhatsApp", copyId: "Salin ID pesanan", removeOrder: "Hapus pesanan {id}",
      clearConfirmTitle: "Hapus semua riwayat?", clearConfirmText: "Catatan di browser ini akan dihapus. Ini tidak membatalkan pesanan atau menghapus percakapan WhatsApp.",
      removeConfirmTitle: "Hapus catatan pesanan?", removeConfirmText: "Catatan {id} akan dihapus dari browser ini. Pesanan di WhatsApp tidak dibatalkan.",
      cancel: "Batal", delete: "Hapus", historyCleared: "Riwayat di browser ini sudah dihapus.", orderRemoved: "Catatan pesanan sudah dihapus.",
      orderSaved: "Permintaan dicatat. Kirim pesan di WhatsApp dan tunggu konfirmasi admin untuk melanjutkan.",
      orderSavedTemporary: "Penyimpanan browser tidak tersedia; catatan hanya sementara. Kirim pesan di WhatsApp untuk melanjutkan.",
      resumeNotice: "Kirim atau lanjutkan percakapan pesanan di WhatsApp. Status pembayaran dikonfirmasi oleh admin.",
      contactNotice: "Lanjutkan percakapan dengan admin melalui WhatsApp.", openWhatsApp: "Buka WhatsApp", closeNotice: "Tutup pemberitahuan",
      idCopied: "ID pesanan berhasil disalin.", copyFailed: "Tidak bisa menyalin otomatis. ID pesanan: {id}",
      productUnavailable: "Addon ini tidak tersedia dalam katalog saat ini.",
      waGreeting: "Halo admin NEKTRIX STORE! Saya ingin memesan addon Minecraft Bedrock.",
      waOrderId: "ID pesanan", waProduct: "Addon", waPrice: "Harga", waBuyer: "Nama pembeli", waLanguage: "Bahasa", waLanguageValue: "Indonesia",
      waDelivery: "Pengiriman: manual oleh admin setelah konfirmasi pembayaran.",
      waClosing: "Mohon konfirmasi ketersediaan, metode pembayaran, kompatibilitas, dan pengiriman addon. Terima kasih!",
      waContact: "Halo admin NEKTRIX STORE! Saya ingin bertanya tentang addon Minecraft Bedrock dan kompatibilitasnya."
    },
    en: {
      pageTitle: "NEKTRIX STORE — Level Up Your World",
      pageDescription: "Minecraft Bedrock addons. Find your next favorite addon and order directly through WhatsApp.",
      skipLink: "Skip to catalog", mainNav: "Main navigation", mobileNav: "Mobile navigation",
      navHome: "Home", navAddons: "Addons", navHistory: "History", languageLabel: "Choose language",
      heroEyebrow: "MINECRAFT BEDROCK ADDONS", heroLine1: "Your world.", heroLine2: "Next level.",
      heroDescription: "Take your Bedrock experience to the next level. Discover your next addon, order via WhatsApp, and start an adventure that feels like you.",
      explore: "Explore addons", howToBuy: "How to order", heroFootnote: "Bedrock Edition", noAccount: "No account needed",
      heroAlt: "Floating voxel island with a crimson portal and pine trees", worldLabel: "One world. New possibilities.",
      storeBenefits: "How the store works", benefit1Title: "Make your world different", benefit1Text: "Addons for your play style.",
      benefit2Title: "Straight to WhatsApp", benefit2Text: "Order and talk to the admin.",
      benefit3Title: "Manual delivery", benefit3Text: "After the admin confirms payment.",
      catalogEyebrow: "CHOOSE YOUR ADVENTURE", catalogTitle: "The addon collection.", catalogDescription: "Small upgrades. Big possibilities.",
      searchLabel: "Search addons", searchPlaceholder: "Find your next favorite addon…", clearSearch: "Clear search",
      categoryLabel: "Filter by category", category_all: "All addons", category_survival: "Survival",
      category_combat: "Combat", category_decoration: "Decoration", category_adventure: "Adventure", category_utility: "Utility",
      sortLabel: "Sort addons", sortFeatured: "Our picks", sortPriceAsc: "Price: low to high", sortPriceDesc: "Price: high to low", sortName: "Name A–Z",
      resultsAll: "{count} addons available", resultsFiltered: "{count} of {total} addons", demoNote: "Demo catalog · sample prices",
      searchEmptyTitle: "No addons found", searchEmptyText: "Try a different keyword or explore all categories.", resetFilters: "Reset search",
      featured: "Featured", new: "New", price: "Price", buyAria: "Buy {name}", detailsAria: "View details for {name}", manualDelivery: "Manual delivery",
      howEyebrow: "SIMPLE. PERSONAL.", howTitle: "Three steps. A new world.",
      howIntro: "No complicated checkout. Your admin helps with your order from the first message to delivery.",
      step1Title: "Choose your addon", step1Text: "Explore the collection, check the details, then click BUY on the addon you like.",
      step2Title: "Order via WhatsApp", step2Text: "Send the prepared order message. Confirm availability and payment details with the admin.",
      step3Title: "Receive & play", step3Text: "After confirming payment, the admin manually sends your addon file and installation instructions.",
      supportTitle: "Have a question?", supportText: "Check compatibility and addon details with the admin before buying.", contactAdmin: "Ask the admin",
      faqTitle: "Before you order", faq1Question: "Does clicking BUY download the addon instantly?",
      faq1Answer: "No. This website opens an order request through WhatsApp. The admin confirms payment and manually sends the addon file. There are no automatic payments or downloads on this website.",
      faq2Question: "Is my history proof of payment?",
      faq2Answer: "No. History only records requests opened from the website, not messages actually sent or successful payments. Records are stored in this device’s browser, do not sync across devices, and can be deleted.",
      faq3Question: "Will every addon work with my Bedrock version?",
      faq3Answer: "Check the version in the addon details and ask the admin about installation requirements. Demo data is only an example; names, prices, features, and compatibility must be verified against real products before the store is used.",
      backToTop: "Back to top", rights: "All rights reserved.", independent: "Independent store. Not affiliated with Mojang or Microsoft.",
      checkoutEyebrow: "YOUR NEXT UPGRADE", checkoutTitle: "Order details", closeDialog: "Close dialog",
      buyerLabel: "Buyer name (optional)", buyerPlaceholder: "Your preferred name", totalPrice: "Total price",
      configNotice: "The admin’s WhatsApp number has not been set. The store owner must fill in whatsappNumber in addon/addon.js to enable ordering.",
      checkoutDisclaimer: "Payment & delivery are handled manually by the admin. Opening WhatsApp does not mean your order is paid.",
      continueWhatsApp: "Continue to WhatsApp", whatsAppNotSet: "WhatsApp not configured",
      checkoutDemo: "These are sample products and prices, not verified addon offers.",
      historyEyebrow: "YOUR ADVENTURE LOG", historyTitle: "Purchase history",
      historyHelp: "Request records in this browser, not proof of payment. Make sure your message is sent and confirm the status with the admin.",
      historyStorageHelp: "Browser storage is unavailable. History only lasts while this page is open and is not proof of payment.",
      historyTotal: "{count} saved requests", clearHistory: "Clear all",
      historyEmptyTitle: "Your adventure starts here", historyEmptyText: "No order requests yet. Choose your favorite addon and continue through WhatsApp.",
      orderStatus: "Awaiting admin confirmation", orderStatusHelp: "Requests are recorded when WhatsApp is opened. The website cannot verify sent messages or successful payments.",
      orderId: "ID", reopenOrder: "Continue in WhatsApp", copyId: "Copy order ID", removeOrder: "Delete order {id}",
      clearConfirmTitle: "Clear all history?", clearConfirmText: "Records will be deleted from this browser. This does not cancel orders or delete your WhatsApp conversations.",
      removeConfirmTitle: "Delete this order record?", removeConfirmText: "Record {id} will be deleted from this browser. Your WhatsApp order is not canceled.",
      cancel: "Cancel", delete: "Delete", historyCleared: "History has been cleared from this browser.", orderRemoved: "The order record has been deleted.",
      orderSaved: "Request recorded. Send the WhatsApp message and wait for the admin’s confirmation to continue.",
      orderSavedTemporary: "Browser storage is unavailable; this record is temporary. Send the WhatsApp message to continue.",
      resumeNotice: "Send or continue your order conversation in WhatsApp. The admin confirms your payment status.",
      contactNotice: "Continue your conversation with the admin in WhatsApp.", openWhatsApp: "Open WhatsApp", closeNotice: "Close notification",
      idCopied: "Order ID copied.", copyFailed: "Automatic copying is unavailable. Order ID: {id}",
      productUnavailable: "This addon is not currently available in the catalog.",
      waGreeting: "Hello NEKTRIX STORE admin! I would like to order a Minecraft Bedrock addon.",
      waOrderId: "Order ID", waProduct: "Addon", waPrice: "Price", waBuyer: "Buyer name", waLanguage: "Language", waLanguageValue: "English",
      waDelivery: "Delivery: manually by the admin after payment confirmation.",
      waClosing: "Please confirm availability, payment methods, compatibility, and addon delivery. Thank you!",
      waContact: "Hello NEKTRIX STORE admin! I have a question about Minecraft Bedrock addons and their compatibility."
    }
  };

  let storageAvailable = true;
  function readStorage(key) {
    try { return localStorage.getItem(key); }
    catch (_) { storageAvailable = false; return null; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); storageAvailable = true; return true; }
    catch (_) { storageAvailable = false; return false; }
  }

  const savedLanguage = readStorage(keys.language);
  const state = {
    language: ["id", "en"].includes(savedLanguage) ? savedLanguage : (config.defaultLanguage === "en" ? "en" : "id"),
    query: "", category: "all", sort: "featured", productId: null,
    orders: [], confirmation: null, toastTimer: null
  };

  function t(key, replacements = {}) {
    const text = translations[state.language][key] || translations.id[key] || key;
    return text.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(replacements, name) ? String(replacements[name]) : match);
  }
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function localized(value) {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") return String(value[state.language] || value.id || value.en || "");
    return "";
  }
  function bilingual(value) {
    if (typeof value === "string") return { id: value, en: value };
    if (!value || typeof value !== "object") return { id: "", en: "" };
    const id = typeof value.id === "string" ? value.id : "";
    const en = typeof value.en === "string" ? value.en : "";
    return { id: id || en, en: en || id };
  }
  function limitDescription(value) {
    const text = String(value || "").trim();
    const words = text.split(/\s+/);
    if (words.length > 250) {
      console.warn("NEKTRIX: deskripsi dibatasi menjadi 250 kata.");
      return words.slice(0, 250).join(" ");
    }
    return text;
  }
  function safeIcon(value) {
    const path = typeof value === "string" ? value.trim().replace(/\\/g, "/") : "";
    return /^(?:\.\/)?icon\//.test(path) && !path.includes("..") && /\.(svg|png|jpe?g|webp|gif)$/i.test(path) ? path : FALLBACK_ICON;
  }
  function categoryName(category) {
    const key = `category_${category}`;
    if (translations[state.language][key]) return t(key);
    return String(category).replace(/[-_]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
  }
  function money(amount) {
    const options = { style: "currency", currency: String(config.currency || "IDR"), maximumFractionDigits: 0 };
    try { return new Intl.NumberFormat(state.language === "id" ? "id-ID" : "en-US", options).format(amount); }
    catch (_) { return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount); }
  }
  function icon(name, classes = "") {
    return `<svg class="icon ${escapeHTML(classes)}" aria-hidden="true"><use href="#i-${escapeHTML(name)}"/></svg>`;
  }
  function normalizeSearch(value) {
    return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
  }

  // Validasi ringan: satu objek yang salah tidak merusak seluruh katalog.
  const seenIds = new Set();
  const addons = (Array.isArray(window.NEKTRIX_ADDONS) ? window.NEKTRIX_ADDONS : []).flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const id = String(item.id || "").trim();
    const name = bilingual(item.name);
    if (!id || seenIds.has(id) || !name.id.trim() || typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0) {
      console.warn("NEKTRIX: produk dilewati. Periksa id unik, nama, dan harga angka.", item);
      return [];
    }
    seenIds.add(id);
    const description = bilingual(item.description);
    let category = String(item.category || "utility").trim().toLowerCase();
    if (!category || category === "all") category = "utility";
    return [{
      id, name, price: Math.round(item.price), category,
      description: { id: limitDescription(description.id), en: limitDescription(description.en) },
      icon: safeIcon(item.icon), version: String(item.version || config.defaultVersion || "").slice(0, 40),
      fileSize: String(item.fileSize || "").slice(0, 40),
      badge: ["featured", "new"].includes(item.badge) ? item.badge : "",
      art: ["forest", "crimson", "sand", "violet", "amber", "sky"].includes(item.art) ? item.art : "crimson",
      tags: Array.isArray(item.tags) ? item.tags.filter(tag => typeof tag === "string") : [], index
    }];
  });

  const dom = {
    search: $("#addon-search"), sort: $("#addon-sort"), filters: $("#category-filters"), grid: $("#addon-grid"),
    resultCount: $("#results-count"), productDialog: $("#product-dialog"), historyDialog: $("#history-dialog"),
    confirmDialog: $("#confirm-dialog"), toast: $("#toast")
  };
  const dialogs = [dom.productDialog, dom.historyDialog, dom.confirmDialog];
  // Popover tetap berada di atas dialog native; ada fallback untuk browser lama.
  if (typeof dom.toast.showPopover === "function") dom.toast.setAttribute("popover", "manual");

  function installImageFallback(root) {
    $$("img[data-addon-icon]", root).forEach(image => {
      image.addEventListener("error", () => {
        if (!image.dataset.fallbackUsed) {
          image.dataset.fallbackUsed = "true";
          image.src = FALLBACK_ICON;
        }
      });
    });
  }
  function currentWhatsAppNumber() {
    const raw = (window.NEKTRIX_CONFIG || config).whatsappNumber;
    const number = String(raw || "").replace(/[\s+().-]/g, "");
    // Nomor internasional 8–15 digit, tidak diawali 0.
    return /^[1-9]\d{7,14}$/.test(number) ? number : "";
  }

  function loadOrders() {
    const raw = readStorage(keys.orders);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const ids = new Set();
      return parsed.flatMap(order => {
        if (!order || typeof order !== "object" || typeof order.id !== "string" || !/^[A-Za-z0-9_-]{4,100}$/.test(order.id) || ids.has(order.id)) return [];
        if (typeof order.amount !== "number" || !Number.isFinite(order.amount) || order.amount < 0 || !Number.isFinite(Date.parse(order.at))) return [];
        const name = bilingual(order.name);
        if (!name.id) return [];
        ids.add(order.id);
        return [{ id: order.id, addonId: String(order.addonId || ""), name,
          amount: Math.round(order.amount), icon: safeIcon(order.icon), at: new Date(order.at).toISOString(),
          buyer: typeof order.buyer === "string" ? order.buyer.slice(0, 60) : "", status: "requested" }];
      }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, MAX_ORDERS);
    } catch (_) {
      console.warn("NEKTRIX: riwayat tidak dapat dibaca; katalog tetap dapat digunakan.");
      return [];
    }
  }
  state.orders = loadOrders();

  function persistOrders() {
    const saved = writeStorage(keys.orders, JSON.stringify(state.orders));
    updateHistoryCounters();
    renderHistory();
    return saved;
  }
  function updateHistoryCounters() {
    $$(".history-counter").forEach(counter => {
      counter.textContent = state.orders.length > 99 ? "99+" : String(state.orders.length);
      counter.hidden = state.orders.length === 0;
    });
  }

  function renderFilters() {
    const categories = ["all", ...new Set(addons.map(addon => addon.category))];
    if (!categories.includes(state.category)) state.category = "all";
    dom.filters.innerHTML = categories.map(category => `<button class="filter-button" type="button" data-category="${escapeHTML(category)}" aria-pressed="${state.category === category}">${escapeHTML(categoryName(category))}${category === "all" ? `<span class="filter-count" aria-hidden="true">${String(addons.length).padStart(2, "0")}</span>` : ""}</button>`).join("");
  }
  function filteredAddons() {
    const query = normalizeSearch(state.query);
    const result = addons.filter(addon => {
      if (state.category !== "all" && addon.category !== state.category) return false;
      if (!query) return true;
      const haystack = normalizeSearch([addon.name.id, addon.name.en, addon.description.id, addon.description.en,
        addon.category, categoryName(addon.category), translations.id[`category_${addon.category}`] || "",
        translations.en[`category_${addon.category}`] || "", ...addon.tags, addon.price, addon.version].join(" "));
      return query.split(/\s+/).every(word => haystack.includes(word));
    });
    const compareNames = (a, b) => localized(a.name).localeCompare(localized(b.name), state.language);
    if (state.sort === "price-asc") result.sort((a, b) => a.price - b.price || compareNames(a, b));
    else if (state.sort === "price-desc") result.sort((a, b) => b.price - a.price || compareNames(a, b));
    else if (state.sort === "name") result.sort(compareNames);
    else result.sort((a, b) => a.index - b.index);
    return result;
  }
  function renderCatalog() {
    const result = filteredAddons();
    dom.resultCount.textContent = state.query.trim() || state.category !== "all"
      ? t("resultsFiltered", { count: result.length, total: addons.length }) : t("resultsAll", { count: result.length });
    $("#clear-search").hidden = !state.query;
    $("#search-shortcut").hidden = !!state.query;
    dom.grid.hidden = result.length === 0;
    $("#catalog-empty").hidden = result.length !== 0;
    dom.grid.innerHTML = result.map(addon => {
      const name = localized(addon.name);
      const badge = addon.badge ? `<span class="addon-badge ${addon.badge === "new" ? "is-new" : ""}">${addon.badge === "featured" ? icon("spark") : ""}${escapeHTML(t(addon.badge))}</span>` : "";
      return `<article class="addon-card" data-addon-id="${escapeHTML(addon.id)}">
        <div class="addon-art art-${addon.art}"><span class="addon-category">${escapeHTML(categoryName(addon.category))}</span>${badge}
          <button class="art-detail-button" type="button" data-detail="${escapeHTML(addon.id)}" aria-label="${escapeHTML(t("detailsAria", { name }))}"><img class="addon-image" src="${escapeHTML(addon.icon)}" alt="" width="142" height="142" loading="lazy" decoding="async" draggable="false" data-addon-icon></button>
        </div>
        <div class="addon-body"><h3><button class="product-name" type="button" data-detail="${escapeHTML(addon.id)}">${escapeHTML(name)}</button></h3>
          <p class="addon-description">${escapeHTML(localized(addon.description))}</p>
          <p class="addon-meta">${icon("cube")}<span>Bedrock ${escapeHTML(addon.version)}</span><span class="meta-dot" aria-hidden="true"></span><span>${escapeHTML(t("manualDelivery"))}</span></p>
          <div class="addon-bottom"><div><p class="price-label">${escapeHTML(t("price"))}</p><p class="addon-price">${escapeHTML(money(addon.price))}</p></div><button class="buy-button" type="button" data-buy="${escapeHTML(addon.id)}" aria-label="${escapeHTML(t("buyAria", { name }))}"><span>BUY</span>${icon("arrow-up")}</button></div>
        </div>
      </article>`;
    }).join("");
    installImageFallback(dom.grid);
  }

  function renderProduct() {
    const addon = addons.find(item => item.id === state.productId);
    if (!addon) return;
    $("#checkout-product").innerHTML = `<div class="checkout-product-top"><img class="checkout-image" src="${escapeHTML(addon.icon)}" alt="" width="82" height="82" data-addon-icon><div class="checkout-product-info"><p class="checkout-category">${escapeHTML(categoryName(addon.category))}</p><h3>${escapeHTML(localized(addon.name))}</h3><div class="checkout-product-meta">${addon.version ? `<span class="detail-tag">Bedrock ${escapeHTML(addon.version)}</span>` : ""}${addon.fileSize ? `<span class="detail-tag">${escapeHTML(addon.fileSize)}</span>` : ""}<span class="detail-tag">${escapeHTML(t("manualDelivery"))}</span></div></div></div><p class="checkout-description">${escapeHTML(localized(addon.description))}</p>`;
    $("#checkout-total").textContent = money(addon.price);
    const ready = !!currentWhatsAppNumber();
    $("#config-notice").hidden = ready;
    $("#whatsapp-buy").disabled = !ready;
    $("#whatsapp-buy-label").textContent = t(ready ? "continueWhatsApp" : "whatsAppNotSet");
    installImageFallback($("#checkout-product"));
  }
  function openDialog(dialog) {
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add("modal-open");
  }
  function openProduct(id) {
    if (!addons.some(addon => addon.id === id)) { showToast(t("productUnavailable")); return; }
    state.productId = id;
    $("#buyer-name").value = "";
    renderProduct();
    openDialog(dom.productDialog);
  }

  function renderHistory() {
    $("#history-help").textContent = t(storageAvailable ? "historyHelp" : "historyStorageHelp");
    $("#history-total").textContent = t("historyTotal", { count: state.orders.length });
    $("#clear-history").disabled = state.orders.length === 0;
    $("#history-empty").hidden = state.orders.length !== 0;
    $("#history-list").hidden = state.orders.length === 0;
    const dateFormat = new Intl.DateTimeFormat(state.language === "id" ? "id-ID" : "en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    $("#history-list").innerHTML = state.orders.map(order => `<article class="order-card">
      <div class="order-top"><img class="order-image" src="${escapeHTML(order.icon)}" alt="" width="58" height="58" data-addon-icon><div class="order-info"><h3>${escapeHTML(localized(order.name))}</h3><p class="order-id">${escapeHTML(t("orderId"))}: <span>${escapeHTML(order.id)}</span></p></div><p class="order-price">${escapeHTML(money(order.amount))}</p></div>
      <div class="order-meta"><time class="order-date" datetime="${escapeHTML(order.at)}">${escapeHTML(dateFormat.format(new Date(order.at)))}</time><span class="order-status" title="${escapeHTML(t("orderStatusHelp"))}">${escapeHTML(t("orderStatus"))}</span></div>
      <div class="order-actions"><button class="button button-secondary" type="button" data-order-action="resume" data-order-id="${escapeHTML(order.id)}">${icon("chat", "small-icon")}<span>${escapeHTML(t("reopenOrder"))}</span></button><button class="icon-button" type="button" data-order-action="copy" data-order-id="${escapeHTML(order.id)}" aria-label="${escapeHTML(t("copyId"))}">${icon("copy", "small-icon")}</button><button class="icon-button delete-order" type="button" data-order-action="remove" data-order-id="${escapeHTML(order.id)}" aria-label="${escapeHTML(t("removeOrder", { id: order.id }))}">${icon("trash", "small-icon")}</button></div>
    </article>`).join("");
    installImageFallback($("#history-list"));
  }
  function openHistory() { renderHistory(); openDialog(dom.historyDialog); }

  function renderConfirmation() {
    if (!state.confirmation) return;
    const { mode, id } = state.confirmation;
    $("#confirm-title").textContent = t(mode === "all" ? "clearConfirmTitle" : "removeConfirmTitle");
    $("#confirm-description").textContent = t(mode === "all" ? "clearConfirmText" : "removeConfirmText", { id });
  }
  function askToDelete(mode, id = "") {
    state.confirmation = { mode, id };
    renderConfirmation();
    openDialog(dom.confirmDialog);
  }

  function hideToast() {
    clearTimeout(state.toastTimer);
    try { if (dom.toast.matches(":popover-open")) dom.toast.hidePopover(); } catch (_) { /* Browser tanpa popover */ }
    dom.toast.hidden = true;
    document.body.append(dom.toast);
  }
  function showToast(message, url = "") {
    hideToast();
    const activeDialog = dialogs.filter(dialog => dialog.open).at(-1);
    (activeDialog || document.body).append(dom.toast);
    $("#toast-message").textContent = message;
    const link = $("#toast-link");
    link.hidden = !url;
    if (url) link.href = url; else link.removeAttribute("href");
    dom.toast.hidden = false;
    try { if (typeof dom.toast.showPopover === "function") dom.toast.showPopover(); } catch (_) { /* CSS fallback */ }
    state.toastTimer = setTimeout(hideToast, url ? 16000 : 8000);
  }

  function buildOrderMessage(order) {
    const lines = [t("waGreeting"), "", `${t("waOrderId")}: ${order.id}`,
      `${t("waProduct")}: ${localized(order.name)}`, `${t("waPrice")}: ${money(order.amount)}`];
    if (order.buyer) lines.push(`${t("waBuyer")}: ${order.buyer}`);
    lines.push(`${t("waLanguage")}: ${t("waLanguageValue")}`, "", t("waDelivery"), t("waClosing"));
    return lines.join("\n");
  }
  function whatsAppUrl(message) {
    const number = currentWhatsAppNumber();
    return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : "";
  }
  function openWhatsApp(url) {
    // Tetap sinkron di dalam aksi klik agar tidak kehilangan user gesture.
    // Tautan cadangan disediakan, karena browser dapat memblokir tab baru.
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch (_) { /* Gunakan tautan di toast */ }
  }
  function createOrderId() {
    const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    let suffix;
    do {
      const bytes = new Uint32Array(1);
      if (window.crypto && typeof window.crypto.getRandomValues === "function") window.crypto.getRandomValues(bytes);
      else bytes[0] = Math.floor(Math.random() * 0x100000000);
      suffix = bytes[0].toString(16).padStart(8, "0").toUpperCase();
    } while (state.orders.some(order => order.id === `NX-${date}-${suffix}`));
    return `NX-${date}-${suffix}`;
  }

  $("#purchase-form").addEventListener("submit", event => {
    event.preventDefault();
    const addon = addons.find(item => item.id === state.productId);
    if (!addon) { showToast(t("productUnavailable")); return; }
    if (!currentWhatsAppNumber()) { renderProduct(); showToast(t("configNotice")); return; }
    const order = {
      id: createOrderId(), addonId: addon.id, name: { ...addon.name }, amount: addon.price,
      icon: addon.icon, at: new Date().toISOString(), status: "requested",
      buyer: $("#buyer-name").value.trim().replace(/\s+/g, " ").slice(0, 60)
    };
    const url = whatsAppUrl(buildOrderMessage(order));
    state.orders.unshift(order);
    state.orders = state.orders.slice(0, MAX_ORDERS);
    const saved = persistOrders();
    dom.productDialog.close();
    openWhatsApp(url);
    showToast(t(saved ? "orderSaved" : "orderSavedTemporary"), url);
  });

  dom.grid.addEventListener("click", event => {
    const button = event.target.closest("[data-buy], [data-detail]");
    if (button) openProduct(button.dataset.buy || button.dataset.detail);
  });
  dom.filters.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    $$("[data-category]", dom.filters).forEach(filter => filter.setAttribute("aria-pressed", String(filter.dataset.category === state.category)));
    renderCatalog();
  });
  dom.search.addEventListener("input", () => { state.query = dom.search.value; renderCatalog(); });
  dom.sort.addEventListener("change", () => { state.sort = dom.sort.value; renderCatalog(); });
  $("#clear-search").addEventListener("click", () => { state.query = ""; dom.search.value = ""; renderCatalog(); dom.search.focus(); });
  $$("[data-reset-filters]").forEach(button => button.addEventListener("click", () => {
    state.query = ""; state.category = "all"; state.sort = "featured";
    dom.search.value = ""; dom.sort.value = "featured";
    renderFilters(); renderCatalog(); dom.search.focus({ preventScroll: true });
  }));
  $$("[data-open-history]").forEach(button => button.addEventListener("click", openHistory));
  $$("[data-close-dialog]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
  $$("[data-browse]").forEach(button => button.addEventListener("click", () => {
    dialogs.forEach(dialog => { if (dialog.open) dialog.close(); });
    $("#addons").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    dom.search.focus({ preventScroll: true });
  }));

  dialogs.forEach(dialog => {
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (dom.toast.parentElement === dialog) hideToast();
      if (dialog === dom.productDialog) state.productId = null;
      if (dialog === dom.confirmDialog) state.confirmation = null;
      document.documentElement.classList.toggle("modal-open", dialogs.some(item => item.open));
    });
  });

  $("#clear-history").addEventListener("click", () => { if (state.orders.length) askToDelete("all"); });
  $("#confirm-action").addEventListener("click", () => {
    if (!state.confirmation) return;
    const { mode, id } = state.confirmation;
    state.orders = mode === "all" ? [] : state.orders.filter(order => order.id !== id);
    const saved = persistOrders();
    dom.confirmDialog.close();
    showToast(t(saved ? (mode === "all" ? "historyCleared" : "orderRemoved") : "historyStorageHelp"));
  });

  async function copyOrderId(id) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(id);
        copied = true;
      }
    } catch (_) { /* Gunakan fallback lokal di bawah */ }
    if (!copied) {
      const text = document.createElement("textarea");
      text.value = id; text.setAttribute("readonly", ""); text.style.cssText = "position:fixed;left:-9999px;top:0";
      const active = document.activeElement;
      (dom.historyDialog.open ? dom.historyDialog : document.body).append(text);
      text.select();
      try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
      text.remove();
      if (active && typeof active.focus === "function") active.focus({ preventScroll: true });
    }
    showToast(t(copied ? "idCopied" : "copyFailed", { id }));
  }
  $("#history-list").addEventListener("click", event => {
    const button = event.target.closest("[data-order-action]");
    if (!button) return;
    const order = state.orders.find(item => item.id === button.dataset.orderId);
    if (!order) return;
    if (button.dataset.orderAction === "remove") askToDelete("one", order.id);
    else if (button.dataset.orderAction === "copy") copyOrderId(order.id);
    else if (button.dataset.orderAction === "resume") {
      const url = whatsAppUrl(buildOrderMessage(order));
      if (!url) { showToast(t("configNotice")); return; }
      openWhatsApp(url); showToast(t("resumeNotice"), url);
    }
  });
  $("#contact-admin").addEventListener("click", () => {
    const url = whatsAppUrl(t("waContact"));
    if (!url) { showToast(t("configNotice")); return; }
    openWhatsApp(url); showToast(t("contactNotice"), url);
  });
  $("#close-toast").addEventListener("click", hideToast);

  function applyLanguage() {
    document.documentElement.lang = state.language;
    document.title = t("pageTitle");
    $("meta[name='description']").content = t("pageDescription");
    $$("[data-i18n]").forEach(element => { element.textContent = t(element.dataset.i18n); });
    $$("[data-i18n-placeholder]").forEach(element => { element.placeholder = t(element.dataset.i18nPlaceholder); });
    $$("[data-i18n-aria]").forEach(element => { element.setAttribute("aria-label", t(element.dataset.i18nAria)); });
    $$("[data-i18n-alt]").forEach(element => { element.alt = t(element.dataset.i18nAlt); });
    $$("[data-language]").forEach(button => { button.setAttribute("aria-pressed", String(button.dataset.language === state.language)); });
    $$("[data-demo-only]").forEach(element => { element.hidden = !config.demoCatalog; });
    renderFilters(); renderCatalog(); renderHistory(); renderProduct(); renderConfirmation(); updateHistoryCounters();
  }
  $$("[data-language]").forEach(button => button.addEventListener("click", () => {
    if (state.language === button.dataset.language) return;
    state.language = button.dataset.language;
    writeStorage(keys.language, state.language);
    hideToast(); applyLanguage();
  }));

  document.addEventListener("keydown", event => {
    const active = document.activeElement;
    const typing = active && (active.matches("input, textarea, select") || active.isContentEditable);
    if (event.key === "/" && !typing && !event.ctrlKey && !event.altKey && !event.metaKey && !dialogs.some(dialog => dialog.open)) {
      event.preventDefault(); dom.search.focus(); dom.search.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (event.key === "Escape" && active === dom.search && state.query) {
      state.query = ""; dom.search.value = ""; renderCatalog();
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === keys.orders || event.key === null) { state.orders = loadOrders(); updateHistoryCounters(); renderHistory(); }
    if (event.key === keys.language && ["id", "en"].includes(event.newValue)) { state.language = event.newValue; hideToast(); applyLanguage(); }
  });

  let navigationScheduled = false;
  function updateNavigation() {
    const section = $("#addons").getBoundingClientRect().top <= 190 ? "addons" : "home";
    $$("[data-nav]").forEach(link => {
      const active = link.dataset.nav === section;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
    const mobileAddonButton = $(".mobile-bottom-nav [data-browse]");
    mobileAddonButton.classList.toggle("is-active", section === "addons");
    if (section === "addons") mobileAddonButton.setAttribute("aria-current", "page"); else mobileAddonButton.removeAttribute("aria-current");
    navigationScheduled = false;
  }
  window.addEventListener("scroll", () => {
    if (!navigationScheduled) { navigationScheduled = true; requestAnimationFrame(updateNavigation); }
  }, { passive: true });
  window.addEventListener("resize", updateNavigation);
  $("#current-year").textContent = String(new Date().getFullYear());
  applyLanguage(); updateNavigation();
})();
