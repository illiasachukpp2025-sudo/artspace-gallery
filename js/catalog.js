window.initializeCatalogPage = async function initializeCatalogPage() {
  if (window.artspaceCleanupCatalog) window.artspaceCleanupCatalog();
  const grid = document.getElementById("catalogGrid");
  if (!grid) return;

  const artworks = await loadArtworks();
  if (!grid.isConnected) return;

  const emptyBox = document.getElementById("catalogEmpty");
  const searchInput = document.getElementById("searchInput");
  const genreSelect = document.getElementById("genreFilter");
  const authorSelect = document.getElementById("authorFilter");
  const techniqueSelect = document.getElementById("techniqueFilter");
  const sortSelect = document.getElementById("sortFilter");
  const resetBtn = document.getElementById("resetBtn");
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lbImg");
  const roomScene = document.getElementById("lbRoom");
  const roomControls = document.getElementById("lbRoomControls");
  const viewArtworkButton = document.getElementById("lbViewArtwork");
  const viewRoomButton = document.getElementById("lbViewRoom");
  const wallSwatches = document.querySelectorAll(".lightbox__wall-swatch");
  const scaleInput = document.getElementById("lbScale");
  const scaleValue = document.getElementById("lbScaleValue");
  const previousButton = document.getElementById("lbPrev");
  const nextButton = document.getElementById("lbNext");
  const counter = document.getElementById("lbCounter");
  const toast = document.getElementById("shareToast");
  let visibleArtworks = [];
  let currentIndex = -1;
  let toastTimer;
  const scaleNames = { 1: "Маленький", 2: "Середній", 3: "Великий" };

  function setLightboxView(view) {
    const showRoom = view === "room";
    roomScene.classList.toggle("is-art-only", !showRoom);
    roomControls.classList.toggle("hidden", !showRoom);
    viewArtworkButton.classList.toggle("is-active", !showRoom);
    viewArtworkButton.setAttribute("aria-pressed", String(!showRoom));
    viewRoomButton.classList.toggle("is-active", showRoom);
    viewRoomButton.setAttribute("aria-pressed", String(showRoom));
  }

  viewArtworkButton.addEventListener("click", () => setLightboxView("artwork"));
  viewRoomButton.addEventListener("click", () => setLightboxView("room"));

  wallSwatches.forEach((swatch) => {
    swatch.addEventListener("click", () => {
      roomScene.dataset.wall = swatch.dataset.wall;
      wallSwatches.forEach((item) => {
        const selected = item === swatch;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
    });
  });

  scaleInput.addEventListener("input", () => {
    const name = scaleNames[scaleInput.value];
    roomScene.dataset.scale = scaleInput.value;
    scaleValue.textContent = name;
    scaleInput.setAttribute("aria-valuetext", name);
  });

  const populateSelect = (selectEl, values) => {
    [...new Set(values)].forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      selectEl.appendChild(option);
    });
  };

  populateSelect(genreSelect, artworks.map((art) => art.genre));
  populateSelect(authorSelect, artworks.map((art) => art.author));
  populateSelect(techniqueSelect, artworks.map((art) => art.technique));

  const params = new URLSearchParams(window.location.search);
  const restoreSelect = (select, paramName) => {
    const value = params.get(paramName);
    if ([...select.options].some((option) => option.value === value)) {
      select.value = value;
    }
  };

  searchInput.value = params.get("q") || "";
  restoreSelect(genreSelect, "genre");
  restoreSelect(authorSelect, "author");
  restoreSelect(techniqueSelect, "technique");
  restoreSelect(sortSelect, "sort");

  function syncFiltersToUrl() {
    const url = new URL(window.location.href);
    const values = {
      q: searchInput.value.trim(),
      genre: genreSelect.value === "all" ? "" : genreSelect.value,
      author: authorSelect.value === "all" ? "" : authorSelect.value,
      technique: techniqueSelect.value === "all" ? "" : techniqueSelect.value,
      sort: sortSelect.value === "default" ? "" : sortSelect.value
    };

    Object.entries(values).forEach(([key, value]) => {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    });
    window.history.replaceState(null, "", url);
  }

  function getArtworkImage(art) {
    if (typeof art.image !== "string") return getArtFallbackSVG(art);
    try {
      const imageUrl = new URL(art.image, window.location.href);
      const assetsPath = new URL("assets/", window.location.href).pathname;
      if (
        imageUrl.origin === window.location.origin &&
        imageUrl.pathname.startsWith(assetsPath) &&
        /\.(png|jpe?g|webp|gif|avif)$/i.test(imageUrl.pathname)
      ) {
        return imageUrl.href;
      }
    } catch {
      return getArtFallbackSVG(art);
    }
    return getArtFallbackSVG(art);
  }

  function syncArtworkToUrl(art) {
    const url = new URL(window.location.href);
    url.searchParams.set("art", String(art.id));
    window.history.replaceState(null, "", url);
  }

  function clearArtworkFromUrl() {
    const url = new URL(window.location.href);
    url.searchParams.delete("art");
    window.history.replaceState(null, "", url);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function renderCatalog() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const genre = genreSelect.value;
    const author = authorSelect.value;
    const technique = techniqueSelect.value;
    const favorites = getFavorites();

    const filtered = artworks.filter((art) => {
      const title = String(art.title ?? "").toLocaleLowerCase();
      const artist = String(art.author ?? "").toLocaleLowerCase();
      return (
        (!query || title.includes(query) || artist.includes(query)) &&
        (genre === "all" || art.genre === genre) &&
        (author === "all" || art.author === author) &&
        (technique === "all" || art.technique === technique)
      );
    });

    const ordered = filtered.map((art, index) => ({ art, index }));
    const compare = {
      "price-asc": (a, b) => Number(a.art.basePrice) - Number(b.art.basePrice),
      "price-desc": (a, b) => Number(b.art.basePrice) - Number(a.art.basePrice),
      "year-desc": (a, b) => Number(b.art.year) - Number(a.art.year)
    }[sortSelect.value];
    if (compare) ordered.sort((a, b) => compare(a, b) || a.index - b.index);
    visibleArtworks = ordered.map(({ art }) => art);

    grid.replaceChildren();
    emptyBox.classList.toggle("hidden", visibleArtworks.length > 0);

    visibleArtworks.forEach((art) => {
      const card = document.createElement("article");
      card.className = "art-card";

      const media = document.createElement("div");
      media.className = "art-card__media";
      media.dataset.openLb = String(art.id);

      const image = document.createElement("img");
      image.srcset = getArtResponsiveSources(art);
      image.sizes = "(max-width: 819px) calc(100vw - 32px), (max-width: 960px) 45vw, (max-width: 1280px) 30vw, 380px";
      image.src = getArtworkImage(art);
      image.alt = String(art.title ?? "");
      image.width = 800;
      image.height = 457;
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        image.removeAttribute("srcset");
        image.removeAttribute("sizes");
        image.src = getArtFallbackSVG(art);
      }, { once: true });

      const favoriteButton = document.createElement("button");
      const isFavorite = favorites.includes(art.id);
      favoriteButton.type = "button";
      favoriteButton.className = `fav-toggle${isFavorite ? " active" : ""}`;
      favoriteButton.dataset.favId = String(art.id);
      favoriteButton.setAttribute("aria-label", `${isFavorite ? "Видалити з" : "Додати до"} добірки: ${String(art.title ?? "")}`);
      favoriteButton.setAttribute("aria-pressed", String(isFavorite));
      favoriteButton.textContent = isFavorite ? "♥" : "♡";
      media.append(image, favoriteButton);

      const body = document.createElement("div");
      body.className = "art-card__body";
      const meta = document.createElement("span");
      meta.className = "art-card__meta";
      meta.textContent = `${String(art.genre ?? "")} • ${String(art.technique ?? "")}`;

      const title = document.createElement("h3");
      title.textContent = String(art.title ?? "");
      const author = document.createElement("p");
      author.className = "art-card__author";
      author.textContent = `${String(art.author ?? "")}, ${String(art.year ?? "")}`;

      const footer = document.createElement("div");
      footer.className = "art-card__footer";
      const price = document.createElement("strong");
      price.textContent = `від ${String(art.basePrice ?? "")} грн`;
      const detailsButton = document.createElement("button");
      detailsButton.type = "button";
      detailsButton.className = "btn btn--outline btn--sm";
      detailsButton.dataset.openLb = String(art.id);
      detailsButton.textContent = "Огляд";
      footer.append(price, detailsButton);
      body.append(meta, title, author, footer);
      card.append(media, body);
      grid.appendChild(card);
    });

    syncFiltersToUrl();
  }

  function updateLightbox() {
    const art = visibleArtworks[currentIndex];
    if (!art) return;

    lightboxImage.width = 800;
    lightboxImage.height = 457;
    lightboxImage.decoding = "async";
    lightboxImage.srcset = getArtResponsiveSources(art);
    lightboxImage.sizes = "(max-width: 819px) calc(100vw - 32px), 50vw";
    lightboxImage.src = getArtworkImage(art);
    lightboxImage.onerror = () => {
      lightboxImage.removeAttribute("srcset");
      lightboxImage.removeAttribute("sizes");
      lightboxImage.src = getArtFallbackSVG(art);
    };
    lightboxImage.alt = String(art.title ?? "");
    document.getElementById("lbMeta").textContent =
      `${String(art.genre ?? "")} • ${String(art.technique ?? "")} • ${String(art.year ?? "")}`;
    document.getElementById("lbTitle").textContent = String(art.title ?? "");
    document.getElementById("lbAuthor").textContent = `Автор: ${String(art.author ?? "")}`;
    document.getElementById("lbDesc").textContent = String(art.description ?? "");
    document.getElementById("lbPrice").textContent =
      `Базова ціна оригіналу/принту: ${String(art.basePrice ?? "")} грн`;
    counter.textContent = `${currentIndex + 1} / ${visibleArtworks.length}`;
    previousButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === visibleArtworks.length - 1;
    syncArtworkToUrl(art);
  }

  function openLightbox(id) {
    const index = visibleArtworks.findIndex((art) => String(art.id) === String(id));
    if (index < 0) return;
    currentIndex = index;
    setLightboxView("artwork");
    updateLightbox();
    lightbox.classList.remove("hidden");
  }

  function closeLightbox() {
    lightbox.classList.add("hidden");
    clearArtworkFromUrl();
  }

  function navigateLightbox(direction) {
    const nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= visibleArtworks.length) return;
    currentIndex = nextIndex;
    updateLightbox();
  }

  function copyWithFallback(text) {
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    let copied = false;
    try {
      input.select();
      copied = document.execCommand("copy");
    } finally {
      input.remove();
    }
    if (!copied) throw new Error("Clipboard copy failed");
  }

  async function shareArtwork() {
    const art = visibleArtworks[currentIndex];
    if (!art) return;
    const url = new URL(window.location.href);
    url.searchParams.set("art", String(art.id));

    try {
      if (window.isSecureContext && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(url.href);
        } catch {
          copyWithFallback(url.href);
        }
      } else {
        copyWithFallback(url.href);
      }
      showToast("Посилання скопійовано");
    } catch {
      showToast("Не вдалося скопіювати посилання");
    }
  }

  [genreSelect, authorSelect, techniqueSelect, sortSelect].forEach((select) => {
    select.addEventListener("change", renderCatalog);
  });
  searchInput.addEventListener("input", renderCatalog);

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    genreSelect.value = "all";
    authorSelect.value = "all";
    techniqueSelect.value = "all";
    sortSelect.value = "default";
    renderCatalog();
  });

  grid.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-fav-id]");
    if (favoriteButton) {
      event.stopPropagation();
      const active = toggleFavorite(favoriteButton.dataset.favId);
      favoriteButton.classList.toggle("active", active);
      favoriteButton.textContent = active ? "♥" : "♡";
      const artworkTitle = favoriteButton.closest(".art-card").querySelector("h3").textContent;
      favoriteButton.setAttribute("aria-label", `${active ? "Видалити з" : "Додати до"} добірки: ${artworkTitle}`);
      favoriteButton.setAttribute("aria-pressed", String(active));
      return;
    }
    const openElement = event.target.closest("[data-open-lb]");
    if (openElement) openLightbox(openElement.dataset.openLb);
  });

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lbShare").addEventListener("click", shareArtwork);
  previousButton.addEventListener("click", () => navigateLightbox(-1));
  nextButton.addEventListener("click", () => navigateLightbox(1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  const onKeyDown = (event) => {
    if (lightbox.classList.contains("hidden")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      navigateLightbox(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      navigateLightbox(1);
    }
  };
  document.addEventListener("keydown", onKeyDown);

  let touchStart = null;
  lightbox.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      touchStart = null;
      return;
    }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });

  lightbox.addEventListener("touchend", (event) => {
    if (!touchStart || event.changedTouches.length !== 1) {
      touchStart = null;
      return;
    }
    const deltaX = event.changedTouches[0].clientX - touchStart.x;
    const deltaY = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) return;
    navigateLightbox(deltaX < 0 ? 1 : -1);
  }, { passive: true });
  lightbox.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });

  renderCatalog();
  const sharedArtworkId = params.get("art");
  if (sharedArtworkId) openLightbox(sharedArtworkId);

  window.artspaceCleanupCatalog = () => {
    document.removeEventListener("keydown", onKeyDown);
    window.clearTimeout(toastTimer);
  };
};

document.addEventListener("DOMContentLoaded", window.initializeCatalogPage);
