/* ==========================================================================
   Anna's Pretty Nails — Interactive Behaviors
   - Responsive mobile navigation drawer
   - Services page category filtering & live search
   - Contact page live Toronto hours status & inquiry form UX
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initServicesFilter();
  initStoreHoursStatus();
  initContactForm();
});

/* --------------------------------------------------------------------------
   1. Mobile Navigation Drawer
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const toggleBtn = document.querySelector('[data-menu-toggle]');
  const drawer = document.querySelector('[data-mobile-drawer]');
  if (!toggleBtn || !drawer) return;

  const setExpanded = (isOpen) => {
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    drawer.classList.toggle('open', isOpen);
  };

  toggleBtn.addEventListener('click', () => {
    const currentlyOpen = drawer.classList.contains('open');
    setExpanded(!currentlyOpen);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      setExpanded(false);
      toggleBtn.focus();
    }
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setExpanded(false));
  });
}

/* --------------------------------------------------------------------------
   2. Services Page — Category Tabs & Live Search
   -------------------------------------------------------------------------- */
function initServicesFilter() {
  const filterBtns = document.querySelectorAll('[data-filter]');
  const searchInput = document.querySelector('[data-menu-search]');
  const cards = document.querySelectorAll('[data-service-category]');
  const addonBanner = document.querySelector('[data-addon-banner]');
  const emptyState = document.querySelector('[data-empty-state]');
  const resetBtn = document.querySelector('[data-reset-filter]');

  if (!cards.length) return;

  let activeCategory = 'all';
  let searchQuery = '';

  const applyFilters = () => {
    const q = searchQuery.trim().toLowerCase();
    let totalVisibleItems = 0;

    cards.forEach((card) => {
      const cat = card.getAttribute('data-service-category');
      const matchesCategory = activeCategory === 'all' || cat === activeCategory;
      const items = card.querySelectorAll('.price-item');
      let cardVisibleItems = 0;

      items.forEach((item) => {
        const text = item.textContent.toLowerCase();
        const matchesSearch = !q || text.includes(q);
        const show = matchesCategory && matchesSearch;
        item.classList.toggle('hidden-by-filter', !show);
        if (show) cardVisibleItems += 1;
      });

      card.classList.toggle('hidden-by-filter', cardVisibleItems === 0);
      totalVisibleItems += cardVisibleItems;
    });

    if (addonBanner) {
      const nailCats = ['all', 'hands', 'feet', 'combinations', 'extensions'];
      const showAddon = !q && nailCats.includes(activeCategory);
      addonBanner.classList.toggle('hidden-by-filter', !showAddon);
    }

    if (emptyState) {
      emptyState.classList.toggle('visible', totalVisibleItems === 0);
    }
  };

  const setActiveCategory = (cat) => {
    activeCategory = cat;
    filterBtns.forEach((btn) => {
      const isMatch = btn.getAttribute('data-filter') === cat;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
    applyFilters();
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveCategory(btn.getAttribute('data-filter'));
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyFilters();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      setActiveCategory('all');
    });
  }

  // Respect URL hash (e.g. services.html#waxing) smoothly without hiding other sections
  if (window.location.hash) {
    const target = document.querySelector(window.location.hash);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    }
  }
}

/* --------------------------------------------------------------------------
   3. Contact Page — Live Toronto Store Hours Status & Today Highlight
   -------------------------------------------------------------------------- */
function initStoreHoursStatus() {
  const statusEl = document.querySelector('[data-hours-status]');
  const dayRows = document.querySelectorAll('[data-day-index]');
  if (!statusEl && !dayRows.length) return;

  // Salon weekly hours in Toronto local time (24h decimal)
  // 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
  const schedule = {
    0: { open: 10, close: 18 }, // Sun: 10 AM - 6 PM
    1: null,                    // Mon: Closed
    2: { open: 9, close: 19 },  // Tue: 9 AM - 7 PM
    3: { open: 9, close: 19 },  // Wed: 9 AM - 7 PM
    4: { open: 9, close: 19 },  // Thu: 9 AM - 7 PM
    5: { open: 9, close: 19 },  // Fri: 9 AM - 7 PM
    6: { open: 9, close: 18 }   // Sat: 9 AM - 6 PM
  };

  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Toronto',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false
    }).formatToParts(now);

    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayStr = parts.find((p) => p.type === 'weekday')?.value;
    const hourVal = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minVal = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const dayIndex = weekdayMap[dayStr];
    const currentDecimal = (hourVal === 24 ? 0 : hourVal) + minVal / 60;

    dayRows.forEach((row) => {
      if (parseInt(row.getAttribute('data-day-index'), 10) === dayIndex) {
        row.classList.add('is-today');
      }
    });

    if (statusEl && dayIndex !== undefined) {
      const todayHours = schedule[dayIndex];
      const isOpen =
        todayHours !== null &&
        currentDecimal >= todayHours.open &&
        currentDecimal < todayHours.close;

      statusEl.classList.remove('status-pill--open', 'status-pill--closed');
      statusEl.classList.add(isOpen ? 'status-pill--open' : 'status-pill--closed');
      statusEl.innerHTML = isOpen
        ? '<span class="status-dot" aria-hidden="true"></span>Open Now'
        : '<span class="status-dot" aria-hidden="true"></span>Currently Closed';
    }
  } catch {
    // Graceful fallback if Intl timezone lookup is unavailable
  }
}

/* --------------------------------------------------------------------------
   4. Contact Page — Friendly Inquiry Form Confirmation
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  const successBox = document.querySelector('[data-form-success]');
  if (!form || !successBox) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const name = form.querySelector('#contact-name')?.value?.trim() || 'friend';
    const service = form.querySelector('#contact-service')?.value || 'your visit';
    const summaryEl = successBox.querySelector('[data-success-text]');
    if (summaryEl) {
      summaryEl.textContent = `Thanks, ${name}! We've noted your inquiry about ${service}. For same-day appointments or immediate confirmation, please call us directly at (416) 789-3551.`;
    }

    successBox.classList.add('visible');
    form.reset();
    successBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
