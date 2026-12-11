x`(() => {
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.querySelector("#nav-menu");
  const navLinks = document.querySelectorAll(".nav-link");

  function setMenuOpen(open) {
    if (!navToggle || !navMenu) return;
    navMenu.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.contains("is-open");
      setMenuOpen(!isOpen);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 768) setMenuOpen(false);
    });
  }

  const form = document.querySelector("#contact-form");
  const statusEl = document.querySelector("#form-status");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setStatus(message, isError) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.classList.toggle("is-error", isError);
    statusEl.classList.toggle("is-success", !isError);
  }

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();

      if (!name) {
        setStatus("Please enter your name.", true);
        form.name.focus();
        return;
      }

      if (!emailPattern.test(email)) {
        setStatus("Please enter a valid email address.", true);
        form.email.focus();
        return;
      }

      if (!message) {
        setStatus("Please enter a message.", true);
        form.message.focus();
        return;
      }

      // shortcut: static GitHub Pages form, no backend endpoint; displays client-side confirmation only
      setStatus("Thanks! Your message is ready — we will be in touch soon.", false);
      form.reset();
    });
  }
})();
