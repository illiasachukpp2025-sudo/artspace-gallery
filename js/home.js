window.initializeHomePage = async function initializeHomePage() {
  const grid = document.getElementById("topWorksGrid");
  const swiperWrapper = document.getElementById("swiperWrapper");
  const swiperElement = document.getElementById("heroSwiper");
  if (!grid || !swiperWrapper || !swiperElement) return;

  if (window.artspaceCleanupHome) window.artspaceCleanupHome();
  const artworks = await loadArtworks();
  if (!grid.isConnected) return;

  const featured = artworks.filter((art) => art.featured);
  const favorites = getFavorites();
  swiperWrapper.replaceChildren();

  featured.forEach((art, index) => {
    const slide = document.createElement("div");
    slide.className = "swiper-slide swiper-slide-card";
    const image = document.createElement("img");
    image.srcset = getArtResponsiveSources(art);
    image.sizes = "(max-width: 819px) calc(100vw - 32px), (max-width: 1280px) 50vw, 590px";
    image.src = art.image;
    image.alt = art.title;
    image.width = 800;
    image.height = 457;
    image.loading = index === 0 ? "eager" : "lazy";
    image.decoding = "async";
    if (index === 0) image.fetchPriority = "high";
    image.onerror = () => {
      image.onerror = null;
      image.removeAttribute("srcset");
      image.removeAttribute("sizes");
      image.src = getArtFallbackSVG(art);
    };
    const caption = document.createElement("div");
    caption.className = "swiper-slide-caption";
    const title = document.createElement("h3");
    title.textContent = art.title;
    const artist = document.createElement("p");
    artist.textContent = `${art.author} • ${art.technique}`;
    caption.append(title, artist);
    slide.append(image, caption);
    swiperWrapper.appendChild(slide);
  });

  const wrapper = swiperElement.querySelector(".swiper-wrapper");
  const pagination = swiperElement.querySelector(".swiper-pagination");
  const previousButton = swiperElement.querySelector(".swiper-button-prev");
  const nextButton = swiperElement.querySelector(".swiper-button-next");
  previousButton.setAttribute("aria-label", "Попередня робота");
  nextButton.setAttribute("aria-label", "Наступна робота");
  pagination.setAttribute("aria-label", "Навігація слайдера");
  let slideIndex = 0;
  let autoplayTimer = null;

  pagination.replaceChildren();
  featured.forEach((art, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "swiper-pagination-bullet";
    dot.setAttribute("aria-label", `Показати роботу ${index + 1}`);
    dot.setAttribute("aria-current", index === 0 ? "true" : "false");
    dot.addEventListener("click", () => showSlide(index));
    pagination.appendChild(dot);
  });

  const showSlide = (nextIndex) => {
    if (!featured.length) return;
    slideIndex = (nextIndex + featured.length) % featured.length;
    wrapper.style.transform = `translate3d(${-slideIndex * 100}%, 0, 0)`;
    [...pagination.children].forEach((dot, index) => {
      dot.classList.toggle("is-active", index === slideIndex);
      dot.setAttribute("aria-current", index === slideIndex ? "true" : "false");
    });
  };

  const stopAutoplay = () => {
    if (autoplayTimer !== null) window.clearInterval(autoplayTimer);
    autoplayTimer = null;
  };

  const startAutoplay = () => {
    stopAutoplay();
    if (
      featured.length < 2 ||
      window.matchMedia("(max-width: 819px), (prefers-reduced-motion: reduce)").matches
    ) return;
    autoplayTimer = window.setInterval(() => showSlide(slideIndex + 1), 4000);
  };

  previousButton.addEventListener("click", () => {
    showSlide(slideIndex - 1);
    startAutoplay();
  });
  nextButton.addEventListener("click", () => {
    showSlide(slideIndex + 1);
    startAutoplay();
  });
  swiperElement.addEventListener("mouseenter", stopAutoplay);
  swiperElement.addEventListener("mouseleave", startAutoplay);
  swiperElement.addEventListener("focusin", stopAutoplay);
  swiperElement.addEventListener("focusout", startAutoplay);
  showSlide(0);
  startAutoplay();

  grid.replaceChildren();
  featured.slice(0, 3).forEach((art) => {
    const isFavorite = favorites.includes(art.id);
    const card = document.createElement("article");
    card.className = "art-card";
    const media = document.createElement("div");
    media.className = "art-card__media";
    const image = document.createElement("img");
    image.srcset = getArtResponsiveSources(art);
    image.sizes = "(max-width: 819px) calc(100vw - 32px), (max-width: 960px) 45vw, (max-width: 1280px) 30vw, 380px";
    image.src = art.image;
    image.alt = art.title;
    image.width = 800;
    image.height = 457;
    image.loading = "lazy";
    image.decoding = "async";
    image.onerror = () => {
      image.onerror = null;
      image.removeAttribute("srcset");
      image.removeAttribute("sizes");
      image.src = getArtFallbackSVG(art);
    };
    const favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = `fav-toggle${isFavorite ? " active" : ""}`;
    favoriteButton.dataset.id = art.id;
    favoriteButton.setAttribute("aria-label", `${isFavorite ? "Видалити з" : "Додати до"} добірки: ${art.title}`);
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.textContent = isFavorite ? "♥" : "♡";
    media.append(image, favoriteButton);

    const body = document.createElement("div");
    body.className = "art-card__body";
    const meta = document.createElement("span");
    meta.className = "art-card__meta";
    meta.textContent = `${art.genre} • ${art.year}`;
    const title = document.createElement("h3");
    title.textContent = art.title;
    const author = document.createElement("p");
    author.className = "art-card__author";
    author.textContent = `${art.author} (${art.technique})`;
    const footer = document.createElement("div");
    footer.className = "art-card__footer";
    const price = document.createElement("strong");
    price.textContent = `від ${art.basePrice} грн`;
    const details = document.createElement("a");
    details.href = "catalog.html";
    details.className = "btn btn--outline btn--sm";
    details.textContent = "Детальніше";
    footer.append(price, details);
    body.append(meta, title, author, footer);
    card.append(media, body);
    grid.appendChild(card);
  });

  grid.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(".fav-toggle");
    if (!button) return;
    const active = toggleFavorite(button.dataset.id);
    button.classList.toggle("active", active);
    button.textContent = active ? "♥" : "♡";
    button.setAttribute("aria-label", `${active ? "Видалити з" : "Додати до"} добірки: ${button.closest(".art-card").querySelector("h3").textContent}`);
    button.setAttribute("aria-pressed", String(active));
  });

  window.artspaceCleanupHome = () => {
    stopAutoplay();
  };
};

document.addEventListener("DOMContentLoaded", window.initializeHomePage);
