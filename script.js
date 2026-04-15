const STORAGE_KEYS = {
  bookings: "theo-gutlife-bookings",
  gallery: "theo-gutlife-gallery",
  products: "theo-gutlife-products",
  admin: "theo-gutlife-admin",
  settings: "theo-gutlife-settings",
};

const STUDIO = {
  name: "Theo GUT Life Tattoo",
  email: "kontakt@theogutlife-tattoo.de",
  adminPassword: "TheoGutlife123",
};

const defaultGallery = [
  { id: crypto.randomUUID(), title: "Blackwork Detail", style: "Starke Linien, klare Kontraste", image: "https://images.unsplash.com/photo-1565058379802-bbe93b2f703a?auto=format&fit=crop&w=900&q=80" },
  { id: crypto.randomUUID(), title: "Fine Line Concept", style: "Feine Linien mit ruhiger Komposition", image: "https://images.unsplash.com/photo-1542728928-1413d1894ed1?auto=format&fit=crop&w=900&q=80" },
  { id: crypto.randomUUID(), title: "Statement Piece", style: "Individuelle Motive mit Charakter", image: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=900&q=80" },
];

const defaultProducts = [
  { id: crypto.randomUUID(), name: "Aftercare Balm", description: "Pflegeprodukt fuer frische Tattoos mit ruhiger, sauberer Textur.", price: "19,90 EUR" },
  { id: crypto.randomUUID(), name: "Studio Shirt", description: "Minimalistisches Theo GUT Life Tattoo Shirt fuer den Alltag.", price: "34,90 EUR" },
  { id: crypto.randomUUID(), name: "Gift Card", description: "Geschenkgutschein fuer Beratungen, Sessions oder Studio-Merch.", price: "ab 50,00 EUR" },
];

const brandTrigger = document.querySelector("#brandTrigger");
const bookingForm = document.querySelector("#bookingForm");
const bookingMessage = document.querySelector("#bookingMessage");
const galleryGrid = document.querySelector("#galleryGrid");
const shopGrid = document.querySelector("#shopGrid");
const studioMailText = document.querySelector("#studioMailText");
const requestList = document.querySelector("#requestList");
const adminPanel = document.querySelector("#adminPanel");
const adminGateway = document.querySelector("#adminGateway");
const closeAdminGateway = document.querySelector("#closeAdminGateway");
const adminLoginForm = document.querySelector("#adminLoginForm");
const adminLoginMessage = document.querySelector("#adminLoginMessage");
const logoutButton = document.querySelector("#logoutButton");
const galleryForm = document.querySelector("#galleryForm");
const productForm = document.querySelector("#productForm");
const galleryAdminList = document.querySelector("#galleryAdminList");
const productAdminList = document.querySelector("#productAdminList");
const settingsForm = document.querySelector("#settingsForm");
let brandClickCount = 0;
let brandClickTimer = null;

function getStudioEmail() {
  const settings = readStore(STORAGE_KEYS.settings, { email: STUDIO.email });
  return settings.email || STUDIO.email;
}

function syncStudioEmail() {
  const email = getStudioEmail();
  studioMailText.textContent = `E-Mail: ${email}`;
  settingsForm.elements.studioEmail.value = email;
}

function readStore(key, fallback) {
  const value = localStorage.getItem(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function ensureSeedData() {
  if (!localStorage.getItem(STORAGE_KEYS.gallery)) writeStore(STORAGE_KEYS.gallery, defaultGallery);
  if (!localStorage.getItem(STORAGE_KEYS.products)) writeStore(STORAGE_KEYS.products, defaultProducts);
  if (!localStorage.getItem(STORAGE_KEYS.bookings)) writeStore(STORAGE_KEYS.bookings, []);
}

function renderGallery() {
  const galleryItems = readStore(STORAGE_KEYS.gallery, []);
  const template = document.querySelector("#galleryTemplate");
  const adminTemplate = document.querySelector("#adminListItemTemplate");
  galleryGrid.innerHTML = "";
  galleryAdminList.innerHTML = "";

  galleryItems.forEach((item) => {
    const node = template.content.cloneNode(true);
    const image = node.querySelector("img");
    image.src = item.image;
    image.alt = item.title;
    node.querySelector("h3").textContent = item.title;
    node.querySelector("p").textContent = item.style;
    galleryGrid.appendChild(node);

    const adminNode = adminTemplate.content.cloneNode(true);
    adminNode.querySelector("h4").textContent = item.title;
    adminNode.querySelector("p").textContent = item.style;
    adminNode.querySelector(".edit-button").remove();
    adminNode.querySelector(".delete-button").addEventListener("click", () => deleteGalleryItem(item.id));
    galleryAdminList.appendChild(adminNode);
  });
}

function renderProducts() {
  const products = readStore(STORAGE_KEYS.products, []);
  const template = document.querySelector("#productTemplate");
  const adminTemplate = document.querySelector("#adminListItemTemplate");
  shopGrid.innerHTML = "";
  productAdminList.innerHTML = "";
  products.forEach((item) => {
    const node = template.content.cloneNode(true);
    node.querySelector("h3").textContent = item.name;
    node.querySelector(".product-description").textContent = item.description;
    node.querySelector(".product-price").textContent = item.price;
    shopGrid.appendChild(node);

    const adminNode = adminTemplate.content.cloneNode(true);
    adminNode.querySelector("h4").textContent = item.name;
    adminNode.querySelector("p").textContent = `${item.price} | ${item.description}`;
    adminNode.querySelector(".edit-button").addEventListener("click", () => loadProductIntoForm(item.id));
    adminNode.querySelector(".delete-button").addEventListener("click", () => deleteProduct(item.id));
    productAdminList.appendChild(adminNode);
  });
}

function formatBookingMeta(request) {
  return `${request.date} um ${request.time} | ${request.placement} | ${request.size} | ${request.phone} | ${request.email}`;
}

function renderRequests() {
  const requests = readStore(STORAGE_KEYS.bookings, []);
  const template = document.querySelector("#requestTemplate");
  requestList.innerHTML = "";

  if (!requests.length) {
    requestList.innerHTML = "<p class='lead'>Noch keine Termin-Anfragen vorhanden.</p>";
    return;
  }

  requests.slice().reverse().forEach((request) => {
    const node = template.content.cloneNode(true);
    const wrapper = node.querySelector(".request-item");
    const status = node.querySelector(".request-status");
    const approveButton = node.querySelector(".approve-button");
    const rejectButton = node.querySelector(".reject-button");

    node.querySelector("h4").textContent = request.name;
    status.textContent = request.status === "approved" ? "Bestaetigt" : request.status === "rejected" ? "Abgelehnt" : "Offen";
    status.classList.add(request.status);
    node.querySelector(".request-meta").textContent = formatBookingMeta(request);
    node.querySelector(".request-idea").textContent = request.idea;
    approveButton.addEventListener("click", () => updateBookingStatus(request.id, "approved"));
    rejectButton.addEventListener("click", () => updateBookingStatus(request.id, "rejected"));

    if (request.status !== "pending") {
      approveButton.disabled = true;
      rejectButton.disabled = true;
    }

    requestList.appendChild(wrapper);
  });
}

function updateBookingStatus(id, status) {
  const requests = readStore(STORAGE_KEYS.bookings, []);
  const updated = requests.map((request) => request.id === id ? { ...request, status } : request);
  writeStore(STORAGE_KEYS.bookings, updated);
  renderRequests();

  const request = updated.find((entry) => entry.id === id);
  if (!request) return;

  const subject = encodeURIComponent(status === "approved" ? `Termin bestaetigt bei ${STUDIO.name}` : `Rueckmeldung zu deiner Anfrage bei ${STUDIO.name}`);
  const body = encodeURIComponent(
    status === "approved"
      ? `Hallo ${request.name},\n\ndein Termin am ${request.date} um ${request.time} wurde bestaetigt.\n\nBitte beachte: Absagen sind bis 24 Stunden vorher kostenlos. Bei Nichterscheinen oder spaeter Absage wird eine Pauschalgebuehr von 50 EUR erhoben.\n\nViele Gruesse\n${STUDIO.name}`
      : `Hallo ${request.name},\n\ndeine Anfrage fuer ${request.date} um ${request.time} konnte so leider nicht bestaetigt werden.\nBitte melde dich gerne fuer einen Alternativtermin.\n\nViele Gruesse\n${STUDIO.name}`
  );

  window.open(`mailto:${request.email}?subject=${subject}&body=${body}`, "_blank");
}

function submitBooking(event) {
  event.preventDefault();
  const formData = new FormData(bookingForm);
  const request = {
    id: crypto.randomUUID(),
    status: "pending",
    createdAt: new Date().toISOString(),
    name: formData.get("name")?.toString().trim(),
    email: formData.get("email")?.toString().trim(),
    phone: formData.get("phone")?.toString().trim(),
    date: formData.get("date")?.toString(),
    time: formData.get("time")?.toString(),
    placement: formData.get("placement")?.toString().trim(),
    size: formData.get("size")?.toString().trim(),
    budget: formData.get("budget")?.toString().trim() || "nicht angegeben",
    idea: formData.get("idea")?.toString().trim(),
  };

  const requests = readStore(STORAGE_KEYS.bookings, []);
  requests.push(request);
  writeStore(STORAGE_KEYS.bookings, requests);
  renderRequests();
  bookingForm.reset();

  const subject = encodeURIComponent(`Neue Terminanfrage - ${request.name}`);
  const body = encodeURIComponent(`Neue Terminanfrage fuer ${STUDIO.name}\n\nName: ${request.name}\nE-Mail: ${request.email}\nTelefon: ${request.phone}\nWunschdatum: ${request.date}\nUhrzeit: ${request.time}\nKoerperstelle: ${request.placement}\nGroesse: ${request.size}\nBudget: ${request.budget}\n\nMotivbeschreibung:\n${request.idea}\n\nHinweis: Kunde hat die Termin- und Ausfallregelung akzeptiert.`);
  bookingMessage.textContent = "Deine Anfrage wurde gespeichert. Es oeffnet sich jetzt dein Mailprogramm fuer die Uebermittlung an das Studio.";
  window.open(`mailto:${getStudioEmail()}?subject=${subject}&body=${body}`, "_blank");
}

function updateAdminVisibility() {
  const isLoggedIn = localStorage.getItem(STORAGE_KEYS.admin) === "true";
  adminPanel.classList.toggle("hidden", !isLoggedIn);
}

function openAdminGateway() {
  adminGateway.classList.remove("hidden");
}

function closeAdminOverlay() {
  if (localStorage.getItem(STORAGE_KEYS.admin) !== "true") {
    adminGateway.classList.add("hidden");
  }
}

function handleBrandTrigger(event) {
  event.preventDefault();
  brandClickCount += 1;
  clearTimeout(brandClickTimer);

  if (brandClickCount >= 5) {
    brandClickCount = 0;
    openAdminGateway();
    return;
  }

  brandClickTimer = setTimeout(() => {
    brandClickCount = 0;
  }, 1200);
}

function handleLogin(event) {
  event.preventDefault();
  const formData = new FormData(adminLoginForm);
  const password = formData.get("accessKey")?.toString();
  if (password === STUDIO.adminPassword) {
    localStorage.setItem(STORAGE_KEYS.admin, "true");
    adminLoginMessage.textContent = "Login erfolgreich.";
    adminLoginForm.reset();
    updateAdminVisibility();
    return;
  }
  adminLoginMessage.textContent = "Passwort ist nicht korrekt.";
}

function handleLogout() {
  localStorage.setItem(STORAGE_KEYS.admin, "false");
  adminLoginMessage.textContent = "";
  updateAdminVisibility();
  adminGateway.classList.add("hidden");
}

function handleGalleryUpload(event) {
  event.preventDefault();
  const formData = new FormData(galleryForm);
  const file = formData.get("image");
  if (!(file instanceof File) || !file.size) return;

  const reader = new FileReader();
  reader.onload = () => {
    const current = readStore(STORAGE_KEYS.gallery, []);
    current.unshift({
      id: crypto.randomUUID(),
      title: formData.get("title")?.toString().trim(),
      style: formData.get("style")?.toString().trim(),
      image: reader.result,
    });
    writeStore(STORAGE_KEYS.gallery, current);
    renderGallery();
    galleryForm.reset();
  };
  reader.readAsDataURL(file);
}

function handleProductSave(event) {
  event.preventDefault();
  const formData = new FormData(productForm);
  const products = readStore(STORAGE_KEYS.products, []);
  const productId = formData.get("productId")?.toString();
  const nextProduct = {
    id: productId || crypto.randomUUID(),
    name: formData.get("name")?.toString().trim(),
    price: formData.get("price")?.toString().trim(),
    description: formData.get("description")?.toString().trim(),
  };

  const updatedProducts = productId
    ? products.map((product) => product.id === productId ? nextProduct : product)
    : [nextProduct, ...products];

  writeStore(STORAGE_KEYS.products, updatedProducts);
  renderProducts();
  productForm.reset();
}

function loadProductIntoForm(id) {
  const products = readStore(STORAGE_KEYS.products, []);
  const product = products.find((entry) => entry.id === id);
  if (!product) return;
  productForm.elements.productId.value = product.id;
  productForm.elements.name.value = product.name;
  productForm.elements.price.value = product.price;
  productForm.elements.description.value = product.description;
}

function deleteProduct(id) {
  const products = readStore(STORAGE_KEYS.products, []);
  writeStore(STORAGE_KEYS.products, products.filter((entry) => entry.id !== id));
  renderProducts();
  if (productForm.elements.productId.value === id) productForm.reset();
}

function deleteGalleryItem(id) {
  const items = readStore(STORAGE_KEYS.gallery, []);
  writeStore(STORAGE_KEYS.gallery, items.filter((entry) => entry.id !== id));
  renderGallery();
}

function handleSettingsSave(event) {
  event.preventDefault();
  const formData = new FormData(settingsForm);
  writeStore(STORAGE_KEYS.settings, { email: formData.get("studioEmail")?.toString().trim() });
  syncStudioEmail();
}

ensureSeedData();
syncStudioEmail();
renderGallery();
renderProducts();
renderRequests();
updateAdminVisibility();

brandTrigger.addEventListener("click", handleBrandTrigger);
bookingForm.addEventListener("submit", submitBooking);
adminLoginForm.addEventListener("submit", handleLogin);
logoutButton.addEventListener("click", handleLogout);
closeAdminGateway.addEventListener("click", closeAdminOverlay);
galleryForm.addEventListener("submit", handleGalleryUpload);
productForm.addEventListener("submit", handleProductSave);
settingsForm.addEventListener("submit", handleSettingsSave);
