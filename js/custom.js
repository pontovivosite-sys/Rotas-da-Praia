/* ==========================================================================
   ROTA DAS PRAIAS — Plexify Core UI, Carousels & Interactive Modals (custom.js)
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.RotaStore ? window.RotaStore.getSiteData() : window.PLEXIFY_ROTA_DATA;
  if (!DATA) return;

  function getActiveTours() {
    return (DATA.tours || []).filter((t) => t.active !== false);
  }

  function applyBrandAndHero() {
    const brand = DATA.brand || {};
    const hero = DATA.hero || {};

    // Document title & brand text
    if (brand.name) {
      document.title = `${brand.name} — Passeios Privativos & Transfer 24h em ${brand.city || "Natal/RN"}`;
      document.querySelectorAll(".brand-name").forEach((el) => {
        el.textContent = brand.name;
      });
      const footerBrand = document.getElementById("footerBrandName");
      if (footerBrand) footerBrand.textContent = brand.name;
    }

    const brandSub = document.querySelector(".brand-sub");
    if (brandSub && brand.guide) {
      brandSub.textContent = `Natal/RN · Guia ${brand.guide}`;
    }

    const footerCity = document.getElementById("footerCity");
    if (footerCity && brand.city) {
      footerCity.textContent = brand.city;
    }

    // Update phone displays & WhatsApp / Instagram / Google links across page
    if (brand.phoneDisplay) {
      document.querySelectorAll(".phone-number").forEach((el) => {
        el.textContent = brand.phoneDisplay;
      });
    }
    if (brand.phoneTel) {
      document.querySelectorAll("a[href^='tel:']").forEach((a) => {
        a.href = `tel:${brand.phoneTel}`;
      });
    }
    if (brand.whatsappUrl) {
      document.querySelectorAll("a[href^='https://wa.me/']").forEach((a) => {
        try {
          const url = new URL(a.href);
          const textParam = url.searchParams.get("text");
          a.href = textParam
            ? `${brand.whatsappUrl}?text=${encodeURIComponent(textParam)}`
            : brand.whatsappUrl;
        } catch {
          a.href = brand.whatsappUrl;
        }
      });
    }
    if (brand.instagramUrl) {
      document.querySelectorAll("a[href*='instagram.com']").forEach((a) => {
        a.href = brand.instagramUrl;
        if (a.textContent.trim().startsWith("@") && brand.instagramHandle) {
          a.textContent = brand.instagramHandle;
        }
      });
    }
    if (brand.googleReviewsUrl) {
      document.querySelectorAll("a[href*='google.com/maps']").forEach((a) => {
        a.href = brand.googleReviewsUrl;
      });
    }

    // Hero dynamic layers & copy
    const heroBg = document.getElementById("heroBgLayer");
    const heroFg = document.getElementById("heroFgLayer");
    if (heroBg && hero.bgImage) {
      heroBg.src = hero.bgImage;
    }
    if (heroFg) {
      const showCutout =
        hero.useFgCutout !== false &&
        (!hero.bgImage || hero.bgImage === "assets/img/hero-plexify-bg.jpg");
      heroFg.style.display = showCutout ? "" : "none";
    }

    const svgText = document.getElementById("heroSvgText");
    if (svgText && hero.frostedWord) {
      svgText.textContent = hero.frostedWord.toUpperCase();
    }

    const heroTitle = document.querySelector(".hero-title");
    if (heroTitle && (hero.titleLine1 || hero.titleAccent || hero.titleLine2)) {
      heroTitle.innerHTML = `${hero.titleLine1 || "Dunas de Natal"}<br /><span class="accent-word">${hero.titleAccent || "Praias"}</span> ${hero.titleLine2 || "Reais"}`;
    }

    const playSpan = document.querySelector("#openVideoBtn span:last-child");
    if (playSpan && hero.videoLabel) {
      playSpan.textContent = hero.videoLabel;
    }

    const onlinePill = document.querySelector(".hero-online-pill");
    if (onlinePill) {
      const dotColor = hero.onlineActive !== false ? "var(--color-green)" : "#FFB020";
      onlinePill.innerHTML = `<span class="online-dot" style="background:${dotColor};box-shadow:0 0 10px ${dotColor};"></span> ${hero.onlineText || "Estamos Online · Natal & RN"}`;
    }

    // Rotating Star Seal
    const sealTop = document.querySelector(".seal-top");
    const sealBig = document.querySelector(".seal-big");
    const sealBottom = document.querySelector(".seal-bottom");
    if (sealTop && hero.sealTop) sealTop.textContent = hero.sealTop;
    if (sealBig && hero.sealBig) sealBig.textContent = hero.sealBig;
    if (sealBottom && hero.sealBottom) sealBottom.textContent = hero.sealBottom;

    // Footer CTA text & placeholder
    const footerCtaTitle = document.querySelector(".footer-cta-title");
    if (footerCtaTitle && hero.footerCtaTitle) {
      footerCtaTitle.textContent = hero.footerCtaTitle;
    }
    const footerInput = document.getElementById("quickQuoteInput");
    if (footerInput && hero.footerInputPlaceholder) {
      footerInput.placeholder = hero.footerInputPlaceholder;
    }

    // Dynamic 3 Polaroid cards
    const polaroidStack = document.querySelector(".polaroid-stack");
    if (polaroidStack && Array.isArray(DATA.polaroids) && DATA.polaroids.length) {
      polaroidStack.innerHTML = DATA.polaroids
        .slice(0, 3)
        .map(
          (p, i) => `
          <article class="polaroid-card polaroid-${i + 1}" data-open-tour="${p.tourId || ""}" tabindex="0" role="button">
            <img src="${p.image}" alt="${p.title}" loading="lazy" />
            <div class="polaroid-caption"><span>${p.title}</span><span>${p.subtitle}</span></div>
          </article>`
        )
        .join("");
    }
  }

  const CHECK_SEAL_SVG = `
    <span class="check-seal" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M14 1.5L17.1 4.2L21.2 3.8L22.5 7.7L26.1 9.8L25.1 13.8L26.5 17.7L23.3 20.2L22.6 24.3L18.5 24.6L15.6 27.5L12.1 25.4L8.2 26.5L6.1 22.9L2.2 21.6L2.6 17.5L0.5 14L3.2 10.9L2.8 6.8L6.7 5.5L8.8 1.9L12.8 2.9L14 1.5Z" fill="#C8F31D"/>
        <path d="M9.6 14.3L12.6 17.2L18.6 11.2" stroke="#072032" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </span>`;

  const STAR_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
  const FIVE_STARS = STAR_SVG.repeat(5);

  const ARROW_DIAG_SVG = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M7 7h10v10"/></svg>`;

  const HOLIDAY_ICONS = {
    plane: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
    landmark: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`,
    moon: `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>`,
    compass: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`
  };

  function normalizeText(str) {
    return (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function buildWhatsAppLink(message) {
    return `${DATA.brand.whatsappUrl}?text=${encodeURIComponent(message)}`;
  }

  /* ------------------------------------------------------------------------
     1. Preloader
     ------------------------------------------------------------------------ */
  function initPreloader() {
    const loader = document.getElementById("loading-area");
    if (!loader) return;
    const hide = () => loader.classList.add("is-hidden");
    if (document.readyState === "complete") {
      setTimeout(hide, 120);
    } else {
      window.addEventListener("load", () => setTimeout(hide, 120), { once: true });
      setTimeout(hide, 1200);
    }
  }

  /* ------------------------------------------------------------------------
     2. Dark / Light Theme Switcher (Default: Dark Mode like Plexify)
     ------------------------------------------------------------------------ */
  function initThemeSwitcher() {
    const root = document.documentElement;
    const btn = document.getElementById("themeToggleBtn");

    const saved = localStorage.getItem("plexify_rota_theme");
    if (saved === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }

    if (!btn) return;
    btn.addEventListener("click", () => {
      const isDark = root.classList.contains("dark");
      root.classList.toggle("dark", !isDark);
      root.classList.toggle("light", isDark);
      const nextTheme = isDark ? "light" : "dark";
      localStorage.setItem("plexify_rota_theme", nextTheme);
      document.cookie = `theme=${nextTheme}; max-age=${30 * 86400}; path=/`;
    });
  }

  /* ------------------------------------------------------------------------
     3. Sliding Navbar Indicator (.nav-indicator) + Scrollspy + Mobile Drawer
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const wrapper = document.getElementById("navWrapper");
    const indicator = document.getElementById("navIndicator");
    const links = Array.from(document.querySelectorAll("#navWrapper .nav-link"));
    const drawer = document.getElementById("headerNav");
    const backdrop = document.getElementById("navBackdrop");
    const openBtn = document.getElementById("openDrawerBtn");
    const closeBtn = document.getElementById("closeDrawerBtn");

    const moveIndicator = (targetLink) => {
      if (!wrapper || !indicator || !targetLink) return;
      if (window.innerWidth <= 1024) return;
      const wrapRect = wrapper.getBoundingClientRect();
      const linkRect = targetLink.getBoundingClientRect();
      indicator.style.setProperty("--indicator-width", `${linkRect.width}px`);
      indicator.style.setProperty("--indicator-x", `${linkRect.left - wrapRect.left}px`);
      indicator.classList.add("is-ready");
    };

    const getActiveLink = () => links.find((l) => l.classList.contains("is-active")) || links[0];

    links.forEach((link) => {
      link.addEventListener("mouseenter", () => {
        links.forEach((l) => l.classList.remove("is-hovered"));
        link.classList.add("is-hovered");
        moveIndicator(link);
      });

      link.addEventListener("click", () => {
        links.forEach((l) => l.classList.remove("is-active", "is-hovered"));
        link.classList.add("is-active");
        moveIndicator(link);
        closeDrawer();
      });
    });

    if (wrapper) {
      wrapper.addEventListener("mouseleave", () => {
        links.forEach((l) => l.classList.remove("is-hovered"));
        moveIndicator(getActiveLink());
      });
    }

    const syncIndicatorLayout = () => moveIndicator(getActiveLink());
    window.addEventListener("resize", syncIndicatorLayout, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncIndicatorLayout);
    }
    setTimeout(syncIndicatorLayout, 100);

    // Scrollspy for active link
    const sections = links
      .map((link) => {
        const id = link.getAttribute("href");
        const sec = id && id.startsWith("#") ? document.querySelector(id) : null;
        return sec ? { link, sec } : null;
      })
      .filter(Boolean);

    let spyTicking = false;
    const runSpy = () => {
      const y = window.scrollY + 180;
      let current = sections[0];
      for (const entry of sections) {
        if (entry.sec.offsetTop <= y) current = entry;
      }
      if (current && !current.link.classList.contains("is-active")) {
        links.forEach((l) => l.classList.remove("is-active"));
        current.link.classList.add("is-active");
        if (!links.some((l) => l.classList.contains("is-hovered"))) {
          moveIndicator(current.link);
        }
      }
      spyTicking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!spyTicking) {
          spyTicking = true;
          requestAnimationFrame(runSpy);
        }
      },
      { passive: true }
    );

    // Mobile drawer
    const siteHeaderEl = document.getElementById("siteHeader");
    function openDrawer() {
      drawer?.classList.add("show");
      backdrop?.classList.add("show");
      siteHeaderEl?.classList.add("menu-open");
      document.body.style.overflow = "hidden";
    }

    function closeDrawer() {
      drawer?.classList.remove("show");
      backdrop?.classList.remove("show");
      siteHeaderEl?.classList.remove("menu-open");
      document.body.style.overflow = "";
    }

    openBtn?.addEventListener("click", openDrawer);
    closeBtn?.addEventListener("click", closeDrawer);
    backdrop?.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer?.classList.contains("show")) closeDrawer();
    });
  }

  /* ------------------------------------------------------------------------
     4. Section 1: Explore Conosco + 5-Language Switcher (PT/EN/ES/FR/DE)
     ------------------------------------------------------------------------ */
  function initAboutSection() {
    const eyebrowEl = document.getElementById("aboutEyebrow");
    const titleEl = document.getElementById("aboutTitle");
    const textEl = document.getElementById("aboutText");
    const subLabelEl = document.getElementById("aboutSubLabel");
    const listEl = document.getElementById("aboutChecklist");
    const ctaLabelEl = document.getElementById("aboutCtaLabel");
    const callLabelEl = document.getElementById("aboutCallLabel");
    const switcher = document.getElementById("aboutLangSwitcher");

    const renderLang = (langKey) => {
      const t = DATA.aboutTranslations[langKey] || DATA.aboutTranslations.pt;
      if (eyebrowEl) eyebrowEl.textContent = t.eyebrow;
      if (titleEl) {
        const inner = titleEl.querySelector(".line-inner");
        if (inner) inner.textContent = t.title;
        else titleEl.textContent = t.title;
      }
      if (textEl) textEl.textContent = t.text;
      if (subLabelEl) subLabelEl.textContent = t.subLabel;
      if (ctaLabelEl) {
        ctaLabelEl.textContent = t.cta;
        const clone = ctaLabelEl.parentElement?.querySelector(".gsap-clone");
        if (clone) clone.textContent = t.cta;
      }
      if (callLabelEl) callLabelEl.textContent = t.callLabel;
      if (listEl) {
        listEl.innerHTML = t.checklist
          .map((item) => `<li class="include-item">${CHECK_SEAL_SVG}<span>${item}</span></li>`)
          .join("");
      }
    };

    renderLang("pt");

    switcher?.addEventListener("click", (e) => {
      const btn = e.target.closest(".lang-btn");
      if (!btn) return;
      switcher.querySelectorAll(".lang-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      renderLang(btn.dataset.lang);
    });
  }

  /* ------------------------------------------------------------------------
     5. Section 2: Destinations 2x2 Grid
     ------------------------------------------------------------------------ */
  function renderDestinations() {
    const grid = document.getElementById("destinationsGrid");
    if (!grid) return;

    grid.innerHTML = DATA.destinations
      .map(
        (d, idx) => `
        <article class="destination-card ${idx === 0 ? "active" : ""}" data-bg="${d.bgImage}" data-open-tour="${d.tourId}" tabindex="0" role="button" aria-label="Ver roteiro ${d.name}">
          <img src="${d.image}" alt="${d.name}" loading="lazy" />
          <div class="destination-card-body">
            <div>
              <h3 class="destination-card-title">${d.name}</h3>
              <div class="destination-card-loc">${d.location}</div>
            </div>
            <span class="circle-arrow-btn" aria-hidden="true">${ARROW_DIAG_SVG}</span>
          </div>
        </article>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     6. Section 3: Upcoming Trips Swiper + Cursor Follower
     ------------------------------------------------------------------------ */
  function renderUpcomingTrips() {
    const wrapper = document.getElementById("upcomingSlides");
    if (!wrapper) return;

    wrapper.innerHTML = DATA.upcomingTrips
      .map(
        (trip) => `
        <div class="swiper-slide">
          <article class="tour-card" data-open-tour="${trip.tourId}" tabindex="0" role="button" aria-label="Ver detalhes de ${trip.title}">
            <div class="tour-card-media">
              <img src="${trip.image}" alt="${trip.title}" loading="lazy" />
              <span class="view-detail" aria-hidden="true">Ver<br/>Detalhes</span>
            </div>
            <div class="tour-card-footer">
              <h3 class="tour-card-title"><span class="link-hover">${trip.title}</span></h3>
              <div class="tour-card-meta">
                <span class="tour-card-meta-label">${trip.metaLabel}</span>
                <span class="tour-card-meta-val">${trip.metaValue}</span>
              </div>
            </div>
          </article>
        </div>`
      )
      .join("");

    if (typeof Swiper !== "undefined") {
      new Swiper("#tourSwiper", {
        speed: 1200,
        loop: true,
        autoplay: {
          delay: 3200,
          disableOnInteraction: false,
          pauseOnMouseEnter: true
        },
        slidesPerView: 1.38,
        spaceBetween: 14,
        navigation: {
          prevEl: "#tourPrevBtn",
          nextEl: "#tourNextBtn"
        },
        breakpoints: {
          520: { slidesPerView: 1.75, spaceBetween: 18 },
          768: { slidesPerView: 2.1, spaceBetween: 24 },
          1024: { slidesPerView: 2.35, spaceBetween: 28 },
          1360: { slidesPerView: 2.7, spaceBetween: 36 }
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. Section 4: Popular Packages Asymmetric 2-Column Masonry (All 13 Tours)
     ------------------------------------------------------------------------ */
  function initPopularPackages() {
    const colLeft = document.getElementById("masonryCardsLeft");
    const colRight = document.getElementById("masonryCardsRight");
    const filterBar = document.getElementById("pkgFilterBar");
    const toggleBtn = document.getElementById("toggleAllPackagesBtn");
    const toggleTitle = document.getElementById("toggleAllTitle");
    const toggleSub = document.getElementById("toggleAllSub");
    if (!colLeft || !colRight) return;

    let currentFilter = "featured";

    const buildCard = (tour) => `
      <article class="package-card group" data-open-tour="${tour.id}" tabindex="0" role="button" aria-label="Abrir roteiro ${tour.title}">
        <div class="package-media shine-box">
          <img src="${tour.image}" alt="${tour.title}" loading="lazy" />
          <span class="package-region-badge">${tour.regionBadge}</span>
        </div>
        <div class="package-body">
          <div>
            <div class="package-duration">${tour.duration}</div>
            <h3 class="package-title"><span class="link-hover">${tour.title}</span></h3>
            <div class="package-stars">
              <span class="stars-row" aria-label="5 estrelas">${FIVE_STARS}</span>
              <span class="package-review-text">${tour.reviewsLabel}</span>
            </div>
            <p class="package-desc">${tour.summary}</p>
          </div>
          <div class="package-bottom">
            <div>
              <span class="package-price-tag">${tour.priceLabel}</span>
              <span class="package-price-sub">${tour.priceSub}</span>
            </div>
            <span class="package-arrow-btn" aria-hidden="true">${ARROW_DIAG_SVG}</span>
          </div>
        </div>
      </article>`;

    const renderPackages = (filter) => {
      currentFilter = filter;
      const activeTours = getActiveTours();
      const allBtn = filterBar?.querySelector('[data-filter="all"]');
      if (allBtn) allBtn.textContent = `Todos (${activeTours.length})`;

      let items;
      if (filter === "featured") {
        items = activeTours.filter((t) => t.featured);
        if (!items.length) items = activeTours.slice(0, 4);
      } else if (filter === "all") {
        items = activeTours;
      } else {
        items = activeTours.filter((t) => t.category === filter);
      }

      // Asymmetric Plexify Masonry split:
      // Left column starts with H2 heading block, so right column receives the first card
      // to keep both columns visually balanced and staggered!
      const leftItems = [];
      const rightItems = [];
      items.forEach((tour, idx) => {
        if (idx % 2 === 0) rightItems.push(tour);
        else leftItems.push(tour);
      });

      colLeft.innerHTML = leftItems.map(buildCard).join("");
      colRight.innerHTML = rightItems.map(buildCard).join("");

      if (filterBar) {
        filterBar.querySelectorAll(".pkg-filter-btn").forEach((btn) => {
          btn.classList.toggle("is-active", btn.dataset.filter === filter);
        });
      }

      if (toggleTitle && toggleSub) {
        if (filter === "all") {
          toggleTitle.textContent = "Mostrar Apenas Destaques";
          toggleSub.textContent = `Exibindo todos os ${activeTours.length} passeios e transfers da ${DATA.brand.name}`;
        } else {
          toggleTitle.textContent = `Ver Todos os ${activeTours.length} Roteiros`;
          toggleSub.textContent = "Transfer 24h, City Tour, Pipa by Night, Galinhos, Nascentes, João Pessoa e mais";
        }
      }
    };

    renderPackages("featured");

    filterBar?.addEventListener("click", (e) => {
      const btn = e.target.closest(".pkg-filter-btn");
      if (!btn) return;
      renderPackages(btn.dataset.filter);
    });

    toggleBtn?.addEventListener("click", () => {
      renderPackages(currentFilter === "all" ? "featured" : "all");
    });
  }

  /* ------------------------------------------------------------------------
     8. Section 5: Enjoy Your Holiday (Stepped 2x2 Sand-Colored Cards)
     ------------------------------------------------------------------------ */
  function renderHolidayPillars() {
    const row1 = document.getElementById("holidayRow1");
    const row2 = document.getElementById("holidayRow2");
    if (!row1 || !row2) return;

    const cardHtml = (p) => `
      <article class="holiday-card" data-open-tour="${p.tourId}" tabindex="0" role="button" aria-label="Ver detalhes de ${p.title}">
        <div class="holiday-icon" aria-hidden="true">${HOLIDAY_ICONS[p.icon] || HOLIDAY_ICONS.compass}</div>
        <h3 class="holiday-card-title">${p.title}</h3>
        <p class="holiday-card-text">${p.text}</p>
      </article>`;

    row1.innerHTML = DATA.holidayPillars.filter((p) => p.row === 1).map(cardHtml).join("");
    row2.innerHTML = DATA.holidayPillars.filter((p) => p.row === 2).map(cardHtml).join("");
  }

  /* ------------------------------------------------------------------------
     9. Section 6: Client Feedback + Synchronized Vertical/Horizontal Thumbs Pill
     ------------------------------------------------------------------------ */
  function initTestimonials() {
    const slidesWrap = document.getElementById("testimonialSlides");
    const thumbsWrap = document.getElementById("testimonialThumbSlides");
    if (!slidesWrap || !thumbsWrap) return;

    const quoteSvg = `
      <svg class="quote-svg" width="60" height="44" viewBox="0 0 66 50" fill="currentColor" aria-hidden="true">
        <path d="M14.8 50C6.1 50 0 43.4 0 33.4 0 18.8 10.6 5.6 25.8 0l2.8 5.2C18.5 9.6 13.7 16.4 13.2 23.2c1.2-.3 2.5-.5 3.9-.5 7.4 0 13.1 5.4 13.1 13.3C30.2 44.1 23.8 50 14.8 50zm36 0c-8.7 0-14.8-6.6-14.8-16.6 0-14.6 10.6-27.8 25.8-33.4l2.8 5.2c-10.1 4.4-14.9 11.2-15.4 18 1.2-.3 2.5-.5 3.9-.5 7.4 0 13.1 5.4 13.1 13.3C66.2 44.1 59.8 50 50.8 50z"/>
      </svg>`;

    slidesWrap.innerHTML = DATA.testimonials
      .map(
        (t) => `
        <div class="swiper-slide">
          <div class="testimonial-slide-grid">
            <div class="testimonial-avatar-frame">
              <img src="${t.avatarImage}" alt="${t.role}" loading="lazy" />
              <span class="testimonial-avatar-badge">★ 5.0 · ${t.location}</span>
            </div>
            <div class="testimonial-content-col">
              ${quoteSvg}
              <p class="testimonial-quote-text">"${t.quote}"</p>
              <h3 class="testimonial-author">${t.name}</h3>
              <div class="testimonial-role">${t.role}</div>
            </div>
          </div>
        </div>`
      )
      .join("");

    thumbsWrap.innerHTML = DATA.testimonials
      .map(
        (t, i) => `
        <div class="swiper-slide ${i === 0 ? "is-thumb-active" : ""}">
          <div class="thumb-dot" title="${t.name}">
            <img src="${t.avatarImage}" alt="${t.name}" loading="lazy" />
          </div>
        </div>`
      )
      .join("");

    if (typeof Swiper !== "undefined") {
      const thumbsSwiper = new Swiper("#testimonialThumbs", {
        spaceBetween: 8,
        slidesPerView: 4.2,
        freeMode: true,
        watchSlidesProgress: true,
        direction: "horizontal",
        breakpoints: {
          568: { slidesPerView: 5.2, direction: "horizontal" },
          1200: { slidesPerView: 4.8, direction: "vertical", spaceBetween: 10 }
        }
      });

      new Swiper("#testimonialSwiper", {
        loop: true,
        speed: 800,
        slidesPerView: 1,
        spaceBetween: 24,
        observer: true,
        observeParents: true,
        autoplay: {
          delay: 4600,
          disableOnInteraction: false
        },
        thumbs: {
          swiper: thumbsSwiper
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     10. Section 7: Latest News Horizontal Rows
     ------------------------------------------------------------------------ */
  function renderNews() {
    const list = document.getElementById("newsList");
    if (!list) return;

    list.innerHTML = DATA.articles
      .map(
        (art) => `
        <article class="news-row group" data-open-article="${art.id}" tabindex="0" role="button" aria-label="Ler dica ${art.title}">
          <div class="news-thumb shine-box">
            <img src="${art.image}" alt="${art.title}" loading="lazy" />
          </div>
          <div>
            <span class="news-cat-pill">${art.category}</span>
            <h3 class="news-title"><span class="link-hover">${art.title}</span></h3>
            <div class="news-author-row">
              <span class="author-badge-circle" aria-hidden="true">M</span>
              <span>Por <strong>${art.author}</strong> &nbsp;|&nbsp; ${art.date}</span>
            </div>
          </div>
          <span class="news-arrow-btn" aria-hidden="true">${ARROW_DIAG_SVG}</span>
        </article>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     11. Footer: Infinite Gallery Ticker + Quick WhatsApp Quote Pill
     ------------------------------------------------------------------------ */
  function initFooter() {
    const track = document.getElementById("galleryTickerTrack");
    if (track) {
      const itemsHtml = DATA.galleryImages
        .map(
          (img) => `
          <div class="ticker-photo">
            <img src="${img.src}" alt="${img.alt}" loading="lazy" />
          </div>`
        )
        .join("");
      // Duplicated 2x so -50% translate3d loops seamlessly with zero jump
      track.innerHTML = itemsHtml + itemsHtml;
    }

    const form = document.getElementById("quickQuoteForm");
    const input = document.getElementById("quickQuoteInput");
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = (input?.value || "").trim();
      const guideName = DATA.brand.guide || "Maycsom";
      const brandName = DATA.brand.name || "Rota das Praias";
      const msg = query
        ? `Olá ${guideName}! Vim pelo site da ${brandName} e gostaria de um orçamento para: ${query}`
        : `Olá ${guideName}! Vim pelo site da ${brandName} e gostaria de montar meu roteiro e transfer em Natal.`;
      if (window.RotaStore) {
        window.RotaStore.addLead({
          source: "Rodapé · Orçamento Rápido",
          tourTitle: query || "Roteiro Personalizado",
          message: msg
        });
      }
      window.open(buildWhatsAppLink(msg), "_blank", "noopener,noreferrer");
    });
  }

  /* ------------------------------------------------------------------------
     12. Scroll Progress Ring (#scrollProgress)
     ------------------------------------------------------------------------ */
  function initScrollProgress() {
    const btn = document.getElementById("scrollProgress");
    if (!btn) return;
    const bar = btn.querySelector(".progress-ring-bar");
    const circumference = 2 * Math.PI * 22;
    let ticking = false;

    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      const offset = circumference * (1 - progress);
      if (bar) bar.style.setProperty("--progress-offset", offset.toFixed(2));
      btn.classList.toggle("active", scrollTop > 200);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    update();
  }

  /* ------------------------------------------------------------------------
     13. Overlays & Modals (Search, Video, Tour Detail, Article Reader)
     ------------------------------------------------------------------------ */
  function initModalsAndSearch() {
    const searchOverlay = document.getElementById("searchOverlay1");
    const openSearchBtn = document.getElementById("openSearchBtn");
    const closeSearchBtn = document.getElementById("closeSearchBtn");
    const liveSearchInput = document.getElementById("liveSearchInput");
    const searchResultsGrid = document.getElementById("searchResultsGrid");

    const videoDialog = document.getElementById("videoDialog");
    const openVideoBtn = document.getElementById("openVideoBtn");
    const closeVideoBtn = document.getElementById("closeVideoBtn");
    const videoContainer = document.getElementById("videoContainer");

    const tourModal = document.getElementById("tourModal");
    const closeTourBtn = document.getElementById("closeTourModalBtn");
    const dismissTourBtn = document.getElementById("tourModalDismiss");

    const articleModal = document.getElementById("articleModal");
    const closeArticleBtn = document.getElementById("closeArticleModalBtn");
    const articleOpenTourBtn = document.getElementById("articleOpenTourBtn");

    let activeArticleTourId = null;

    const closeAllModals = () => {
      searchOverlay?.classList.remove("is-open");
      videoDialog?.classList.remove("is-open");
      tourModal?.classList.remove("is-open");
      articleModal?.classList.remove("is-open");
      if (videoContainer) videoContainer.innerHTML = "";
      document.body.style.overflow = "";
    };

    // Live Search Renderer
    const renderSearchResults = (query) => {
      if (!searchResultsGrid) return;
      const q = normalizeText(query);
      const matches = getActiveTours().filter((tour) => {
        if (!q) return true;
        const hay = normalizeText(
          `${tour.title} ${tour.shortLocation} ${tour.regionBadge} ${tour.summary} ${(tour.stops || []).join(" ")}`
        );
        return hay.includes(q);
      });

      if (!matches.length) {
        searchResultsGrid.innerHTML = `<div style="grid-column:1/-1;color:rgba(255,255,255,0.72);padding:20px 0;">Nenhum roteiro encontrado para "${query}". Tente termos como Pipa, Cajueiro, Buggy, Maracajaú, Aeroporto ou Galinhos.</div>`;
        return;
      }

      searchResultsGrid.innerHTML = matches
        .map(
          (tour) => `
          <button type="button" class="search-result-item" data-search-tour="${tour.id}">
            <img src="${tour.image}" alt="${tour.title}" />
            <div>
              <div class="search-result-title">${tour.title}</div>
              <div class="search-result-sub">${tour.shortLocation} · ${tour.duration}</div>
            </div>
          </button>`
        )
        .join("");
    };

    openSearchBtn?.addEventListener("click", () => {
      closeAllModals();
      searchOverlay?.classList.add("is-open");
      document.body.style.overflow = "hidden";
      renderSearchResults(liveSearchInput?.value || "");
      setTimeout(() => liveSearchInput?.focus(), 100);
    });

    closeSearchBtn?.addEventListener("click", closeAllModals);

    liveSearchInput?.addEventListener("input", (e) => {
      renderSearchResults(e.target.value);
    });

    searchResultsGrid?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-search-tour]");
      if (!btn) return;
      const tourId = btn.dataset.searchTour;
      closeAllModals();
      openTourModal(tourId);
    });

    // Video Modal
    openVideoBtn?.addEventListener("click", () => {
      closeAllModals();
      if (videoContainer) {
        videoContainer.innerHTML = `
          <video controls autoplay muted loop playsinline poster="assets/img/hero-natal.jpg">
            <source src="${DATA.brand.heroVideoUrl}" type="video/mp4" />
          </video>`;
      }
      videoDialog?.classList.add("is-open");
      document.body.style.overflow = "hidden";
    });

    closeVideoBtn?.addEventListener("click", closeAllModals);

    // Tour Detail Modal
    function openTourModal(tourId) {
      const tour = DATA.tours.find((t) => t.id === tourId);
      if (!tour || !tourModal) return;

      document.getElementById("tourModalImg").src = tour.image;
      document.getElementById("tourModalImg").alt = tour.title;
      document.getElementById("tourModalBadge").textContent = tour.regionBadge;
      document.getElementById("tourModalTitle").textContent = tour.title.replace(/\.$/, "");
      document.getElementById("tourModalSummary").textContent = tour.summary;
      document.getElementById("tourModalNotes").textContent = tour.notes;

      document.getElementById("tourModalMeta").innerHTML = `
        <span class="detail-chip">${tour.duration}</span>
        <span class="detail-chip">${tour.capacity}</span>
        <span class="detail-chip">${tour.shortLocation}</span>
        <span class="detail-chip">Guia Credenciado Maycsom</span>`;

      document.getElementById("tourModalStops").innerHTML = tour.stops
        .map(
          (stop, i) => `
          <li class="stop-item">
            <span class="stop-num">${i + 1}</span>
            <span>${stop}</span>
          </li>`
        )
        .join("");

      const orderSiteBtn = document.getElementById("tourModalOrderSiteBtn");
      if (orderSiteBtn) {
        orderSiteBtn.onclick = () => {
          closeAllModals();
          if (window.CustomerPortal) {
            window.CustomerPortal.openBooking(tour.id);
          }
        };
      }

      const waLink = document.getElementById("tourModalWhatsapp");
      if (waLink) {
        const cleanTitle = tour.title.replace(/\.$/, "");
        const guideName = DATA.brand.guide || "Maycsom";
        waLink.href = buildWhatsAppLink(
          `Olá ${guideName}! Gostaria de consultar disponibilidade e valores para o roteiro: ${cleanTitle}.`
        );
        waLink.onclick = () => {
          if (window.RotaStore) {
            window.RotaStore.addLead({
              source: "Modal de Roteiro · WhatsApp",
              tourTitle: cleanTitle,
              message: `Solicitou disponibilidade e valores para ${cleanTitle}.`
            });
          }
        };
      }

      tourModal.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    // Article Reader Modal
    function openArticleModal(articleId) {
      const art = DATA.articles.find((a) => a.id === articleId);
      if (!art || !articleModal) return;

      activeArticleTourId = art.relatedTourId;
      document.getElementById("articleModalImg").src = art.image;
      document.getElementById("articleModalImg").alt = art.title;
      document.getElementById("articleModalCat").textContent = art.category;
      document.getElementById("articleModalTitle").textContent = art.title;
      document.getElementById("articleModalMeta").textContent = `Por ${art.author} · ${art.date}`;
      document.getElementById("articleModalBody").innerHTML = art.body.map((p) => `<p>${p}</p>`).join("");

      articleModal.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    closeTourBtn?.addEventListener("click", closeAllModals);
    dismissTourBtn?.addEventListener("click", closeAllModals);
    closeArticleBtn?.addEventListener("click", closeAllModals);

    articleOpenTourBtn?.addEventListener("click", () => {
      const targetId = activeArticleTourId;
      closeAllModals();
      if (targetId) openTourModal(targetId);
    });

    // Backdrop clicks & Escape key
    [searchOverlay, videoDialog, tourModal, articleModal].forEach((overlay) => {
      overlay?.addEventListener("click", (e) => {
        if (e.target === overlay) closeAllModals();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    // Delegated clicks & keyboard activation on tour/article cards across the entire page
    document.addEventListener("click", (e) => {
      const tourTrigger = e.target.closest("[data-open-tour]");
      if (tourTrigger) {
        openTourModal(tourTrigger.dataset.openTour);
        return;
      }
      const articleTrigger = e.target.closest("[data-open-article]");
      if (articleTrigger) {
        openArticleModal(articleTrigger.dataset.openArticle);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tourTrigger = e.target.closest("[data-open-tour]");
      if (tourTrigger) {
        e.preventDefault();
        openTourModal(tourTrigger.dataset.openTour);
        return;
      }
      const articleTrigger = e.target.closest("[data-open-article]");
      if (articleTrigger) {
        e.preventDefault();
        openArticleModal(articleTrigger.dataset.openArticle);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Everything
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initPreloader();
    initThemeSwitcher();
    applyBrandAndHero();
    initAboutSection();
    renderDestinations();
    renderUpcomingTrips();
    initPopularPackages();
    renderHolidayPillars();
    initTestimonials();
    renderNews();
    initFooter();
    initNavigation();
    initScrollProgress();
    initModalsAndSearch();

    if (window.plexifyGsap) {
      window.plexifyGsap.init();
    }

    // Auto-reload public site if admin panel saves changes in another browser tab
    window.addEventListener("storage", (ev) => {
      if (window.RotaStore && ev.key === window.RotaStore.STORAGE_KEY) {
        window.location.reload();
      }
    });
  });
})();
