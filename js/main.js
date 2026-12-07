(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const digits = new Intl.NumberFormat("bn-BD");
  const cart = new Map();
  const drawer = $(".cart-drawer");
  const overlay = $(".cart-overlay");
  const cartItems = $(".cart-items");
  const toast = $(".toast");
  let toastTimer;

  const formatPrice = (amount) => `৳${digits.format(amount)}`;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function renderCart() {
    const entries = Array.from(cart.values());
    const totalCount = entries.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = entries.reduce((sum, item) => sum + item.quantity * item.price, 0);

    $(".cart-count").textContent = digits.format(totalCount);
    $(".cart-total strong").textContent = formatPrice(totalPrice);
    drawer.classList.toggle("empty", entries.length === 0);
    cartItems.innerHTML = entries.map((item) => `
      <article class="cart-row" data-key="${item.key}">
        <div>
          <h3>${item.name}</h3>
          <small>${item.weight} · ${formatPrice(item.price)} / প্যাক</small>
          <div class="cart-row-controls">
            <button type="button" data-action="decrease" aria-label="${item.name} এক কমান">−</button>
            <span>${digits.format(item.quantity)}</span>
            <button type="button" data-action="increase" aria-label="${item.name} এক বাড়ান">+</button>
            <button class="remove-item" type="button" data-action="remove">সরান</button>
          </div>
        </div>
        <strong>${formatPrice(item.quantity * item.price)}</strong>
      </article>
    `).join("");
  }

  function setDrawerOpen(open) {
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    overlay.hidden = !open;
    document.body.classList.toggle("drawer-open", open);
    if (open) $(".drawer-close").focus();
  }

  function addProduct(card) {
    const name = card.dataset.product;
    const select = $(".weight-select", card);
    const price = Number(select.value);
    const weight = select.options[select.selectedIndex].text;
    const key = `${name}-${weight}`;
    const existing = cart.get(key);

    if (existing) existing.quantity += 1;
    else cart.set(key, { key, name, weight, price, quantity: 1 });
    renderCart();
    showToast(`${name} কার্টে যোগ হয়েছে`);
  }

  $$(".product-card").forEach((card) => {
    const select = $(".weight-select", card);
    const price = $(".product-buy strong", card);
    const updatePrice = () => {
      price.innerHTML = `${formatPrice(Number(select.value))} <small>/ ${select.options[select.selectedIndex].text}</small>`;
    };
    select.addEventListener("change", updatePrice);
    updatePrice();
    $(".add-cart", card).addEventListener("click", () => addProduct(card));
  });

  cartItems.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const row = button.closest(".cart-row");
    const item = cart.get(row.dataset.key);
    if (!item) return;

    if (button.dataset.action === "increase") item.quantity += 1;
    if (button.dataset.action === "decrease") item.quantity -= 1;
    if (button.dataset.action === "remove" || item.quantity <= 0) cart.delete(item.key);
    renderCart();
  });

  $(".cart-trigger").addEventListener("click", () => setDrawerOpen(true));
  $(".drawer-close").addEventListener("click", () => setDrawerOpen(false));
  overlay.addEventListener("click", () => setDrawerOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawer.classList.contains("open")) setDrawerOpen(false);
  });
  $(".checkout-link").addEventListener("click", () => {
    const firstItem = cart.values().next().value;
    if (firstItem) $("#customer-product").value = firstItem.name;
    setDrawerOpen(false);
  });

  const menuToggle = $(".menu-toggle");
  const navLinks = $(".nav-links");
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "মেনু খুলুন" : "মেনু বন্ধ করুন");
    navLinks.classList.toggle("open", !isOpen);
  });
  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "মেনু খুলুন");
    }
  });

  $$(".faq-item").forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        $$(".faq-item[open]").forEach((other) => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  const reviewTrack = $(".review-track");
  const reviewCards = $$(".review-card");
  const dotsContainer = $(".slider-dots");
  let reviewIndex = 0;
  let visibleReviews = 3;
  let reviewMax = 0;

  function updateReviewLayout() {
    visibleReviews = window.matchMedia("(max-width: 760px)").matches ? 1 : 3;
    reviewMax = Math.max(0, reviewCards.length - visibleReviews);
    reviewIndex = Math.min(reviewIndex, reviewMax);
    dotsContainer.innerHTML = "";
    for (let index = 0; index <= reviewMax; index += 1) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `রিভিউ ${digits.format(index + 1)} দেখুন`);
      dot.addEventListener("click", () => {
        reviewIndex = index;
        renderReviews();
      });
      dotsContainer.append(dot);
    }
    renderReviews();
  }

  function renderReviews() {
    const cardWidth = reviewCards[0].getBoundingClientRect().width;
    const gap = Number.parseFloat(getComputedStyle(reviewTrack).gap) || 0;
    reviewTrack.style.transform = `translateX(-${reviewIndex * (cardWidth + gap)}px)`;
    $$(".slider-dots button", dotsContainer).forEach((dot, index) => {
      dot.classList.toggle("active", index === reviewIndex);
      dot.setAttribute("aria-current", index === reviewIndex ? "true" : "false");
    });
  }

  $(".slider-prev").addEventListener("click", () => {
    reviewIndex = reviewIndex <= 0 ? reviewMax : reviewIndex - 1;
    renderReviews();
  });
  $(".slider-next").addEventListener("click", () => {
    reviewIndex = reviewIndex >= reviewMax ? 0 : reviewIndex + 1;
    renderReviews();
  });
  window.addEventListener("resize", updateReviewLayout);
  updateReviewLayout();

  let secondsLeft = 8 * 60 * 60 + 24 * 60 + 36;
  function renderCountdown() {
    const hours = Math.floor(secondsLeft / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;
    $('[data-time="hours"]').textContent = String(hours).padStart(2, "0");
    $('[data-time="minutes"]').textContent = String(minutes).padStart(2, "0");
    $('[data-time="seconds"]').textContent = String(seconds).padStart(2, "0");
    secondsLeft = secondsLeft > 0 ? secondsLeft - 1 : 0;
  }
  renderCountdown();
  window.setInterval(renderCountdown, 1000);

  const newsletterForm = $(".newsletter-form");
  newsletterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#newsletter-email");
    const message = $(".form-message", newsletterForm);
    if (!input.checkValidity()) {
      input.reportValidity();
      message.textContent = "সঠিক ইমেইল ঠিকানা লিখুন।";
      message.className = "form-message error";
      return;
    }
    message.textContent = "ধন্যবাদ! ফর্মটি যাচাই হয়েছে। সাবস্ক্রিপশন চালু করতে সাইটে ইমেইল সেবা যুক্ত করতে হবে।";
    message.className = "form-message success";
    newsletterForm.reset();
  });

  const orderForm = $(".order-form");
  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = $(".order-message", orderForm);
    if (!orderForm.checkValidity()) {
      orderForm.reportValidity();
      message.textContent = "অনুগ্রহ করে সঠিক তথ্য দিয়ে সব ঘর পূরণ করুন।";
      message.classList.add("error");
      return;
    }
    message.textContent = "ফর্মটি যাচাই হয়েছে। অর্ডার গ্রহণের জন্য সাইটে অর্ডার সেবা সংযুক্ত করতে হবে।";
    message.classList.remove("error");
    orderForm.reset();
  });

  $$(".fallback-image").forEach((image) => {
    const handleImageError = () => {
      const fallback = image.dataset.fallback;
      if (fallback && image.dataset.fallbackTried !== "true") {
        image.dataset.fallbackTried = "true";
        image.src = fallback;
        return;
      }
      image.hidden = true;
    };
    image.addEventListener("error", handleImageError);
    if (image.complete && image.naturalWidth === 0) handleImageError();
  });

  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("revealed"));
  }

  const header = $(".site-header");
  const backToTop = $(".back-to-top");
  function updateScrollControls() {
    header.classList.toggle("scrolled", window.scrollY > 8);
    backToTop.classList.toggle("visible", window.scrollY > 500);
  }
  window.addEventListener("scroll", updateScrollControls, { passive: true });
  updateScrollControls();
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
})();