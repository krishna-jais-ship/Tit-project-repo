(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  if (!header) return;

  const menuToggle = header.querySelector(".site-header__menu-toggle");
  const navigation = header.querySelector(".site-nav");
  const searchToggle = header.querySelector(".site-header__search-toggle");
  const searchPanel = header.querySelector(".site-search");
  const searchInput = header.querySelector(".site-search__input");
  const searchForm = header.querySelector(".site-search");

  let previousScrollY = window.scrollY;
  let scrollFramePending = false;

  window.addEventListener("scroll", () => {
    if (scrollFramePending) return;

    scrollFramePending = true;
    window.requestAnimationFrame(() => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - previousScrollY;
      const controlsOpen =
        menuToggle.getAttribute("aria-expanded") === "true" ||
        searchToggle.getAttribute("aria-expanded") === "true";

      if (currentScrollY <= 20 || scrollDelta < -4 || controlsOpen) {
        header.classList.remove("is-hidden");
      } else if (scrollDelta > 4) {
        header.classList.add("is-hidden");
      }

      previousScrollY = currentScrollY;
      scrollFramePending = false;
    });
  }, { passive: true });

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    navigation.classList.toggle("is-open", !isOpen);
  });

  searchToggle.addEventListener("click", () => {
    const isOpen = searchToggle.getAttribute("aria-expanded") === "true";
    searchToggle.setAttribute("aria-expanded", String(!isOpen));
    searchToggle.setAttribute("aria-label", isOpen ? "Open search" : "Close search");
    searchPanel.hidden = isOpen;

    if (!isOpen) searchInput.focus();
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) {
      searchInput.focus();
      return;
    }

    const homeLink = header.querySelector(".site-brand").getAttribute("href");
    const destination = new URL(homeLink, window.location.href);
    destination.searchParams.set("q", query);
    destination.hash = "services";
    window.location.assign(destination.href);
  });

  header.querySelectorAll(".site-nav__link").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
    });
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) {
      searchPanel.hidden = true;
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.setAttribute("aria-label", "Open search");
      navigation.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      searchPanel.hidden = true;
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.setAttribute("aria-label", "Open search");
      navigation.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
      searchToggle.focus();
    }
  });
})();
