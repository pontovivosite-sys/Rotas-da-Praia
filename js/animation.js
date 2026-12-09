/* ==========================================================================
   ROTA DAS PRAIAS — Plexify Motion & GSAP Engine (animation.js)
   Hero SVG ClipPath Sync, 3-Layer Parallax, Masked Headline Reveals,
   Sticky Header, Dual-Layer Destinations Crossfade & Cursor Follower
   ========================================================================== */

(function () {
  "use strict";

  function initHeroClipPath() {
    const box = document.getElementById("heroClippedText");
    const svgText = document.getElementById("heroSvgText");
    if (!box || !svgText) return;

    const updateTextGeometry = () => {
      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const w = rect.width;
      const h = rect.height;
      const fontSize = Math.round(Math.min(w * 0.258, h * 0.94));
      svgText.setAttribute("x", String(Math.round(w / 2)));
      svgText.setAttribute("y", String(Math.round(h * 0.8)));
      svgText.setAttribute("font-size", String(fontSize));
      svgText.setAttribute("letter-spacing", String(Math.max(1, Math.round(w * 0.004))));
    };

    updateTextGeometry();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateTextGeometry);
      ro.observe(box);
    } else {
      window.addEventListener("resize", updateTextGeometry, { passive: true });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateTextGeometry);
    }
  }

  function initHeroParallax() {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const hero = document.getElementById("inicio");
    const bg = document.getElementById("heroBgLayer");
    const clipped = document.getElementById("heroClippedText");
    const fg = document.getElementById("heroFgLayer");
    if (!hero) return;

    // Keep bg and fg cutout locked 1:1 so zero seam ever appears,
    // while frosted "EXPLORE" drifts behind the dunes & palms on scroll!
    const lockedLayers = [bg, fg].filter(Boolean);
    if (lockedLayers.length) {
      gsap.to(lockedLayers, {
        yPercent: 5,
        ease: "none",
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "bottom top",
          scrub: true
        }
      });
    }

    if (clipped) {
      gsap.to(clipped, {
        yPercent: 32,
        ease: "none",
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "bottom top",
          scrub: true
        }
      });
    }
  }

  function splitHeadlineIntoMaskedLines(el) {
    if (!el || el.dataset.splitDone === "1") return el ? el.querySelectorAll(".line-inner") : [];
    const html = el.innerHTML.trim();
    const parts = html.split(/<br\s*\/?>/i);
    el.innerHTML = parts
      .map((part) => `<span class="line-mask"><span class="line-inner">${part.trim()}</span></span>`)
      .join("");
    el.dataset.splitDone = "1";
    return el.querySelectorAll(".line-inner");
  }

  function initSplitHeadlines() {
    const headlines = document.querySelectorAll(".headline");
    if (!headlines.length) return;

    const hasGsap = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
    if (hasGsap) {
      gsap.registerPlugin(ScrollTrigger);
    }

    headlines.forEach((el) => {
      const lines = splitHeadlineIntoMaskedLines(el);
      if (!lines.length) return;

      if (hasGsap) {
        gsap.from(lines, {
          yPercent: 105,
          opacity: 0,
          duration: 0.72,
          stagger: 0.1,
          ease: "expo.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true
          }
        });
      }
    });
  }

  function initStickyHeader() {
    const header = document.getElementById("siteHeader");
    if (!header) return;
    const SCROLL_OFFSET = 100;
    let ticking = false;

    const syncHeader = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      header.classList.toggle("is-fixed", y > SCROLL_OFFSET);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncHeader);
        }
      },
      { passive: true }
    );
    syncHeader();
  }

  function initDestinationsCrossfade() {
    const section = document.getElementById("destinos");
    const bg1 = document.getElementById("destBg1");
    const bg2 = document.getElementById("destBg2");
    if (!section || !bg1 || !bg2) return;

    let activeLayer = 1;
    let currentImg = "";

    const swapBg = (imgUrl) => {
      if (!imgUrl || imgUrl === currentImg) return;
      currentImg = imgUrl;
      const incoming = activeLayer === 1 ? bg2 : bg1;
      const outgoing = activeLayer === 1 ? bg1 : bg2;

      incoming.style.backgroundImage = `url('${imgUrl}')`;
      incoming.classList.add("is-active");
      outgoing.classList.remove("is-active");
      activeLayer = activeLayer === 1 ? 2 : 1;
    };

    section.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".destination-card");
      if (!card) return;
      section.querySelectorAll(".destination-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      swapBg(card.dataset.bg);
    });

    section.addEventListener("focusin", (e) => {
      const card = e.target.closest(".destination-card");
      if (!card) return;
      section.querySelectorAll(".destination-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      swapBg(card.dataset.bg);
    });
  }

  function initTourCursorFollower() {
    const mediaBoxes = document.querySelectorAll(".tour-card-media");
    mediaBoxes.forEach((box) => {
      if (box.dataset.cursorBound === "1") return;
      box.dataset.cursorBound = "1";

      const badge = box.querySelector(".view-detail");
      if (!badge) return;

      let targetX = box.clientWidth / 2;
      let targetY = box.clientHeight / 2;
      let x = targetX;
      let y = targetY;
      let hovering = false;
      let rafId = null;

      const tick = () => {
        x += (targetX - x) * 0.15;
        y += (targetY - y) * 0.15;
        badge.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${hovering ? 1 : 0.6})`;

        if (hovering || Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      };

      box.addEventListener("mouseenter", (e) => {
        const rect = box.getBoundingClientRect();
        targetX = e.clientX - rect.left;
        targetY = e.clientY - rect.top;
        x = targetX;
        y = targetY;
        hovering = true;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });

      box.addEventListener("mousemove", (e) => {
        const rect = box.getBoundingClientRect();
        targetX = e.clientX - rect.left;
        targetY = e.clientY - rect.top;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });

      box.addEventListener("mouseleave", () => {
        hovering = false;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });
    });
  }

  function initButtonHoverClones() {
    const buttons = document.querySelectorAll(".btn-hover");
    buttons.forEach((btn) => {
      if (btn.dataset.cloneBound === "1") return;
      const wrap = btn.querySelector(".btn-text-wrap");
      const label = btn.querySelector(".btn-label");
      if (!wrap || !label) return;

      btn.dataset.cloneBound = "1";

      let clone = wrap.querySelector(".gsap-clone");
      if (!clone) {
        clone = document.createElement("span");
        clone.className = "gsap-clone";
        clone.setAttribute("aria-hidden", "true");
        clone.textContent = label.textContent;
        wrap.appendChild(clone);
      }

      btn.addEventListener("mouseenter", () => {
        clone.textContent = label.textContent;
        if (typeof gsap !== "undefined") {
          gsap.killTweensOf([label, clone]);
          gsap.to(label, { yPercent: 170, duration: 0.24, ease: "power2.out" });
          gsap.to(clone, { yPercent: 170, duration: 0.24, ease: "power2.out" });
        } else {
          label.style.transform = "translateY(170%)";
          clone.style.transform = "translateY(0%)";
        }
      });

      btn.addEventListener("mouseleave", () => {
        if (typeof gsap !== "undefined") {
          gsap.killTweensOf([label, clone]);
          gsap.to(label, { yPercent: 0, duration: 0.22, ease: "power2.out" });
          gsap.to(clone, { yPercent: 0, duration: 0.22, ease: "power2.out" });
        } else {
          label.style.transform = "translateY(0%)";
          clone.style.transform = "translateY(-170%)";
        }
      });
    });
  }

  function initSmoothAnchors() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-scroll-target], a[href^='#']");
      if (!trigger) return;
      const selector = trigger.getAttribute("data-scroll-target") || trigger.getAttribute("href");
      if (!selector || selector === "#" || selector.length < 2) return;

      const target = document.querySelector(selector);
      if (!target) return;
      e.preventDefault();

      const headerOffset = 78;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  }

  window.plexifyGsap = {
    init() {
      initHeroClipPath();
      initHeroParallax();
      initSplitHeadlines();
      initStickyHeader();
      initDestinationsCrossfade();
      initTourCursorFollower();
      initButtonHoverClones();
      initSmoothAnchors();
    },
    rebindCursors: initTourCursorFollower,
    rebindButtons: initButtonHoverClones
  };
})();
