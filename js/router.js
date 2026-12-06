document.addEventListener("DOMContentLoaded", () => {
  const pageNames = new Set([
    "index.html",
    "catalog.html",
    "favorites.html",
    "about.html",
    "contact.html"
  ]);
  const pageScripts = {
    "index.html": [
      { src: "js/home.js", initializer: "initializeHomePage" }
    ],
    "catalog.html": [{ src: "js/catalog.js", initializer: "initializeCatalogPage" }],
    "favorites.html": [{ src: "js/favorites.js", initializer: "initializeFavoritesPage" }],
    "contact.html": [{ src: "js/validation.js", initializer: "initializeValidationPage" }]
  };
  const loadedScripts = new Map();
  let navigationId = 0;

  document.querySelectorAll("script[src]").forEach((script) => {
    loadedScripts.set(new URL(script.src, document.baseURI).href, Promise.resolve());
  });

  function getPageName(url) {
    return url.pathname.split("/").pop() || "index.html";
  }

  function canNavigate(url) {
    return (
      url.origin === window.location.origin &&
      pageNames.has(getPageName(url)) &&
      window.location.protocol !== "file:"
    );
  }

  function loadScript(src, globalName) {
    const url = new URL(src, document.baseURI).href;
    if (globalName && window[globalName]) return Promise.resolve();
    if (loadedScripts.has(url)) return loadedScripts.get(url);

    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Не вдалося завантажити скрипт ${src}.`));
      document.body.appendChild(script);
    });
    loadedScripts.set(url, promise);
    return promise;
  }

  async function initializePage(pageName) {
    const pageBundle = pageScripts[pageName] || [];
    for (const script of pageBundle) {
      await loadScript(script.src, script.globalName);
    }

    if (typeof window.initializeArtspacePageEffects === "function") {
      window.initializeArtspacePageEffects();
    }
    for (const script of pageBundle) {
      if (script.initializer && typeof window[script.initializer] === "function") {
        await window[script.initializer]();
      }
    }
  }

  function cleanupPage() {
    [
      "artspaceCleanupPageEffects",
      "artspaceCleanupCatalog",
      "artspaceCleanupHome"
    ].forEach((name) => {
      if (typeof window[name] !== "function") return;
      window[name]();
      window[name] = null;
    });
  }

  async function navigate(url, addHistoryEntry) {
    const requestId = ++navigationId;
    let response;
    try {
      response = await fetch(url.href, { headers: { "X-Requested-With": "Artspace-Router" } });
      if (!response.ok) throw new Error(`HTTP ${response.status} while loading ${url.pathname}`);
    } catch (error) {
      console.error("Не вдалося завантажити сторінку без перезавантаження.", error);
      window.location.assign(url.href);
      return;
    }

    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const nextMain = page.querySelector("main");
    const nextFooter = page.querySelector("footer.footer");
    const nextLightbox = page.querySelector("#lightbox");
    const nextToast = page.querySelector("#shareToast");
    const currentMain = document.querySelector("main");
    const currentFooter = document.querySelector("footer.footer");
    if (!nextMain || !nextFooter || !currentMain || !currentFooter) {
      console.error(`Сторінка ${url.pathname} не містить основного вмісту або футера.`);
      window.location.assign(url.href);
      return;
    }
    if (requestId !== navigationId) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      currentMain.classList.add("route-leaving");
      await new Promise((resolve) => window.setTimeout(resolve, 160));
    }
    if (requestId !== navigationId) return;

    cleanupPage();
    if (addHistoryEntry) window.history.pushState({ artspaceRoute: true }, "", url.href);
    currentMain.replaceWith(document.importNode(nextMain, true));
    document.getElementById("lightbox")?.remove();
    document.getElementById("shareToast")?.remove();
    if (nextLightbox) currentFooter.before(document.importNode(nextLightbox, true));
    if (nextToast) currentFooter.before(document.importNode(nextToast, true));
    currentFooter.replaceWith(document.importNode(nextFooter, true));
    document.title = page.title;
    document.body.classList.remove("page-transition-ready", "page-transition-leaving");
    document.getElementById("mainNav")?.classList.remove("open");
    document.getElementById("burgerBtn")?.setAttribute("aria-expanded", "false");

    if (!reducedMotion) {
      const newMain = document.querySelector("main");
      newMain.classList.add("route-entering");
      newMain.addEventListener("animationend", () => newMain.classList.remove("route-entering"), { once: true });
    }

    try {
      await initializePage(getPageName(url));
      if (url.hash) {
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        target?.scrollIntoView();
      } else {
        window.scrollTo(0, 0);
      }
    } catch (error) {
      console.error("Не вдалося ініціалізувати сторінку.", error);
      window.location.assign(url.href);
    }
  }

  window.artspaceNavigate = (href) => {
    const url = new URL(href, window.location.href);
    if (!canNavigate(url)) {
      window.location.assign(url.href);
      return;
    }
    navigate(url, true);
  };

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

    const destination = new URL(link.href, window.location.href);
    if (!canNavigate(destination)) return;
    if (
      destination.pathname === window.location.pathname &&
      destination.search === window.location.search
    ) return;

    event.preventDefault();
    navigate(destination, true);
  });

  window.addEventListener("popstate", () => {
    const destination = new URL(window.location.href);
    if (canNavigate(destination)) navigate(destination, false);
  });
});
