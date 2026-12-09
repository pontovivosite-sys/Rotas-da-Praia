/* ==========================================================================
   ROTA DAS PRAIAS — CMS Store & CRM de Solicitações (js/store.js)
   Compartilhado entre o site público (index.html) e o Painel (admin.html)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "rota_plexify_cms_v1";
  const LEADS_KEY = "rota_plexify_leads_v1";
  const AUTH_KEY = "rota_plexify_auth_v1";
  const CUSTOMERS_KEY = "rota_plexify_customers_v1";
  const SESSION_KEY = "rota_plexify_customer_session_v1";
  const BOOKINGS_KEY = "rota_plexify_bookings_v1";

  const BOOKING_STATUSES = [
    { key: "recebido", step: 0, label: "Pedido Recebido", shortLabel: "Recebido", desc: "Solicitação recebida no painel da agência. Aguardando conferência do guia." },
    { key: "analise", step: 1, label: "Em Análise / Agenda", shortLabel: "Em Análise", desc: "Guia verificando disponibilidade, veículo e tábua de marés ideal." },
    { key: "confirmado", step: 2, label: "Reserva Confirmada", shortLabel: "Confirmado", desc: "Passeio/transfer confirmado com horário de busca e veículo garantidos!" },
    { key: "em_andamento", step: 3, label: "Guia a Caminho / Em Passeio", shortLabel: "Em Passeio", desc: "Seu atendimento está em andamento. Aproveite cada parada!" },
    { key: "concluido", step: 4, label: "Passeio Concluído", shortLabel: "Concluído", desc: "Obrigado por viajar com a Rota das Praias! Deixe sua avaliação no Google." },
    { key: "cancelado", step: -1, label: "Cancelado", shortLabel: "Cancelado", desc: "Este pedido foi cancelado. Você pode solicitar uma nova data quando quiser." }
  ];

  const DEFAULT_HERO = {
    frostedWord: "EXPLORE",
    titleLine1: "Dunas de Natal",
    titleAccent: "Praias",
    titleLine2: "Reais",
    videoLabel: "Assista ao Vídeo",
    onlineActive: true,
    onlineText: "Estamos Online · Natal & Rio Grande do Norte",
    bgImage: "assets/img/hero-plexify-bg.jpg",
    useFgCutout: true,
    sealTop: "100% Privativo",
    sealBig: "13+",
    sealBottom: "Roteiros RN",
    footerCtaTitle: "Reserve agora seu roteiro inesquecível em Natal!",
    footerInputPlaceholder: "Ex.: Pipa + Maracajaú em julho, 4 pessoas..."
  };

  const DEFAULT_POLAROIDS = [
    {
      tourId: "praia-da-pipa",
      image: "assets/img/hero-pipa.jpg",
      title: "Praia da Pipa",
      subtitle: "Litoral Sul"
    },
    {
      tourId: "litoral-norte",
      image: "assets/img/hero-genipabu.jpg",
      title: "Dunas de Genipabu",
      subtitle: "Litoral Norte"
    },
    {
      tourId: "maracajau",
      image: "assets/img/tour-maracajau.jpg",
      title: "Maracajaú",
      subtitle: "Caribe Brasileiro"
    }
  ];

  const ASSET_CATALOG = [
    { label: "Hero Pôr do Sol Genipabu", path: "assets/img/hero-plexify-bg.jpg" },
    { label: "Ponta Negra & Morro do Careca", path: "assets/img/hero-natal.jpg" },
    { label: "Praia da Pipa (Falésias)", path: "assets/img/hero-pipa.jpg" },
    { label: "Dunas de Genipabu (Buggy)", path: "assets/img/hero-genipabu.jpg" },
    { label: "Litoral Sul (Lagoa de Arituba)", path: "assets/img/tour-litoral-sul.jpg" },
    { label: "Parrachos de Maracajaú", path: "assets/img/tour-maracajau.jpg" },
    { label: "Rio do Fogo (Lancha & Corais)", path: "assets/img/tour-rio-do-fogo.jpg" },
    { label: "Transfer Aeroporto 24h", path: "assets/img/tour-transfer.jpg" },
    { label: "São Miguel do Gostoso", path: "assets/img/tour-gostoso.jpg" },
    { label: "City Tour Natal (Fortaleza)", path: "assets/img/tour-city-tour.jpg" },
    { label: "Quadriciclo nas Dunas", path: "assets/img/tour-quadriciclo.jpg" },
    { label: "Pipa & Natal by Night", path: "assets/img/tour-pipa-night.jpg" },
    { label: "Península de Galinhos", path: "assets/img/tour-galinhos.jpg" },
    { label: "Pureza, Shui & Tao Paradise", path: "assets/img/tour-pureza.jpg" },
    { label: "João Pessoa (PB)", path: "assets/img/tour-joao-pessoa.jpg" },
    { label: "Lagoa & Verão RN", path: "assets/img/about-lagoa.jpg" },
    { label: "Vila de Pipa", path: "assets/img/pipa-vila.jpg" }
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function safeParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSave(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error("RotaStore save error:", err);
      return false;
    }
  }

  function getDefaultData() {
    const base = window.PLEXIFY_ROTA_DATA ? deepClone(window.PLEXIFY_ROTA_DATA) : {};
    base.hero = Object.assign(deepClone(DEFAULT_HERO), base.hero || {});
    base.polaroids = Array.isArray(base.polaroids) && base.polaroids.length
      ? base.polaroids
      : deepClone(DEFAULT_POLAROIDS);
    base.tours = (base.tours || []).map((t) => ({
      active: true,
      ...t
    }));
    return base;
  }

  function getSiteData() {
    const defaults = getDefaultData();
    const saved = safeParse(STORAGE_KEY, null);
    if (!saved || typeof saved !== "object") return defaults;

    return {
      ...defaults,
      ...saved,
      brand: { ...defaults.brand, ...(saved.brand || {}) },
      hero: { ...defaults.hero, ...(saved.hero || {}) },
      aboutTranslations: {
        ...defaults.aboutTranslations,
        ...(saved.aboutTranslations || {})
      },
      polaroids: Array.isArray(saved.polaroids) ? saved.polaroids : defaults.polaroids,
      destinations: Array.isArray(saved.destinations) ? saved.destinations : defaults.destinations,
      upcomingTrips: Array.isArray(saved.upcomingTrips) ? saved.upcomingTrips : defaults.upcomingTrips,
      tours: Array.isArray(saved.tours)
        ? saved.tours.map((t) => ({ active: true, ...t }))
        : defaults.tours,
      holidayPillars: Array.isArray(saved.holidayPillars) ? saved.holidayPillars : defaults.holidayPillars,
      testimonials: Array.isArray(saved.testimonials) ? saved.testimonials : defaults.testimonials,
      articles: Array.isArray(saved.articles) ? saved.articles : defaults.articles,
      galleryImages: Array.isArray(saved.galleryImages) ? saved.galleryImages : defaults.galleryImages
    };
  }

  function saveSiteData(data) {
    const payload = deepClone(data);
    payload._updatedAt = new Date().toISOString();
    return safeSave(STORAGE_KEY, payload);
  }

  function resetSiteData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return getDefaultData();
  }

  function hasCustomOverrides() {
    return !!localStorage.getItem(STORAGE_KEY);
  }

  function getLastUpdated() {
    const saved = safeParse(STORAGE_KEY, null);
    return saved && saved._updatedAt ? saved._updatedAt : null;
  }

  /* ------------------------------------------------------------------------
     Leads / Solicitações de Orçamento
     ------------------------------------------------------------------------ */
  function getDefaultLeads() {
    return [
      {
        id: "lead-demo-1",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
        source: "Rodapé · Orçamento Rápido",
        customerName: "Visitante do Site",
        phone: "",
        tourTitle: "Praia da Pipa + Maracajaú",
        message: "Interesse em pacote privativo para 4 pessoas no próximo mês.",
        status: "novo"
      }
    ];
  }

  function getLeads() {
    const leads = safeParse(LEADS_KEY, null);
    if (!Array.isArray(leads)) {
      const seed = getDefaultLeads();
      safeSave(LEADS_KEY, seed);
      return seed;
    }
    return leads;
  }

  function saveLeads(leads) {
    return safeSave(LEADS_KEY, leads);
  }

  function addLead(entry) {
    const leads = getLeads();
    const record = {
      id: "lead-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      createdAt: new Date().toISOString(),
      source: entry.source || "Site Público",
      customerName: entry.customerName || "Visitante do Site",
      phone: entry.phone || "",
      tourTitle: entry.tourTitle || "Consulta Geral",
      message: entry.message || "",
      status: entry.status || "novo"
    };
    leads.unshift(record);
    saveLeads(leads.slice(0, 150));
    return record;
  }

  function updateLeadStatus(id, status) {
    const leads = getLeads();
    const target = leads.find((l) => l.id === id);
    if (target) {
      target.status = status;
      saveLeads(leads);
    }
    return leads;
  }

  function deleteLead(id) {
    const leads = getLeads().filter((l) => l.id !== id);
    saveLeads(leads);
    return leads;
  }

  /* ------------------------------------------------------------------------
     Autenticação simples por PIN do Painel
     ------------------------------------------------------------------------ */
  function getAuthConfig() {
    const cfg = safeParse(AUTH_KEY, null);
    if (!cfg || !cfg.pin) return { pin: "2026" };
    return cfg;
  }

  function verifyPin(pin) {
    return String(pin || "").trim() === String(getAuthConfig().pin);
  }

  function setPin(newPin) {
    const clean = String(newPin || "").trim();
    if (clean.length < 4) return false;
    return safeSave(AUTH_KEY, { pin: clean });
  }

  /* ------------------------------------------------------------------------
     Exportação de Backup JSON e data.js pronto para publicação estática
     ------------------------------------------------------------------------ */
  function buildPublishableDataJs(data) {
    const clean = deepClone(data);
    delete clean._updatedAt;
    const header =
      "/* ==========================================================================\n" +
      "   ROTA DAS PRAIAS — Base de Dados Oficial (Exportado pelo Painel do Lojista)\n" +
      "   Gerado em: " + new Date().toLocaleString("pt-BR") + "\n" +
      "   ========================================================================== */\n\n";
    return header + "window.PLEXIFY_ROTA_DATA = " + JSON.stringify(clean, null, 2) + ";\n";
  }

  function compressImageFile(file, maxWidth = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Falha ao ler arquivo de imagem."));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error("Imagem inválida."));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(dataUrl);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ------------------------------------------------------------------------
     Cadastro & Sessão de Clientes (Site Público <-> Painel do Lojista)
     ------------------------------------------------------------------------ */
  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function getCustomers() {
    const list = safeParse(CUSTOMERS_KEY, null);
    return Array.isArray(list) ? list : [];
  }

  function saveCustomers(list) {
    return safeSave(CUSTOMERS_KEY, list);
  }

  function registerCustomer({ name, email, phone, password, city, hotel }) {
    const cleanName = String(name || "").trim();
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = String(phone || "").trim();
    const phoneDigits = normalizePhone(cleanPhone);
    const cleanPass = String(password || "").trim();

    if (cleanName.length < 2) return { ok: false, error: "Informe seu nome completo." };
    if (!cleanEmail || !cleanEmail.includes("@")) return { ok: false, error: "Informe um e-mail válido." };
    if (phoneDigits.length < 10) return { ok: false, error: "Informe um WhatsApp válido com DDD." };
    if (cleanPass.length < 4) return { ok: false, error: "Crie uma senha com pelo menos 4 caracteres." };

    const customers = getCustomers();
    const duplicate = customers.find(
      (c) => normalizeEmail(c.email) === cleanEmail || (phoneDigits && normalizePhone(c.phone) === phoneDigits)
    );
    if (duplicate) {
      return { ok: false, error: "Já existe uma conta cadastrada com este e-mail ou WhatsApp. Faça login!" };
    }

    const customer = {
      id: "cli-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      phoneDigits,
      password: cleanPass,
      city: String(city || "").trim(),
      hotel: String(hotel || "").trim(),
      createdAt: new Date().toISOString()
    };

    customers.unshift(customer);
    saveCustomers(customers);
    safeSave(SESSION_KEY, { customerId: customer.id });

    // Link any previous guest orders matching this email or phone
    const bookings = getBookings();
    let linked = false;
    bookings.forEach((b) => {
      if (
        !b.customerId &&
        (normalizeEmail(b.customerEmail) === cleanEmail ||
          (phoneDigits && normalizePhone(b.customerPhone) === phoneDigits))
      ) {
        b.customerId = customer.id;
        linked = true;
      }
    });
    if (linked) saveBookings(bookings);

    return { ok: true, customer };
  }

  function loginCustomer(identifier, password) {
    const idRaw = String(identifier || "").trim();
    const emailNorm = normalizeEmail(idRaw);
    const phoneNorm = normalizePhone(idRaw);
    const pass = String(password || "").trim();

    if (!idRaw || !pass) {
      return { ok: false, error: "Informe seu e-mail (ou WhatsApp) e sua senha." };
    }

    const customers = getCustomers();
    const found = customers.find(
      (c) =>
        (emailNorm && normalizeEmail(c.email) === emailNorm) ||
        (phoneNorm.length >= 8 && normalizePhone(c.phone).endsWith(phoneNorm.slice(-9)))
    );

    if (!found) {
      return { ok: false, error: "Conta não encontrada. Verifique os dados ou faça seu cadastro." };
    }
    if (String(found.password) !== pass) {
      return { ok: false, error: "Senha incorreta. Tente novamente." };
    }

    safeSave(SESSION_KEY, { customerId: found.id });
    return { ok: true, customer: found };
  }

  function getCurrentCustomer() {
    const sess = safeParse(SESSION_KEY, null);
    if (!sess || !sess.customerId) return null;
    return getCustomers().find((c) => c.id === sess.customerId) || null;
  }

  function updateCurrentCustomer(patch) {
    const current = getCurrentCustomer();
    if (!current) return { ok: false, error: "Nenhum cliente logado." };
    const customers = getCustomers();
    const idx = customers.findIndex((c) => c.id === current.id);
    if (idx === -1) return { ok: false, error: "Conta não encontrada." };

    const updated = {
      ...customers[idx],
      name: patch.name !== undefined ? String(patch.name).trim() || customers[idx].name : customers[idx].name,
      phone: patch.phone !== undefined ? String(patch.phone).trim() : customers[idx].phone,
      phoneDigits: normalizePhone(patch.phone !== undefined ? patch.phone : customers[idx].phone),
      hotel: patch.hotel !== undefined ? String(patch.hotel).trim() : customers[idx].hotel,
      city: patch.city !== undefined ? String(patch.city).trim() : customers[idx].city
    };
    customers[idx] = updated;
    saveCustomers(customers);
    return { ok: true, customer: updated };
  }

  function logoutCustomer() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  }

  function deleteCustomer(customerId) {
    const customers = getCustomers().filter((c) => c.id !== customerId);
    saveCustomers(customers);
    const sess = safeParse(SESSION_KEY, null);
    if (sess && sess.customerId === customerId) {
      logoutCustomer();
    }
    return customers;
  }

  /* ------------------------------------------------------------------------
     Pedidos de Reserva & Rastreamento Ao Vivo (Bookings)
     ------------------------------------------------------------------------ */
  function getStatusMeta(statusKey) {
    return BOOKING_STATUSES.find((s) => s.key === statusKey) || BOOKING_STATUSES[0];
  }

  function generateOrderCode() {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `RP-${year}-${rand}`;
  }

  function getBookings() {
    const list = safeParse(BOOKINGS_KEY, null);
    return Array.isArray(list) ? list : [];
  }

  function saveBookings(list) {
    return safeSave(BOOKINGS_KEY, list);
  }

  function createBooking(payload) {
    const site = getSiteData();
    const tour = (site.tours || []).find((t) => t.id === payload.tourId);
    const people = Math.max(1, Math.min(12, Number(payload.peopleCount) || 2));
    const defaultVehicle =
      people <= 4 ? "Chevrolet Onix Sedan (até 4 lug.)" : "Chevrolet Spin (até 6 lug.)";

    const now = new Date().toISOString();
    const bookings = getBookings();
    let code = generateOrderCode();
    while (bookings.some((b) => b.code === code)) {
      code = generateOrderCode();
    }

    const booking = {
      id: "ord-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      code,
      createdAt: now,
      updatedAt: now,
      customerId: payload.customerId || null,
      customerName: String(payload.customerName || "Cliente").trim(),
      customerEmail: normalizeEmail(payload.customerEmail),
      customerPhone: String(payload.customerPhone || "").trim(),
      tourId: tour ? tour.id : payload.tourId || "",
      tourTitle: tour ? tour.title.replace(/\.$/, "") : String(payload.tourTitle || "Passeio Personalizado"),
      tourImage: tour ? tour.image : "assets/img/hero-pipa.jpg",
      travelDate: String(payload.travelDate || "").trim(),
      peopleCount: people,
      vehiclePreference: String(payload.vehiclePreference || defaultVehicle).trim(),
      hotelPickup: String(payload.hotelPickup || "").trim(),
      notes: String(payload.notes || "").trim(),
      status: "recebido",
      quotedPrice: "",
      pickupTime: "",
      guideAssigned: `Guia ${site.brand?.guide || "Maycsom"}`,
      merchantNote: "",
      timeline: [
        {
          status: "recebido",
          label: "Pedido Recebido",
          note: `Solicitação enviada pelo site para ${people} pessoa(s). Aguardando conferência do guia.`,
          at: now
        }
      ]
    };

    bookings.unshift(booking);
    saveBookings(bookings);
    return booking;
  }

  function updateBooking(idOrCode, patch) {
    const bookings = getBookings();
    const idx = bookings.findIndex((b) => b.id === idOrCode || b.code === idOrCode);
    if (idx === -1) return null;

    const prev = bookings[idx];
    const now = new Date().toISOString();
    const nextStatus = patch.status || prev.status;
    const nextPrice = patch.quotedPrice !== undefined ? String(patch.quotedPrice).trim() : prev.quotedPrice;
    const nextPickup = patch.pickupTime !== undefined ? String(patch.pickupTime).trim() : prev.pickupTime;
    const nextGuide = patch.guideAssigned !== undefined ? String(patch.guideAssigned).trim() : prev.guideAssigned;
    const nextVehicle = patch.vehiclePreference !== undefined ? String(patch.vehiclePreference).trim() : prev.vehiclePreference;
    const nextMerchantNote = patch.merchantNote !== undefined ? String(patch.merchantNote).trim() : prev.merchantNote;

    const timeline = Array.isArray(prev.timeline) ? [...prev.timeline] : [];
    const statusChanged = nextStatus !== prev.status;
    const detailsChanged =
      nextPrice !== prev.quotedPrice ||
      nextPickup !== prev.pickupTime ||
      nextMerchantNote !== prev.merchantNote;

    if (statusChanged || detailsChanged) {
      const meta = getStatusMeta(nextStatus);
      const summaryParts = [];
      if (nextMerchantNote && nextMerchantNote !== prev.merchantNote) summaryParts.push(nextMerchantNote);
      if (nextPickup && nextPickup !== prev.pickupTime) summaryParts.push(`Horário de busca: ${nextPickup}`);
      if (nextPrice && nextPrice !== prev.quotedPrice) summaryParts.push(`Valor informado: ${nextPrice}`);
      timeline.unshift({
        status: nextStatus,
        label: statusChanged ? meta.label : "Atualização da Agência",
        note: summaryParts.join(" · ") || meta.desc,
        at: now
      });
    }

    const updated = {
      ...prev,
      status: nextStatus,
      quotedPrice: nextPrice,
      pickupTime: nextPickup,
      guideAssigned: nextGuide,
      vehiclePreference: nextVehicle,
      merchantNote: nextMerchantNote,
      updatedAt: now,
      timeline
    };

    bookings[idx] = updated;
    saveBookings(bookings);
    return updated;
  }

  function cancelBookingByCustomer(idOrCode) {
    const bookings = getBookings();
    const target = bookings.find((b) => b.id === idOrCode || b.code === idOrCode);
    if (!target) return null;
    if (target.status === "concluido" || target.status === "cancelado") return target;
    return updateBooking(target.id, {
      status: "cancelado",
      merchantNote: "Cancelado pelo cliente diretamente pelo site."
    });
  }

  function deleteBooking(idOrCode) {
    const bookings = getBookings().filter((b) => b.id !== idOrCode && b.code !== idOrCode);
    saveBookings(bookings);
    return bookings;
  }

  function findBookingsByCustomer(customer) {
    if (!customer) return [];
    const email = normalizeEmail(customer.email);
    const phone = normalizePhone(customer.phone);
    return getBookings().filter(
      (b) =>
        b.customerId === customer.id ||
        (email && normalizeEmail(b.customerEmail) === email) ||
        (phone.length >= 8 && normalizePhone(b.customerPhone).endsWith(phone.slice(-9)))
    );
  }

  function findBookingsByQuery(query) {
    const raw = String(query || "").trim();
    if (!raw) return [];
    const upper = raw.toUpperCase();
    const email = normalizeEmail(raw);
    const digits = normalizePhone(raw);
    return getBookings().filter(
      (b) =>
        b.code.toUpperCase() === upper ||
        b.code.toUpperCase().includes(upper) ||
        (email.includes("@") && normalizeEmail(b.customerEmail) === email) ||
        (digits.length >= 8 && normalizePhone(b.customerPhone).endsWith(digits.slice(-9)))
    );
  }

  window.RotaStore = {
    STORAGE_KEY,
    LEADS_KEY,
    CUSTOMERS_KEY,
    SESSION_KEY,
    BOOKINGS_KEY,
    BOOKING_STATUSES,
    ASSET_CATALOG,
    getDefaultData,
    getSiteData,
    saveSiteData,
    resetSiteData,
    hasCustomOverrides,
    getLastUpdated,
    getLeads,
    saveLeads,
    addLead,
    updateLeadStatus,
    deleteLead,
    verifyPin,
    setPin,
    buildPublishableDataJs,
    compressImageFile,
    getCustomers,
    saveCustomers,
    registerCustomer,
    loginCustomer,
    getCurrentCustomer,
    updateCurrentCustomer,
    logoutCustomer,
    deleteCustomer,
    getStatusMeta,
    getBookings,
    saveBookings,
    createBooking,
    updateBooking,
    cancelBookingByCustomer,
    deleteBooking,
    findBookingsByCustomer,
    findBookingsByQuery
  };
})();
