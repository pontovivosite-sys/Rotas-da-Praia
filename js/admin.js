/* ==========================================================================
   ROTA DAS PRAIAS — Controlador Completo do Painel do Lojista (js/admin.js)
   ========================================================================== */

(function () {
  "use strict";

  const Store = window.RotaStore;
  if (!Store) return;

  const VIEW_TITLES = {
    dashboard: "Visão Geral",
    orders: "Pedidos de Clientes",
    customers: "Clientes Cadastrados",
    tours: "Roteiros & Pacotes",
    brand: "Hero, Marca & Contatos",
    about: "Sobre Nós (5 Idiomas)",
    showcase: "Destinos & Destaques",
    content: "Avaliações, Dicas & Galeria",
    leads: "Solicitações & Leads",
    publish: "Publicar, Backup & PIN"
  };

  let siteData = Store.getSiteData();
  let currentView = "dashboard";
  let currentTourFilter = "all";
  let currentTourSearch = "";
  let currentAboutLang = "pt";
  let currentLeadFilter = "all";
  let currentOrderFilter = "all";
  let currentOrderSearch = "";
  let currentCustomerSearch = "";
  let editorStops = [];

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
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

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || ("roteiro-" + Date.now());
  }

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return iso;
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("admToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function persistAndNotify(message = "Alterações salvas e sincronizadas com o site!") {
    const ok = Store.saveSiteData(siteData);
    if (!ok) {
      showToast("Erro ao salvar: imagem muito grande ou armazenamento cheio.");
      return false;
    }
    updateMetaIndicators();
    showToast(message);
    return true;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildTourOptionsHtml(selectedId) {
    return (siteData.tours || [])
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}" ${t.id === selectedId ? "selected" : ""}>${escapeHtml(
            t.title.replace(/\.$/, "")
          )}</option>`
      )
      .join("");
  }

  function buildAssetPicker(container, targetInput, previewImg) {
    if (!container || !targetInput) return;
    const render = () => {
      const current = targetInput.value.trim();
      container.innerHTML = Store.ASSET_CATALOG.map(
        (item) => `
        <button type="button" class="asset-pick-btn ${current === item.path ? "is-selected" : ""}" data-asset="${escapeHtml(
          item.path
        )}" title="${escapeHtml(item.label)}">
          <img src="${escapeHtml(item.path)}" alt="${escapeHtml(item.label)}" loading="lazy" />
        </button>`
      ).join("");
    };
    render();
    container.onclick = (e) => {
      const btn = e.target.closest("[data-asset]");
      if (!btn) return;
      targetInput.value = btn.dataset.asset;
      if (previewImg) previewImg.src = btn.dataset.asset;
      render();
    };
  }

  /* ------------------------------------------------------------------------
     1. Lock Screen (PIN) & Theme
     ------------------------------------------------------------------------ */
  function initAuth() {
    const screen = $("lockScreen");
    const form = $("lockForm");
    const pinInput = $("pinInput");
    const errorEl = $("lockError");

    const unlocked = sessionStorage.getItem("rota_admin_unlocked") === "1";
    if (unlocked) {
      screen?.classList.add("is-hidden");
    } else {
      setTimeout(() => pinInput?.focus(), 100);
    }

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (Store.verifyPin(pinInput?.value)) {
        sessionStorage.setItem("rota_admin_unlocked", "1");
        screen?.classList.add("is-hidden");
        if (errorEl) errorEl.textContent = "";
        if (pinInput) pinInput.value = "";
        showToast("Bem-vindo ao Painel do Lojista!");
      } else {
        if (errorEl) errorEl.textContent = "PIN incorreto. Tente novamente (padrão: 2026).";
        pinInput?.select();
      }
    });

    $("lockNowBtn")?.addEventListener("click", () => {
      sessionStorage.removeItem("rota_admin_unlocked");
      screen?.classList.remove("is-hidden");
      if (pinInput) {
        pinInput.value = "";
        pinInput.focus();
      }
    });
  }

  function initTheme() {
    const root = document.documentElement;
    const saved = localStorage.getItem("plexify_admin_theme");
    if (saved === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }

    $("adminThemeBtn")?.addEventListener("click", () => {
      const isDark = root.classList.contains("dark");
      root.classList.toggle("dark", !isDark);
      root.classList.toggle("light", isDark);
      localStorage.setItem("plexify_admin_theme", isDark ? "light" : "dark");
    });
  }

  /* ------------------------------------------------------------------------
     2. Navigation & Meta Badges
     ------------------------------------------------------------------------ */
  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll(".admin-view").forEach((v) => {
      v.classList.toggle("is-active", v.id === `view-${viewName}`);
    });
    document.querySelectorAll("#sidebarNav .sidebar-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.view === viewName);
    });
    if ($("topbarTitle")) $("topbarTitle").textContent = VIEW_TITLES[viewName] || "Painel";

    // Close mobile sidebar if open
    $("adminSidebar")?.classList.remove("show");
    $("sidebarBackdrop")?.classList.remove("show");

    // Refresh relevant section
    if (viewName === "dashboard") renderDashboard();
    if (viewName === "orders") renderOrdersAdmin();
    if (viewName === "customers") renderCustomersAdmin();
    if (viewName === "tours") renderToursList();
    if (viewName === "brand") fillBrandHeroForm();
    if (viewName === "about") {
      fillAboutLangForm(currentAboutLang);
      renderPolaroidsEditor();
    }
    if (viewName === "showcase") {
      renderDestinationsEditor();
      renderUpcomingEditor();
      renderPillarsEditor();
    }
    if (viewName === "content") {
      renderTestimonialsAdmin();
      renderArticlesAdmin();
      renderGalleryAdmin();
    }
    if (viewName === "leads") renderLeads();
  }

  function updateMetaIndicators() {
    const activeTours = (siteData.tours || []).filter((t) => t.active !== false).length;
    const leads = Store.getLeads();
    const newLeads = leads.filter((l) => l.status === "novo").length;
    const bookings = Store.getBookings();
    const pendingOrders = bookings.filter((b) => b.status === "recebido" || b.status === "analise").length;
    const customers = Store.getCustomers();

    if ($("navOrdersCount")) $("navOrdersCount").textContent = String(pendingOrders || bookings.length);
    if ($("navCustomersCount")) $("navCustomersCount").textContent = String(customers.length);
    if ($("navToursCount")) $("navToursCount").textContent = String(activeTours);
    if ($("navLeadsCount")) $("navLeadsCount").textContent = String(newLeads || leads.length);
    if ($("sidebarBrandName")) $("sidebarBrandName").textContent = siteData.brand?.name || "Rota das Praias";

    const updated = Store.getLastUpdated();
    if ($("topbarSaveMeta")) {
      $("topbarSaveMeta").textContent = updated
        ? `Última atualização salva em ${formatDateTime(updated)}`
        : "Usando catálogo oficial padrão · Edite qualquer item para personalizar";
    }
  }

  function initNavigation() {
    $("sidebarNav")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view]");
      if (!btn) return;
      switchView(btn.dataset.view);
    });

    document.addEventListener("click", (e) => {
      const jump = e.target.closest("[data-jump-view]");
      if (jump) switchView(jump.dataset.jumpView);
    });

    const sidebar = $("adminSidebar");
    const backdrop = $("sidebarBackdrop");
    $("openSidebarBtn")?.addEventListener("click", () => {
      sidebar?.classList.add("show");
      backdrop?.classList.add("show");
    });
    backdrop?.addEventListener("click", () => {
      sidebar?.classList.remove("show");
      backdrop?.classList.remove("show");
    });
  }

  /* ------------------------------------------------------------------------
     3. View 1: Dashboard
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    const tours = siteData.tours || [];
    const activeTours = tours.filter((t) => t.active !== false).length;
    const featuredTours = tours.filter((t) => t.active !== false && t.featured).length;
    const leads = Store.getLeads();
    const bookings = Store.getBookings();
    const pendingOrders = bookings.filter((b) => b.status === "recebido" || b.status === "analise").length;
    const confirmedOrders = bookings.filter((b) => b.status === "confirmado" || b.status === "em_andamento").length;
    const customers = Store.getCustomers();

    if ($("dashboardKpis")) {
      $("dashboardKpis").innerHTML = `
        <div class="kpi-card">
          <div class="kpi-label">Pedidos de Clientes</div>
          <div class="kpi-value accent">${bookings.length}</div>
          <div class="kpi-foot">${pendingOrders} pendente(s) · ${confirmedOrders} confirmado(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Clientes Cadastrados</div>
          <div class="kpi-value">${customers.length}</div>
          <div class="kpi-foot">Contas ativas no portal do site</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Roteiros Ativos</div>
          <div class="kpi-value">${activeTours}</div>
          <div class="kpi-foot">${tours.length} no catálogo · ${featuredTours} nos destaques</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Leads / Contatos</div>
          <div class="kpi-value">${leads.length}</div>
          <div class="kpi-foot">Cliques de WhatsApp e rodapé</div>
        </div>`;
    }

    const isOnline = siteData.hero?.onlineActive !== false;
    const toggle = $("dashOnlineToggle");
    const pill = $("dashOnlinePill");
    if (toggle) toggle.checked = isOnline;
    if (pill) {
      pill.className = `status-pill ${isOnline ? "status-online" : "status-offline"}`;
      pill.textContent = isOnline ? "● Estamos Online" : "○ Agendamento Prévio";
    }

    const recentOrdersWrap = $("dashRecentOrders");
    if (recentOrdersWrap) {
      const topOrders = bookings.slice(0, 3);
      if (!topOrders.length) {
        recentOrdersWrap.innerHTML = `<div class="panel-card-hint">Nenhum pedido de cliente ainda. Quando um cliente reservar pelo site, o pedido aparecerá aqui na hora!</div>`;
      } else {
        recentOrdersWrap.innerHTML = topOrders
          .map((ord) => {
            const meta = Store.getStatusMeta(ord.status);
            return `
              <div class="lead-card" style="padding:12px 14px;cursor:pointer;" data-open-order-modal="${escapeHtml(ord.id)}">
                <div class="lead-main">
                  <div class="lead-head">
                    <strong style="font-size:13.5px;color:var(--adm-primary);">${escapeHtml(ord.code)}</strong>
                    <strong style="font-size:14px;">${escapeHtml(ord.tourTitle)}</strong>
                    <span class="status-pill status-${escapeHtml(ord.status)}">${escapeHtml(meta.shortLabel)}</span>
                  </div>
                  <div class="lead-meta">${escapeHtml(ord.customerName)} · ${ord.peopleCount} pess. · Data: ${escapeHtml(ord.travelDate || "A combinar")}</div>
                </div>
                <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-open-order-modal="${escapeHtml(ord.id)}">Gerenciar</button>
              </div>`;
          })
          .join("");
      }
    }

    const recentWrap = $("dashRecentLeads");
    if (recentWrap) {
      const top3 = leads.slice(0, 3);
      if (!top3.length) {
        recentWrap.innerHTML = `<div class="panel-card-hint">Nenhuma solicitação registrada ainda.</div>`;
      } else {
        recentWrap.innerHTML = top3
          .map(
            (l) => `
            <div class="lead-card" style="padding:12px 14px;">
              <div class="lead-main">
                <div class="lead-head">
                  <strong style="font-size:14px;">${escapeHtml(l.tourTitle)}</strong>
                  <span class="status-pill status-${escapeHtml(l.status)}">${escapeHtml(l.status)}</span>
                </div>
                <div class="lead-msg">${escapeHtml(l.message || l.customerName)}</div>
                <div class="lead-meta">${escapeHtml(l.source)} · ${formatDateTime(l.createdAt)}</div>
              </div>
            </div>`
          )
          .join("");
      }
    }
  }

  function initDashboardControls() {
    $("dashOnlineToggle")?.addEventListener("change", (e) => {
      siteData.hero.onlineActive = e.target.checked;
      siteData.hero.onlineText = e.target.checked
        ? "Estamos Online · Natal & Rio Grande do Norte"
        : "Atendimento por Agendamento · Natal & RN";
      persistAndNotify(
        e.target.checked ? "Selo alterado para Online!" : "Selo alterado para Agendamento Prévio."
      );
      renderDashboard();
    });
  }

  /* ------------------------------------------------------------------------
     4. View 2: Roteiros & Pacotes (Full CRUD + Modal + Stops + Photo Upload)
     ------------------------------------------------------------------------ */
  function renderToursList() {
    const container = $("adminToursList");
    if (!container) return;

    const q = normalizeText(currentTourSearch);
    const list = (siteData.tours || []).filter((t) => {
      if (currentTourFilter === "featured" && !t.featured) return false;
      if (
        currentTourFilter !== "all" &&
        currentTourFilter !== "featured" &&
        t.category !== currentTourFilter
      ) {
        return false;
      }
      if (q) {
        const hay = normalizeText(
          `${t.title} ${t.shortLocation} ${t.regionBadge} ${t.summary} ${(t.stops || []).join(" ")}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      container.innerHTML = `<div class="panel-card-hint" style="grid-column:1/-1;padding:24px 0;">Nenhum roteiro encontrado com esse filtro.</div>`;
      return;
    }

    container.innerHTML = list
      .map(
        (tour) => `
        <article class="tour-admin-card ${tour.active === false ? "is-inactive" : ""}" data-tour-id="${escapeHtml(tour.id)}">
          <div class="tour-admin-thumb">
            <img src="${escapeHtml(tour.image)}" alt="${escapeHtml(tour.title)}" loading="lazy" />
            <span class="tour-admin-badge">${escapeHtml(tour.regionBadge)}</span>
          </div>
          <div class="tour-admin-info">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <h4 class="tour-admin-title">${escapeHtml(tour.title.replace(/\.$/, ""))}</h4>
                ${
                  tour.featured
                    ? `<span class="status-pill status-novo" style="font-size:10.5px;">★ Destaque</span>`
                    : ""
                }
              </div>
              <div class="tour-admin-meta">${escapeHtml(tour.duration)} · ${(tour.stops || []).length} paradas · <strong>${escapeHtml(tour.priceLabel)}</strong></div>
              <div class="tour-admin-meta">${escapeHtml(tour.shortLocation)}</div>
            </div>
            <div class="tour-admin-actions">
              <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-act="edit">Editar</button>
              <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-act="featured">${
                tour.featured ? "Tirar Destaque" : "Destacar"
              }</button>
              <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-act="toggle">${
                tour.active === false ? "Ativar" : "Ocultar"
              }</button>
              <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-act="duplicate">Duplicar</button>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-act="delete">Excluir</button>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderStopsEditor() {
    const wrap = $("teStopsList");
    if (!wrap) return;
    if (!editorStops.length) editorStops = [""];
    wrap.innerHTML = editorStops
      .map(
        (stop, idx) => `
        <div class="stop-edit-row" data-stop-idx="${idx}">
          <span style="width:26px;text-align:center;font-weight:700;color:var(--adm-muted);">${idx + 1}.</span>
          <input type="text" class="stop-text-input" value="${escapeHtml(stop)}" placeholder="Descreva a parada ou experiência..." />
          <button type="button" class="adm-icon-btn" data-stop-act="up" title="Subir" style="width:32px;height:32px;">↑</button>
          <button type="button" class="adm-icon-btn" data-stop-act="down" title="Descer" style="width:32px;height:32px;">↓</button>
          <button type="button" class="adm-icon-btn" data-stop-act="remove" title="Remover" style="width:32px;height:32px;color:var(--adm-danger);">×</button>
        </div>`
      )
      .join("");
  }

  function syncStopsFromInputs() {
    const inputs = document.querySelectorAll("#teStopsList .stop-text-input");
    editorStops = Array.from(inputs).map((inp) => inp.value);
  }

  function openTourEditor(tourId) {
    const isNew = !tourId;
    const existing = isNew ? null : (siteData.tours || []).find((t) => t.id === tourId);

    $("tourEditorHeading").textContent = isNew ? "Novo Roteiro / Passeio" : "Editar Roteiro";
    $("teId").value = existing ? existing.id : "";
    $("teTitle").value = existing ? existing.title : "";
    $("teRegionBadge").value = existing ? existing.regionBadge : "Litoral RN";
    $("teCategory").value = existing ? existing.category : "praias";
    $("teDuration").value = existing ? existing.duration : "Dia Inteiro · Privativo";
    $("teShortLocation").value = existing ? existing.shortLocation : "Saída de Natal · RN";
    $("teCapacity").value = existing ? existing.capacity : "Onix (4 lug.) / Spin (6 lug.)";
    $("tePriceLabel").value = existing ? existing.priceLabel : "Privativo";
    $("tePriceSub").value = existing ? existing.priceSub : "Sob Consulta";
    $("teReviewsLabel").value = existing ? existing.reviewsLabel : "5.0 · Guia Credenciado";
    $("teSummary").value = existing ? existing.summary : "";
    $("teNotes").value = existing
      ? existing.notes
      : "Saídas diárias direto do seu hotel/pousada mediante reserva antecipada.";
    $("teImage").value = existing ? existing.image : "assets/img/hero-pipa.jpg";
    $("teImagePreview").src = $("teImage").value;
    $("teFeatured").checked = existing ? !!existing.featured : false;
    $("teActive").checked = existing ? existing.active !== false : true;

    editorStops = existing && Array.isArray(existing.stops) ? [...existing.stops] : [""];
    renderStopsEditor();
    buildAssetPicker($("teAssetPicker"), $("teImage"), $("teImagePreview"));

    $("tourEditorBackdrop")?.classList.add("is-open");
  }

  function initToursModule() {
    $("adminTourSearch")?.addEventListener("input", (e) => {
      currentTourSearch = e.target.value;
      renderToursList();
    });

    $("adminTourFilters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      currentTourFilter = btn.dataset.cat;
      $("adminTourFilters").querySelectorAll(".filter-pill").forEach((p) => {
        p.classList.toggle("is-active", p === btn);
      });
      renderToursList();
    });

    $("addTourBtn")?.addEventListener("click", () => openTourEditor(null));
    $("quickNewTourBtn")?.addEventListener("click", () => openTourEditor(null));

    $("adminToursList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      const card = e.target.closest("[data-tour-id]");
      if (!btn || !card) return;

      const id = card.dataset.tourId;
      const idx = siteData.tours.findIndex((t) => t.id === id);
      if (idx === -1) return;
      const tour = siteData.tours[idx];

      if (btn.dataset.act === "edit") {
        openTourEditor(id);
      } else if (btn.dataset.act === "featured") {
        tour.featured = !tour.featured;
        persistAndNotify(tour.featured ? "Marcado como destaque na home!" : "Removido dos destaques.");
        renderToursList();
      } else if (btn.dataset.act === "toggle") {
        tour.active = tour.active === false ? true : false;
        persistAndNotify(tour.active ? "Roteiro reativado no site!" : "Roteiro ocultado do site público.");
        renderToursList();
      } else if (btn.dataset.act === "duplicate") {
        const copy = JSON.parse(JSON.stringify(tour));
        copy.id = `${tour.id}-copia-${Date.now().toString().slice(-4)}`;
        copy.title = `${tour.title.replace(/\.$/, "")} (Cópia)`;
        copy.featured = false;
        siteData.tours.splice(idx + 1, 0, copy);
        persistAndNotify("Roteiro duplicado! Clique em Editar para personalizar.");
        renderToursList();
      } else if (btn.dataset.act === "delete") {
        if (!confirm(`Deseja excluir o roteiro "${tour.title}"?`)) return;
        siteData.tours.splice(idx, 1);
        persistAndNotify("Roteiro excluído.");
        renderToursList();
      }
    });

    // Stops editor actions
    $("teAddStopBtn")?.addEventListener("click", () => {
      syncStopsFromInputs();
      editorStops.push("");
      renderStopsEditor();
    });

    $("teStopsList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-stop-act]");
      const row = e.target.closest("[data-stop-idx]");
      if (!btn || !row) return;
      syncStopsFromInputs();
      const idx = Number(row.dataset.stopIdx);
      const act = btn.dataset.stopAct;
      if (act === "up" && idx > 0) {
        [editorStops[idx - 1], editorStops[idx]] = [editorStops[idx], editorStops[idx - 1]];
      } else if (act === "down" && idx < editorStops.length - 1) {
        [editorStops[idx + 1], editorStops[idx]] = [editorStops[idx], editorStops[idx + 1]];
      } else if (act === "remove") {
        editorStops.splice(idx, 1);
      }
      renderStopsEditor();
    });

    $("teImage")?.addEventListener("input", (e) => {
      $("teImagePreview").src = e.target.value.trim() || "assets/img/hero-pipa.jpg";
    });

    $("teImageUpload")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await Store.compressImageFile(file, 1100, 0.8);
        $("teImage").value = dataUrl;
        $("teImagePreview").src = dataUrl;
        showToast("Foto carregada e otimizada com sucesso!");
      } catch (err) {
        showToast(err.message);
      }
      e.target.value = "";
    });

    $("tourEditorForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      syncStopsFromInputs();
      const cleanStops = editorStops.map((s) => s.trim()).filter(Boolean);
      const existingId = $("teId").value.trim();

      const payload = {
        id: existingId || slugify($("teTitle").value),
        title: $("teTitle").value.trim(),
        regionBadge: $("teRegionBadge").value.trim(),
        category: $("teCategory").value,
        duration: $("teDuration").value.trim(),
        shortLocation: $("teShortLocation").value.trim(),
        capacity: $("teCapacity").value.trim(),
        priceLabel: $("tePriceLabel").value.trim(),
        priceSub: $("tePriceSub").value.trim(),
        reviewsLabel: $("teReviewsLabel").value.trim(),
        summary: $("teSummary").value.trim(),
        notes: $("teNotes").value.trim(),
        image: $("teImage").value.trim(),
        stops: cleanStops.length ? cleanStops : ["Roteiro privativo com busca no hotel."],
        featured: $("teFeatured").checked,
        active: $("teActive").checked
      };

      if (existingId) {
        const idx = siteData.tours.findIndex((t) => t.id === existingId);
        if (idx !== -1) siteData.tours[idx] = payload;
      } else {
        // Ensure unique id
        if (siteData.tours.some((t) => t.id === payload.id)) {
          payload.id = `${payload.id}-${Date.now().toString().slice(-4)}`;
        }
        siteData.tours.unshift(payload);
      }

      if (persistAndNotify(existingId ? "Roteiro atualizado!" : "Novo roteiro publicado no site!")) {
        $("tourEditorBackdrop")?.classList.remove("is-open");
        renderToursList();
        renderDashboard();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. View 3: Hero, Marca & Contatos
     ------------------------------------------------------------------------ */
  function updateHeroMiniPreview() {
    if ($("previewHeroBg")) $("previewHeroBg").src = $("fHeroBgImage").value.trim() || "assets/img/hero-plexify-bg.jpg";
    if ($("previewHeroFrosted")) $("previewHeroFrosted").textContent = ($("fHeroFrosted").value || "EXPLORE").toUpperCase();
    if ($("previewHeroL1")) $("previewHeroL1").textContent = $("fHeroLine1").value || "Dunas de Natal";
    if ($("previewHeroAccent")) $("previewHeroAccent").textContent = $("fHeroAccent").value || "Praias";
    if ($("previewHeroL2")) $("previewHeroL2").textContent = $("fHeroLine2").value || "Reais";
    if ($("previewHeroOnline")) $("previewHeroOnline").textContent = `● ${$("fHeroOnlineText").value || "Estamos Online"}`;
  }

  function fillBrandHeroForm() {
    const h = siteData.hero || {};
    const b = siteData.brand || {};

    $("fHeroFrosted").value = h.frostedWord || "EXPLORE";
    $("fHeroLine1").value = h.titleLine1 || "";
    $("fHeroAccent").value = h.titleAccent || "";
    $("fHeroLine2").value = h.titleLine2 || "";
    $("fHeroVideoLabel").value = h.videoLabel || "";
    $("fHeroOnlineText").value = h.onlineText || "";
    $("fSealTop").value = h.sealTop || "";
    $("fSealBig").value = h.sealBig || "";
    $("fSealBottom").value = h.sealBottom || "";
    $("fHeroBgImage").value = h.bgImage || "assets/img/hero-plexify-bg.jpg";
    $("fFooterCta").value = h.footerCtaTitle || "";

    $("fBrandName").value = b.name || "";
    $("fBrandGuide").value = b.guide || "";
    $("fBrandCity").value = b.city || "";
    $("fBrandFleet").value = b.fleet || "";
    $("fBrandPhoneDisplay").value = b.phoneDisplay || "";
    $("fBrandWhatsapp").value = b.whatsappNumber || "";
    $("fBrandInstaHandle").value = b.instagramHandle || "";
    $("fBrandInstaUrl").value = b.instagramUrl || "";
    $("fBrandGoogleUrl").value = b.googleReviewsUrl || "";
    $("fBrandVideoUrl").value = b.heroVideoUrl || "";

    updateHeroMiniPreview();
  }

  function initBrandHeroModule() {
    ["fHeroFrosted", "fHeroLine1", "fHeroAccent", "fHeroLine2", "fHeroOnlineText", "fHeroBgImage"].forEach((id) => {
      $(id)?.addEventListener("input", updateHeroMiniPreview);
    });

    $("heroBgFileInput")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await Store.compressImageFile(file, 1440, 0.82);
        $("fHeroBgImage").value = dataUrl;
        updateHeroMiniPreview();
        showToast("Foto da capa carregada! Clique em Salvar para aplicar.");
      } catch (err) {
        showToast(err.message);
      }
      e.target.value = "";
    });

    $("restoreDefaultHeroBg")?.addEventListener("click", () => {
      $("fHeroBgImage").value = "assets/img/hero-plexify-bg.jpg";
      updateHeroMiniPreview();
    });

    $("brandHeroForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const digits = $("fBrandWhatsapp").value.replace(/\D/g, "") || "5584994254426";

      siteData.hero = {
        ...siteData.hero,
        frostedWord: $("fHeroFrosted").value.trim().toUpperCase() || "EXPLORE",
        titleLine1: $("fHeroLine1").value.trim(),
        titleAccent: $("fHeroAccent").value.trim(),
        titleLine2: $("fHeroLine2").value.trim(),
        videoLabel: $("fHeroVideoLabel").value.trim(),
        onlineText: $("fHeroOnlineText").value.trim(),
        sealTop: $("fSealTop").value.trim(),
        sealBig: $("fSealBig").value.trim(),
        sealBottom: $("fSealBottom").value.trim(),
        bgImage: $("fHeroBgImage").value.trim() || "assets/img/hero-plexify-bg.jpg",
        useFgCutout: $("fHeroBgImage").value.trim() === "assets/img/hero-plexify-bg.jpg",
        footerCtaTitle: $("fFooterCta").value.trim()
      };

      siteData.brand = {
        ...siteData.brand,
        name: $("fBrandName").value.trim(),
        guide: $("fBrandGuide").value.trim(),
        city: $("fBrandCity").value.trim(),
        fleet: $("fBrandFleet").value.trim(),
        phoneDisplay: $("fBrandPhoneDisplay").value.trim(),
        whatsappNumber: digits,
        phoneTel: `+${digits}`,
        whatsappUrl: `https://wa.me/${digits}`,
        instagramHandle: $("fBrandInstaHandle").value.trim(),
        instagramUrl: $("fBrandInstaUrl").value.trim(),
        googleReviewsUrl: $("fBrandGoogleUrl").value.trim(),
        heroVideoUrl: $("fBrandVideoUrl").value.trim()
      };

      persistAndNotify("Hero, marca e contatos atualizados no site!");
    });
  }

  /* ------------------------------------------------------------------------
     6. View 4: Sobre Nós (5 Idiomas) & 3 Polaroids
     ------------------------------------------------------------------------ */
  function fillAboutLangForm(lang) {
    currentAboutLang = lang;
    const t = siteData.aboutTranslations?.[lang] || siteData.aboutTranslations?.pt;
    if (!t) return;
    $("fAboutEyebrow").value = t.eyebrow || "";
    $("fAboutTitle").value = t.title || "";
    $("fAboutText").value = t.text || "";
    $("fAboutSubLabel").value = t.subLabel || "";
    $("fAboutCta").value = t.cta || "";
    $("fAboutChecklist").value = (t.checklist || []).join("\n");
  }

  function renderPolaroidsEditor() {
    const grid = $("polaroidsEditorGrid");
    if (!grid) return;
    const list = siteData.polaroids || [];
    grid.innerHTML = list
      .map(
        (p, idx) => `
        <div class="mini-editor-box" data-pol-idx="${idx}">
          <div class="mini-editor-preview"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" class="pol-img-prev" /></div>
          <div class="field"><label>Título Polaroid ${idx + 1}</label><input type="text" class="pol-title" value="${escapeHtml(p.title)}" /></div>
          <div class="field"><label>Subtítulo</label><input type="text" class="pol-sub" value="${escapeHtml(p.subtitle)}" /></div>
          <div class="field"><label>Foto (caminho ou URL)</label><input type="text" class="pol-img" value="${escapeHtml(p.image)}" /></div>
          <div class="field"><label>Roteiro ao Clicar</label><select class="pol-tour">${buildTourOptionsHtml(p.tourId)}</select></div>
        </div>`
      )
      .join("");

    grid.querySelectorAll(".pol-img").forEach((inp) => {
      inp.addEventListener("input", () => {
        const prev = inp.closest(".mini-editor-box")?.querySelector(".pol-img-prev");
        if (prev) prev.src = inp.value.trim();
      });
    });
  }

  function initAboutModule() {
    $("aboutLangTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lang]");
      if (!btn) return;
      $("aboutLangTabs").querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      fillAboutLangForm(btn.dataset.lang);
    });

    $("aboutLangForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const target = siteData.aboutTranslations[currentAboutLang] || {};
      siteData.aboutTranslations[currentAboutLang] = {
        ...target,
        eyebrow: $("fAboutEyebrow").value.trim(),
        title: $("fAboutTitle").value.trim(),
        text: $("fAboutText").value.trim(),
        subLabel: $("fAboutSubLabel").value.trim(),
        cta: $("fAboutCta").value.trim(),
        checklist: $("fAboutChecklist").value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
      };
      persistAndNotify(`Idioma ${currentAboutLang.toUpperCase()} salvo com sucesso!`);
    });

    $("savePolaroidsBtn")?.addEventListener("click", () => {
      const boxes = document.querySelectorAll("#polaroidsEditorGrid .mini-editor-box");
      siteData.polaroids = Array.from(boxes).map((box) => ({
        title: box.querySelector(".pol-title").value.trim(),
        subtitle: box.querySelector(".pol-sub").value.trim(),
        image: box.querySelector(".pol-img").value.trim(),
        tourId: box.querySelector(".pol-tour").value
      }));
      persistAndNotify("Fotos Polaroid atualizadas!");
    });
  }

  /* ------------------------------------------------------------------------
     7. View 5: Destinos, Carrossel em Alta & 4 Pilares
     ------------------------------------------------------------------------ */
  function renderDestinationsEditor() {
    const grid = $("destinationsEditorGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.destinations || [])
      .map(
        (d, idx) => `
        <div class="mini-editor-box" data-dest-idx="${idx}">
          <div class="mini-editor-preview"><img src="${escapeHtml(d.image)}" alt="${escapeHtml(d.name)}" class="dest-prev" /></div>
          <div class="form-grid">
            <div class="field"><label>Destino ${idx + 1}</label><input type="text" class="dest-name" value="${escapeHtml(d.name)}" /></div>
            <div class="field"><label>Localização</label><input type="text" class="dest-loc" value="${escapeHtml(d.location)}" /></div>
            <div class="field"><label>Foto do Card / Fundo</label><input type="text" class="dest-img" value="${escapeHtml(d.image)}" /></div>
            <div class="field"><label>Roteiro Vinculado</label><select class="dest-tour">${buildTourOptionsHtml(d.tourId)}</select></div>
          </div>
        </div>`
      )
      .join("");

    grid.querySelectorAll(".dest-img").forEach((inp) => {
      inp.addEventListener("input", () => {
        const prev = inp.closest(".mini-editor-box")?.querySelector(".dest-prev");
        if (prev) prev.src = inp.value.trim();
      });
    });
  }

  function renderUpcomingEditor() {
    const grid = $("upcomingEditorGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.upcomingTrips || [])
      .map(
        (u, idx) => `
        <div class="mini-editor-box" data-up-idx="${idx}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>Slide #${idx + 1}</strong>
            <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-remove-up="${idx}">Remover</button>
          </div>
          <div class="mini-editor-preview"><img src="${escapeHtml(u.image)}" alt="${escapeHtml(u.title)}" class="up-prev" /></div>
          <div class="field"><label>Título</label><input type="text" class="up-title" value="${escapeHtml(u.title)}" /></div>
          <div class="form-grid">
            <div class="field"><label>Etiqueta</label><input type="text" class="up-label" value="${escapeHtml(u.metaLabel)}" /></div>
            <div class="field"><label>Destaque</label><input type="text" class="up-val" value="${escapeHtml(u.metaValue)}" /></div>
          </div>
          <div class="field"><label>Foto</label><input type="text" class="up-img" value="${escapeHtml(u.image)}" /></div>
          <div class="field"><label>Roteiro Vinculado</label><select class="up-tour">${buildTourOptionsHtml(u.tourId)}</select></div>
        </div>`
      )
      .join("");

    grid.querySelectorAll(".up-img").forEach((inp) => {
      inp.addEventListener("input", () => {
        const prev = inp.closest(".mini-editor-box")?.querySelector(".up-prev");
        if (prev) prev.src = inp.value.trim();
      });
    });
  }

  function renderPillarsEditor() {
    const grid = $("pillarsEditorGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.holidayPillars || [])
      .map(
        (p, idx) => `
        <div class="mini-editor-box" data-pil-idx="${idx}">
          <div class="form-grid">
            <div class="field"><label>Título Pilar ${idx + 1}</label><input type="text" class="pil-title" value="${escapeHtml(p.title)}" /></div>
            <div class="field">
              <label>Ícone</label>
              <select class="pil-icon">
                <option value="plane" ${p.icon === "plane" ? "selected" : ""}>Avião (Transfer)</option>
                <option value="landmark" ${p.icon === "landmark" ? "selected" : ""}>Monumento (City Tour)</option>
                <option value="moon" ${p.icon === "moon" ? "selected" : ""}>Lua (By Night)</option>
                <option value="compass" ${p.icon === "compass" ? "selected" : ""}>Bússola (Roteiros VIP)</option>
              </select>
            </div>
            <div class="field span-2"><label>Descrição</label><textarea class="pil-text" style="min-height:66px;">${escapeHtml(p.text)}</textarea></div>
            <div class="field span-2"><label>Roteiro Vinculado</label><select class="pil-tour">${buildTourOptionsHtml(p.tourId)}</select></div>
          </div>
        </div>`
      )
      .join("");
  }

  function initShowcaseModule() {
    $("saveDestinationsBtn")?.addEventListener("click", () => {
      const boxes = document.querySelectorAll("#destinationsEditorGrid .mini-editor-box");
      siteData.destinations = Array.from(boxes).map((box) => {
        const img = box.querySelector(".dest-img").value.trim();
        return {
          name: box.querySelector(".dest-name").value.trim(),
          location: box.querySelector(".dest-loc").value.trim(),
          image: img,
          bgImage: img,
          tourId: box.querySelector(".dest-tour").value
        };
      });
      persistAndNotify("Seção Destinos atualizada!");
    });

    $("addUpcomingBtn")?.addEventListener("click", () => {
      const firstTour = siteData.tours[0];
      siteData.upcomingTrips.push({
        tourId: firstTour ? firstTour.id : "praia-da-pipa",
        title: "Novo Passeio em Alta",
        metaLabel: "Saídas Diárias",
        metaValue: "Privativo",
        image: "assets/img/hero-natal.jpg"
      });
      renderUpcomingEditor();
      showToast("Novo slide adicionado! Edite e clique em Salvar Carrossel.");
    });

    $("upcomingEditorGrid")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-up]");
      if (!btn) return;
      siteData.upcomingTrips.splice(Number(btn.dataset.removeUp), 1);
      persistAndNotify("Slide removido do carrossel.");
      renderUpcomingEditor();
    });

    $("saveUpcomingBtn")?.addEventListener("click", () => {
      const boxes = document.querySelectorAll("#upcomingEditorGrid .mini-editor-box");
      siteData.upcomingTrips = Array.from(boxes).map((box) => ({
        title: box.querySelector(".up-title").value.trim(),
        metaLabel: box.querySelector(".up-label").value.trim(),
        metaValue: box.querySelector(".up-val").value.trim(),
        image: box.querySelector(".up-img").value.trim(),
        tourId: box.querySelector(".up-tour").value
      }));
      persistAndNotify("Carrossel Roteiros em Alta salvo!");
    });

    $("savePillarsBtn")?.addEventListener("click", () => {
      const boxes = document.querySelectorAll("#pillarsEditorGrid .mini-editor-box");
      siteData.holidayPillars = Array.from(boxes).map((box, idx) => ({
        row: idx < 2 ? 1 : 2,
        icon: box.querySelector(".pil-icon").value,
        title: box.querySelector(".pil-title").value.trim(),
        text: box.querySelector(".pil-text").value.trim(),
        tourId: box.querySelector(".pil-tour").value
      }));
      persistAndNotify("Pilares de Férias atualizados!");
    });
  }

  /* ------------------------------------------------------------------------
     8. View 6: Depoimentos, Dicas de Viagem & Galeria Ticker
     ------------------------------------------------------------------------ */
  function renderTestimonialsAdmin() {
    const grid = $("testimonialsAdminGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.testimonials || [])
      .map(
        (t, idx) => `
        <div class="mini-editor-box">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${escapeHtml(t.avatarImage)}" alt="${escapeHtml(t.name)}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid var(--adm-primary);" />
            <div style="flex:1;min-width:0;">
              <strong>${escapeHtml(t.name)}</strong>
              <div class="panel-card-hint">${escapeHtml(t.role)} · ${escapeHtml(t.location)}</div>
            </div>
          </div>
          <p style="font-size:13px;color:var(--adm-muted);">"${escapeHtml(t.quote)}"</p>
          <div style="display:flex;gap:8px;">
            <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-edit-testim="${idx}">Editar</button>
            <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-testim="${idx}">Excluir</button>
          </div>
        </div>`
      )
      .join("");
  }

  function openTestimonialModal(idx) {
    const isNew = idx === null || idx === undefined;
    const item = isNew ? null : siteData.testimonials[idx];
    $("testimEditorHeading").textContent = isNew ? "Novo Depoimento" : "Editar Depoimento";
    $("tmIndex").value = isNew ? "" : String(idx);
    $("tmName").value = item ? item.name : "";
    $("tmLocation").value = item ? item.location : "";
    $("tmRole").value = item ? item.role : "";
    $("tmQuote").value = item ? item.quote : "";
    $("tmImage").value = item ? item.avatarImage : "assets/img/hero-pipa.jpg";
    buildAssetPicker($("tmAssetPicker"), $("tmImage"));
    $("testimEditorBackdrop")?.classList.add("is-open");
  }

  function renderArticlesAdmin() {
    const grid = $("articlesAdminGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.articles || [])
      .map(
        (a, idx) => `
        <div class="mini-editor-box">
          <div class="mini-editor-preview"><img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" /></div>
          <div>
            <span class="status-pill status-novo" style="margin-bottom:6px;">${escapeHtml(a.category)}</span>
            <h4 style="font-family:var(--font-title);font-size:18px;text-transform:uppercase;line-height:1.15;">${escapeHtml(a.title)}</h4>
            <div class="panel-card-hint" style="margin-top:4px;">${escapeHtml(a.author)} · ${escapeHtml(a.date)}</div>
          </div>
          <div style="display:flex;gap:8px;margin-top:auto;">
            <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-edit-art="${idx}">Editar</button>
            <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-art="${idx}">Excluir</button>
          </div>
        </div>`
      )
      .join("");
  }

  function openArticleModal(idx) {
    const isNew = idx === null || idx === undefined;
    const item = isNew ? null : siteData.articles[idx];
    $("articleEditorHeading").textContent = isNew ? "Nova Dica de Viagem" : "Editar Dica de Viagem";
    $("amIndex").value = isNew ? "" : String(idx);
    $("amCategory").value = item ? item.category : "Dicas RN";
    $("amDate").value = item ? item.date : "Guia Prático";
    $("amTitle").value = item ? item.title : "";
    $("amAuthor").value = item ? item.author : `Guia ${siteData.brand?.guide || "Maycsom"}`;
    $("amRelatedTour").innerHTML = buildTourOptionsHtml(item ? item.relatedTourId : siteData.tours[0]?.id);
    $("amBody").value = item && Array.isArray(item.body) ? item.body.join("\n\n") : "";
    $("amImage").value = item ? item.image : "assets/img/tour-maracajau.jpg";
    buildAssetPicker($("amAssetPicker"), $("amImage"));
    $("articleEditorBackdrop")?.classList.add("is-open");
  }

  function renderGalleryAdmin() {
    const sel = $("galleryAssetSelect");
    if (sel && !sel.options.length) {
      sel.innerHTML = Store.ASSET_CATALOG.map(
        (a) => `<option value="${escapeHtml(a.path)}">${escapeHtml(a.label)}</option>`
      ).join("");
    }

    const grid = $("galleryAdminGrid");
    if (!grid) return;
    grid.innerHTML = (siteData.galleryImages || [])
      .map(
        (img, idx) => `
        <div class="gallery-admin-tile">
          <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy" />
          <button type="button" class="gallery-tile-remove" data-del-gal="${idx}" title="Remover foto">&times;</button>
        </div>`
      )
      .join("");
  }

  function initContentModule() {
    $("addTestimonialBtn")?.addEventListener("click", () => openTestimonialModal(null));
    $("testimonialsAdminGrid")?.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-testim]");
      if (editBtn) return openTestimonialModal(Number(editBtn.dataset.editTestim));
      const delBtn = e.target.closest("[data-del-testim]");
      if (delBtn) {
        if (!confirm("Remover este depoimento?")) return;
        siteData.testimonials.splice(Number(delBtn.dataset.delTestim), 1);
        persistAndNotify("Depoimento removido.");
        renderTestimonialsAdmin();
      }
    });

    $("testimEditorForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const idxStr = $("tmIndex").value;
      const obj = {
        name: $("tmName").value.trim(),
        location: $("tmLocation").value.trim(),
        role: $("tmRole").value.trim(),
        quote: $("tmQuote").value.trim(),
        avatarImage: $("tmImage").value.trim()
      };
      if (idxStr === "") siteData.testimonials.unshift(obj);
      else siteData.testimonials[Number(idxStr)] = obj;
      if (persistAndNotify("Depoimento salvo!")) {
        $("testimEditorBackdrop")?.classList.remove("is-open");
        renderTestimonialsAdmin();
      }
    });

    $("addArticleBtn")?.addEventListener("click", () => openArticleModal(null));
    $("articlesAdminGrid")?.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-art]");
      if (editBtn) return openArticleModal(Number(editBtn.dataset.editArt));
      const delBtn = e.target.closest("[data-del-art]");
      if (delBtn) {
        if (!confirm("Remover esta dica de viagem?")) return;
        siteData.articles.splice(Number(delBtn.dataset.delArt), 1);
        persistAndNotify("Dica removida.");
        renderArticlesAdmin();
      }
    });

    $("articleEditorForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const idxStr = $("amIndex").value;
      const paragraphs = $("amBody").value
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      const obj = {
        id: idxStr === "" ? slugify($("amTitle").value) : siteData.articles[Number(idxStr)].id,
        category: $("amCategory").value.trim(),
        date: $("amDate").value.trim(),
        title: $("amTitle").value.trim(),
        author: $("amAuthor").value.trim(),
        relatedTourId: $("amRelatedTour").value,
        image: $("amImage").value.trim(),
        body: paragraphs.length ? paragraphs : [$("amBody").value.trim()]
      };
      if (idxStr === "") siteData.articles.unshift(obj);
      else siteData.articles[Number(idxStr)] = obj;
      if (persistAndNotify("Dica de viagem publicada!")) {
        $("articleEditorBackdrop")?.classList.remove("is-open");
        renderArticlesAdmin();
      }
    });

    $("addGalleryFromCatalogBtn")?.addEventListener("click", () => {
      const sel = $("galleryAssetSelect");
      if (!sel || !sel.value) return;
      const label = sel.options[sel.selectedIndex]?.text || "Natal RN";
      siteData.galleryImages.push({ src: sel.value, alt: label });
      persistAndNotify("Foto adicionada à galeria infinita!");
      renderGalleryAdmin();
    });

    $("galleryUploadInput")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await Store.compressImageFile(file, 640, 0.78);
        siteData.galleryImages.push({ src: dataUrl, alt: file.name.replace(/\.[^.]+$/, "") });
        persistAndNotify("Foto enviada para a galeria do rodapé!");
        renderGalleryAdmin();
      } catch (err) {
        showToast(err.message);
      }
      e.target.value = "";
    });

    $("galleryAdminGrid")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-del-gal]");
      if (!btn) return;
      siteData.galleryImages.splice(Number(btn.dataset.delGal), 1);
      persistAndNotify("Foto removida da galeria.");
      renderGalleryAdmin();
    });
  }

  /* ------------------------------------------------------------------------
     9. View 7: Solicitações & Leads CRM
     ------------------------------------------------------------------------ */
  function renderLeads() {
    const wrap = $("leadsList");
    if (!wrap) return;
    const all = Store.getLeads();
    const filtered = currentLeadFilter === "all" ? all : all.filter((l) => l.status === currentLeadFilter);

    if (!filtered.length) {
      wrap.innerHTML = `<div class="panel-card-hint" style="padding:18px 0;">Nenhuma solicitação nesta categoria.</div>`;
      return;
    }

    wrap.innerHTML = filtered
      .map((lead) => {
        const waDigits = (lead.phone || "").replace(/\D/g, "") || siteData.brand?.whatsappNumber || "5584994254426";
        const replyMsg = encodeURIComponent(
          `Olá ${lead.customerName !== "Visitante do Site" ? lead.customerName : ""}! Aqui é o guia ${siteData.brand?.guide || "Maycsom"} da ${siteData.brand?.name || "Rota das Praias"} retornando sobre: ${lead.tourTitle}.`
        );
        return `
          <div class="lead-card" data-lead-id="${escapeHtml(lead.id)}">
            <div class="lead-main">
              <div class="lead-head">
                <span class="lead-title">${escapeHtml(lead.tourTitle)}</span>
                <span class="status-pill status-${escapeHtml(lead.status)}">${escapeHtml(lead.status)}</span>
              </div>
              <div class="lead-msg">${escapeHtml(lead.message || "Sem observações.")}</div>
              <div class="lead-meta">
                <strong>${escapeHtml(lead.customerName)}</strong>
                ${lead.phone ? ` · ${escapeHtml(lead.phone)}` : ""}
                · ${escapeHtml(lead.source)} · ${formatDateTime(lead.createdAt)}
              </div>
            </div>
            <div class="lead-controls">
              <select class="lead-status-select" aria-label="Alterar status">
                <option value="novo" ${lead.status === "novo" ? "selected" : ""}>Novo</option>
                <option value="atendimento" ${lead.status === "atendimento" ? "selected" : ""}>Em Atendimento</option>
                <option value="confirmado" ${lead.status === "confirmado" ? "selected" : ""}>Confirmado</option>
                <option value="arquivado" ${lead.status === "arquivado" ? "selected" : ""}>Arquivado</option>
              </select>
              <a href="https://wa.me/${waDigits}?text=${replyMsg}" target="_blank" rel="noopener noreferrer" class="adm-btn adm-btn-primary adm-btn-sm">WhatsApp</a>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-lead="${escapeHtml(lead.id)}">Excluir</button>
            </div>
          </div>`;
      })
      .join("");
  }

  function initLeadsModule() {
    $("leadStatusFilters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status]");
      if (!btn) return;
      currentLeadFilter = btn.dataset.status;
      $("leadStatusFilters").querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderLeads();
    });

    $("leadsList")?.addEventListener("change", (e) => {
      const sel = e.target.closest(".lead-status-select");
      const card = e.target.closest("[data-lead-id]");
      if (!sel || !card) return;
      Store.updateLeadStatus(card.dataset.leadId, sel.value);
      updateMetaIndicators();
      renderLeads();
      showToast("Status do orçamento atualizado!");
    });

    $("leadsList")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-lead]");
      if (!del) return;
      if (!confirm("Remover esta solicitação do histórico?")) return;
      Store.deleteLead(del.dataset.delLead);
      updateMetaIndicators();
      renderLeads();
      showToast("Solicitação removida.");
    });

    $("addManualLeadBtn")?.addEventListener("click", () => {
      $("leadModalForm")?.reset();
      $("leadModalBackdrop")?.classList.add("is-open");
    });

    $("leadModalForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      Store.addLead({
        source: "Cadastro Manual · Painel",
        customerName: $("lmName").value.trim(),
        phone: $("lmPhone").value.trim(),
        tourTitle: $("lmTour").value.trim(),
        message: $("lmMessage").value.trim(),
        status: "novo"
      });
      $("leadModalBackdrop")?.classList.remove("is-open");
      updateMetaIndicators();
      renderLeads();
      renderDashboard();
      showToast("Orçamento registrado!");
    });
  }

  /* ------------------------------------------------------------------------
     9B. View 1B & 1C: Pedidos de Clientes & Clientes Cadastrados (Tempo Real)
     ------------------------------------------------------------------------ */
  function formatDateShort(dateStr) {
    if (!dateStr) return "A combinar";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split("-");
      return `${d}/${m}/${y}`;
    }
    return dateStr;
  }

  function renderOrdersAdmin() {
    const wrap = $("adminOrdersList");
    if (!wrap) return;

    const q = normalizeText(currentOrderSearch);
    const list = Store.getBookings().filter((ord) => {
      if (currentOrderFilter !== "all" && ord.status !== currentOrderFilter) return false;
      if (q) {
        const hay = normalizeText(
          `${ord.code} ${ord.customerName} ${ord.customerEmail} ${ord.customerPhone} ${ord.tourTitle} ${ord.hotelPickup}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      wrap.innerHTML = `<div class="panel-card-hint" style="padding:22px 0;">Nenhum pedido de cliente encontrado. Os pedidos feitos no site aparecem aqui automaticamente com código de rastreio!</div>`;
      return;
    }

    wrap.innerHTML = list
      .map((ord) => {
        const meta = Store.getStatusMeta(ord.status);
        return `
          <div class="lead-card" data-booking-id="${escapeHtml(ord.id)}">
            <div style="display:flex;align-items:flex-start;gap:14px;flex:1;min-width:260px;">
              <img src="${escapeHtml(ord.tourImage)}" alt="${escapeHtml(ord.tourTitle)}" style="width:74px;height:74px;border-radius:12px;object-fit:cover;flex-shrink:0;" />
              <div class="lead-main">
                <div class="lead-head">
                  <span class="status-pill status-novo" style="font-family:var(--font-title);letter-spacing:0.05em;">${escapeHtml(ord.code)}</span>
                  <span class="lead-title">${escapeHtml(ord.tourTitle)}</span>
                  <span class="status-pill status-${escapeHtml(ord.status)}">${escapeHtml(meta.label)}</span>
                </div>
                <div class="lead-msg">
                  <strong>${escapeHtml(ord.customerName)}</strong> · ${escapeHtml(ord.customerPhone)} · ${escapeHtml(ord.customerEmail || "sem e-mail")}
                </div>
                <div class="lead-meta">
                  Data: <strong>${formatDateShort(ord.travelDate)}</strong> · ${ord.peopleCount} pessoa(s) · Busca: ${escapeHtml(ord.hotelPickup || "A informar")}
                  ${ord.quotedPrice ? ` · Valor: <strong>${escapeHtml(ord.quotedPrice)}</strong>` : ""}
                  ${ord.pickupTime ? ` · Horário: <strong>${escapeHtml(ord.pickupTime)}</strong>` : ""}
                </div>
                ${ord.notes ? `<div class="lead-meta" style="margin-top:4px;">Obs. cliente: ${escapeHtml(ord.notes)}</div>` : ""}
              </div>
            </div>

            <div class="lead-controls">
              <select class="quick-order-status" aria-label="Alterar etapa do pedido">
                ${Store.BOOKING_STATUSES.map(
                  (st) => `<option value="${st.key}" ${ord.status === st.key ? "selected" : ""}>${escapeHtml(st.shortLabel)}</option>`
                ).join("")}
              </select>
              <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-open-order-modal="${escapeHtml(ord.id)}">Gerenciar &amp; Responder</button>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-booking="${escapeHtml(ord.id)}">Excluir</button>
            </div>
          </div>`;
      })
      .join("");
  }

  function openOrderManageModal(orderId) {
    const ord = Store.getBookings().find((b) => b.id === orderId || b.code === orderId);
    if (!ord) return;

    $("omOrderId").value = ord.id;
    $("omCodeBadge").textContent = ord.code;
    $("omTourTitle").textContent = ord.tourTitle;
    $("omStatus").value = ord.status;
    $("omQuotedPrice").value = ord.quotedPrice || "";
    $("omPickupTime").value = ord.pickupTime || "";
    $("omGuide").value = ord.guideAssigned || `Guia ${siteData.brand?.guide || "Maycsom"} · ${ord.vehiclePreference}`;
    $("omMerchantNote").value = ord.merchantNote || "";

    $("omCustomerSummary").innerHTML = `
      <div><strong>Cliente:</strong> ${escapeHtml(ord.customerName)} (${escapeHtml(ord.customerPhone)} · ${escapeHtml(ord.customerEmail || "—")})</div>
      <div><strong>Data &amp; Grupo:</strong> ${formatDateShort(ord.travelDate)} · ${ord.peopleCount} pessoa(s) · ${escapeHtml(ord.vehiclePreference)}</div>
      <div><strong>Local de Busca / Voo:</strong> ${escapeHtml(ord.hotelPickup || "Não informado")}</div>
      ${ord.notes ? `<div><strong>Observações do Cliente:</strong> ${escapeHtml(ord.notes)}</div>` : ""}`;

    $("omTimelineList").innerHTML = (ord.timeline || [])
      .map(
        (ev) => `
        <div style="font-size:12px;padding:7px 10px;border-radius:10px;background:var(--adm-surface-2);border:1px solid var(--adm-border);">
          <strong>${escapeHtml(ev.label)}</strong> <span style="opacity:0.7;">(${formatDateTime(ev.at)})</span> — ${escapeHtml(ev.note)}
        </div>`
      )
      .join("");

    const syncWaBtn = () => {
      const clientDigits = String(ord.customerPhone || "").replace(/\D/g, "");
      const waTarget = clientDigits.length >= 10
        ? (clientDigits.startsWith("55") ? clientDigits : `55${clientDigits}`)
        : (siteData.brand?.whatsappNumber || "5584994254426");
      const stLabel = Store.getStatusMeta($("omStatus").value).label;
      const lines = [
        `Olá ${ord.customerName}! Atualização do seu pedido ${ord.code} na ${siteData.brand?.name || "Rota das Praias"}:`,
        `• Roteiro: ${ord.tourTitle} (${formatDateShort(ord.travelDate)})`,
        `• Status: ${stLabel}`
      ];
      if ($("omQuotedPrice").value.trim()) lines.push(`• Valor: ${$("omQuotedPrice").value.trim()}`);
      if ($("omPickupTime").value.trim()) lines.push(`• Horário de busca: ${$("omPickupTime").value.trim()}`);
      if ($("omMerchantNote").value.trim()) lines.push(`• Recado: ${$("omMerchantNote").value.trim()}`);
      $("omWhatsappNotifyBtn").href = `https://wa.me/${waTarget}?text=${encodeURIComponent(lines.join("\n"))}`;
    };

    syncWaBtn();
    ["omStatus", "omQuotedPrice", "omPickupTime", "omMerchantNote"].forEach((id) => {
      $(id).oninput = syncWaBtn;
      $(id).onchange = syncWaBtn;
    });

    $("orderManageBackdrop")?.classList.add("is-open");
  }

  function renderCustomersAdmin() {
    const wrap = $("adminCustomersList");
    if (!wrap) return;
    const q = normalizeText(currentCustomerSearch);
    const bookings = Store.getBookings();

    const list = Store.getCustomers().filter((c) => {
      if (!q) return true;
      return normalizeText(`${c.name} ${c.email} ${c.phone} ${c.hotel} ${c.city}`).includes(q);
    });

    if (!list.length) {
      wrap.innerHTML = `<div class="panel-card-hint" style="padding:22px 0;">Nenhum cliente cadastrado ainda. Assim que um viajante criar conta no site, ele aparecerá aqui!</div>`;
      return;
    }

    wrap.innerHTML = list
      .map((c) => {
        const custOrders = bookings.filter(
          (b) => b.customerId === c.id || (c.email && b.customerEmail === c.email)
        );
        const digits = String(c.phone || "").replace(/\D/g, "");
        const waDigits = digits.startsWith("55") ? digits : `55${digits}`;
        return `
          <div class="lead-card">
            <div class="lead-main">
              <div class="lead-head">
                <span class="lead-title">${escapeHtml(c.name)}</span>
                <span class="status-pill status-novo">${custOrders.length} pedido(s)</span>
              </div>
              <div class="lead-msg">${escapeHtml(c.email)} · ${escapeHtml(c.phone)}</div>
              <div class="lead-meta">
                ${c.hotel ? `Hotel: <strong>${escapeHtml(c.hotel)}</strong> · ` : ""}
                ${c.city ? `Origem: ${escapeHtml(c.city)} · ` : ""}
                Cadastrado em ${formatDateTime(c.createdAt)}
              </div>
            </div>
            <div class="lead-controls">
              <button type="button" class="adm-btn adm-btn-secondary adm-btn-sm" data-filter-orders-by="${escapeHtml(c.email || c.name)}">Ver Pedidos</button>
              <a href="https://wa.me/${waDigits}" target="_blank" rel="noopener noreferrer" class="adm-btn adm-btn-primary adm-btn-sm">WhatsApp</a>
              <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-customer="${escapeHtml(c.id)}">Excluir</button>
            </div>
          </div>`;
      })
      .join("");
  }

  function initOrdersAndCustomersModule() {
    $("adminOrderSearch")?.addEventListener("input", (e) => {
      currentOrderSearch = e.target.value;
      renderOrdersAdmin();
    });

    $("adminOrderFilters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ostatus]");
      if (!btn) return;
      currentOrderFilter = btn.dataset.ostatus;
      $("adminOrderFilters").querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderOrdersAdmin();
    });

    $("adminCustomerSearch")?.addEventListener("input", (e) => {
      currentCustomerSearch = e.target.value;
      renderCustomersAdmin();
    });

    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-order-modal]");
      if (openBtn) {
        openOrderManageModal(openBtn.dataset.openOrderModal);
        return;
      }
      const delBtn = e.target.closest("[data-del-booking]");
      if (delBtn) {
        if (!confirm("Excluir permanentemente este pedido?")) return;
        Store.deleteBooking(delBtn.dataset.delBooking);
        updateMetaIndicators();
        renderOrdersAdmin();
        renderDashboard();
        showToast("Pedido excluído.");
        return;
      }
      const filterCust = e.target.closest("[data-filter-orders-by]");
      if (filterCust) {
        currentOrderSearch = filterCust.dataset.filterOrdersBy;
        if ($("adminOrderSearch")) $("adminOrderSearch").value = currentOrderSearch;
        currentOrderFilter = "all";
        switchView("orders");
        return;
      }
      const delCust = e.target.closest("[data-del-customer]");
      if (delCust) {
        if (!confirm("Remover este cadastro de cliente?")) return;
        Store.deleteCustomer(delCust.dataset.delCustomer);
        updateMetaIndicators();
        renderCustomersAdmin();
        renderDashboard();
        showToast("Cliente removido.");
      }
    });

    $("adminOrdersList")?.addEventListener("change", (e) => {
      const sel = e.target.closest(".quick-order-status");
      const card = e.target.closest("[data-booking-id]");
      if (!sel || !card) return;
      const updated = Store.updateBooking(card.dataset.bookingId, { status: sel.value });
      if (updated) {
        updateMetaIndicators();
        renderOrdersAdmin();
        renderDashboard();
        showToast(`Pedido ${updated.code} atualizado para "${Store.getStatusMeta(updated.status).label}"!`);
      }
    });

    $("orderManageForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = $("omOrderId").value;
      const updated = Store.updateBooking(id, {
        status: $("omStatus").value,
        quotedPrice: $("omQuotedPrice").value,
        pickupTime: $("omPickupTime").value,
        guideAssigned: $("omGuide").value,
        merchantNote: $("omMerchantNote").value
      });
      if (updated) {
        $("orderManageBackdrop")?.classList.remove("is-open");
        updateMetaIndicators();
        renderOrdersAdmin();
        renderDashboard();
        showToast(`Pedido ${updated.code} salvo! O rastreio do cliente foi atualizado ao vivo.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     10. View 8: Publicar (data.js), Backup JSON, PIN & Reset
     ------------------------------------------------------------------------ */
  function initPublishModule() {
    $("exportDataJsBtn")?.addEventListener("click", () => {
      const jsSource = Store.buildPublishableDataJs(siteData);
      downloadFile("data.js", jsSource, "application/javascript;charset=utf-8");
      showToast("Arquivo js/data.js baixado! Substitua na pasta js/ para publicar.");
    });

    $("exportBackupJsonBtn")?.addEventListener("click", () => {
      const bundle = {
        exportedAt: new Date().toISOString(),
        siteData,
        leads: Store.getLeads(),
        bookings: Store.getBookings(),
        customers: Store.getCustomers()
      };
      downloadFile("backup-rota-das-praias.json", JSON.stringify(bundle, null, 2), "application/json");
      showToast("Backup .json exportado com sucesso!");
    });

    $("importBackupInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const importedData = parsed.siteData || parsed;
          if (!importedData || !Array.isArray(importedData.tours)) {
            throw new Error("Arquivo de backup inválido.");
          }
          siteData = { ...Store.getDefaultData(), ...importedData };
          Store.saveSiteData(siteData);
          if (Array.isArray(parsed.leads)) Store.saveLeads(parsed.leads);
          if (Array.isArray(parsed.bookings)) Store.saveBookings(parsed.bookings);
          if (Array.isArray(parsed.customers)) Store.saveCustomers(parsed.customers);
          updateMetaIndicators();
          switchView(currentView);
          showToast("Backup restaurado e sincronizado com o site!");
        } catch (err) {
          showToast("Erro ao importar: " + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("changePinForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const pin = $("fNewPin").value.trim();
      if (Store.setPin(pin)) {
        $("fNewPin").value = "";
        showToast("PIN de acesso atualizado com sucesso!");
      } else {
        showToast("O PIN deve ter pelo menos 4 caracteres.");
      }
    });

    $("resetDefaultsBtn")?.addEventListener("click", () => {
      if (!confirm("Tem certeza? Isso apagará todas as edições locais e restaurará o catálogo original da Rota das Praias.")) {
        return;
      }
      siteData = Store.resetSiteData();
      updateMetaIndicators();
      switchView("dashboard");
      showToast("Dados originais restaurados!");
    });
  }

  /* ------------------------------------------------------------------------
     11. Shared Modal Close Behavior & Cross-Tab Sync
     ------------------------------------------------------------------------ */
  function initModalsBehavior() {
    document.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close-modal]");
      if (closeBtn) {
        $(closeBtn.dataset.closeModal)?.classList.remove("is-open");
        return;
      }
      if (e.target.classList.contains("adm-modal-backdrop")) {
        e.target.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".adm-modal-backdrop.is-open").forEach((m) => m.classList.remove("is-open"));
      }
    });

    window.addEventListener("storage", (ev) => {
      if (ev.key === Store.LEADS_KEY) {
        updateMetaIndicators();
        if (currentView === "leads") renderLeads();
        if (currentView === "dashboard") renderDashboard();
      }
      if (ev.key === Store.BOOKINGS_KEY) {
        updateMetaIndicators();
        if (currentView === "orders") renderOrdersAdmin();
        if (currentView === "dashboard") renderDashboard();
        if (currentView === "customers") renderCustomersAdmin();
        const latest = Store.getBookings()[0];
        if (latest) showToast(`Novo/atualizado pedido de cliente: ${latest.code} (${latest.customerName})`);
      }
      if (ev.key === Store.CUSTOMERS_KEY) {
        updateMetaIndicators();
        if (currentView === "customers") renderCustomersAdmin();
        if (currentView === "dashboard") renderDashboard();
        showToast("Novo cliente cadastrado pelo site!");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Admin Panel
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    initTheme();
    initNavigation();
    initDashboardControls();
    initOrdersAndCustomersModule();
    initToursModule();
    initBrandHeroModule();
    initAboutModule();
    initShowcaseModule();
    initContentModule();
    initLeadsModule();
    initPublishModule();
    initModalsBehavior();

    updateMetaIndicators();
    renderDashboard();
  });
})();
