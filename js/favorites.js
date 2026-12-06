const QUOTE_REQUEST_KEY = "artspace_quote_request";

window.initializeFavoritesPage = async function initializeFavoritesPage() {
  const favGrid = document.getElementById("favGrid");
  if (!favGrid) return;

  const favEmpty = document.getElementById("favEmpty");
  const hasFavorites = getFavorites().length > 0;
  favEmpty.classList.toggle("hidden", hasFavorites);
  const artworks = await loadArtworks({ showSkeletons: hasFavorites });
  if (!favGrid.isConnected) return;

  const calcArtwork = document.getElementById("calcArtwork");
  const calcType = document.getElementById("calcType");
  const calcSize = document.getElementById("calcSize");
  const calcQty = document.getElementById("calcQty");
  const calcFrame = document.getElementById("calcFrame");
  const calcTotal = document.getElementById("calcTotal");
  const aiNote = document.getElementById("aiRecommendation");
  const previewFrame = document.getElementById("calcPreviewFrame");
  const previewArtwork = document.getElementById("calcPreviewArtwork");
  const previewImage = document.getElementById("calcPreviewImage");
  const previewFormat = document.getElementById("calcPreviewFormat");
  const previewDimensions = document.getElementById("calcPreviewDimensions");
  const previewRuler = document.getElementById("calcPreviewRuler");
  const orientationButtons = document.querySelectorAll("[data-preview-orientation]");
  const requestButton = document.getElementById("requestQuoteBtn");
  const requestStatus = document.getElementById("quoteRequestStatus");
  let orientation = "portrait";

  const TYPE_MULTIPLIERS = {
    paper: { multiplier: 0.35, label: "Fine Art принт на папері", tip: "Оптимально для домашнього декору та подарунків." },
    canvas: { multiplier: 0.55, label: "Друк на натуральному полотні", tip: "Найвища передача фактури, рекомендовано формат A2 або A1." },
    commercial: { multiplier: 1.2, label: "Комерційна цифрова ліцензія", tip: "Дозволяє використання у рекламі, вебі та поліграфії." },
    exclusive: { multiplier: 2.5, label: "Ексклюзивні виставкові права", tip: "Повний викуп прав на тиражування; інвестиційна категорія." }
  };

  const SIZE_FORMATS = {
    "1": { label: "A4", multiplier: 1, widthCm: 21, heightCm: 29.7, previewWidth: "35%", rulerWidth: "35%" },
    "1.35": { label: "A3", multiplier: 1.35, widthCm: 29.7, heightCm: 42, previewWidth: "49%", rulerWidth: "50%" },
    "1.8": { label: "A2", multiplier: 1.8, widthCm: 42, heightCm: 59.4, previewWidth: "69%", rulerWidth: "71%" },
    "2.4": { label: "A1", multiplier: 2.4, widthCm: 59.4, heightCm: 84.1, previewWidth: "88%", rulerWidth: "100%" }
  };

  const FRAME_PRICE = 850;
  const numberFormat = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 });
  const formatMoney = (value) => `${numberFormat.format(value)} грн`;
  const formatMultiplier = (value) => numberFormat.format(value);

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

  function setArtworkImage(image, art, sizes = "(max-width: 819px) calc(100vw - 32px), (max-width: 960px) 45vw, (max-width: 1280px) 30vw, 380px") {
    image.width = 800;
    image.height = 457;
    image.decoding = "async";
    image.alt = String(art.title ?? "");
    image.srcset = getArtResponsiveSources(art);
    image.sizes = sizes;
    image.onerror = () => {
      image.onerror = null;
      image.removeAttribute("srcset");
      image.removeAttribute("sizes");
      image.src = getArtFallbackSVG(art);
    };
    image.src = getArtworkImage(art);
  }

  artworks.forEach((art) => {
    const option = document.createElement("option");
    option.value = String(art.id);
    option.textContent = `${String(art.title ?? "")} — ${String(art.author ?? "")} (база ${formatMoney(Number(art.basePrice) || 0)})`;
    calcArtwork.appendChild(option);
  });

  function renderFavorites() {
    const favoriteIds = getFavorites();
    const favoriteArtworks = artworks.filter((art) => favoriteIds.includes(art.id));
    favGrid.replaceChildren();
    favEmpty.classList.toggle("hidden", favoriteArtworks.length > 0);

    favoriteArtworks.forEach((art) => {
      const card = document.createElement("article");
      card.className = "art-card";

      const media = document.createElement("div");
      media.className = "art-card__media";
      const image = document.createElement("img");
      image.loading = "lazy";
      setArtworkImage(image, art);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "fav-toggle active";
      removeButton.dataset.remove = String(art.id);
      removeButton.setAttribute("aria-label", "Видалити з добірки");
      removeButton.textContent = "♥";
      media.append(image, removeButton);

      const body = document.createElement("div");
      body.className = "art-card__body";
      const genre = document.createElement("span");
      genre.className = "art-card__meta";
      genre.textContent = String(art.genre ?? "");
      const title = document.createElement("h3");
      title.textContent = String(art.title ?? "");
      const author = document.createElement("p");
      author.className = "art-card__author";
      author.textContent = String(art.author ?? "");

      const footer = document.createElement("div");
      footer.className = "art-card__footer";
      const price = document.createElement("strong");
      price.textContent = formatMoney(Number(art.basePrice) || 0);
      const selectButton = document.createElement("button");
      selectButton.type = "button";
      selectButton.className = "btn btn--outline btn--sm";
      selectButton.dataset.selectCalc = String(art.id);
      selectButton.textContent = "У калькулятор";
      footer.append(price, selectButton);
      body.append(genre, title, author, footer);
      card.append(media, body);
      favGrid.appendChild(card);
    });
  }

  function calculatePrice() {
    const art = artworks.find((item) => String(item.id) === calcArtwork.value) || artworks[0];
    const type = TYPE_MULTIPLIERS[calcType.value] || TYPE_MULTIPLIERS.paper;
    const format = SIZE_FORMATS[calcSize.value] || SIZE_FORMATS["1"];
    const parsedQuantity = Number.parseInt(calcQty.value, 10);
    const quantity = Math.min(50, Math.max(1, Number.isFinite(parsedQuantity) ? parsedQuantity : 1));
    const isDigital = calcType.value === "commercial" || calcType.value === "exclusive";

    calcFrame.disabled = isDigital;
    if (isDigital) calcFrame.checked = false;

    const hasFrame = calcFrame.checked && !isDigital;
    const basePrice = Number(art.basePrice) || 0;
    const framePerCopy = hasFrame ? FRAME_PRICE : 0;
    const frameTotal = framePerCopy * quantity;
    const productPricePerCopy = basePrice * type.multiplier * format.multiplier;
    const subtotal = (productPricePerCopy + framePerCopy) * quantity;
    const discountRate = quantity >= 5 ? 0.1 : 0;
    const total = Math.round(subtotal * (1 - discountRate));
    const discountAmount = subtotal - total;
    const isLandscape = orientation === "landscape";
    const displayWidthCm = isLandscape ? format.heightCm : format.widthCm;
    const displayHeightCm = isLandscape ? format.widthCm : format.heightCm;
    const orientationScale = isLandscape ? Math.SQRT2 : 1;
    const previewWidth = Math.min(Number.parseFloat(format.previewWidth) * orientationScale, 100);
    const rulerWidth = Math.min(Number.parseFloat(format.rulerWidth) * orientationScale, 100);

    previewFrame.classList.toggle("is-framed", hasFrame);
    previewArtwork.style.setProperty("--preview-width", `${previewWidth}%`);
    previewArtwork.style.setProperty("--preview-ratio", String(displayWidthCm / displayHeightCm));
    previewRuler.style.setProperty("--ruler-width", `${rulerWidth}%`);
    previewFormat.textContent = format.label;
    previewDimensions.textContent =
      `${numberFormat.format(displayWidthCm)} × ${numberFormat.format(displayHeightCm)} см`;
    setArtworkImage(previewImage, art, "(max-width: 819px) calc(100vw - 32px), 50vw");

    document.getElementById("calcBaseLine").textContent = formatMoney(basePrice);
    document.getElementById("calcTypeLine").textContent =
      `× ${formatMultiplier(type.multiplier)} (${type.label})`;
    document.getElementById("calcSizeLine").textContent =
      `× ${formatMultiplier(format.multiplier)} = ${formatMoney(productPricePerCopy)} / шт.`;
    document.getElementById("calcQtyLine").textContent = `${quantity} прим.`;
    document.getElementById("calcFrameLine").textContent = hasFrame
      ? `+ ${formatMoney(FRAME_PRICE)} × ${quantity} = ${formatMoney(frameTotal)}`
      : "0 грн";
    document.getElementById("calcSubtotalLine").textContent = formatMoney(subtotal);
    document.getElementById("calcDiscountLine").textContent = discountRate
      ? `− 10% = ${formatMoney(discountAmount)}`
      : "—";
    calcTotal.textContent = formatMoney(total);
    aiNote.textContent =
      `${type.tip} ` +
      (discountRate
        ? "Застосовано гуртову знижку 10%."
        : "При замовленні від 5 шт. діє знижка 10%.");

    return {
      artworkId: String(art.id),
      artworkTitle: String(art.title ?? ""),
      author: String(art.author ?? ""),
      basePrice,
      productType: calcType.value,
      productLabel: type.label,
      typeMultiplier: type.multiplier,
      format: `${format.label} • ${isLandscape ? "горизонтально" : "вертикально"}`,
      formatMultiplier: format.multiplier,
      widthCm: displayWidthCm,
      heightCm: displayHeightCm,
      quantity,
      hasFrame,
      framePrice: FRAME_PRICE,
      frameTotal,
      subtotal,
      discountRate,
      discountAmount,
      total
    };
  }

  favGrid.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) {
      toggleFavorite(removeButton.dataset.remove);
      renderFavorites();
      return;
    }

    const selectButton = event.target.closest("[data-select-calc]");
    if (selectButton) {
      calcArtwork.value = selectButton.dataset.selectCalc;
      calculatePrice();
    }
  });

  [calcArtwork, calcType, calcSize, calcQty, calcFrame].forEach((element) => {
    element.addEventListener("input", calculatePrice);
    element.addEventListener("change", calculatePrice);
  });

  orientationButtons.forEach((button) => {
    button.addEventListener("click", () => {
      orientation = button.dataset.previewOrientation;
      orientationButtons.forEach((option) => {
        const selected = option === button;
        option.classList.toggle("is-active", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      calculatePrice();
    });
  });

  requestButton.addEventListener("click", () => {
    const quote = calculatePrice();
    try {
      window.sessionStorage.setItem(QUOTE_REQUEST_KEY, JSON.stringify(quote));
      if (typeof window.artspaceNavigate === "function") {
        window.artspaceNavigate("contact.html");
      } else {
        window.location.assign("contact.html");
      }
    } catch (error) {
      console.error("Не вдалося зберегти розрахунок для форми контакту.", error);
      requestStatus.textContent = "Не вдалося підготувати запит. Спробуйте ще раз.";
    }
  });

  renderFavorites();
  calculatePrice();
};

document.addEventListener("DOMContentLoaded", window.initializeFavoritesPage);
