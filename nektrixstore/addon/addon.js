
window.NEKTRIX_CONFIG = {
  whatsappNumber: "6289635890502", // Ganti dengan nomor WhatsApp admin
  defaultLanguage: "id",
  currency: "IDR",
  demoCatalog: true,
  defaultVersion: "1.26+",
  storageKey: "nektrix-store-v1"
};

window.NEKTRIX_ADDONS = [
  {
    id: "aurelium",
    name: "Aurelium Skills BE",
    price: 5000,
    category: "survival",
    description: {
      id: "Aurelium Skills / AuraSkills menghadirkan sistem RPG yang membuat survival lebih menarik melalui berbagai skill, level, EXP, dan atribut karakter. Tingkatkan kemampuan seperti Mining, Farming, Combat, Fishing, dan lainnya dengan mengumpulkan EXP, membuka kemampuan baru, serta mengembangkan karakter sesuai gaya bermain.",
      en: "Enhance your survival experience with Aurelium Skills / AuraSkills, featuring an RPG-based progression system with diverse skills, levels, EXP, and character attributes. Improve abilities such as Mining, Farming, Combat, Fishing, and more as you explore, gather resources, defeat enemies, and develop your character."
    },
    icon: "icon/aurelium.png",
    version: "1.26+",
    fileSize: "300 KB",
    badge: "",
    art: "forest",
    tags: ["survival"]
  }
];

// WhatsApp checkout
window.NEKTRIX_CHECKOUT = function(addon) {
  const number = String(window.NEKTRIX_CONFIG.whatsappNumber || "")
    .replace(/\D/g, "");

  if (!number) {
    alert("Nomor WhatsApp admin belum diatur!");
    return;
  }

  const message = [
    "Halo Admin NEKTRIX!",
    "",
    "Saya ingin membeli addon berikut:",
    "Nama: " + addon.name,
    "Harga: Rp" + Number(addon.price).toLocaleString("id-ID"),
    "Versi: " + addon.version,
    "",
    "Mohon informasi pembeliannya."
  ].join("\n");

  const url = "https://wa.me/" + number + "?text=" + encodeURIComponent(message);

  window.open(url, "_blank");
};
