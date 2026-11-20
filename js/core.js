    // Initial Seed Data
    const initialClients = [
      { id: 'cli-1', name: 'Supermercado Central', phone: '+54 341 440-1234', email: 'gerencia@supercentral.com', type: 'Comercio', address: 'Av. Pellegrini 1850' },
      { id: 'cli-2', name: 'Dra. María Elena Rossi', phone: '+54 341 512-9876', email: 'mrossi@gmail.com', type: 'Casa Particular', address: 'Bv. Oroño 420' },
      { id: 'cli-3', name: 'Logística Litoral S.A.', phone: '+54 341 498-7700', email: 'deposito@litoral.com.ar', type: 'Empresa / Depósito', address: 'Zona Industrial Oest, Galpón 4' }
    ];

    const initialOrders = [];
    const initialInventory = [];
    const initialInventoryCategories = [
      'Impresión',
      'Sublimación',
      'Stickers y vinilos',
      'Prendas y textiles',
      'Insumos',
      'Otros materiales'
    ];
    const initialQuoteKits = [];
    const legacyInventoryCategories = new Set([
      'CCTV & DVR',
      'Alarmas & Sensores',
      'Cables & Fuentes',
      'Control Acceso',
      'Accesorios'
    ]);
    const legacyQuoteServices = new Set([
      'Instalación de cámaras / CCTV',
      'Instalación o reparación de alarmas',
      'Reparación electrónica',
      'Control de acceso',
      'Mantenimiento / otro servicio'
    ]);

    // LocalStorage Helper
    function loadData(key, fallback) {
      const data = localStorage.getItem('securtech_' + key);
      return data ? JSON.parse(data) : fallback;
    }

    function saveData(key, data) {
      localStorage.setItem('securtech_' + key, JSON.stringify(data));
      window.CloudSync?.persistKey(key, data);
    }

    const savedDollarRate = Number(loadData('dollarRate', 0));
    let dollarRateSource = loadData('dollarRateSource', 'api');
    let dollarRate = dollarRateSource === 'bna' ? savedDollarRate : 0;
    let dollarRateChangeVersion = 0;
    let dollarRateRequestId = 0;

    function getInventoryPriceInPesos(item) {
      const price = Number(item.price);
      if (!Number.isFinite(price) || price < 0) return null;
      if ((item.priceCurrency || 'ARS') === 'USD') {
        return dollarRate > 0 ? price * dollarRate : null;
      }
      return price;
    }

    function formatInventoryPriceARS(item) {
      const price = getInventoryPriceInPesos(item);
      return price === null ? 'Cotización pendiente' : `$ ${price.toLocaleString('es-AR', { minimumFractionDigits: 2 })} ARS`;
    }

    function formatInventoryPriceBoth(item) {
      const amount = Number(item.price) || 0;
      const currency = item.priceCurrency || 'ARS';
      const dollarPrice = currency === 'USD' ? amount : (dollarRate > 0 ? amount / dollarRate : null);
      const pesoPrice = currency === 'ARS' ? amount : getInventoryPriceInPesos(item);
      const formattedDollars = dollarPrice === null
        ? 'USD: —'
        : `USD: US$ ${dollarPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
      const formattedPesos = pesoPrice === null
        ? 'ARS: —'
        : `ARS: $ ${pesoPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
      return `<div>${formattedPesos}</div><div class="text-slate-500">${formattedDollars}</div>`;
    }

    function updateDollarRateStatus(message) {
      const status = document.getElementById('dollar-rate-status');
      if (status) status.textContent = message;
      const boxStatus = document.getElementById('cloud-dollar-rate-status');
      if (boxStatus) boxStatus.textContent = message;
    }

    function updateDollarRateBox(rate) {
      const value = document.getElementById('cloud-dollar-rate');
      if (value) {
        value.textContent = rate > 0
          ? `$ ${rate.toLocaleString('es-AR', { minimumFractionDigits: 2 })} ARS`
          : 'Cotización no disponible';
      }
    }

    function refreshInventoryPrices() {
      if (document.body.dataset.page === 'inventory' && typeof renderInventory === 'function') renderInventory();
      if (document.body.dataset.page === 'quotes') {
        if (typeof updateQuoteInventoryOptions === 'function') updateQuoteInventoryOptions();
        if (typeof renderQuoteKits === 'function') renderQuoteKits();
        if (typeof renderQuoteInventoryItems === 'function') renderQuoteInventoryItems();
        if (typeof renderBaseKitDraft === 'function') renderBaseKitDraft();
        if (typeof calculateQuote === 'function') calculateQuote();
      }
    }

    function setDollarRate(rate, source) {
      dollarRateChangeVersion += 1;
      dollarRate = rate;
      dollarRateSource = source;
      saveData('dollarRate', dollarRate);
      saveData('dollarRateSource', dollarRateSource);
      const input = document.getElementById('quote-dollar-rate');
      if (input) input.value = String(rate);
      updateDollarRateBox(rate);
      updateDollarRateStatus(source === 'bna'
        ? 'Venta Banco Nación · Dólar API'
        : 'No se pudo consultar la venta del Banco Nación.');
      refreshInventoryPrices();
    }

    async function refreshDollarRateFromApi() {
      const requestId = ++dollarRateRequestId;
      const changeVersion = dollarRateChangeVersion;
      updateDollarRateStatus('Consultando cotización del dólar…');
      try {
        const response = await fetch('https://dolarapi.com/v1/dolares');
        if (!response.ok) throw new Error(`Dólar API respondió ${response.status}`);
        const rates = await response.json();
        const bankRate = Array.isArray(rates) ? rates.find(rate => rate.casa === 'oficial') : null;
        const salePrice = Number(bankRate?.venta);
        if (!Number.isFinite(salePrice) || salePrice <= 0) {
          throw new Error('Dólar API no devolvió una cotización de venta oficial válida');
        }
        if (requestId !== dollarRateRequestId || changeVersion !== dollarRateChangeVersion) return;
        setDollarRate(salePrice, 'bna');
      } catch (error) {
        if (requestId !== dollarRateRequestId || changeVersion !== dollarRateChangeVersion) return;
        console.error('No se pudo actualizar la cotización del dólar:', error);
        updateDollarRateStatus(dollarRate > 0
          ? 'Sin conexión · se mantiene la última venta Banco Nación guardada.'
          : 'No se pudo consultar la venta Banco Nación.');
      }
    }

    function initializeDollarRate() {
      const input = document.getElementById('quote-dollar-rate');
      if (input && dollarRate > 0) input.value = String(dollarRate);
      updateDollarRateBox(dollarRate);
      updateDollarRateStatus(dollarRate > 0
        ? 'Última venta Banco Nación guardada'
        : 'Consultando venta Banco Nación…');
      refreshDollarRateFromApi();
    }
    window.initializeDollarRate = initializeDollarRate;
    window.refreshDollarRateFromApi = refreshDollarRateFromApi;

    // App State
    let clients = loadData('clients', initialClients);
    let orders = loadData('orders', initialOrders);
    let inventory = loadData('inventory', initialInventory).map(item => (
      legacyInventoryCategories.has(item.category)
        ? { ...item, category: 'Otros materiales' }
        : item
    ));
    let inventoryCategories = [...new Set([
      ...initialInventoryCategories,
      ...loadData('inventoryCategories', []).filter(category => !legacyInventoryCategories.has(category)),
      ...inventory.map(item => item.category).filter(category => category && !legacyInventoryCategories.has(category))
    ])];
    let quoteServices = loadData('quoteServices', []).filter(service => !legacyQuoteServices.has(service));
    let quoteKits = loadData('quoteKits', initialQuoteKits).filter(kit => !['cctv_4', 'cctv_8'].includes(kit.id));
    let quoteBranding = {
      businessName: 'AA Sublimaciones',
      tagline: 'Sublimación personalizada',
      phone: '3401-493569',
      mobile: '3401-409604',
      email: 'electroleyra@hotmail.com',
      address: '9 de Julio 505',
      postalCode: '2147',
      locality: 'San Genaro',
      province: 'Santa Fe',
      taxId: '20-21510183-6',
      taxCondition: 'Monotributo',
      grossIncome: '',
      activityStart: '',
      logo: '',
      color: '#C65D32',
      theme: 'classic',
      ...loadData('quoteBranding', {})
    };
    quoteBranding.phone = quoteBranding.phone || '3401-493569';
    quoteBranding.mobile = quoteBranding.mobile || '3401-409604';
    quoteBranding.email = quoteBranding.email || 'electroleyra@hotmail.com';
    quoteBranding.address = quoteBranding.address || '9 de Julio 505';
    quoteBranding.postalCode = quoteBranding.postalCode || '2147';
    quoteBranding.locality = quoteBranding.locality || 'San Genaro';
    quoteBranding.province = quoteBranding.province || 'Santa Fe';
    quoteBranding.taxId = quoteBranding.taxId || '20-21510183-6';
    quoteBranding.taxCondition = quoteBranding.taxCondition || 'Monotributo';
    let quotes = loadData('quotes', []);
    let quoteExtraItems = [];
    let quoteInventoryItems = [];
    let activeQuoteId = '';
    let quoteDocumentMode = 'estimate';

    window.getAppSyncData = () => ({
      clients,
      orders,
      inventory,
      inventoryCategories,
      quotes,
      quoteServices,
      quoteKits,
      quoteBranding
    });

    // Initialization
    let appPageInitialized = false;
    window.addEventListener('DOMContentLoaded', async () => {
      setupNavigation();
      const needsLogin = await window.CloudSync?.initialize();
      if (!needsLogin) initializeAppPage();
    });

    function initializeAppPage() {
      if (appPageInitialized) return;
      appPageInitialized = true;
      const page = document.body.dataset.page;
      if (page === 'dashboard') renderDashboard();
      if (page === 'orders') { populateClientDropdown(); renderOrders(); }
      if (page === 'clients') renderClients();
      if (page === 'inventory') { populateInventoryCategories(); renderInventory(); }
      if (page === 'quotes') { populateQuoteClientDropdown(); populateQuoteServiceOptions(); initializeQuoteBranding(); renderQuoteKits(); updateQuoteInventoryOptions(); renderQuoteInventoryItems(); calculateQuote(); renderQuotes(); }
    }

    window.initializeAppPage = initializeAppPage;

    window.applyCloudState = (key, value) => {
      if (key === 'clients' && Array.isArray(value)) clients = value;
      if (key === 'orders' && Array.isArray(value)) orders = value;
      if (key === 'inventory' && Array.isArray(value)) {
        inventory = value.map(item => (
          legacyInventoryCategories.has(item.category)
            ? { ...item, category: 'Otros materiales' }
            : item
        ));
      }
      if (key === 'inventoryCategories' && Array.isArray(value)) {
        inventoryCategories = [...new Set([
          ...initialInventoryCategories,
          ...value.filter(category => !legacyInventoryCategories.has(category))
        ])];
      }
      if (key === 'quotes' && Array.isArray(value)) quotes = value;
      if (key === 'quoteServices' && Array.isArray(value)) {
        quoteServices = value.filter(service => !legacyQuoteServices.has(service));
      }
      if (key === 'quoteKits' && Array.isArray(value)) {
        quoteKits = value.filter(kit => !['cctv_4', 'cctv_8'].includes(kit.id));
      }
      if (key === 'quoteBranding' && value && typeof value === 'object' && !Array.isArray(value)) {
        quoteBranding = { ...quoteBranding, ...value };
      }

      if (!appPageInitialized) return;
      const page = document.body.dataset.page;
      if (key === 'clients') {
        if (page === 'clients') renderClients();
        if (page === 'orders') populateClientDropdown();
        if (page === 'quotes') populateQuoteClientDropdown();
      }
      if (key === 'orders') {
        if (page === 'orders') renderOrders();
        if (page === 'dashboard') renderDashboard();
      }
      if (key === 'inventory' || key === 'inventoryCategories') {
        if (page === 'inventory') { populateInventoryCategories(); renderInventory(); }
        if (page === 'quotes') updateQuoteInventoryOptions();
      }
      if (key === 'quotes' && page === 'quotes') renderQuotes();
      if (key === 'quoteServices' && page === 'quotes') populateQuoteServiceOptions();
      if (key === 'quoteKits' && page === 'quotes') renderQuoteKits();
      if (key === 'quoteBranding' && page === 'quotes') initializeQuoteBranding();
      if (page === 'quotes' && ['clients', 'inventory', 'inventoryCategories', 'quotes', 'quoteServices', 'quoteKits'].includes(key)) calculateQuote();
    };

    // Navigation logic
    function setupNavigation() {
      const mobileBtn = document.getElementById('mobile-menu-btn');
      const closeBtn = document.getElementById('close-sidebar-btn');
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      if (!mobileBtn || !closeBtn || !sidebar || !overlay) return;

      function toggleSidebar() {
        sidebar.classList.toggle('-translate-x-full');
        overlay.classList.toggle('hidden');
      }

      mobileBtn.addEventListener('click', toggleSidebar);
      closeBtn.addEventListener('click', toggleSidebar);
      overlay.addEventListener('click', toggleSidebar);
    }

    function switchTab(tabId) {
      const pages = { dashboard: 'dashboard.html', orders: 'ordenes.html', clients: 'clientes.html', quotes: 'presupuestos.html', inventory: 'inventario.html' };
      if (pages[tabId] && document.body.dataset.page !== tabId) window.location.href = pages[tabId];
    }

    function populateQuoteClientDropdown() {
      const select = document.getElementById('quote-client-select');
      if (!select) return;
      select.innerHTML = `<option value="">Cliente nuevo / prospecto</option>` + clients.map(c => `
        <option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>
      `).join('');
    }

    function getStatusBadgeClass(status) {
      switch (status) {
        case 'Pendiente': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
        case 'En Proceso': return 'bg-brand-500/10 text-brand-400 border border-brand-500/20';
        case 'Completado': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
        case 'Cancelado': return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
        default: return 'bg-slate-800 text-slate-400';
      }
    }

    // Modal Helpers
    function openModal(modalId) {
      document.getElementById(modalId).classList.remove('hidden');
    }

    function closeModal(modalId) {
      document.getElementById(modalId).classList.add('hidden');
    }

    function showToast(msg, isSuccess = true) {
      const toast = document.getElementById('toast');
      const toastMsg = document.getElementById('toast-message');
      const toastIcon = document.getElementById('toast-icon');

      toastMsg.innerText = msg;
      if (isSuccess) {
        toast.classList.remove('bg-rose-600');
        toast.classList.add('bg-brand-600');
        toastIcon.className = 'fa-solid fa-circle-check text-lg';
      } else {
        toast.classList.remove('bg-brand-600');
        toast.classList.add('bg-rose-600');
        toastIcon.className = 'fa-solid fa-triangle-exclamation text-lg';
      }

      toast.classList.remove('translate-y-20', 'opacity-0');
      setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
      }, 3000);
    }


    // Utility: Sanitize text
    function escapeHtml(str) {
      if (!str) return '';
      return str.replace(/[&<>"']/g, function(m) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#039;'
        }[m];
      });
    }
  