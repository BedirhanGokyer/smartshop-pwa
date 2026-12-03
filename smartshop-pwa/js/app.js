const API_URL = "https://dummyjson.com/products?limit=20";
const FAVORITES_STORAGE_KEY = "smartshop_favorites";
const THEME_STORAGE_KEY = "smartshop_theme";

const productList = document.getElementById("productList");
const searchInput = document.getElementById("searchInput");
const message = document.getElementById("message");
const refreshBtn = document.getElementById("refreshBtn");
const detailView = document.getElementById("detailView");
const productDetail = document.getElementById("productDetail");
const backBtn = document.getElementById("backBtn");
const categoryFilter = document.getElementById("categoryFilter");
const priceSort = document.getElementById("priceSort");
const favoritesFilterBtn = document.getElementById("favoritesFilterBtn");
const filterArea = document.getElementById("filterArea");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

let products = [];
let favorites = loadFavorites();
let showOnlyFavorites = false;
let activeDetailProductId = null;

// Görev 3: Favori ürünleri localStorage ile yükleme ve kaydetme
function loadFavorites() {
  try {
    const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!saved) {
      return [];
    }
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Favoriler okunamadı:", error);
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
}

function isFavorite(productId) {
  return favorites.includes(productId);
}

function updateFavoritesButton() {
  const icon = showOnlyFavorites ? "♥" : "♡";
  favoritesFilterBtn.textContent = `${icon} Favorilerim (${favorites.length})`;
  favoritesFilterBtn.classList.toggle("active", showOnlyFavorites);
  favoritesFilterBtn.setAttribute("aria-pressed", String(showOnlyFavorites));
}

function toggleFavorite(productId) {
  if (isFavorite(productId)) {
    favorites = favorites.filter(function (id) {
      return id !== productId;
    });
  } else {
    favorites.push(productId);
  }
  saveFavorites();
  updateFavoritesButton();
  applyFiltersAndRender();
  if (activeDetailProductId === productId && !detailView.hidden) {
    showProductDetail(productId);
  }
}

// Görev 4: Koyu tema geçişi ve localStorage ile saklama
function applyTheme(isDark) {
  document.body.classList.toggle("dark-theme", isDark);
  themeToggleBtn.textContent = isDark ? "☀️ Açık Tema" : "🌙 Koyu Tema";
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isDark ? "#312e81" : "#4338ca");
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  applyTheme(savedTheme === "dark");
}

themeToggleBtn.addEventListener("click", function () {
  const isDark = document.body.classList.toggle("dark-theme");
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
  themeToggleBtn.textContent = isDark ? "☀️ Açık Tema" : "🌙 Koyu Tema";
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isDark ? "#312e81" : "#4338ca");
  }
});

// Görev 1: API verilerinden benzersiz kategorileri çıkarıp select'e ekleme
function populateCategories(productArray) {
  const previousValue = categoryFilter.value;
  const uniqueCategories = [
    ...new Set(
      productArray.map(function (product) {
        return product.category;
      })
    )
  ].sort();

  categoryFilter.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "Tüm Kategoriler";
  categoryFilter.appendChild(allOption);

  uniqueCategories.forEach(function (category) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    categoryFilter.appendChild(option);
  });

  if (uniqueCategories.includes(previousValue)) {
    categoryFilter.value = previousValue;
  } else {
    categoryFilter.value = "all";
  }
}

// Arama + Görev 1 (Kategori) + Görev 2 (Fiyat Sıralama) + Görev 3 (Favoriler)
function applyFiltersAndRender() {
  const searchText = searchInput.value.trim().toLocaleLowerCase("tr-TR");
  const selectedCategory = categoryFilter.value;
  const sortOrder = priceSort.value;

  let filteredProducts = products.filter(function (product) {
    const matchesSearch = product.title
      .toLocaleLowerCase("tr-TR")
      .includes(searchText);
    const matchesCategory =
      selectedCategory === "all" || product.category === selectedCategory;
    const matchesFavorite = !showOnlyFavorites || isFavorite(product.id);
    return matchesSearch && matchesCategory && matchesFavorite;
  });

  if (sortOrder === "asc") {
    filteredProducts = [...filteredProducts].sort(function (a, b) {
      return a.price - b.price;
    });
  } else if (sortOrder === "desc") {
    filteredProducts = [...filteredProducts].sort(function (a, b) {
      return b.price - a.price;
    });
  }

  renderProducts(filteredProducts);

  if (filteredProducts.length > 0) {
    message.textContent = `${filteredProducts.length} ürün listeleniyor.`;
  }
}

async function fetchProducts() {
  message.textContent = "Ürünler yükleniyor...";
  refreshBtn.disabled = true;
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error("API bağlantı hatası");
    }
    const data = await response.json();
    products = data.products;
    populateCategories(products);
    applyFiltersAndRender();
    if (
      !searchInput.value.trim() &&
      categoryFilter.value === "all" &&
      !showOnlyFavorites
    ) {
      message.textContent = `${products.length} ürün yüklendi.`;
    }
  } catch (error) {
    console.error(error);
    message.textContent =
      "Ürünler yüklenemedi. İnternet bağlantınızı kontrol ediniz.";
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderProducts(productArray) {
  productList.replaceChildren();
  if (productArray.length === 0) {
    message.textContent = showOnlyFavorites
      ? "Favori ürün bulunamadı."
      : "Ürün bulunamadı.";
    return;
  }
  productArray.forEach(function (product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("img");
    image.src = product.thumbnail;
    image.alt = product.title;

    const title = document.createElement("h3");
    title.textContent = product.title;

    const category = document.createElement("span");
    category.className = "category";
    category.textContent = product.category;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `$${product.price.toFixed(2)}`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const detailButton = document.createElement("button");
    detailButton.type = "button";
    detailButton.className = "detail-btn";
    detailButton.textContent = "İncele";
    detailButton.addEventListener("click", function () {
      showProductDetail(product.id);
    });

    const favButton = document.createElement("button");
    favButton.type = "button";
    const favorited = isFavorite(product.id);
    favButton.className = favorited
      ? "favorite-btn is-favorite"
      : "favorite-btn";
    favButton.textContent = favorited ? "♥ Favori" : "♡ Favori";
    favButton.setAttribute("aria-pressed", String(favorited));
    favButton.addEventListener("click", function () {
      toggleFavorite(product.id);
    });

    actions.append(detailButton, favButton);
    card.append(image, title, category, price, actions);
    productList.appendChild(card);
  });
}

searchInput.addEventListener("input", applyFiltersAndRender);
categoryFilter.addEventListener("change", applyFiltersAndRender);
priceSort.addEventListener("change", applyFiltersAndRender);

favoritesFilterBtn.addEventListener("click", function () {
  showOnlyFavorites = !showOnlyFavorites;
  updateFavoritesButton();
  applyFiltersAndRender();
});

function showProductDetail(productId) {
  const product = products.find(function (item) {
    return item.id === productId;
  });
  if (!product) {
    return;
  }
  activeDetailProductId = productId;
  productList.hidden = true;
  detailView.hidden = false;
  document.querySelector(".search-area").hidden = true;
  filterArea.hidden = true;
  message.hidden = true;

  productDetail.replaceChildren();

  const image = document.createElement("img");
  image.src = product.thumbnail;
  image.alt = product.title;

  const title = document.createElement("h2");
  title.textContent = product.title;

  const price = document.createElement("p");
  price.className = "price";
  price.textContent = `$${product.price.toFixed(2)}`;

  const description = document.createElement("p");
  description.textContent = product.description;

  const category = document.createElement("p");
  category.textContent = `Kategori: ${product.category}`;

  const rating = document.createElement("p");
  rating.textContent = `Puan: ${product.rating} / 5`;

  const stock = document.createElement("p");
  stock.textContent = `Stok: ${product.stock}`;

  const favButton = document.createElement("button");
  favButton.type = "button";
  const favorited = isFavorite(product.id);
  favButton.className = favorited
    ? "favorite-btn is-favorite detail-fav-btn"
    : "favorite-btn detail-fav-btn";
  favButton.textContent = favorited
    ? "♥ Favorilerden Çıkar"
    : "♡ Favorilere Ekle";
  favButton.addEventListener("click", function () {
    toggleFavorite(product.id);
  });

  productDetail.append(
    image,
    title,
    price,
    description,
    category,
    rating,
    stock,
    favButton
  );
  window.scrollTo(0, 0);
}

backBtn.addEventListener("click", function () {
  activeDetailProductId = null;
  detailView.hidden = true;
  productList.hidden = false;
  document.querySelector(".search-area").hidden = false;
  filterArea.hidden = false;
  message.hidden = false;
});

refreshBtn.addEventListener("click", function () {
  searchInput.value = "";
  categoryFilter.value = "all";
  priceSort.value = "default";
  showOnlyFavorites = false;
  updateFavoritesButton();
  fetchProducts();
});

initTheme();
updateFavoritesButton();
fetchProducts();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async function () {
    try {
      const registration =
        await navigator.serviceWorker.register("./sw.js");
      console.log(
        "Service Worker kaydedildi:",
        registration.scope
      );
    } catch (error) {
      console.error(
        "Service Worker kayıt hatası:",
        error
      );
    }
  });
}

const connectionStatus = document.getElementById("connectionStatus");

function updateConnectionStatus() {
  if (navigator.onLine) {
    connectionStatus.textContent = "● Çevrim içi";
    connectionStatus.className = "status online";
  } else {
    connectionStatus.textContent =
      "● Çevrim dışı - Kayıtlı veriler görüntüleniyor.";
    connectionStatus.className = "status offline";
  }
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
updateConnectionStatus();

const installBtn = document.getElementById("installBtn");
let deferredPrompt = null;

window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  deferredPrompt = event;
  installBtn.hidden = false;
});

installBtn.addEventListener("click", async function () {
  if (!deferredPrompt) {
    return;
  }
  await deferredPrompt.prompt();
  const result = await deferredPrompt.userChoice;
  if (result.outcome === "accepted") {
    console.log("Kullanıcı yüklemeyi kabul etti.");
  } else {
    console.log("Kullanıcı yüklemeyi reddetti.");
  }
  deferredPrompt = null;
  installBtn.hidden = true;
});

window.addEventListener("appinstalled", function () {
  installBtn.hidden = true;
  deferredPrompt = null;
  console.log("SmartShop uygulaması yüklendi.");
});
