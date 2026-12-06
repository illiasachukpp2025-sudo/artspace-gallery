(function initTheme() {
  const STORAGE_KEY = "artspace_theme";
  let saved = "light";
  try {
    const storedTheme = localStorage.getItem(STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark") saved = storedTheme;
  } catch (error) {
    console.error("Не вдалося прочитати збережену тему.", error);
  }
  document.documentElement.setAttribute("data-theme", saved);

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("themeToggle");
    if (!btn) return;

    const updateIcon = (theme) => {
      btn.textContent = theme === "dark" ? "☀️" : "🌙";
      btn.setAttribute("aria-label", theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему");
    };

    updateIcon(saved);

    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (error) {
        console.error("Не вдалося зберегти налаштування теми.", error);
      }
      updateIcon(next);
    });
  });
})();