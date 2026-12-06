window.initializeValidationPage = function initializeValidationPage() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const nameInput = document.getElementById("cName");
  const emailInput = document.getElementById("cEmail");
  const phoneInput = document.getElementById("cPhone");
  const msgInput = document.getElementById("cMessage");
  const statusEl = document.getElementById("contactStatus");

  const quoteStorageKey = "artspace_quote_request";
  try {
    const storedQuote = sessionStorage.getItem(quoteStorageKey);
    if (storedQuote) {
      const quote = JSON.parse(storedQuote);
      if (
        !quote ||
        typeof quote.artworkTitle !== "string" ||
        typeof quote.productLabel !== "string" ||
        typeof quote.format !== "string" ||
        !Number.isFinite(quote.total)
      ) {
        throw new Error("Invalid quote request data");
      }

      const money = (value) => `${Number(value).toLocaleString("uk-UA", { maximumFractionDigits: 2 })} грн`;
      const dimensions =
        `${Number(quote.widthCm).toLocaleString("uk-UA")} × ${Number(quote.heightCm).toLocaleString("uk-UA")} см`;
      const frameText = quote.hasFrame
        ? `${money(quote.framePrice)} за примірник, разом ${money(quote.frameTotal)}`
        : "без рами";
      const discountText = quote.discountRate
        ? `10% (${money(quote.discountAmount)})`
        : "0 грн";

      msgInput.value = [
        "Запит на розрахунок твору:",
        `Робота: ${quote.artworkTitle} — ${quote.author}`,
        `Продукт: ${quote.productLabel}`,
        `Формат: ${quote.format} (${dimensions})`,
        `Кількість: ${quote.quantity}`,
        `Рама: ${frameText}`,
        `Розрахунок: ${money(quote.basePrice)} × ${Number(quote.typeMultiplier).toLocaleString("uk-UA")} × ${Number(quote.formatMultiplier).toLocaleString("uk-UA")} × ${quote.quantity} + рама ${money(quote.frameTotal)} − ${discountText} знижки.`,
        `Разом: ${money(quote.total)}`
      ].join("\n");
      sessionStorage.removeItem(quoteStorageKey);
    }
  } catch (error) {
    console.error("Не вдалося відновити розрахунок із sessionStorage.", error);
  }

  // Автоматична маска телефону +38 (0XX) XXX-XX-XX
  phoneInput.addEventListener("input", () => {
    let digits = phoneInput.value.replace(/\D/g, "");
    if (digits.startsWith("38")) digits = digits.slice(2);
    if (digits.startsWith("0")) digits = digits.slice(0, 10);
    else if (digits.length > 0) digits = "0" + digits.slice(0, 9);

    let formatted = "";
    if (digits.length > 0) formatted = "+38 (" + digits.slice(0, 3);
    if (digits.length >= 3) formatted += ") " + digits.slice(3, 6);
    if (digits.length >= 6) formatted += "-" + digits.slice(6, 8);
    if (digits.length >= 8) formatted += "-" + digits.slice(8, 10);

    phoneInput.value = formatted;
  });

  // Регулярні вирази
  const NAME_REGEX = /^[А-Яа-яІіЇїЄєҐґA-Za-z'\-\s]{2,50}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_REGEX = /^\+38 \(0\d{2}\) \d{3}-\d{2}-\d{2}$/;

  const setError = (input, text) => {
    input.classList.toggle("invalid", Boolean(text));
    input.closest(".form-group").querySelector(".error-msg").textContent = text;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    statusEl.textContent = "";
    statusEl.className = "form-status";

    let valid = true;

    if (!NAME_REGEX.test(nameInput.value.trim())) {
      setError(nameInput, "Введіть коректне ім’я (лише літери, від 2 символів).");
      valid = false;
    } else setError(nameInput, "");

    if (!EMAIL_REGEX.test(emailInput.value.trim())) {
      setError(emailInput, "Введіть дійсну електронну пошту (наприклад, name@domain.ua).");
      valid = false;
    } else setError(emailInput, "");

    if (!PHONE_REGEX.test(phoneInput.value.trim())) {
      setError(phoneInput, "Заповніть номер у форматі +38 (0XX) XXX-XX-XX.");
      valid = false;
    } else setError(phoneInput, "");

    if (msgInput.value.trim().length < 10) {
      setError(msgInput, "Повідомлення має містити щонайменше 10 символів.");
      valid = false;
    } else setError(msgInput, "");

    if (!valid) {
      form.querySelector(".invalid")?.focus();
      return;
    }

    statusEl.classList.add("success");
    statusEl.textContent = "Дякуємо! Ваше повідомлення успішно надіслано. Ми відповімо протягом робочого дня.";
    form.reset();
  });
};

document.addEventListener("DOMContentLoaded", window.initializeValidationPage);