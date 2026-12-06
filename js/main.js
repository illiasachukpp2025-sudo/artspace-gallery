const FAV_KEY = "artspace_favorites";

// Резервні дані (якщо відкрито без локального сервера і fetch заблоковано CORS)
const FALLBACK_ARTWORKS = [
  { id: 1, title: "Світло ранкового бетону", author: "Анна Савченко", genre: "Абстракція", technique: "Акрил на полотні", year: 2026, basePrice: 4200, featured: true, image: "assets/art-1.webp", palette: ["#2b2d42", "#ef8354"], description: "Дослідження контрасту індустріальної архітектури та м’якого світанкового світла." },
  { id: 2, title: "Тиша Карпатського хребта", author: "Дмитро Орлов", genre: "Пейзаж", technique: "Олія", year: 2025, basePrice: 5800, featured: true, image: "assets/art-2.webp", palette: ["#1f3a3d", "#c85a32"], description: "Багатошаровий живопис, що передає атмосферну глибину ранкового туману в горах." },
  { id: 3, title: "Цифровий пульс міста", author: "Олег Ткаченко", genre: "Цифрове мистецтво", technique: "Генеративна графіка", year: 2026, basePrice: 3100, featured: true, image: "assets/art-3.webp", palette: ["#1d3557", "#e63946"], description: "Алгоритмічна візуалізація нічного трафіку та ритму мегаполіса." },
  { id: 4, title: "Портрет у теракоті", author: "Софія Кравчук", genre: "Портрет", technique: "Олія", year: 2025, basePrice: 4900, featured: true, image: "assets/art-4.webp", palette: ["#5c3d2e", "#e09f3e"], description: "Експресивний психологічний портрет у теплій земляній гамі." },
  { id: 5, title: "Геометрія рівноваги", author: "Анна Савченко", genre: "Абстракція", technique: "Ліногравюра", year: 2026, basePrice: 2600, featured: false, image: "assets/art-5.webp", palette: ["#22223b", "#c9ada7"], description: "Лімітований ручний відбиток на бавовняному папері щільністю 300 г/м²." },
  { id: 6, title: "Нічний трамвай", author: "Дмитро Орлов", genre: "Пейзаж", technique: "Акрил на полотні", year: 2024, basePrice: 3700, featured: false, image: "assets/art-6.webp", palette: ["#264653", "#e9c46a"], description: "Камерний міський сюжет із відблисками ліхтарів на мокрій бруківці." }
];

// Генератор SVG-прев'ю, якщо в папці assets/ ще немає картинки
function getArtFallbackSVG(art) {
  const isColor = (value) => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
  const palette = Array.isArray(art.palette) ? art.palette : [];
  const c1 = isColor(palette[0]) ? palette[0] : "#27272a";
  const c2 = isColor(palette[1]) ? palette[1] : "#c85a32";
  const escapeXml = (value) => String(value ?? "").replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  })[char]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <rect width="800" height="520" fill="${c1}"/>
    <circle cx="620" cy="140" r="130" fill="${c2}" opacity="0.35"/>
    <rect x="64" y="340" width="180" height="8" fill="${c2}"/>
    <text x="64" y="310" font-family="Georgia, serif" font-size="34" fill="#ffffff">${escapeXml(art.title)}</text>
    <text x="64" y="390" font-family="sans-serif" font-size="20" fill="#e4e4e7">${escapeXml(art.author)}</text>
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function getArtResponsiveSources(art) {
  if (typeof art.image !== "string" || !/^assets\/art-[1-6]\.webp$/i.test(art.image)) return "";
  const imageBase = art.image.replace(/\.webp$/i, "");
  return `${imageBase}-480.webp 480w, ${imageBase}-640.webp 640w, ${art.image} 799w`;
}

async function loadArtworks({ showSkeletons = true } = {}) {
  const grids = ["topWorksGrid", "catalogGrid", "favGrid"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  grids.forEach((grid) => {
    grid.setAttribute("aria-busy", "true");
    if (!showSkeletons) return;
    grid.innerHTML = Array.from({ length: 3 }, () => `
      <article class="art-card art-card--skeleton" aria-hidden="true">
        <div class="art-card__media"></div>
        <div class="art-card__body">
          <span class="skeleton skeleton--meta"></span>
          <span class="skeleton skeleton--title"></span>
          <span class="skeleton skeleton--author"></span>
          <div class="art-card__footer">
            <span class="skeleton skeleton--price"></span>
            <span class="skeleton skeleton--button"></span>
          </div>
        </div>
      </article>`).join("");
  });

  try {
    const res = await fetch("data/data.json");
    if (!res.ok) throw new Error("HTTP error");
    return await res.json();
  } catch {
    return FALLBACK_ARTWORKS;
  } finally {
    grids.forEach((grid) => grid.removeAttribute("aria-busy"));
  }
}

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
  } catch {
    return [];
  }
}

function toggleFavorite(id) {
  const favs = getFavorites();
  const numId = Number(id);
  const exists = favs.includes(numId);
  const updated = exists ? favs.filter((x) => x !== numId) : [...favs, numId];
  localStorage.setItem(FAV_KEY, JSON.stringify(updated));
  updateFavBadge();
  return !exists;
}

function updateFavBadge() {
  const badge = document.getElementById("favCount");
  if (badge) badge.textContent = getFavorites().length;
}

function initializeArtspacePageEffects() {
  if (window.artspaceCleanupPageEffects) window.artspaceCleanupPageEffects();

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = reducedMotionQuery.matches;
  const ambientButton = document.getElementById("ambientToggle");

  if (ambientButton && ambientButton.dataset.ambientReady !== "true") {
    const ambientIcon = document.getElementById("ambientIcon");
    const ambientStatus = document.getElementById("ambientStatus");
    const ambientStorageKey = "artspace_ambient";
    let ambientAudio = null;
    let ambientEnabled = false;
    let fadeFrame = null;
    let playbackRequest = 0;

    const setAmbientButton = () => {
      ambientButton.setAttribute("aria-pressed", String(ambientEnabled));
      ambientButton.setAttribute(
        "aria-label",
        `${ambientEnabled ? "Вимкнути" : "Увімкнути"} атмосферу галереї`
      );
      ambientIcon.textContent = ambientEnabled ? "🔊" : "🔈";
    };

    const saveAmbientPreference = (enabled) => {
      try {
        localStorage.setItem(ambientStorageKey, String(enabled));
      } catch {
        if (ambientStatus) ambientStatus.textContent = "Не вдалося зберегти налаштування атмосфери на цьому пристрої.";
      }
    };

    const getAmbientAudio = () => {
      if (ambientAudio) return ambientAudio;
      ambientAudio = new Audio();
      ambientAudio.preload = "none";
      ambientAudio.loop = true;
      ambientAudio.volume = 0;
      ambientAudio.src = "assets/ambient.mp3";
      ambientAudio.addEventListener("error", () => {
        if (!ambientEnabled) return;
        playbackRequest += 1;
        ambientEnabled = false;
        setAmbientButton();
        saveAmbientPreference(false);
        fadeAmbientTo(0, () => ambientAudio.pause());
        if (ambientStatus) ambientStatus.textContent = "Не вдалося завантажити assets/ambient.mp3.";
      });
      return ambientAudio;
    };

    const fadeAmbientTo = (targetVolume, onComplete) => {
      if (!ambientAudio) return;
      if (fadeFrame !== null) window.cancelAnimationFrame(fadeFrame);

      const startVolume = ambientAudio.volume;
      const startTime = performance.now();
      const duration = 900;
      const step = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const easedProgress = progress * progress * (3 - 2 * progress);
        ambientAudio.volume = startVolume + (targetVolume - startVolume) * easedProgress;
        if (progress < 1) {
          fadeFrame = window.requestAnimationFrame(step);
          return;
        }
        fadeFrame = null;
        if (onComplete) onComplete();
      };
      fadeFrame = window.requestAnimationFrame(step);
    };

    const enableAmbient = async (persist = true) => {
      const request = ++playbackRequest;
      ambientEnabled = true;
      setAmbientButton();
      if (persist) saveAmbientPreference(true);

      try {
        await getAmbientAudio().play();
        if (request !== playbackRequest) return;
        if (ambientStatus) ambientStatus.textContent = "";
        fadeAmbientTo(0.24);
      } catch {
        if (request !== playbackRequest) return;
        ambientEnabled = false;
        setAmbientButton();
        saveAmbientPreference(false);
        if (ambientStatus) ambientStatus.textContent = "Не вдалося відтворити атмосферу. Перевірте наявність assets/ambient.mp3 і спробуйте ще раз.";
      }
    };

    const disableAmbient = () => {
      playbackRequest += 1;
      ambientEnabled = false;
      setAmbientButton();
      saveAmbientPreference(false);
      if (ambientStatus) ambientStatus.textContent = "";
      fadeAmbientTo(0, () => ambientAudio.pause());
    };

    let savedAmbientPreference = false;
    try {
      savedAmbientPreference = localStorage.getItem(ambientStorageKey) === "true";
    } catch {
      if (ambientStatus) ambientStatus.textContent = "Не вдалося прочитати збережене налаштування атмосфери.";
    }

    ambientButton.addEventListener("click", () => {
      if (ambientEnabled) disableAmbient();
      else enableAmbient();
    });
    setAmbientButton();
    ambientButton.dataset.ambientReady = "true";
    if (savedAmbientPreference) enableAmbient(false);
  }

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const catalogGrid = document.getElementById("catalogGrid");
  let activeTiltCard = null;

  const resetTilt = (card) => {
    if (!card) return;
    card.classList.remove("is-tilting");
    card.style.removeProperty("--tilt-x");
    card.style.removeProperty("--tilt-y");
    card.style.removeProperty("--glare-x");
    card.style.removeProperty("--glare-y");
  };

  if (finePointer && catalogGrid) {
    catalogGrid.addEventListener("pointermove", (event) => {
      if (reducedMotion) {
        resetTilt(activeTiltCard);
        activeTiltCard = null;
        return;
      }

      const card = event.target.closest(".art-card:not(.art-card--skeleton)");
      if (activeTiltCard !== card) {
        resetTilt(activeTiltCard);
        activeTiltCard = card;
      }
      if (!card) return;

      const bounds = card.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
      card.style.setProperty("--tilt-x", `${((0.5 - y) * 8).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${((x - 0.5) * 8).toFixed(2)}deg`);
      card.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
      card.classList.add("is-tilting");
    }, { passive: true });

    catalogGrid.addEventListener("pointerleave", () => {
      resetTilt(activeTiltCard);
      activeTiltCard = null;
    });
  }

  const heroGrid = document.querySelector(".hero__grid");
  const parallaxLayers = heroGrid
    ? [
        { element: heroGrid.querySelector(".hero__tag"), factor: 0.035 },
        { element: heroGrid.querySelector("h1"), factor: 0.055 },
        { element: heroGrid.querySelector("p"), factor: 0.075 },
        { element: heroGrid.querySelector(".hero__btns"), factor: 0.09 },
        { element: heroGrid.querySelector(".hero-swiper"), factor: 0.045 }
      ].filter((layer) => layer.element)
    : [];
  let parallaxFrame = null;
  let revealObserver = null;
  let cardObserver = null;

  const updateParallax = () => {
    parallaxFrame = null;
    if (reducedMotion || !heroGrid) return;
    const scrollDistance = Math.min(Math.max(window.scrollY, 0), heroGrid.offsetHeight);
    parallaxLayers.forEach(({ element, factor }) => {
      element.style.transform = `translate3d(0, ${(-scrollDistance * factor).toFixed(2)}px, 0)`;
    });
  };

  const scheduleParallax = () => {
    if (!finePointer || reducedMotion || !parallaxLayers.length || parallaxFrame !== null) return;
    parallaxFrame = window.requestAnimationFrame(updateParallax);
  };

  if (parallaxLayers.length) {
    window.addEventListener("scroll", scheduleParallax, { passive: true });
    scheduleParallax();
  }

  const onReducedMotionChange = (event) => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      resetTilt(activeTiltCard);
      activeTiltCard = null;
      parallaxLayers.forEach(({ element }) => element.style.removeProperty("transform"));
      if (parallaxFrame !== null) window.cancelAnimationFrame(parallaxFrame);
      parallaxFrame = null;
    } else {
      scheduleParallax();
    }
  };
  reducedMotionQuery.addEventListener("change", onReducedMotionChange);

  const behindScenesPlayer = document.getElementById("behindScenesPlayer");
  if (behindScenesPlayer) {
    const playButton = behindScenesPlayer.querySelector(".about-video__play");

    playButton.addEventListener("click", () => {
      const video = document.createElement("iframe");
      video.className = "about-video__media";
      video.title = "За лаштунками створення робіт";
      video.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
      video.allowFullscreen = true;
      video.referrerPolicy = "strict-origin-when-cross-origin";
      video.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(behindScenesPlayer.dataset.videoId)}?autoplay=1&rel=0&playsinline=1`;
      behindScenesPlayer.replaceChildren(video);
    }, { once: true });
  }

  if (!reducedMotion && "IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("is-reveal-pending");
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    const observeCard = (card) => {
      const grid = card.parentElement;
      const index = grid ? Array.prototype.indexOf.call(grid.children, card) : 0;
      card.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 70}ms`);
      card.classList.add("is-reveal-pending");
      revealObserver.observe(card);
    };

    document.querySelectorAll(".art-card:not(.art-card--skeleton)").forEach(observeCard);
    cardObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches(".art-card:not(.art-card--skeleton)")) observeCard(node);
          node.querySelectorAll(".art-card:not(.art-card--skeleton)").forEach(observeCard);
        });
      });
    });
    cardObserver.observe(document.body, { childList: true, subtree: true });
  }

  if (!window.artspaceFavoriteBurstReady) {
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest(".fav-toggle");
      if (!button) return;
      button.classList.remove("is-burst");
      void button.offsetWidth;
      button.classList.add("is-burst");
      button.addEventListener("animationend", () => button.classList.remove("is-burst"), { once: true });
    });
    window.artspaceFavoriteBurstReady = true;
  }

  // Підсвічування активної сторінки в меню
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav__link").forEach((link) => {
    link.classList.remove("active");
    link.removeAttribute("aria-current");
    const href = link.getAttribute("href");
    if (href === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  // Мобільне меню (бургер)
  const burger = document.getElementById("burgerBtn");
  const nav = document.getElementById("mainNav");
  if (burger && nav && burger.dataset.menuReady !== "true") {
    const closeNav = () => {
      nav.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    };

    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("pointerdown", (event) => {
      if (!nav.classList.contains("open") || !(event.target instanceof Node)) return;
      if (nav.contains(event.target) || burger.contains(event.target)) return;
      closeNav();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeNav();
    });
    burger.dataset.menuReady = "true";
  }

  updateFavBadge();

  window.artspaceCleanupPageEffects = () => {
    resetTilt(activeTiltCard);
    window.removeEventListener("scroll", scheduleParallax);
    if (parallaxFrame !== null) window.cancelAnimationFrame(parallaxFrame);
    if (revealObserver) revealObserver.disconnect();
    if (cardObserver) cardObserver.disconnect();
    reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    parallaxLayers.forEach(({ element }) => element.style.removeProperty("transform"));
  };
}

document.addEventListener("DOMContentLoaded", initializeArtspacePageEffects);