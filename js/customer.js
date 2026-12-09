/* ==========================================================================
   ROTA DAS PRAIAS — Portal do Cliente: Cadastro, Pedido & Rastreio Ao Vivo
   Conectado em tempo real ao Painel do Lojista via window.RotaStore
   ========================================================================== */

(function () {
  "use strict";

  const Store = window.RotaStore;
  if (!Store) return;

  let activeTab = "orders";
  let trackQuery = "";
  let toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateBR(dateStr) {
    if (!dateStr) return "A combinar";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split("-");
      return `${d}/${m}/${y}`;
    }
    return dateStr;
  }

  function formatDateTimeBR(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function showToast(msg) {
    const el = $("siteToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
  }

  function getSite() {
    return Store.getSiteData();
  }

  /* ------------------------------------------------------------------------
     Header Account Pill Sync
     ------------------------------------------------------------------------ */
  function syncHeaderAccountUI() {
    const customer = Store.getCurrentCustomer();
    const labelEl = $("headerAccountLabel");
    const badgeEl = $("headerOrderCount");
    const tabAccountLabel = $("portalAccountTabLabel");

    if (customer) {
      const firstName = customer.name.trim().split(/\s+/)[0];
      const orders = Store.findBookingsByCustomer(customer);
      const activeCount = orders.filter((o) => o.status !== "concluido" && o.status !== "cancelado").length;
      if (labelEl) labelEl.textContent = firstName;
      if (badgeEl) {
        badgeEl.textContent = String(orders.length);
        badgeEl.hidden = orders.length === 0;
        badgeEl.title = `${activeCount} pedido(s) em andamento`;
      }
      if (tabAccountLabel) tabAccountLabel.textContent = "Minha Conta";
    } else {
      if (labelEl) labelEl.textContent = window.innerWidth <= 480 ? "Conta" : "Minha Conta";
      if (badgeEl) badgeEl.hidden = true;
      if (tabAccountLabel) tabAccountLabel.textContent = "Entrar / Cadastrar";
    }
  }

  /* ------------------------------------------------------------------------
     Modal Open / Close & Tab Switching
     ------------------------------------------------------------------------ */
  function openPortal(tab = "orders", preselectTourId = null) {
    // Close other site modals if open
    ["searchOverlay1", "videoDialog", "tourModal", "articleModal"].forEach((id) => {
      $(id)?.classList.remove("is-open");
    });

    populateBookingForm(preselectTourId);
    renderAccountTab();
    renderOrdersTab();
    switchTab(tab);

    $("customerPortalModal")?.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closePortal() {
    $("customerPortalModal")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll("#portalTabs .portal-tab-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.ptab === tab);
    });
    document.querySelectorAll(".portal-pane").forEach((pane) => {
      pane.classList.toggle("is-active", pane.id === `portalPane-${tab}`);
    });
    if (tab === "orders") renderOrdersTab();
    if (tab === "account") renderAccountTab();
    if (tab === "book") populateBookingForm();
  }

  /* ------------------------------------------------------------------------
     Tab 1: Live 5-Step Order Tracking
     ------------------------------------------------------------------------ */
  function renderOrderCard(order) {
    const site = getSite();
    const statusMeta = Store.getStatusMeta(order.status);
    const steps = Store.BOOKING_STATUSES.filter((s) => s.step >= 0);
    const isCanceled = order.status === "cancelado";

    const stepperHtml = isCanceled
      ? `<div class="portal-notice" style="margin:0;border-color:rgba(255,92,92,0.45);background:rgba(255,92,92,0.12);">Pedido cancelado — você pode solicitar uma nova data quando desejar.</div>`
      : `<div class="order-stepper" aria-label="Progresso do pedido">
          ${steps
            .map((st) => {
              const cls =
                statusMeta.step > st.step
                  ? "is-done"
                  : statusMeta.step === st.step
                  ? "is-current"
                  : "";
              return `
                <div class="order-step ${cls}">
                  <span class="order-step-dot">${statusMeta.step > st.step ? "✓" : st.step + 1}</span>
                  <span class="order-step-label">${escapeHtml(st.shortLabel)}</span>
                </div>`;
            })
            .join("")}
        </div>`;

    const hasAgencyUpdates = !!(order.quotedPrice || order.pickupTime || order.merchantNote);
    const agencyBoxHtml = hasAgencyUpdates
      ? `<div class="agency-response-box">
          <div class="agency-resp-item">
            <span>Valor / Orçamento</span>
            <strong>${escapeHtml(order.quotedPrice || "Em definição")}</strong>
          </div>
          <div class="agency-resp-item">
            <span>Horário de Busca</span>
            <strong>${escapeHtml(order.pickupTime || "A confirmar")}</strong>
          </div>
          <div class="agency-resp-item">
            <span>Guia / Veículo</span>
            <strong>${escapeHtml(order.guideAssigned || "Guia Maycsom")}</strong>
          </div>
          ${
            order.merchantNote
              ? `<div class="agency-resp-note"><strong>Recado da Agência:</strong> ${escapeHtml(order.merchantNote)}</div>`
              : ""
          }
        </div>`
      : `<div class="agency-response-box" style="grid-template-columns:1fr;">
          <div style="font-size:13px;color:var(--color-heading);">
            <strong>Status atual:</strong> ${escapeHtml(statusMeta.desc)}
          </div>
        </div>`;

    const timelineHtml = (order.timeline || [])
      .slice(0, 5)
      .map(
        (ev) => `
        <div class="timeline-row">
          <span class="timeline-bullet"></span>
          <div>
            <strong>${escapeHtml(ev.label)}</strong>
            <span style="opacity:0.7;"> · ${formatDateTimeBR(ev.at)}</span>
            <div style="color:var(--color-bodycolor);">${escapeHtml(ev.note)}</div>
          </div>
        </div>`
      )
      .join("");

    const waMsg = encodeURIComponent(
      `Olá ${site.brand?.guide || "Maycsom"}! Fiz o pedido ${order.code} pelo site para "${order.tourTitle}" em ${formatDateBR(order.travelDate)} (${order.peopleCount} pessoa(s), busca em: ${order.hotelPickup || "a informar"}).`
    );
    const waHref = `${site.brand?.whatsappUrl || "https://wa.me/5584994254426"}?text=${waMsg}`;

    const canCancel = order.status === "recebido" || order.status === "analise";

    return `
      <article class="order-track-card" data-order-code="${escapeHtml(order.code)}">
        <div class="order-track-top">
          <div class="order-track-left">
            <img class="order-track-thumb" src="${escapeHtml(order.tourImage)}" alt="${escapeHtml(order.tourTitle)}" />
            <div>
              <span class="order-code-pill">${escapeHtml(order.code)}</span>
              <h4 style="font-size:22px;line-height:1.15;">${escapeHtml(order.tourTitle)}</h4>
              <div style="font-size:12.5px;color:var(--color-bodycolor);margin-top:2px;">
                Data: <strong>${formatDateBR(order.travelDate)}</strong> · ${order.peopleCount} pessoa(s) · ${escapeHtml(order.vehiclePreference)}
              </div>
            </div>
          </div>
          <span class="order-status-badge st-${escapeHtml(order.status)}">${escapeHtml(statusMeta.label)}</span>
        </div>

        ${stepperHtml}
        ${agencyBoxHtml}

        <div class="order-meta-grid">
          <span class="detail-chip">Cliente: ${escapeHtml(order.customerName)}</span>
          ${order.hotelPickup ? `<span class="detail-chip">Busca: ${escapeHtml(order.hotelPickup)}</span>` : ""}
          ${order.notes ? `<span class="detail-chip">Obs.: ${escapeHtml(order.notes)}</span>` : ""}
        </div>

        <div class="order-timeline">${timelineHtml}</div>

        <div class="order-card-actions">
          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding:9px 18px;font-size:13px;">
            Falar no WhatsApp c/ Código
          </a>
          ${
            canCancel
              ? `<button type="button" class="btn btn-outline-subtle" data-cancel-order="${escapeHtml(order.id)}" style="padding:8px 14px;font-size:12.5px;">Cancelar Pedido</button>`
              : `<span style="font-size:12px;color:var(--color-bodycolor);">Atualizado em ${formatDateTimeBR(order.updatedAt)}</span>`
          }
        </div>
      </article>`;
  }

  function renderOrdersTab() {
    const listWrap = $("portalOrdersList");
    const feedback = $("portalOrdersFeedback");
    const clearBtn = $("clearTrackSearchBtn");
    if (!listWrap) return;

    const customer = Store.getCurrentCustomer();
    let orders = [];

    if (trackQuery) {
      orders = Store.findBookingsByQuery(trackQuery);
      if (clearBtn) clearBtn.hidden = false;
      if (feedback) {
        feedback.hidden = false;
        feedback.textContent = orders.length
          ? `Exibindo ${orders.length} pedido(s) encontrado(s) para "${trackQuery}".`
          : `Nenhum pedido encontrado para "${trackQuery}". Confira o código (ex.: RP-2026-...) ou WhatsApp.`;
      }
    } else {
      if (clearBtn) clearBtn.hidden = true;
      if (feedback) feedback.hidden = true;
      orders = customer ? Store.findBookingsByCustomer(customer) : [];
    }

    if (!orders.length) {
      if (!customer && !trackQuery) {
        listWrap.innerHTML = `
          <div class="empty-orders-box">
            <h4 style="font-size:24px;margin-bottom:8px;">Acompanhe Seus Passeios em Tempo Real</h4>
            <p style="max-width:480px;margin:0 auto 20px;font-size:14px;">
              Crie sua conta ou faça um pedido pelo site para receber um código de rastreio exclusivo (<code>RP-2026-XXXX</code>) e acompanhar confirmação, valor, horário de busca e recados do guia Maycsom.
            </p>
            <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;">
              <button type="button" class="btn btn-primary" data-switch-ptab="book">+ Fazer Meu Primeiro Pedido</button>
              <button type="button" class="btn btn-outline-subtle" data-switch-ptab="account">Criar Conta / Entrar</button>
            </div>
          </div>`;
      } else if (customer && !trackQuery) {
        listWrap.innerHTML = `
          <div class="empty-orders-box">
            <h4 style="font-size:24px;margin-bottom:8px;">Você ainda não tem pedidos cadastrados</h4>
            <p style="max-width:460px;margin:0 auto 20px;font-size:14px;">
              Escolha um dos 13 roteiros ou o Transfer 24h e faça sua solicitação direto pelo site para acompanhar tudo por aqui.
            </p>
            <button type="button" class="btn btn-primary" data-switch-ptab="book">+ Solicitar Passeio ou Transfer</button>
          </div>`;
      } else {
        listWrap.innerHTML = "";
      }
      return;
    }

    listWrap.innerHTML = orders.map(renderOrderCard).join("");
  }

  /* ------------------------------------------------------------------------
     Tab 2: Site Booking Form (Pre-fills logged-in user & preselected tour)
     ------------------------------------------------------------------------ */
  function populateBookingForm(preselectTourId = null) {
    const select = $("bkTour");
    if (select) {
      const site = getSite();
      const activeTours = (site.tours || []).filter((t) => t.active !== false);
      const prevVal = preselectTourId || select.value;
      select.innerHTML = activeTours
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}" ${t.id === prevVal ? "selected" : ""}>${escapeHtml(
              t.title.replace(/\.$/, "")
            )} (${escapeHtml(t.duration)})</option>`
        )
        .join("");
      if (preselectTourId && activeTours.some((t) => t.id === preselectTourId)) {
        select.value = preselectTourId;
      }
    }

    const dateInput = $("bkDate");
    if (dateInput && !dateInput.value) {
      const tomorrow = new Date(Date.now() + 86400000);
      dateInput.min = new Date().toISOString().slice(0, 10);
      dateInput.value = tomorrow.toISOString().slice(0, 10);
    }

    const customer = Store.getCurrentCustomer();
    const inlineBox = $("bkInlineSignupBox");
    if (customer) {
      if ($("bkName")) $("bkName").value = customer.name || "";
      if ($("bkPhone")) $("bkPhone").value = customer.phone || "";
      if ($("bkEmail")) $("bkEmail").value = customer.email || "";
      if ($("bkHotel") && !$("bkHotel").value) $("bkHotel").value = customer.hotel || "";
      if (inlineBox) inlineBox.hidden = true;
    } else {
      if (inlineBox) inlineBox.hidden = false;
    }
  }

  /* ------------------------------------------------------------------------
     Tab 3: Account (Register / Login / Profile)
     ------------------------------------------------------------------------ */
  function renderAccountTab() {
    const customer = Store.getCurrentCustomer();
    const guestView = $("portalAuthGuestView");
    const profileView = $("portalAuthProfileView");
    if (!guestView || !profileView) return;

    if (!customer) {
      guestView.hidden = false;
      profileView.hidden = true;
      return;
    }

    guestView.hidden = true;
    profileView.hidden = false;

    const initials = customer.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");

    if ($("profileInitials")) $("profileInitials").textContent = initials || "RP";
    if ($("profileNameHeading")) $("profileNameHeading").textContent = customer.name;
    if ($("profileEmailSub")) {
      const count = Store.findBookingsByCustomer(customer).length;
      $("profileEmailSub").textContent = `${customer.email} · ${customer.phone} · ${count} pedido(s)`;
    }
    if ($("profName")) $("profName").value = customer.name || "";
    if ($("profPhone")) $("profPhone").value = customer.phone || "";
    if ($("profCity")) $("profCity").value = customer.city || "";
    if ($("profHotel")) $("profHotel").value = customer.hotel || "";
  }

  /* ------------------------------------------------------------------------
     Wire Events
     ------------------------------------------------------------------------ */
  function initEvents() {
    // Open portal triggers
    $("openCustomerPortalBtn")?.addEventListener("click", () => {
      const logged = !!Store.getCurrentCustomer();
      openPortal(logged ? "orders" : "account");
    });

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-portal]");
      if (trigger) {
        openPortal(trigger.dataset.openPortal || "orders");
        return;
      }
      const tabJump = e.target.closest("[data-switch-ptab]");
      if (tabJump) {
        switchTab(tabJump.dataset.switchPtab);
        return;
      }
      const cancelBtn = e.target.closest("[data-cancel-order]");
      if (cancelBtn) {
        if (!confirm("Tem certeza que deseja cancelar este pedido?")) return;
        Store.cancelBookingByCustomer(cancelBtn.dataset.cancelOrder);
        syncHeaderAccountUI();
        renderOrdersTab();
        showToast("Pedido cancelado. O Painel da Agência foi atualizado.");
      }
    });

    $("closePortalBtn")?.addEventListener("click", closePortal);
    $("customerPortalModal")?.addEventListener("click", (e) => {
      if (e.target === $("customerPortalModal")) closePortal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("customerPortalModal")?.classList.contains("is-open")) {
        closePortal();
      }
    });

    // Portal tabs
    $("portalTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ptab]");
      if (!btn) return;
      switchTab(btn.dataset.ptab);
    });

    // Quick track search
    $("quickTrackForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      trackQuery = ($("quickTrackInput")?.value || "").trim();
      renderOrdersTab();
    });

    $("clearTrackSearchBtn")?.addEventListener("click", () => {
      trackQuery = "";
      if ($("quickTrackInput")) $("quickTrackInput").value = "";
      renderOrdersTab();
    });

    // Auth mode switch (Register vs Login)
    document.querySelectorAll(".auth-switch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.authmode;
        document.querySelectorAll(".auth-switch-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        $("customerRegisterForm").hidden = mode !== "register";
        $("customerLoginForm").hidden = mode !== "login";
        if ($("regError")) $("regError").textContent = "";
        if ($("loginError")) $("loginError").textContent = "";
      });
    });

    // Register form
    $("customerRegisterForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = Store.registerCustomer({
        name: $("regName").value,
        phone: $("regPhone").value,
        email: $("regEmail").value,
        password: $("regPass").value,
        city: $("regCity").value,
        hotel: $("regHotel").value
      });
      if (!res.ok) {
        $("regError").textContent = res.error;
        return;
      }
      $("regError").textContent = "";
      $("customerRegisterForm").reset();
      syncHeaderAccountUI();
      renderAccountTab();
      switchTab("orders");
      showToast(`Bem-vindo(a), ${res.customer.name.split(" ")[0]}! Sua conta foi criada.`);
    });

    // Login form
    $("customerLoginForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = Store.loginCustomer($("loginIdentifier").value, $("loginPass").value);
      if (!res.ok) {
        $("loginError").textContent = res.error;
        return;
      }
      $("loginError").textContent = "";
      $("customerLoginForm").reset();
      syncHeaderAccountUI();
      renderAccountTab();
      switchTab("orders");
      showToast(`Olá, ${res.customer.name.split(" ")[0]}! Seus pedidos foram carregados.`);
    });

    // Profile update & logout
    $("customerProfileForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = Store.updateCurrentCustomer({
        name: $("profName").value,
        phone: $("profPhone").value,
        city: $("profCity").value,
        hotel: $("profHotel").value
      });
      if (res.ok) {
        syncHeaderAccountUI();
        renderAccountTab();
        showToast("Dados da sua conta atualizados!");
      }
    });

    $("customerLogoutBtn")?.addEventListener("click", () => {
      Store.logoutCustomer();
      trackQuery = "";
      if ($("quickTrackInput")) $("quickTrackInput").value = "";
      syncHeaderAccountUI();
      renderAccountTab();
      renderOrdersTab();
      showToast("Você saiu da sua conta.");
    });

    // Inline auto-register checkbox toggle
    $("bkAutoRegister")?.addEventListener("change", (e) => {
      if ($("bkAutoPassWrap")) $("bkAutoPassWrap").hidden = !e.target.checked;
    });

    // Booking submission
    $("siteBookingForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const errEl = $("bkFormError");
      if (errEl) errEl.textContent = "";

      let customer = Store.getCurrentCustomer();
      const name = $("bkName").value.trim();
      const phone = $("bkPhone").value.trim();
      const email = $("bkEmail").value.trim();
      const hotel = $("bkHotel").value.trim();

      if (!customer && $("bkAutoRegister")?.checked) {
        const autoPass = ($("bkAutoPassword")?.value || "").trim();
        if (autoPass.length < 4) {
          if (errEl) errEl.textContent = "Crie uma senha de pelo menos 4 caracteres (ou desmarque a criação de conta).";
          return;
        }
        const regRes = Store.registerCustomer({ name, email, phone, password: autoPass, hotel });
        if (regRes.ok) {
          customer = regRes.customer;
        } else {
          // If already registered, still allow order linked to email/phone
          const existing = Store.getCustomers().find((c) => c.email === email.toLowerCase());
          if (existing) customer = existing;
        }
      }

      const booking = Store.createBooking({
        customerId: customer ? customer.id : null,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        tourId: $("bkTour").value,
        travelDate: $("bkDate").value,
        peopleCount: Number($("bkPeople").value),
        hotelPickup: hotel,
        notes: $("bkNotes").value.trim()
      });

      // Also register as a lead so agency sees complete trail
      Store.addLead({
        source: `Pedido Site · ${booking.code}`,
        customerName: booking.customerName,
        phone: booking.customerPhone,
        tourTitle: booking.tourTitle,
        message: `Data: ${formatDateBR(booking.travelDate)} · ${booking.peopleCount} pessoa(s) · Busca: ${booking.hotelPickup}`
      });

      $("bkNotes").value = "";
      trackQuery = customer ? "" : booking.code;
      if (!customer && $("quickTrackInput")) $("quickTrackInput").value = booking.code;

      syncHeaderAccountUI();
      switchTab("orders");
      showToast(`Pedido ${booking.code} enviado ao Painel da Agência! Acompanhe o status aqui.`);
    });

    // Real-time live sync when store owner updates booking status/price/note in admin.html!
    window.addEventListener("storage", (ev) => {
      if (ev.key === Store.BOOKINGS_KEY) {
        syncHeaderAccountUI();
        if ($("customerPortalModal")?.classList.contains("is-open")) {
          renderOrdersTab();
        }
        showToast("Seu pedido foi atualizado pela Rota das Praias!");
      }
      if (ev.key === Store.CUSTOMERS_KEY || ev.key === Store.SESSION_KEY) {
        syncHeaderAccountUI();
        if ($("customerPortalModal")?.classList.contains("is-open")) {
          renderAccountTab();
        }
      }
    });
  }

  window.CustomerPortal = {
    open: openPortal,
    openBooking(tourId) {
      openPortal("book", tourId);
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    syncHeaderAccountUI();
    initEvents();
    window.addEventListener("resize", syncHeaderAccountUI, { passive: true });
  });
})();
