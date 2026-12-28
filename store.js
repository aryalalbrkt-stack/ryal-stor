(function () {
  'use strict';

  let supabase = null;
  const DESIGN_KEY = 'ryali_admin_design';
  const STORE_SETTINGS_TABLES = ['store_settings', 'settings'];
  const CART_KEY = 'ryali_store_cart';
  const RECENT_ORDERS_KEY = 'ryali_recent_orders';
  const ORDERS_BADGE_KEY = 'ryali_orders_badge';
  const PHONE_ACCOUNT_KEY = 'ryali_phone_account';
  const CLIENT_SESSION_KEY = 'ryali_client_session';
  const LANGUAGE_KEY = 'ryali_language';
  const THEME_KEY = 'ryali_theme';
  const WHATSAPP_PHONE = '966509993781';
  const PRODUCTS_PAGE_SIZE = 24;
  const currency = new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR' });

  let categories = [];
  let products = [];
  let categoryCounts = {};
  let cart = loadCart();
  let searchText = '';
  let currentRoute = 'home';
  let currentCategoryId = '';
  let currentProductId = '';
  let submitting = false;
  let carouselTimer = null;
  let orderStatusFilter = 'all';
  let customerOrders = [];
  let currentOrderId = '';
  let categoryProducts = [];
  let productsPage = 0;
  let categoryProductsPage = 0;
  let productsHasMore = false;
  let categoryProductsHasMore = false;
  let productsLoading = false;
  let categoryProductsLoading = false;
  let productsRequestVersion = 0;
  let categoryProductsRequestVersion = 0;
  let productsRefreshPending = false;
  let categoryProductsRefreshPending = false;
  let customerOrdersRequestVersion = 0;
  let orderDetailsRequestVersion = 0;
  let searchTimer = null;
  let promoSwitchTimer = null;
  let selectedPickupDay = 0;
  let selectedPickupHour = null;
  let currentSession = null;
  let customerProfile = null;
  let phoneAccount = loadPhoneAccount();
  let clientSession = loadClientSession();
  let orderRealtimeChannel = null;

  const elements = {
    toastContainer: document.getElementById('toastContainer'),
    storeLogo: document.getElementById('storeLogo'),
    storeName: document.getElementById('storeName'),
    storeBranch: document.querySelector('.brand-copy small'),
    authBrandLogo: document.getElementById('authBrandLogo'),
    authBrandName: document.getElementById('authBrandName'),
    loginNoticeModal: document.getElementById('loginNoticeModal'),
    loginNoticeLogo: document.getElementById('loginNoticeLogo'),
    loginNoticeBrandName: document.getElementById('loginNoticeBrandName'),
    loginNoticeContinueBtn: document.getElementById('loginNoticeContinueBtn'),
    searchForm: document.getElementById('searchForm'),
    searchInput: document.getElementById('searchInput'),
    openCartBtn: document.getElementById('openCartBtn'),
    mobileCartBtn: document.getElementById('mobileCartBtn'),
    cartCount: document.getElementById('cartCount'),
    mobileCartCount: document.getElementById('mobileCartCount'),
    promoSection: document.getElementById('promoSection'),
    promoCarousel: document.getElementById('promoCarousel'),
    promoVideo: document.getElementById('promoVideo'),
    ryaliPromoBelowSearch: document.getElementById('ryali-promo-below-search'),
    promoIconsStrip: document.getElementById('promo-icons-strip'),
    promoMediaFrame: document.getElementById('promo-media-frame'),
    promoImagePlayer: document.getElementById('promo-image-player'),
    promoVideoPlayer: document.getElementById('promo-video-player'),
    categoriesList: document.getElementById('categoriesList'),
    allCategoriesGrid: document.getElementById('allCategoriesGrid'),
    categoryProductsGrid: document.getElementById('categoryProductsGrid'),
    categoryProductsLoading: document.getElementById('categoryProductsLoading'),
    loadMoreCategoryProductsBtn: document.getElementById('loadMoreCategoryProductsBtn'),
    categoryProductsEmpty: document.getElementById('categoryProductsEmpty'),
    categoryPageTitle: document.getElementById('categoryPageTitle'),
    productPageDetail: document.getElementById('productPageDetail'),
    viewHome: document.getElementById('view-home'),
    viewCategories: document.getElementById('view-categories'),
    viewCategory: document.getElementById('view-category'),
    viewProduct: document.getElementById('view-product'),
    viewOrders: document.getElementById('view-orders'),
    viewOrderDetails: document.getElementById('view-order-details'),
    viewAuth: document.getElementById('view-auth'),
    viewProfile: document.getElementById('view-profile'),
    viewCart: document.getElementById('view-cart'),
    directAuthForm: document.getElementById('directAuthForm'),
    authIdentity: document.getElementById('authIdentity'),
    phoneAuthForm: document.getElementById('phoneAuthForm'),
    countryCode: document.getElementById('countryCode'),
    authPhone: document.getElementById('authPhone'),
    guestSignInBtn: document.getElementById('guestSignInBtn'),
    authTabButtons: document.querySelectorAll('[data-auth-tab]'),
    profileAccountType: document.getElementById('profileAccountType'),
    profileAccountEmail: document.getElementById('profileAccountEmail'),
    languageButtons: document.querySelectorAll('[data-language]'),
    themeButtons: document.querySelectorAll('[data-theme]'),
    whatsappContactLink: document.getElementById('whatsappContactLink'),
    ordersList: document.getElementById('ordersList'),
    ordersEmpty: document.getElementById('ordersEmpty'),
    ordersBadge: document.getElementById('ordersBadge'),
    orderDetailsPage: document.getElementById('orderDetailsPage'),
    refreshOrdersBtn: document.getElementById('refreshOrdersBtn'),
    browseProductsBtn: document.getElementById('browseProductsBtn'),
    productsGrid: document.getElementById('productsGrid'),
    productsLoading: document.getElementById('productsLoading'),
    loadMoreProductsBtn: document.getElementById('loadMoreProductsBtn'),
    productsEmpty: document.getElementById('productsEmpty'),
    productsEyebrow: document.getElementById('productsEyebrow'),
    productsTitle: document.getElementById('productsTitle'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    cartItems: document.getElementById('cartItems'),
    cartEmpty: document.getElementById('cartEmpty'),
    cartFooter: document.getElementById('cartFooter'),
    cartTotal: document.getElementById('cartTotal'),
    goCheckoutBtn: document.getElementById('goCheckoutBtn'),
    checkoutModal: document.getElementById('checkoutModal'),
    whatsappConfirmModal: document.getElementById('whatsappConfirmModal'),
    whatsappConfirmLink: document.getElementById('whatsappConfirmLink'),
    whatsappDeclineBtn: document.getElementById('whatsappDeclineBtn'),
    cancelOrderModal: document.getElementById('cancelOrderModal'),
    confirmCancelOrderBtn: document.getElementById('confirmCancelOrderBtn'),
    checkoutForm: document.getElementById('checkoutForm'),
    checkoutTotal: document.getElementById('checkoutTotal'),
    submitOrderBtn: document.getElementById('submitOrderBtn'),
    pickupTime: document.getElementById('pickupTime'),
    pickupDayOptions: document.getElementById('pickupDayOptions'),
    pickupHourOptions: document.getElementById('pickupHourOptions')
  };

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

    const translations = {
      ar: {
        branch: 'فرع الدمام',
        allCategories: 'عرض جميع الأقسام',
        allCategoriesTitle: 'جميع الأقسام',
        myOrders: 'طلباتي',
        welcome: 'مرحباً بك',
        login: 'تسجيل الدخول',
        loginButton: 'دخول',
        loginHint: 'أدخل البريد الإلكتروني أو رقم الجوال للدخول مباشرة.',
        emailOrPhone: 'البريد الإلكتروني أو رقم الجوال',
        identityPlaceholder: 'example@email.com أو 05XXXXXXXX',
        profile: 'حسابي',
        customerAccount: 'حساب عميل',
        notSignedIn: 'غير مسجل',
        language: 'اللغة',
        theme: 'المظهر',
        lightTheme: 'الوضع الفاتح',
        darkTheme: 'الوضع الداكن',
        viewOrders: 'عرض طلباتي',
        logout: 'تسجيل الخروج',
        home: 'الرئيسية',
        categories: 'الأقسام',
        cart: 'السلة',
        account: 'حسابي',
        currentOrder: 'طلبك الحالي',
        cartItems: 'منتجات السلة'
      },
      en: {
        branch: 'Dammam Branch',
        allCategories: 'View all categories',
        allCategoriesTitle: 'All Categories',
        myOrders: 'My Orders',
        welcome: 'Welcome',
        login: 'Sign In',
        loginButton: 'Sign In',
        loginHint: 'Enter your email or phone number to sign in directly.',
        emailOrPhone: 'Email or phone number',
        identityPlaceholder: 'example@email.com or 05XXXXXXXX',
        profile: 'My Account',
        customerAccount: 'Customer Account',
        notSignedIn: 'Not signed in',
        language: 'Language',
        theme: 'Appearance',
        lightTheme: 'Light mode',
        darkTheme: 'Dark mode',
        viewOrders: 'View My Orders',
        logout: 'Sign Out',
        home: 'Home',
        categories: 'Categories',
        cart: 'Cart',
        account: 'My Account',
        currentOrder: 'Current Order',
        cartItems: 'Cart Items'
      }
    };

    function applyLanguage(language) {
      const lang = language === 'en' ? 'en' : 'ar';
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.dataset.i18n;
        if (translations[lang][key]) element.textContent = translations[lang][key];
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        const key = element.dataset.i18nPlaceholder;
        if (translations[lang][key]) element.placeholder = translations[lang][key];
      });
      elements.languageButtons.forEach(button => {
        const active = button.dataset.language === lang;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (currentRoute === 'profile') loadCustomerProfile();
    }

    function applyTheme(theme) {
      const value = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.theme = value;
      elements.themeButtons.forEach(button => {
        const active = button.dataset.theme === value;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function applyPreferences() {
      let language = 'ar';
      let theme = 'light';
      try {
        language = localStorage.getItem(LANGUAGE_KEY) || 'ar';
        theme = localStorage.getItem(THEME_KEY) || 'light';
      } catch (error) {
        console.error('[Store] تعذر قراءة تفضيلات العرض', error);
      }
      applyLanguage(language);
      applyTheme(theme);
    }

    function savePreference(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        reportError('savePreference', error, 'تعذر حفظ هذا الإعداد على هذا الجهاز.');
      }
  }

  function toast(message, type = 'success') {
    const element = document.createElement('div');
    element.className = `toast ${type === 'error' ? 'error' : ''}`;
    element.textContent = message;
    elements.toastContainer.appendChild(element);
    setTimeout(() => element.remove(), 4200);
  }

  function showToast(message, type = 'success') {
    toast(message, type);
  }

  window.showToast = showToast;

  function reportError(context, error, userMessage) {
    console.error(`[Store] ${context}`, error);
    showToast(userMessage || 'حدث خطأ غير متوقع. حاول مرة أخرى.', 'error');
  }

  function createSupabaseClient() {
    const config = window.RYALI_CONFIG;
    const missing = [];
    if (!config?.supabaseUrl) missing.push('supabaseUrl');
    if (!config?.supabaseKey) missing.push('supabaseKey');
    if (!window.supabase?.createClient) missing.push('مكتبة Supabase');

    if (missing.length) {
      const error = new Error(`إعداد Supabase غير مكتمل: ${missing.join(', ')}`);
      reportError('createSupabaseClient', error, 'تعذر الاتصال بـ Supabase. تحقق من إعدادات config.js.');
      return false;
    }

    try {
      supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
      return true;
    } catch (error) {
      reportError('createSupabaseClient', error, 'تعذر تهيئة اتصال Supabase. حاول مرة أخرى.');
      return false;
    }
  }

  function mediaSource(media) {
    return media?.url || media?.dataUrl || media?.previewUrl || '';
  }

  function resolvePromoMediaUrl(row) {
    if (row?.media_url) return row.media_url;
    if (!row?.storage_path) return '';

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(row.storage_path);
    return data?.publicUrl || '';
  }

  function isVideoMedia(media, source) {
    const type = String(media?.media_type || '').toLowerCase();
    if (type.includes('video')) return true;
    return /\.(mp4|webm|ogg|mov)(?:$|[?#])/i.test(source);
  }

  function renderPromo(bannerSources, videoSource, name) {
    if (!elements.promoCarousel || !elements.promoVideo || !elements.promoSection) return;
    elements.promoCarousel.innerHTML = '';
    clearInterval(carouselTimer);
    if (bannerSources.length) {
      elements.promoCarousel.innerHTML = bannerSources.map((banner, index) => `
        <div class="promo-slide ${index === 0 ? 'active' : ''}">
          <img src="${esc(banner.src)}" alt="${esc(banner.text || name)}" />
          ${banner.text ? `<span>${esc(banner.text)}</span>` : ''}
        </div>
      `).join('') + `<div class="promo-dots">${bannerSources.map((_, index) =>
        `<button type="button" class="${index === 0 ? 'active' : ''}" data-slide="${index}" aria-label="عرض البنر ${index + 1}"></button>`
      ).join('')}</div>`;
      elements.promoCarousel.querySelectorAll('[data-slide]').forEach(button =>
        button.addEventListener('click', () => showSlide(Number(button.dataset.slide)))
      );
      if (bannerSources.length > 1) {
        carouselTimer = setInterval(() => {
          const current = Number(elements.promoCarousel.querySelector('.promo-slide.active')?.dataset.slide || 0);
          showSlide((current + 1) % bannerSources.length);
        }, 4500);
      }
    }

    if (videoSource) {
      elements.promoVideo.src = videoSource;
      elements.promoVideo.classList.remove('hidden');
    } else {
      elements.promoVideo.removeAttribute('src');
      elements.promoVideo.classList.add('hidden');
    }
    elements.promoSection.classList.toggle('hidden', !bannerSources.length && !videoSource);
  }

  function loadDesign() {
    try {
      const design = JSON.parse(localStorage.getItem(DESIGN_KEY) || '{}');
      return {
        name: design.name || 'ريال البركة',
        branch: design.branch || 'فرع الدمام',
        logo: design.logo && typeof design.logo === 'object'
          ? design.logo
          : { url: design.logo || '', path: '', dataUrl: '' },
        banners: Array.isArray(design.banners) ? design.banners : [],
        video: design.video && typeof design.video === 'object'
          ? design.video
          : { url: design.video || '', path: '', dataUrl: '' }
      };
    } catch (error) {
      console.error('[Store] تعذر قراءة إعدادات المتجر المحلية', error);
      return { name: 'ريال البركة', branch: 'فرع الدمام', logo: {}, banners: [], video: {} };
    }
  }

  function storeSettingsFromRow(row) {
    const source = row?.settings || row?.config || row?.design || row || {};
    const name = source.store_name || source.storeName || source.name || '';
    const branch = source.branch_name || source.branchName || source.branch || '';
    const logo = source.logo_url || source.store_logo_url || source.storeLogoUrl ||
      source.logo || source.store_logo || source.storeLogo || '';
    const logoPath = source.logo_path || source.store_logo_path || source.logoPath ||
      (logo && typeof logo === 'object' ? logo.path : '');
    const logoBucket = source.logo_bucket || source.store_logo_bucket || source.logoBucket ||
      (logo && typeof logo === 'object' ? logo.bucket : '');

    return {
      name: String(name || '').trim(),
      branch: String(branch || '').trim(),
      logo: logo && typeof logo === 'object' ? logo : { url: String(logo || '').trim(), path: '', dataUrl: '' },
      logoPath: String(logoPath || '').trim(),
      logoBucket: String(logoBucket || '').trim()
    };
  }

  function storeSettingsFromRows(rows) {
    const combined = {};
    (Array.isArray(rows) ? rows : [rows]).forEach(row => {
      if (!row) return;
      if (row.key && row.value !== undefined) {
        combined[row.key] = row.value;
        return;
      }
      Object.assign(combined, row.settings || row.config || row.design || row);
    });
    return storeSettingsFromRow(combined);
  }

  function resolveStoreLogo(settings) {
    const directSource = mediaSource(settings.logo);
    if (directSource) return directSource;
    if (!settings.logoPath || !supabase) return '';

    const bucket = settings.logoBucket || 'store-assets';
    const { data } = supabase.storage.from(bucket).getPublicUrl(settings.logoPath);
    return data?.publicUrl || '';
  }

  async function loadStoreSettings() {
    if (!supabase) return;

    for (const table of STORE_SETTINGS_TABLES) {
      try {
        const { data, error } = await supabase
          .schema('public')
          .from(table)
          .select('*')
          .limit(20);
        if (error) throw error;

        const settings = storeSettingsFromRows(data);
        if (!settings.name && !settings.branch && !mediaSource(settings.logo) && !settings.logoPath) {
          continue;
        }

        const cached = loadDesign();
        const merged = {
          ...cached,
          name: settings.name || cached.name,
          branch: settings.branch || cached.branch,
          logo: settings.logo && (mediaSource(settings.logo) || settings.logoPath)
            ? settings.logo
            : cached.logo
        };
        const remoteLogo = resolveStoreLogo(settings);
        if (remoteLogo) merged.logo = { url: remoteLogo, path: '', dataUrl: '' };

        localStorage.setItem(DESIGN_KEY, JSON.stringify(merged));
        renderDesign();
        return;
      } catch (error) {
        console.warn(`[Store] تعذر جلب إعدادات المتجر من ${table}`, error);
      }
    }
  }

  function renderDesign() {
    const design = loadDesign();
    elements.storeName.textContent = design.name;
    if (elements.storeBranch) elements.storeBranch.textContent = design.branch;
    document.title = `${design.name} - ${design.branch}`;
    const logoSource = mediaSource(design.logo) || './icons/icon-192.png';
    renderLogo(elements.storeLogo, logoSource, design.name);
    renderLogo(elements.authBrandLogo, logoSource, design.name);
    renderLogo(elements.loginNoticeLogo, logoSource, design.name);
    if (elements.authBrandName) {
      elements.authBrandName.textContent = `${design.name} - ${design.branch}`;
    }
    if (elements.loginNoticeBrandName) {
      const name = design.name.trim();
      const branch = design.branch.trim();
      elements.loginNoticeBrandName.textContent = name.includes(branch)
        ? name
        : `${name} - ${branch}`;
    }

    const bannerSources = design.banners
      .map(banner => ({ src: mediaSource(banner), text: banner.text || '' }))
      .filter(banner => banner.src);
    renderPromo(bannerSources, mediaSource(design.video), design.name);
  }

  function renderLogo(container, source, alt) {
    if (!container) return;
    container.innerHTML = `<img src="${esc(source)}" alt="${esc(alt)}" />`;
    const logoImage = container.querySelector('img');
    logoImage.addEventListener('error', () => {
      if (logoImage.dataset.fallbackApplied === 'true') {
        container.innerHTML = '<i class="fa-solid fa-store"></i>';
      } else {
        logoImage.dataset.fallbackApplied = 'true';
        logoImage.src = './icons/icon-192.png';
      }
    });
  }

  async function loadPromoMedia() {
    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .schema('public')
        .from('promo_media')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;

      const rows = data || [];
      if (currentRoute !== 'home') return;
      const bannerSources = [];
      let videoSource = '';
      rows.forEach(media => {
        const source = resolvePromoMediaUrl(media);
        if (!source) return;
        if (isVideoMedia(media, source)) {
          if (!videoSource) videoSource = source;
        } else {
          bannerSources.push({
            src: source,
            text: media.title || media.text || media.alt || ''
          });
        }

      });

      if (bannerSources.length || videoSource) {
        renderPromo(bannerSources, videoSource, loadDesign().name);
      } else {
        renderDesign();
      }
      loadRyaliPromoBelowSearch(rows);
    } catch (error) {
      if (currentRoute !== 'home') return;
      renderDesign();
      reportError('loadPromoMedia', error, 'تعذر تحميل الوسائط الترويجية.');
    }
  }

  function promoPlacement(media) {
    return String(media?.placement || media?.position || media?.section || '').toLowerCase();
  }

  function promoMediaType(media) {
    return String(media?.media_type || '').toLowerCase();
  }

  function promoIconSource(media) {
    const value = media?.icon_url || media?.thumbnail_url || media?.preview_url || media?.poster || '';
    return value ? resolvePromoMediaUrl({ media_url: value }) : '';
  }

  function promoMediaLabel(media) {
    return media?.title || media?.text || media?.alt || media?.name || '';
  }

  function findPromoBannerIndex(media, banners) {
    const targetId = media?.target_id || media?.banner_id || media?.related_id;
    const targetSlug = media?.target_slug || media?.banner_slug;
    const targetTitle = media?.target_title || media?.target;
    const matchedIndex = banners.findIndex(banner =>
      (targetId && String(banner.id) === String(targetId)) ||
      (targetSlug && String(banner.slug) === String(targetSlug)) ||
      (targetTitle && String(banner.title || banner.text || banner.alt) === String(targetTitle))
    );
    return matchedIndex >= 0 ? matchedIndex : 0;
  }

  function openPromoVideoPreview(source) {
    let modal = document.getElementById('promoPreviewModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'promoPreviewModal';
      modal.className = 'promo-preview-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'معاينة الفيديو الترويجي');
      modal.innerHTML = `
        <div class="promo-preview-card">
          <button type="button" class="promo-preview-close" aria-label="إغلاق معاينة الفيديو">
            <i class="fa-solid fa-xmark"></i>
          </button>
          <video autoplay muted loop playsinline disablePictureInPicture controlsList="nodownload noplaybackrate noremoteplayback"></video>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('.promo-preview-close').addEventListener('click', () => {
        modal.querySelector('video').pause();
        modal.remove();
      });
      modal.addEventListener('click', event => {
        if (event.target === modal) {
          modal.querySelector('video').pause();
          modal.remove();
        }
      });
    }

    const video = modal.querySelector('video');
    video.src = source;
    video.play().catch(error => console.error('[Store] تعذر تشغيل معاينة الفيديو', error));
  }

  function renderRyaliPromoBelowSearch(rows) {
    if (currentRoute !== 'home') {
      clearPromoMedia();
      return;
    }

    const banners = [];
    const videos = [];

    rows.forEach(media => {
      const source = resolvePromoMediaUrl(media);
      if (!source) return;
      const placement = promoPlacement(media);
      const mediaType = promoMediaType(media);
      const isVideo = placement === 'video' || mediaType === 'video' || isVideoMedia(media, source);

      if (
        placement === 'video' ||
        placement === 'videos' ||
        (placement !== 'banner' && placement !== 'banners' && isVideo)
      ) {
        videos.push({ ...media, source });
      } else {
        banners.push({ ...media, source });
      }
    });

    clearTimeout(promoSwitchTimer);
    elements.promoIconsStrip.classList.add('hidden');
    elements.promoIconsStrip.innerHTML = '';
    const image = banners[0];
    const video = videos[0];
    elements.ryaliPromoBelowSearch.classList.toggle('hidden', !image && !video);
    elements.promoMediaFrame.classList.toggle('hidden', !image && !video);

    if (image) {
      elements.promoImagePlayer.src = image.source;
      elements.promoImagePlayer.alt = promoMediaLabel(image) || 'بنر ترويجي';
    } else {
      elements.promoImagePlayer.removeAttribute('src');
      elements.promoImagePlayer.alt = '';
    }

    if (video) {
      elements.promoVideoPlayer.src = video.source;
      elements.promoVideoPlayer.load();
    } else {
      elements.promoVideoPlayer.removeAttribute('src');
      elements.promoVideoPlayer.load();
    }

    if (image) {
      showPromoImage();
      if (video) {
        promoSwitchTimer = setTimeout(showPromoVideo, 3000);
      }
    } else if (video) {
      showPromoVideo();
    }
  }

  function loadRyaliPromoBelowSearch(rows) {
    renderRyaliPromoBelowSearch(rows || []);
  }

  function clearPromoMedia() {
    clearTimeout(promoSwitchTimer);
    elements.ryaliPromoBelowSearch.classList.add('hidden');
    elements.promoIconsStrip.classList.add('hidden');
    elements.promoMediaFrame.classList.add('hidden');
    elements.promoIconsStrip.innerHTML = '';
    elements.promoImagePlayer.removeAttribute('src');
    elements.promoVideoPlayer.pause();
    elements.promoVideoPlayer.removeAttribute('src');
    elements.promoVideoPlayer.load();
  }

  function showPromoImage() {
    clearTimeout(promoSwitchTimer);
    elements.promoImagePlayer.classList.remove('hidden');
    elements.promoVideoPlayer.classList.add('hidden');
    elements.promoVideoPlayer.pause();
  }

  function showPromoVideo() {
    clearTimeout(promoSwitchTimer);
    if (!elements.promoVideoPlayer.src) return;
    elements.promoImagePlayer.classList.add('hidden');
    elements.promoVideoPlayer.classList.remove('hidden');
    elements.promoVideoPlayer.currentTime = 0;
    elements.promoVideoPlayer.play().catch(() => {
      showPromoImage();
      promoSwitchTimer = setTimeout(showPromoVideo, 3000);
    });
  }

  function handlePromoVideoEnded() {
    if (elements.promoImagePlayer.getAttribute('src')) {
      showPromoImage();
      promoSwitchTimer = setTimeout(showPromoVideo, 3000);
    } else {
      showPromoVideo();
    }
  }

  function showSlide(index) {
    const slides = [...elements.promoCarousel.querySelectorAll('.promo-slide')];
    const dots = [...elements.promoCarousel.querySelectorAll('[data-slide]')];
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle('active', slideIndex === index);
      slide.dataset.slide = String(slideIndex);
    });
    dots.forEach((dot, dotIndex) => dot.classList.toggle('active', dotIndex === index));
  }

  function loadCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch (error) {
      console.error('[Store] تعذر قراءة سلة التسوق', error);
      return [];
    }

  }

  function loadPhoneAccount() {
    try {
      const stored = JSON.parse(localStorage.getItem(PHONE_ACCOUNT_KEY) || 'null');
      return stored && typeof stored.phone === 'string' ? stored : null;
    } catch (error) {
      console.error('[Store] تعذر قراءة حساب الجوال المحلي', error);
      return null;
    }

  }

  function loadClientSession() {
    try {
      const stored = JSON.parse(localStorage.getItem(CLIENT_SESSION_KEY) || 'null');
      return stored && typeof stored.isGuest === 'boolean'
        ? normalizeClientSession(stored)
        : null;
    } catch (error) {
      console.error('[Store] تعذر قراءة جلسة العميل', error);
      return null;
    }
  }

  function saveClientSession(session) {
    clientSession = normalizeClientSession(session);
    try {
      localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(clientSession));
    } catch (error) {
      reportError('saveClientSession', error, 'تم تسجيل الدخول، لكن تعذر حفظ الجلسة على هذا الجهاز.');
    }

  }

  function normalizeEmail(value) {
    return String(value || '').trim().toLowerCase();
  }

  function normalizePhone(value) {
    const digits = String(value || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('966')) return `+${digits}`;
    if (digits.startsWith('0')) return `+966${digits.slice(1)}`;
    return `+966${digits}`;
  }

  function normalizeCustomerIdentifier(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    if (text.includes('@')) return normalizeEmail(text);
    const digits = text.replace(/\D/g, '');
    if (digits.length >= 7) {
      if (text.startsWith('+')) return `+${digits}`;
      return normalizePhone(text);
    }
    return normalizeEmail(text);
  }

  function normalizeClientSession(session) {
    const normalized = { ...session };
    if (normalized.email) normalized.email = normalizeEmail(normalized.email);
    if (normalized.phone) normalized.phone = normalizePhone(normalized.phone);
    if (normalized.identityType === 'email') {
      normalized.customer_identifier = normalized.email || '';
    } else if (normalized.identityType === 'phone') {
      normalized.customer_identifier = normalized.phone || '';
    }
    return normalized;
  }

  function currentCustomerIdentity() {
    const email = normalizeEmail(clientSession?.email);
    const phone = normalizePhone(clientSession?.phone || phoneAccount?.phone);
    const identifier = clientSession?.identityType === 'email'
      ? email
      : clientSession?.identityType === 'phone'
        ? phone
        : normalizeCustomerIdentifier(clientSession?.customer_identifier) || phone;
    return { email, phone, identifier };
  }

  function clearClientSession() {
    clientSession = null;
    try {
      localStorage.removeItem(CLIENT_SESSION_KEY);
    } catch (error) {
      console.error('[Store] تعذر حذف جلسة العميل', error);
    }
  }

  function isGuestClient() {
    return clientSession?.isGuest === true;
  }

  function isRegisteredClient() {
    return Boolean(clientSession && clientSession.isGuest === false);
  }

  function savePhoneAccount(phone) {
    phoneAccount = {
      phone,
      full_name: '',
      email: '',
      default_address: ''
    };
    try {
      localStorage.setItem(PHONE_ACCOUNT_KEY, JSON.stringify(phoneAccount));
    } catch (error) {
      console.error('[Store] تعذر حفظ حساب الجوال المحلي', error);
      showToast('تم تسجيل الدخول، لكن تعذر حفظ بيانات الجوال على هذا الجهاز.', 'error');
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
      console.error('[Store] تعذر حفظ سلة التسوق', error);
      toast('تعذر حفظ السلة على هذا الجهاز.', 'error');
    }
  }

  function cartQuantity(productId) {
    return cart.find(item => item.id === productId)?.qty || 0;
  }

  function cartTotal() {
    return cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  }

  function formatMoney(value) {
    return currency.format(Number(value || 0));
  }

  function formatDate(value) {
    if (!value) return 'غير متوفر';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'غير متوفر';
    return new Intl.DateTimeFormat('ar-SA', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  }

  function formatSaudiDate(value) {
    if (!value) return 'غير متوفر';
    let date;
    const localMatch = typeof value === 'string'
      ? value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2})?$/)
      : null;
    if (localMatch) {
      date = new Date(`${localMatch[1]}:${localMatch[2]?.slice(1) || '00'}+03:00`);
    } else {
      date = new Date(value);
    }
    if (Number.isNaN(date.getTime())) return 'غير متوفر';
    return new Intl.DateTimeFormat('ar-SA', {
      timeZone: 'Asia/Riyadh',
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(date);
  }

  function buildWhatsAppOrderMessage(order, items) {
    const orderReference = order.order_number
      ? `#${order.order_number}`
      : `#${String(order.id || '').slice(0, 8)}`;
    const products = items.map(item =>
      `• ${item.name} × ${Number(item.qty || 0)} — ${Number(item.price || 0).toFixed(2)} ر.س`
    ).join('\n');
    const sentAt = formatSaudiDate(order.sent_at || new Date());
    const pickup = order.pickup_time ? formatSaudiDate(order.pickup_time) : 'غير محدد';
    const notes = String(order.notes || '').trim();

    return [
      '🛍️ *طلب جديد من متجر ريال البركة*',
      '━━━━━━━',
      '🧾 *تفاصيل الطلب*',
      `رقم الطلب: ${orderReference}`,
      `🕒 وقت إرسال الطلب: ${sentAt}`,
      '',
      '👤 *بيانات العميل*',
      `الاسم: ${order.customer_name || 'غير متوفر'}`,
      `📱 الجوال: ${order.phone || 'غير متوفر'}`,
      '',
      '📦 *المنتجات*',
      products,
      '━━━━━━━',
      `💰 الإجمالي النهائي: ${Number(order.total || 0).toFixed(2)} ر.س`,
      '',
      '🏪 *طريقة الاستلام*',
      'استلام من الفرع',
      `⏰ وقت الاستلام: ${pickup}`,
      ...(notes ? ['', `📝 الملاحظات: ${notes}`] : ['', '📝 الملاحظات: لا توجد']),
      '',
      '✨ شكراً لتسوقكم معنا'
    ].join('\n');
  }

  function openWhatsAppOrder(order, items) {
    const message = buildWhatsAppOrderMessage(order, items);
    elements.whatsappConfirmLink.href =
      `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    elements.whatsappConfirmLink.addEventListener('click', () => {
      if (order?.id && supabase) {
        supabase
          .from('orders')
          .update({ whatsapp_sent: true })
          .eq('id', order.id)
          .then(({ error }) => {
            if (error) console.warn('[Store] تعذر تحديث whatsapp_sent', error);
          });
      }
    }, { once: true });
    openModal(elements.whatsappConfirmModal);
  }

  function loadRecentOrders() {
    try {
      const stored = JSON.parse(localStorage.getItem(RECENT_ORDERS_KEY) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch (error) {
      console.error('[Store] تعذر قراءة الطلبات المحفوظة محلياً', error);
      return [];
    }

  }

  function updateRecentOrderStatus(orderId, status) {
    const recent = loadRecentOrders();
    const next = recent.map(order =>
      String(order.id) === String(orderId)
        ? { ...order, status: normalizeOrderStatus(status) }
        : order
    );
    try {
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
    } catch (error) {
      console.error('[Store] تعذر تحديث حالة الطلب المحلية', error);
    }
  }

  function saveRecentOrder(order, items) {
    const recent = loadRecentOrders();
    const snapshot = {
      id: order.id,
      order_number: order.order_number || null,
      created_at: order.created_at || new Date().toISOString(),
      pickup_time: order.pickup_time || '',
      status: normalizeOrderStatus(order.status),
      total: Number(order.total || 0),
      customer_name: order.customer_name || '',
      phone: order.phone || '',
      notes: order.notes || '',
      email: order.email || '',
      user_id: order.user_id || '',
      items: items.map(item => ({
        name: item.name,
        qty: item.qty,
        price: item.price,
        product_id: item.product_id || item.id || '',
        image_url: item.image_url || ''
      }))
    };
    const next = [snapshot, ...recent.filter(item => item.id !== snapshot.id)].slice(0, 50);
    try {
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
      localStorage.setItem(ORDERS_BADGE_KEY, '1');
      elements.ordersBadge.classList.remove('hidden');
    } catch (error) {
      console.error('[Store] تعذر حفظ الطلب المحلي', error);
      reportError('saveRecentOrder', error, 'تم إرسال الطلب، لكن تعذر حفظ نسخته على هذا الجهاز.');
    }
  }

  function loadOrdersBadge() {
    try {
      elements.ordersBadge.classList.toggle('hidden', localStorage.getItem(ORDERS_BADGE_KEY) !== '1');
    } catch (error) {
      console.error('[Store] تعذر قراءة تنبيه الطلبات', error);
    }
  }

  function clearOrdersBadge() {
    elements.ordersBadge.classList.add('hidden');
    try {
      localStorage.removeItem(ORDERS_BADGE_KEY);
    } catch (error) {
      console.error('[Store] تعذر مسح تنبيه الطلبات', error);
    }
  }

  function renderCartCount() {
    const count = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
    elements.cartCount.textContent = String(count);
    elements.mobileCartCount.textContent = String(count);
  }

  function addToCart(product, quantity = 1) {
    if (!product.is_available || Number(product.stock) <= 0) {
      toast('هذا المنتج غير متوفر حالياً.', 'error');
      return;
    }
    const existing = cart.find(item => item.id === product.id);
    const maxStock = Number(product.stock);
    const nextQty = Math.min(maxStock, (existing?.qty || 0) + Number(quantity));
    if (existing) existing.qty = nextQty;
    else cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price || 0),
      image_url: product.image_url || '',
      stock: maxStock,
      qty: nextQty
    });
    saveCart();
    renderCart();
    toast(`تمت إضافة ${product.name} إلى السلة.`);
  }

  function updateCartQuantity(productId, quantity) {
    const item = cart.find(entry => entry.id === productId);
    if (!item) return;
    item.qty = Math.max(1, Math.min(Number(item.stock || 1), Number(quantity)));
    saveCart();
    renderCart();
  }

  function removeCartItem(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    renderCart();
  }

  function renderCart() {
    renderCartCount();
    elements.cartTotal.textContent = formatMoney(cartTotal());
    elements.checkoutTotal.textContent = formatMoney(cartTotal());
    elements.cartItems.innerHTML = cart.map(item => `
      <article class="cart-item">
        ${item.image_url
          ? `<img src="${esc(item.image_url)}" alt="${esc(item.name)}" />`
          : '<div class="cart-item-placeholder"><i class="fa-solid fa-box"></i></div>'}
        <div>
          <div class="cart-item-head">
            <strong>${esc(item.name)}</strong>
            <button class="remove-button" type="button" data-remove-cart="${esc(item.id)}" aria-label="حذف ${esc(item.name)}">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
          <div class="cart-item-actions">
            <div class="mini-quantity">
              <button type="button" data-cart-minus="${esc(item.id)}" aria-label="إنقاص الكمية">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-plus="${esc(item.id)}" aria-label="زيادة الكمية">+</button>
            </div>
            <strong>${formatMoney(Number(item.price) * item.qty)}</strong>
          </div>
        </div>
      </article>
    `).join('');
    elements.cartEmpty.classList.toggle('hidden', cart.length > 0);
    elements.cartFooter.classList.toggle('hidden', cart.length === 0);
    elements.cartItems.querySelectorAll('[data-remove-cart]').forEach(button =>
      button.addEventListener('click', () => removeCartItem(button.dataset.removeCart))
    );
    elements.cartItems.querySelectorAll('[data-cart-minus]').forEach(button =>
      button.addEventListener('click', () => {
        const item = cart.find(entry => entry.id === button.dataset.cartMinus);
        if (item) updateCartQuantity(item.id, item.qty - 1);
      })
    );
    elements.cartItems.querySelectorAll('[data-cart-plus]').forEach(button =>
      button.addEventListener('click', () => {
        const item = cart.find(entry => entry.id === button.dataset.cartPlus);
        if (item) updateCartQuantity(item.id, item.qty + 1);
      })
    );
  }

  function openCart() {
    navigateTo('cart');
  }

  function openModal(modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function categoryActive(category) {
    return category.is_active ?? category.active ?? true;
  }

  function productAvailable(product) {
    return product.is_available !== false && Number(product.stock || 0) > 0;
  }

  function activeCategories() {
    return categories
      .filter(categoryActive)
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  }

  function categoryProductCount(categoryId) {
    return categoryCounts[categoryId] || 0;
  }

  function renderCategories() {
    const visibleCategories = activeCategories();
    elements.categoriesList.innerHTML = `
      <button type="button" class="category-card" data-category-route="categories">
        <span>جميع الأقسام</span>
      </button>
    ` + visibleCategories.map(category => `
      <button type="button" class="category-card" data-category-route="${esc(category.id)}">
        <span>${esc(category.name)}</span>
      </button>
    `).join('');
    elements.categoriesList.querySelectorAll('[data-category-route]').forEach(button =>
      button.addEventListener('click', () => {
        navigateTo(button.dataset.categoryRoute === 'categories'
          ? 'categories'
          : `category/${button.dataset.categoryRoute}`);
      })
    );
  }

  function renderAllCategories() {
    elements.allCategoriesGrid.innerHTML = activeCategories().map(category => `
      <button type="button" class="all-category-card" data-category-route="${esc(category.id)}">
        ${category.image_url
          ? `<img src="${esc(category.image_url)}" alt="${esc(category.name)}" />`
          : '<span class="category-placeholder"><i class="fa-solid fa-layer-group"></i></span>'}
        <span class="all-category-copy">
          <strong>${esc(category.name)}</strong>
          <small>${categoryProductCount(category.id)} منتج</small>
        </span>
        <i class="fa-solid fa-chevron-left"></i>
      </button>
    `).join('');
    elements.allCategoriesGrid.querySelectorAll('[data-category-route]').forEach(button =>
      button.addEventListener('click', () => navigateTo(`category/${button.dataset.categoryRoute}`))
    );
  }

  function productCard(product) {
    const available = productAvailable(product);
    return `
      <article class="product-card">
        <button class="product-image-button" type="button" data-view-product="${esc(product.id)}">
          ${product.image_url
            ? `<img class="product-image" src="${esc(product.image_url)}" alt="${esc(product.name)}" />`
            : '<div class="product-placeholder"><i class="fa-solid fa-box"></i></div>'}
        </button>
        <div class="product-body">
          <button class="product-name-button" type="button" data-view-product="${esc(product.id)}">
            <h3>${esc(product.name)}</h3>
          </button>
          <div class="product-meta">
            <span class="product-price">${formatMoney(product.price)} / ${esc(product.unit || 'حبة')}</span>
            <span class="stock-badge ${available ? '' : 'out'}">${available ? `متوفر (${product.stock})` : 'غير متوفر'}</span>
          </div>
          <button class="add-button" type="button" data-add-product="${esc(product.id)}" ${available ? '' : 'disabled'}>
            <i class="fa-solid fa-bag-shopping"></i> أضف للسلة
          </button>
        </div>
      </article>
    `;
  }

  function findProductById(id) {
    return products.find(item => item.id === id) ||
      categoryProducts.find(item => item.id === id);
  }

  function bindProductGrid(container) {
    container.querySelectorAll('[data-view-product]').forEach(button =>
      button.addEventListener('click', () => navigateTo(`product/${button.dataset.viewProduct}`))
    );
    container.querySelectorAll('[data-add-product]').forEach(button =>
      button.addEventListener('click', () => {
        const product = findProductById(button.dataset.addProduct);
        if (product) addToCart(product);
      })
    );
  }

  function renderProducts() {
    const query = searchText.trim();
    elements.productsEyebrow.textContent = query ? 'نتائج البحث' : 'كل المنتجات';
    elements.productsTitle.textContent = query ? `البحث عن: ${searchText}` : 'المنتجات المتوفرة';
    elements.clearFiltersBtn.classList.toggle('hidden', !query);
    elements.productsGrid.innerHTML = products.map(productCard).join('');
    elements.productsEmpty.classList.toggle('hidden', products.length > 0);
    elements.productsGrid.classList.toggle('hidden', products.length === 0);
    elements.loadMoreProductsBtn.classList.toggle('hidden', !productsHasMore);
    bindProductGrid(elements.productsGrid);
  }

  function productsSearchQuery(query) {
    const term = String(query || '').trim().replace(/[,%()]/g, ' ');
    if (!term) return null;
    return `name.ilike.%${term}%,sku.ilike.%${term}%,description.ilike.%${term}%`;
  }

  async function loadProductsPage(reset = false) {
    if (productsLoading) {
      if (reset) productsRefreshPending = true;
      return;
    }
    const requestVersion = ++productsRequestVersion;
    const from = reset ? 0 : productsPage * PRODUCTS_PAGE_SIZE;
    productsLoading = true;
    elements.productsLoading.classList.remove('hidden');
    elements.loadMoreProductsBtn.disabled = true;
    try {
      let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .eq('is_available', true)
        .gt('stock', 0)
        .order('id', { ascending: true })
        .range(from, from + PRODUCTS_PAGE_SIZE - 1);
      const search = productsSearchQuery(searchText);
      if (search) query = query.or(search);
      const { data, error, count } = await query;
      if (error) throw error;
      const pageProducts = (data || []).filter(productAvailable);
      if (requestVersion !== productsRequestVersion) return;
      products = reset ? pageProducts : [...products, ...pageProducts];
      productsPage = reset ? 1 : productsPage + 1;
      productsHasMore = count === null
        ? pageProducts.length === PRODUCTS_PAGE_SIZE
        : from + pageProducts.length < count;
      renderProducts();
    } catch (error) {
      reportError('loadProductsPage', error, 'تعذر تحميل المنتجات. حاول مرة أخرى.');
    } finally {
      productsLoading = false;
      elements.productsLoading.classList.add('hidden');
      elements.loadMoreProductsBtn.disabled = false;
      if (productsRefreshPending) {
        productsRefreshPending = false;
        loadProductsPage(true);
      }
    }
  }

  async function loadCategoryProductsPage(reset = false) {
    if (categoryProductsLoading) {
      if (reset) categoryProductsRefreshPending = true;
      return;
    }
    const requestVersion = ++categoryProductsRequestVersion;
    const from = reset ? 0 : categoryProductsPage * PRODUCTS_PAGE_SIZE;
    categoryProductsLoading = true;
    elements.categoryProductsLoading.classList.remove('hidden');
    elements.loadMoreCategoryProductsBtn.disabled = true;
    try {
      let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .eq('category_id', currentCategoryId)
        .eq('is_available', true)
        .gt('stock', 0)
        .order('id', { ascending: true })
        .range(from, from + PRODUCTS_PAGE_SIZE - 1);
      const search = productsSearchQuery(searchText);
      if (search) query = query.or(search);
      const { data, error, count } = await query;
      if (error) throw error;
      const pageProducts = (data || []).filter(productAvailable);
      if (requestVersion !== categoryProductsRequestVersion) return;
      categoryProducts = reset ? pageProducts : [...categoryProducts, ...pageProducts];
      categoryProductsPage = reset ? 1 : categoryProductsPage + 1;
      categoryProductsHasMore = count === null
        ? pageProducts.length === PRODUCTS_PAGE_SIZE
        : from + pageProducts.length < count;
      renderCategoryPage();
    } catch (error) {
      reportError('loadCategoryProductsPage', error, 'تعذر تحميل منتجات القسم. حاول مرة أخرى.');
    } finally {
      categoryProductsLoading = false;
      elements.categoryProductsLoading.classList.add('hidden');
      elements.loadMoreCategoryProductsBtn.disabled = false;
      if (categoryProductsRefreshPending) {
        categoryProductsRefreshPending = false;
        loadCategoryProductsPage(true);
      }
    }
  }

  function renderCategoryPage() {
    const category = categories.find(item => item.id === currentCategoryId);
    elements.categoryPageTitle.textContent = category?.name || 'القسم';
    elements.categoryProductsGrid.innerHTML = categoryProducts.map(productCard).join('');
    elements.categoryProductsEmpty.classList.toggle('hidden', categoryProducts.length > 0);
    elements.categoryProductsGrid.classList.toggle('hidden', categoryProducts.length === 0);
    elements.loadMoreCategoryProductsBtn.classList.toggle('hidden', !categoryProductsHasMore);
    bindProductGrid(elements.categoryProductsGrid);
  }

  async function renderProductPage() {
    let product = findProductById(currentProductId);
    if (!product && supabase) {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', currentProductId)
          .maybeSingle();
        if (error) throw error;
        product = data;
        if (product) products.push(product);
      } catch (error) {
        reportError('renderProductPage', error, 'تعذر تحميل تفاصيل المنتج.');
      }
    }
    if (!product) {
      elements.productPageDetail.innerHTML = '<div class="empty-state"><strong>المنتج غير متوفر</strong></div>';
      return;
    }
    const stock = Number(product.stock || 0);
    const available = productAvailable(product);
    elements.productPageDetail.innerHTML = `
      <div class="product-page-layout">
        ${product.image_url
          ? `<img class="product-page-image" src="${esc(product.image_url)}" alt="${esc(product.name)}" />`
          : '<div class="product-page-image product-placeholder"><i class="fa-solid fa-box"></i></div>'}
        <div class="product-page-copy">
          <span class="detail-sku">SKU: ${esc(product.sku || 'غير متوفر')}</span>
          <h2>${esc(product.name)}</h2>
          <div class="detail-price">${formatMoney(product.price)} <small>/ ${esc(product.unit || 'حبة')}</small></div>
          <span class="detail-stock ${available ? '' : 'out'}">${available ? `متوفر - الكمية المتاحة: ${stock}` : 'غير متوفر حالياً'}</span>
          <p>${esc(product.description || 'لا يوجد وصف لهذا المنتج.')}</p>
          <div class="quantity-control">
            <button type="button" id="detailMinus" ${available ? '' : 'disabled'}>−</button>
            <input id="detailQuantity" type="number" min="1" max="${stock}" value="1" ${available ? '' : 'disabled'} />
            <button type="button" id="detailPlus" ${available ? '' : 'disabled'}>+</button>
          </div>
          <button id="detailAddBtn" class="primary-button" type="button" ${available ? '' : 'disabled'}>
            <i class="fa-solid fa-bag-shopping"></i> أضف للسلة
          </button>
        </div>
      </div>
    `;
    const quantityInput = document.getElementById('detailQuantity');
    document.getElementById('detailMinus').addEventListener('click', () =>
      quantityInput.value = String(Math.max(1, Number(quantityInput.value) - 1))
    );
    document.getElementById('detailPlus').addEventListener('click', () =>
      quantityInput.value = String(Math.min(stock, Number(quantityInput.value) + 1))
    );
    document.getElementById('detailAddBtn').addEventListener('click', () => {
      addToCart(product, Math.max(1, Math.min(stock, Number(quantityInput.value) || 1)));
    });
  }

  function isAnonymousSession(session) {
    return session?.user?.is_anonymous === true ||
      session?.user?.app_metadata?.provider === 'anonymous';
  }

  function fillCheckoutFromProfile() {
    if (!customerProfile) return;
    if (customerProfile.full_name) elements.checkoutForm.customer_name.value = customerProfile.full_name;
    if (customerProfile.phone) elements.checkoutForm.phone.value = customerProfile.phone;
  }

  function loadCustomerProfile() {
    const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
    const labels = translations[lang];
    if (!clientSession) {
      elements.profileAccountType.textContent = labels.customerAccount;
      elements.profileAccountEmail.textContent = labels.notSignedIn;
      return;
    }
    const identity = clientSession.email || clientSession.phone || phoneAccount?.phone || '';
    const name = clientSession.name || clientSession.full_name || '';
    elements.profileAccountType.textContent = name || (clientSession.identityType === 'phone'
      ? (lang === 'en' ? 'Customer Account by Phone' : 'حساب عميل برقم الجوال')
      : labels.customerAccount);
    elements.profileAccountEmail.textContent = identity || (lang === 'en'
      ? 'No contact details'
      : 'لا توجد بيانات تواصل');
    customerProfile = {
      full_name: name,
      phone: clientSession.phone || phoneAccount?.phone || '',
      email: clientSession.email || '',
      default_address: ''
    };
    fillCheckoutFromProfile();
  }

  function signInDirect() {
    const identity = elements.authIdentity.value.trim();
    if (!identity) {
      showToast('يرجى إدخال البريد الإلكتروني أو رقم الجوال.', 'error');
      return;
    }

    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity)) {
      saveClientSession({ identityType: 'email', email: identity, isGuest: false });
      completeSignIn('تم تسجيل الدخول بنجاح.');
      return;
    }

    const digits = identity.replace(/[^\d]/g, '');
    const localDigits = digits.replace(/^0+/, '');
    const phone = digits.startsWith('966') ? `+${digits}` : `+966${localDigits}`;
    if (!/^\+9665\d{8}$/.test(phone)) {
      showToast('أدخل بريدًا إلكترونيًا صحيحًا أو رقم جوال سعودي مثل 05XXXXXXXX.', 'error');
      return;
    }
    savePhoneAccount(phone);
    saveClientSession({ identityType: 'phone', phone, isGuest: false });
    completeSignIn('تم تسجيل الدخول بنجاح.');
  }

  function signInPhone() {
    const countryCode = elements.countryCode.value;
    const digits = elements.authPhone.value.trim().replace(/[^\d]/g, '');
    const localDigits = digits.replace(/^0+/, '');
    const phone = `+${countryCode.slice(1)}${localDigits}`;

    if (countryCode === '+966') {
      if (!/^\+9665\d{8}$/.test(phone)) {
        showToast('أدخل رقم جوال سعودي صحيح مثل 05XXXXXXXX.', 'error');
        return;
      }
    } else if (!/^\+\d{7,12}$/.test(phone)) {
      showToast('أدخل رقم الجوال بشكل صحيح.', 'error');
      return;
    }

    savePhoneAccount(phone);
    saveClientSession({ identityType: 'phone', phone, isGuest: false });
    completeSignIn('تم تسجيل الدخول بنجاح.');
  }

  function signInAsGuest() {
    saveClientSession({ identityType: 'guest', isGuest: true });
    completeSignIn('تم الدخول كزائر. يمكن تصفح المتجر، ولا يمكن إتمام الطلب.');
  }

  function completeSignIn(message) {
    showToast(message);
    navigateTo('profile');
    openModal(elements.loginNoticeModal);
  }

  function activateAuthTab(tab) {
    elements.authTabButtons.forEach(button => {
      const active = button.dataset.authTab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    elements.directAuthForm.classList.toggle('hidden', tab !== 'email');
    elements.phoneAuthForm.classList.toggle('hidden', tab !== 'phone');
  }

  async function signOutCustomer() {
    currentSession = null;
    customerProfile = null;
    phoneAccount = null;
    clearClientSession();
    try {
      localStorage.removeItem(PHONE_ACCOUNT_KEY);
    } catch (error) {
      console.error('[Store] تعذر حذف حساب الجوال المحلي', error);
    }
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      } catch (error) {
        reportError('signOutCustomer', error, 'تم تسجيل الخروج محلياً، لكن تعذر إنهاء جلسة Supabase.');
      }
    }
    toast('تم تسجيل الخروج.');
    navigateTo('auth');
  }

  function orderStatusMeta(status) {
    const normalizedStatus = normalizeOrderStatus(status);
    const statuses = {
      new: { label: 'قيد المراجعة', cls: 'status-new' },
      preparing: { label: 'قيد التجهيز', cls: 'status-preparing' },
      ready: { label: 'جاهز للاستلام', cls: 'status-ready' },
      completed: { label: 'مكتمل', cls: 'status-completed' },
      cancelled: { label: 'ملغي', cls: 'status-cancelled' }
    };
    return statuses[normalizedStatus] || { label: status || 'جديد', cls: 'status-new' };
  }

  function normalizeOrderStatus(status) {
    const value = String(status || '').trim().toLowerCase();
    const aliases = {
      canceled: 'cancelled',
      cancelled: 'cancelled',
      ملغي: 'cancelled',
      ملغى: 'cancelled',
      ready_for_pickup: 'ready',
      ready_to_pickup: 'ready',
      ready_for_delivery: 'ready',
      'جاهز للتسليم': 'ready',
      'جاهز للاستلام': 'ready'
    };
    return aliases[value] || value || 'new';
  }

  function normalizeOrderRecord(order) {
    return {
      ...order,
      status: normalizeOrderStatus(order.status),
      cancel_reason: order.cancel_reason || order.cancellation_reason || ''
    };
  }

  function formatPickupTime(value) {
    if (!value) return 'غير متوفر';
    const localMatch = typeof value === 'string'
      ? value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2})?$/)
      : null;
    const date = localMatch
      ? new Date(`${localMatch[1]}:${localMatch[2]?.slice(1) || '00'}+03:00`)
      : new Date(value);
    if (Number.isNaN(date.getTime())) return 'غير متوفر';
    return new Intl.DateTimeFormat('ar-SA', {
      timeZone: 'Asia/Riyadh',
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(date);
  }

  function orderNumber(order) {
    return order.order_number ? `#${order.order_number}` : `#${String(order.id || '').slice(0, 8)}`;
  }

  function findCustomerOrder(orderId) {
    return customerOrders.find(order => String(order.id) === String(orderId));
  }

  function orderItemImage(item) {
    const directImage = item.image_url || item.product_image_url || item.image;
    if (directImage) return directImage;
    const productId = item.product_id || item.id;
    const product = products.find(entry =>
      String(entry.id) === String(productId) ||
      String(entry.name || '').trim() === String(item.name || '').trim()
    );
    return product?.image_url || '';
  }

  function resolveProductImageUrl(imageUrl) {
    const value = String(imageUrl || '').trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) return value;
    if (!supabase?.storage) return value;
    const path = value.replace(/^\/+/, '');
    const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
    return data?.publicUrl || value;
  }

  async function loadOrderDetailsFromSupabase(orderId) {
    if (!supabase || !orderId) return;
    const requestVersion = ++orderDetailsRequestVersion;
    const existingOrder = customerOrders.find(order =>
      String(order.id) === String(orderId)
    );
    if (existingOrder?.source === 'prep_orders') return;
    try {
      await ensureSupabaseSession();
      const { data: remoteOrder, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();
      if (orderError) throw orderError;
      if (!remoteOrder) return;
      const latestOrder = customerOrders.find(order =>
        String(order.id) === String(orderId)
      );
      if (latestOrder?.source === 'prep_orders') return;

      const { data: orderItems, error: orderItemsError } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);
      if (orderItemsError) throw orderItemsError;

      const productIds = [...new Set((orderItems || [])
        .map(item => item.product_id)
        .filter(Boolean))];
      let productImages = {};
      if (productIds.length) {
        const { data: productRows, error: productsError } = await supabase
          .from('products')
          .select('id,image_url')
          .in('id', productIds);
        if (productsError) throw productsError;
        productImages = Object.fromEntries((productRows || []).map(product => [
          String(product.id),
          resolveProductImageUrl(product.image_url)
        ]));
      }

      const items = (orderItems || []).map(item => ({
        product_id: item.product_id,
        name: item.product_name_snapshot || 'منتج',
        qty: Number(item.quantity || 0),
        price: Number(item.unit_price_snapshot || 0),
        line_total: Number(item.line_total || 0),
        image_url: productImages[String(item.product_id)] || ''
      }));
      const normalizedOrder = normalizeOrderRecord({
        ...remoteOrder,
        total: remoteOrder.total_amount ?? remoteOrder.total ?? 0,
        phone: remoteOrder.customer_phone || '',
        email: remoteOrder.customer_email || '',
        customer_identifier: remoteOrder.customer_identifier || '',
        items
      });
      if (requestVersion !== orderDetailsRequestVersion) return;
      const currentOrder = customerOrders.find(order =>
        String(order.id) === String(orderId)
      );
      if (currentOrder?.source === 'prep_orders') return;
      customerOrders = [
        { ...currentOrder, ...normalizedOrder },
        ...customerOrders.filter(order => String(order.id) !== String(orderId))
      ];
      if (currentRoute === 'order-details') renderOrderDetails();
    } catch (error) {
      reportError(
        'loadOrderDetailsFromSupabase',
        error,
        'تعذر تحميل عناصر الطلب من Supabase. تظهر البيانات المحفوظة على هذا الجهاز.'
      );
    }
  }

  function orderTimeline(status, cancelReason) {
    const steps = [
      { key: 'new', label: 'تم استلام الطلب', detail: 'جديد / قيد المراجعة' },
      { key: 'preparing', label: 'قيد التجهيز', detail: 'جارٍ تجهيز منتجاتك' },
      { key: 'ready', label: 'جاهز للاستلام', detail: 'طلبك جاهز لاستلامه' },
      { key: 'completed', label: 'مكتمل', detail: 'تم استلام الطلب بنجاح' }
    ];
    const normalizedStatus = normalizeOrderStatus(status);
    const currentIndex = steps.findIndex(step => step.key === normalizedStatus);
    const cancelled = normalizedStatus === 'cancelled';
    return `
      ${cancelled ? `
        <div class="order-cancelled-banner">
          <i class="fa-solid fa-ban"></i>
          <div>
            <strong>تم إلغاء الطلب</strong>
            <span>${esc(cancelReason || 'لم يعد هذا الطلب ضمن مسار التجهيز.')}</span>
          </div>
        </div>
      ` : ''}
      <ol class="order-timeline ${cancelled ? 'cancelled' : ''}">
        ${steps.map((step, index) => {
          const complete = !cancelled && currentIndex > index;
          const current = !cancelled && currentIndex === index;
          return `
            <li class="${complete ? 'complete' : ''} ${current ? 'current' : ''}">
              <span class="timeline-marker">
                <i class="fa-solid ${complete ? 'fa-check' : current ? 'fa-circle' : 'fa-circle'}"></i>
              </span>
              <div><strong>${esc(step.label)}</strong><small>${esc(step.detail)}</small></div>
            </li>
          `;
        }).join('')}
      </ol>
    `;
  }

  function renderOrderDetails() {
    const order = findCustomerOrder(currentOrderId);
    if (!order) {
      elements.orderDetailsPage.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-clipboard-list"></i>
          <strong>تعذر العثور على هذا الطلب</strong>
          <span>ارجع إلى طلباتي ثم اختر الطلب مرة أخرى.</span>
        </div>
      `;
      return;
    }
    const normalizedStatus = normalizeOrderStatus(order.status);
    const status = orderStatusMeta(normalizedStatus);
    const items = Array.isArray(order.items) ? order.items : [];
    const canCancel = !['ready', 'completed', 'cancelled'].includes(normalizedStatus);
    const pickupReminder = ['preparing', 'ready'].includes(normalizedStatus)
      ? `
        <div class="pickup-reminder">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <strong>تنبيه: يجب استلام الطلب في الوقت المحدد الذي قمت بتحديده. في حال التأخر عن الموعد المحدد سيتم إلغاء الطلب.</strong>
        </div>
      `
      : '';
    elements.orderDetailsPage.innerHTML = `
      <article class="order-details-card">
        <div class="order-details-head">
          <div>
            <span class="eyebrow">طلب ${esc(orderNumber(order))}</span>
            <h2>تفاصيل الطلب</h2>
          </div>
          <span class="order-status ${status.cls}">${esc(status.label)}</span>
        </div>
        <div class="order-details-info">
          <div><span>رقم الطلب</span><strong>${esc(orderNumber(order))}</strong></div>
          <div><span>وقت الإنشاء</span><strong>${esc(formatDate(order.created_at))}</strong></div>
          <div class="order-pickup-time"><span>وقت الاستلام المحدد</span><strong>${esc(formatPickupTime(order.pickup_time))}</strong></div>
          <div><span>اسم العميل</span><strong>${esc(order.customer_name || 'غير متوفر')}</strong></div>
          <div><span>رقم الجوال</span><strong>${esc(order.phone || 'غير متوفر')}</strong></div>
          <div class="order-notes"><span>الملاحظات</span><strong>${esc(order.notes || 'لا توجد ملاحظات')}</strong></div>
        </div>
        ${pickupReminder}
      </article>

      <article class="order-details-card">
        <div class="order-section-heading">
          <div><span class="eyebrow">حالة الطلب</span><h2>مسار متابعة الطلب</h2></div>
        </div>
        ${orderTimeline(normalizedStatus, order.cancel_reason)}
      </article>

      <article class="order-details-card">
        <div class="order-section-heading">
          <div><span class="eyebrow">المنتجات</span><h2>تفاصيل المنتجات</h2></div>
        </div>
        <div class="order-detail-items">
          ${items.length ? items.map(item => {
            const image = orderItemImage(item);
            const qty = Number(item.qty || 0);
            const price = Number(item.price || 0);
            const lineTotal = Number(item.line_total ?? price * qty);
            return `
              <div class="order-detail-item">
                ${image
                  ? `<img src="${esc(image)}" alt="${esc(item.name)}" />`
                  : '<div class="order-detail-placeholder"><i class="fa-solid fa-box"></i></div>'}
                <div class="order-detail-item-copy">
                  <strong>${esc(item.name || 'منتج')}</strong>
                  <span>الكمية: ${qty} × ${formatMoney(price)}</span>
                </div>
                <strong class="order-detail-item-total">${formatMoney(lineTotal)}</strong>
              </div>
            `;
          }).join('') : '<div class="order-detail-empty">لا توجد عناصر محفوظة لهذا الطلب.</div>'}
        </div>
        <div class="order-detail-grand-total">
          <span>الإجمالي النهائي</span>
          <strong>${formatMoney(order.total)}</strong>
        </div>
      </article>

      ${canCancel ? `
        <button id="cancelOrderBtn" class="danger-button order-cancel-button" type="button">
          <i class="fa-solid fa-ban"></i> إلغاء الطلب
        </button>
      ` : ''}
    `;
  }

  function openCancelOrderModal() {
    const order = findCustomerOrder(currentOrderId);
    const normalizedStatus = normalizeOrderStatus(order.status);
    if (!order || ['ready', 'completed', 'cancelled'].includes(normalizedStatus)) return;
    openModal(elements.cancelOrderModal);
  }

  async function cancelCustomerOrder() {
    const order = findCustomerOrder(currentOrderId);
    const normalizedStatus = normalizeOrderStatus(order.status);
    if (!order || ['ready', 'completed', 'cancelled'].includes(normalizedStatus)) return;
    elements.confirmCancelOrderBtn.disabled = true;
    elements.confirmCancelOrderBtn.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ الإلغاء...';
    try {
      if (supabase) {
        const updates = order.prep_order_id
          ? [
              supabase
                .from('orders')
                .update({ status: 'cancelled' })
                .eq('id', order.id),
              supabase
                .from('prep_orders')
                .update({ status: 'cancelled' })
                .eq('id', order.prep_order_id)
            ]
          : [
              supabase
                .from('prep_orders')
                .update({ status: 'cancelled' })
                .eq('id', order.id)
            ];
        const results = await Promise.all(updates);
        const updateError = results.find(result => result.error)?.error;
        if (updateError) throw updateError;
      }
      customerOrders = customerOrders.map(entry =>
        String(entry.id) === String(order.id)
          ? { ...entry, status: 'cancelled' }
          : entry
      );
      updateRecentOrderStatus(order.id, 'cancelled');
      renderOrders();
      renderOrderDetails();
      closeModal(elements.cancelOrderModal);
      toast('تم إلغاء الطلب بنجاح.');
    } catch (error) {
      reportError('cancelCustomerOrder', error, 'تعذر إلغاء الطلب. حاول مرة أخرى.');
    } finally {
      elements.confirmCancelOrderBtn.disabled = false;
      elements.confirmCancelOrderBtn.innerHTML =
        '<i class="fa-solid fa-check"></i> تأكيد الإلغاء';
    }
  }

  function renderOrders() {
    const filtered = customerOrders.filter(order =>
      orderStatusFilter === 'all' ||
      normalizeOrderStatus(order.status) === orderStatusFilter
    );
    elements.ordersList.innerHTML = filtered.map(order => {
      const status = orderStatusMeta(order.status);
      const items = Array.isArray(order.items) ? order.items : [];
      return `
        <article class="order-card" data-order-id="${esc(order.id)}" role="button" tabindex="0"
          aria-label="عرض تفاصيل طلب ${esc(orderNumber(order))}">
          <div class="order-card-head">
            <div>
              <strong>طلب ${esc(orderNumber(order))}</strong>
              <small>تم الإنشاء: ${esc(formatDate(order.created_at))}</small>
            </div>
            <span class="order-status ${status.cls}">${esc(status.label)}</span>
          </div>
          <div class="order-meta">
            <span><i class="fa-solid fa-clock"></i> الاستلام: ${esc(formatPickupTime(order.pickup_time))}</span>
          </div>
          <div class="order-items">
            ${items.length
              ? items.map(item => `
                <div class="order-item">
                  <span>${esc(item.name)} × ${Number(item.qty || 0)}</span>
                  <strong>${formatMoney(Number(item.price || 0) * Number(item.qty || 0))}</strong>
                </div>
              `).join('')
              : '<div class="order-item"><span>لا توجد عناصر محفوظة لهذا الطلب.</span></div>'}
          </div>
          <div class="order-total"><span>إجمالي الطلب</span><strong>${formatMoney(order.total)}</strong></div>
        </article>
      `;
    }).join('');
    elements.ordersEmpty.classList.toggle('hidden', filtered.length > 0);
    elements.ordersList.classList.toggle('hidden', filtered.length === 0);
    elements.ordersList.querySelectorAll('[data-order-id]').forEach(card => {
      card.addEventListener('click', () => navigateTo(`order-details/${card.dataset.orderId}`));
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          navigateTo(`order-details/${card.dataset.orderId}`);
        }
      });
    });
  }

  async function loadCustomerOrders() {
    const requestVersion = ++customerOrdersRequestVersion;
    const localOrders = loadRecentOrders();
    if (!supabase) {
      customerOrders = localOrders.map(normalizeOrderRecord);
      renderOrders();
      if (currentRoute === 'order-details') renderOrderDetails();
      return;
    }

    try {
      await ensureSupabaseSession();
      const identity = currentCustomerIdentity();
      const filters = [];
      const filterValues = new Set();
      const addFilter = (column, value) => {
        if (!value || filterValues.has(`${column}:${value}`)) return;
        filterValues.add(`${column}:${value}`);
        filters.push(`${column}.eq.${value}`);
      };
      addFilter('customer_email', identity.email);
      addFilter('customer_phone', identity.phone);
      addFilter('customer_identifier', identity.identifier);
      if (!filters.length) return;

      const { data: remoteOrders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .or(filters.join(','))
        .order('created_at', { ascending: false });
      if (ordersError) throw ordersError;

      const remoteWithItems = (remoteOrders || []).map(order => normalizeOrderRecord({
        ...order,
        source: 'orders',
        total: order.total_amount ?? order.total ?? 0,
        phone: order.customer_phone || '',
        email: order.customer_email || '',
        customer_identifier: order.customer_identifier || '',
        items: Array.isArray(order.items) ? order.items : []
      }));
      if (requestVersion !== customerOrdersRequestVersion) return;
      customerOrders = remoteWithItems;
      renderOrders();
      if (currentRoute === 'order-details') {
        renderOrderDetails();
        loadOrderDetailsFromSupabase(currentOrderId);
      }
    } catch (error) {
      console.warn('[Store] تعذر جلب الطلبات من orders، سيتم استخدام prep_orders', error);
      await loadLegacyCustomerOrders(requestVersion);
    }
  }

  async function loadLegacyCustomerOrders(requestVersion) {
    try {
      const session = await ensureSupabaseSession();
      const { data: remoteOrders, error: ordersError } = await supabase
        .from('prep_orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (ordersError) throw ordersError;

      const userId = session?.user?.id;
      const filteredRemoteOrders = (remoteOrders || []).filter(order =>
        !userId || !Object.prototype.hasOwnProperty.call(order, 'user_id') || order.user_id === userId
      );
      const ids = filteredRemoteOrders.map(order => order.id).filter(Boolean);
      let remoteItems = [];
      if (ids.length) {
        const { data, error: itemsError } = await supabase
          .from('prep_order_items')
          .select('*')
          .in('prep_order_id', ids);
        if (itemsError) throw itemsError;
        remoteItems = data || [];
      }

      const remoteWithItems = filteredRemoteOrders.map(order => normalizeOrderRecord({
        ...order,
        source: 'prep_orders',
        items: remoteItems.filter(item => item.prep_order_id === order.id)
      }));
      if (requestVersion !== customerOrdersRequestVersion) return;
      customerOrders = remoteWithItems;
      renderOrders();
      if (currentRoute === 'order-details') renderOrderDetails();
    } catch (error) {
      reportError('loadCustomerOrders', error, 'تعذر تحديث الطلبات من Supabase. تظهر الطلبات المحفوظة على هذا الجهاز.');
    }
  }

  function setActiveNavigation(route) {
    document.querySelectorAll('[data-nav-route]').forEach(button =>
      button.classList.toggle('active', button.dataset.navRoute === route)
    );
  }

  function showView(route) {
    currentRoute = route;
    document.body.classList.toggle('auth-mode', route === 'auth');
    elements.viewHome.classList.toggle('hidden', route !== 'home');
    elements.viewCategories.classList.toggle('hidden', route !== 'categories');
    elements.viewCategory.classList.toggle('hidden', route !== 'category');
    elements.viewProduct.classList.toggle('hidden', route !== 'product');
    elements.viewOrders.classList.toggle('hidden', route !== 'orders');
    elements.viewOrderDetails.classList.toggle('hidden', route !== 'order-details');
    elements.viewAuth.classList.toggle('hidden', route !== 'auth');
    elements.viewProfile.classList.toggle('hidden', route !== 'profile');
    elements.viewCart.classList.toggle('hidden', route !== 'cart');
    const activeRoute = route === 'category' || route === 'product'
      ? 'categories'
      : route === 'auth' || route === 'profile'
        ? 'account'
        : route === 'order-details'
          ? 'orders'
        : route;
    setActiveNavigation(activeRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigateTo(route) {
    const hash = route === 'home' ? '#home' : `#${route}`;
    if (location.hash === hash) {
      applyRoute();
    } else {
      location.hash = hash;
    }
  }

  function applyRoute() {
    const hash = location.hash.slice(1) || 'home';
    const [route, id] = hash.split('/');
    if (route !== 'home') clearPromoMedia();
    if (route === 'categories') {
      showView('categories');
      renderAllCategories();
    } else if (route === 'category' && id) {
      currentCategoryId = decodeURIComponent(id);
      showView('category');
      loadCategoryProductsPage(true);
    } else if (route === 'product' && id) {
      currentProductId = decodeURIComponent(id);
      showView('product');
      renderProductPage();
    } else if (route === 'orders') {
      showView('orders');
      clearOrdersBadge();
      loadCustomerOrders();
    } else if (route === 'order-details' && id) {
      currentOrderId = decodeURIComponent(id);
      showView('order-details');
      renderOrderDetails();
      loadCustomerOrders();
      loadOrderDetailsFromSupabase(currentOrderId);
    } else if (route === 'auth') {
      if (isRegisteredClient()) navigateTo('home');
      else showView('auth');
    } else if (route === 'profile') {
      showView('profile');
      loadCustomerProfile();
    } else if (route === 'cart') {
      showView('cart');
      renderCart();
    } else if (route === 'account') {
      if (clientSession) navigateTo('profile');
      else navigateTo('auth');
    } else {
      showView('home');
      renderProducts();
      loadPromoMedia();
    }
  }

  async function ensureSupabaseSession() {
    if (!supabase) throw new Error('عميل Supabase غير مهيأ.');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session) {
      currentSession = sessionData.session;
      return sessionData.session;
    }
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    if (!data.session) throw new Error('تعذر إنشاء جلسة مجهولة للمتجر.');
    currentSession = data.session;
    return data.session;
  }

  async function loadStoreData() {
    try {
      await ensureSupabaseSession();
      const categoriesResult = await supabase.from('categories').select('*');
      if (categoriesResult.error) throw categoriesResult.error;
      categories = categoriesResult.data || [];
      const countRequests = activeCategories().map(async category => {
        try {
          const { count, error } = await supabase
            .from('products')
            .select('id', { count: 'exact', head: true })
            .eq('category_id', category.id)
            .eq('is_available', true)
            .gt('stock', 0);
          if (error) throw error;
          categoryCounts[category.id] = count || 0;
        } catch (error) {
          console.error('[Store] تعذر حساب عدد منتجات القسم', category.id, error);
          categoryCounts[category.id] = 0;
        }
      });
      await Promise.all(countRequests);
      renderCategories();
      renderAllCategories();
    } catch (error) {
      console.error('[Store] تعذر تحميل أقسام المتجر', error);
    }
    await loadProductsPage(true);
    applyRoute();
  }

  function pickupDateForDay(dayOffset) {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function formatPickupInputValue(date) {
    const pad = value => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function formatPickupHour(hour) {
    const period = hour < 12 ? 'ص' : 'م';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:00 ${period}`;
  }

  function renderPickupHours() {
    const now = new Date();
    const dayDate = pickupDateForDay(selectedPickupDay);
    const hours = Array.from({ length: 15 }, (_, index) => index + 9);
    elements.pickupHourOptions.innerHTML = hours.map(hour => {
      const hourDate = new Date(dayDate);
      hourDate.setHours(hour, 0, 0, 0);
      const disabled = hourDate.getTime() <= now.getTime();
      const selected = selectedPickupHour === hour;
      return `
        <button type="button" data-pickup-hour="${hour}"
          aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>
          ${formatPickupHour(hour)}
        </button>
      `;
    }).join('');
  }

  function updatePickupSelection() {
    elements.pickupDayOptions.querySelectorAll('[data-pickup-day]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.pickupDay) === selectedPickupDay));
    });
    renderPickupHours();
    elements.pickupTime.value = '';
    if (selectedPickupHour !== null) {
      const date = pickupDateForDay(selectedPickupDay);
      date.setHours(selectedPickupHour, 0, 0, 0);
      elements.pickupTime.value = formatPickupInputValue(date);
    }
  }

  function isValidPickupTime(value) {
    const match = typeof value === 'string'
      ? value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)
      : null;
    if (!match) return false;
    const [, year, month, day, hour, minute] = match.map(Number);
    const date = new Date(year, month - 1, day, hour, minute, 0, 0);
    const now = new Date();
    const latestDate = pickupDateForDay(2);
    latestDate.setHours(23, 59, 59, 999);
    return date.getTime() > now.getTime() &&
      date.getTime() <= latestDate.getTime() &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day &&
      hour >= 9 &&
      hour <= 23 &&
      minute === 0;
  }

  function setPickupMinimum() {
    selectedPickupDay = 0;
    selectedPickupHour = null;
    elements.pickupTime.value = '';
    updatePickupSelection();
  }

  function openCheckout() {
    if (!cart.length) {
      toast('السلة فارغة.', 'error');
      return;
    }
    if (!isRegisteredClient()) {
      showToast('يجب تسجيل الدخول أولاً لإتمام الطلب. تم الاحتفاظ بمحتويات السلة.', 'error');
      navigateTo('auth');
      return;
    }
    fillCheckoutFromProfile();
    elements.checkoutTotal.textContent = formatMoney(cartTotal());
    setPickupMinimum();
    openModal(elements.checkoutModal);
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (submitting) return;
    if (!cart.length) {
      toast('السلة فارغة.', 'error');
      return;
    }
    const form = elements.checkoutForm;
    const customerName = form.customer_name.value.trim();
    const phone = form.phone.value.trim();
    const pickupTime = form.pickup_time.value;
    const notes = form.notes.value.trim();
    if (!customerName || !phone || !isValidPickupTime(pickupTime)) {
      toast('يرجى إدخال الاسم ورقم الجوال ووقت الاستلام.', 'error');
      return;
    }

    submitting = true;
    elements.submitOrderBtn.disabled = true;
    elements.submitOrderBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تأكيد الطلب...';
    let orderId = null;
    let ordersId = null;
    try {
      await ensureSupabaseSession();
      const session = await ensureSupabaseSession();
      const identity = currentCustomerIdentity();
      const customerEmail = identity.email || normalizeEmail(customerProfile?.email);
      const customerPhone = normalizePhone(phone) || identity.phone || '+966000000000';
      const customerIdentifier = identity.identifier || customerEmail || customerPhone;
      const ordersPayload = {
        customer_phone: customerPhone,
        customer_email: customerEmail || null,
        customer_identifier: customerIdentifier,
        customer_name: customerName,
        notes,
        status: 'new',
        total_amount: cartTotal(),
        pickup_time: pickupTime,
        whatsapp_sent: false
      };
      const ordersResult = await supabase
        .from('orders')
        .insert(ordersPayload)
        .select('*')
        .single();
      if (ordersResult.error) {
        console.error('[Store] orders insert', ordersResult.error);
        throw ordersResult.error;
      }
      ordersId = ordersResult.data.id;

      const orderItemsPayload = cart.map(item => ({
        order_id: ordersId,
        product_id: item.id,
        product_name_snapshot: item.name,
        unit_price_snapshot: Number(item.price || 0),
        quantity: Number(item.qty || 0)
      }));
      const { error: orderItemsError } = await supabase
        .from('order_items')
        .insert(orderItemsPayload);
      if (orderItemsError) {
        console.error('[Store] order_items insert', orderItemsError);
        const error = new Error('تعذر حفظ عناصر الطلب في Supabase.');
        error.code = orderItemsError.code;
        error.details = orderItemsError.details;
        throw error;
      }

      const orderPayload = {
        customer_name: customerName,
        phone,
        notes,
        pickup_time: pickupTime,
        status: 'new',
        total: cartTotal(),
        user_id: session.user.id
      };
      const orderResult = await supabase
        .from('prep_orders')
        .insert(orderPayload)
        .select('*')
        .single();
      const { data: order, error: orderError } = orderResult;
      if (orderError) throw orderError;
      orderId = order.id;

      const itemsPayload = cart.map(item => ({
        prep_order_id: order.id,
        product_id: item.id,
        name: item.name,
        qty: item.qty,
        price: item.price,
        image_url: item.image_url || null
      }));
      const { error: itemsError } = await supabase.from('prep_order_items').insert(itemsPayload);
      if (itemsError) throw itemsError;

      const orderDetails = {
        ...ordersResult.data,
        ...order,
        id: ordersId,
        source: 'orders',
        prep_order_id: order.id,
        pickup_time: pickupTime,
        status: 'new',
        total: ordersPayload.total_amount,
        customer_name: customerName,
        phone: customerPhone,
        notes,
        email: customerEmail,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        customer_identifier: customerIdentifier,
        total_amount: ordersPayload.total_amount,
        whatsapp_sent: false,
        created_at: ordersResult.data.created_at || order.created_at,
        user_id: session.user.id,
        sent_at: new Date().toISOString(),
        items: itemsPayload.map(item => ({
          name: item.name,
          qty: item.qty,
          price: item.price,
          product_id: item.product_id,
          image_url: item.image_url || ''
        }))
      };
      saveRecentOrder(orderDetails, itemsPayload);
      customerOrders = [
        orderDetails,
        ...customerOrders.filter(item => item.id !== orderDetails.id)
      ];
      renderOrders();
      cart = [];
      saveCart();
      renderCart();
      closeModal(elements.checkoutModal);
      form.reset();
      openWhatsAppOrder(orderDetails, itemsPayload);
      const orderNumber = order.order_number ? `#${order.order_number}` : `#${String(order.id).slice(0, 8)}`;
      toast(`تم تأكيد طلبك ${orderNumber} بنجاح. سنبدأ التجهيز.`);
      navigateTo('orders');
    } catch (error) {
      const errorCode = error?.code || 'UNKNOWN';
      const errorMessage = error?.message || 'تعذر حفظ الطلب.';
      console.error('[Store] submitOrder', {
        code: errorCode,
        message: errorMessage,
        details: error?.details
      });
      toast(`فشل حفظ الطلب (${errorCode}): ${errorMessage}`, 'error');
      if (orderId) {
        const { error: rollbackError } = await supabase.from('prep_orders').delete().eq('id', orderId);
        if (rollbackError) console.error('[Store] تعذر حذف الطلب الجزئي', rollbackError);
      }
      if (ordersId) {
        const { error: orderItemsRollbackError } = await supabase
          .from('order_items')
          .delete()
          .eq('order_id', ordersId);
        if (orderItemsRollbackError) {
          console.error('[Store] تعذر حذف عناصر الطلب الجزئية', orderItemsRollbackError);
        }
        const { error: rollbackError } = await supabase.from('orders').delete().eq('id', ordersId);
        if (rollbackError) console.error('[Store] تعذر حذف الطلب الجزئي من orders', rollbackError);
      }
    } finally {
      submitting = false;
      elements.submitOrderBtn.disabled = false;
      elements.submitOrderBtn.innerHTML = '<i class="fa-solid fa-check"></i> تأكيد الطلب';
    }
  }

  function bindEvents() {
    elements.searchForm.addEventListener('submit', event => event.preventDefault());
    elements.searchInput.addEventListener('input', () => {
      searchText = elements.searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (currentRoute === 'category') loadCategoryProductsPage(true);
        else loadProductsPage(true);
      }, 350);
    });
    elements.clearFiltersBtn.addEventListener('click', () => {
      searchText = '';
      elements.searchInput.value = '';
      loadProductsPage(true);
    });
    document.getElementById('viewAllCategoriesBtn').addEventListener('click', () => navigateTo('categories'));
    elements.directAuthForm.addEventListener('submit', event => {
      event.preventDefault();
      signInDirect();
    });
    elements.phoneAuthForm.addEventListener('submit', event => {
      event.preventDefault();
      signInPhone();
    });
    elements.authTabButtons.forEach(button => {
      button.addEventListener('click', () => activateAuthTab(button.dataset.authTab));
    });
    if (elements.guestSignInBtn) {
      elements.guestSignInBtn.addEventListener('click', signInAsGuest);
    }
    elements.loginNoticeContinueBtn.addEventListener('click', () => {
      closeModal(elements.loginNoticeModal);
      navigateTo('home');
    });
    elements.languageButtons.forEach(button => {
      button.addEventListener('click', () => {
        applyLanguage(button.dataset.language);
        savePreference(LANGUAGE_KEY, button.dataset.language);
      });
    });
    elements.themeButtons.forEach(button => {
      button.addEventListener('click', () => {
        applyTheme(button.dataset.theme);
        savePreference(THEME_KEY, button.dataset.theme);
      });
    });
    document.getElementById('viewMyOrdersBtn').addEventListener('click', () => navigateTo('orders'));
    document.getElementById('signOutBtn').addEventListener('click', signOutCustomer);
    document.getElementById('browseProductsBtn').addEventListener('click', () => navigateTo('home'));
    elements.refreshOrdersBtn.addEventListener('click', loadCustomerOrders);
    document.getElementById('orderDetailsBackBtn').addEventListener('click', () => navigateTo('orders'));
    elements.orderDetailsPage.addEventListener('click', event => {
      if (event.target.closest('#cancelOrderBtn')) openCancelOrderModal();
    });
    elements.confirmCancelOrderBtn.addEventListener('click', cancelCustomerOrder);
    document.querySelectorAll('[data-order-status]').forEach(button =>
      button.addEventListener('click', () => {
        orderStatusFilter = button.dataset.orderStatus;
        document.querySelectorAll('[data-order-status]').forEach(filter =>
          filter.classList.toggle('active', filter === button)
        );
        renderOrders();
      })
    );
    document.getElementById('categoryBackBtn').addEventListener('click', () => navigateTo('categories'));
    document.getElementById('productBackBtn').addEventListener('click', () => {
      if (currentCategoryId) navigateTo(`category/${currentCategoryId}`);
      else navigateTo('home');
    });
    document.querySelectorAll('[data-nav-route]').forEach(button =>
      button.addEventListener('click', () => navigateTo(button.dataset.navRoute))
    );
    elements.openCartBtn.addEventListener('click', openCart);
    elements.mobileCartBtn.addEventListener('click', openCart);
    document.querySelectorAll('[data-close-modal]').forEach(button =>
      button.addEventListener('click', () => closeModal(elements.checkoutModal))
    );
    document.querySelectorAll('[data-close-whatsapp]').forEach(button =>
      button.addEventListener('click', () => closeModal(elements.whatsappConfirmModal))
    );
    document.querySelectorAll('[data-close-cancel]').forEach(button =>
      button.addEventListener('click', () => closeModal(elements.cancelOrderModal))
    );
    elements.whatsappConfirmLink.addEventListener('click', () =>
      closeModal(elements.whatsappConfirmModal)
    );
    elements.goCheckoutBtn.addEventListener('click', openCheckout);
    elements.checkoutForm.addEventListener('submit', submitOrder);
    elements.pickupDayOptions.addEventListener('click', event => {
      const button = event.target.closest('[data-pickup-day]');
      if (!button) return;
      selectedPickupDay = Number(button.dataset.pickupDay);
      selectedPickupHour = null;
      updatePickupSelection();
    });
    elements.pickupHourOptions.addEventListener('click', event => {
      const button = event.target.closest('[data-pickup-hour]');
      if (!button || button.disabled) return;
      selectedPickupHour = Number(button.dataset.pickupHour);
      updatePickupSelection();
    });
    elements.loadMoreProductsBtn.addEventListener('click', () => loadProductsPage(false));
    elements.loadMoreCategoryProductsBtn.addEventListener('click', () => loadCategoryProductsPage(false));
    elements.promoVideoPlayer.addEventListener('ended', handlePromoVideoEnded);
    elements.promoVideoPlayer.addEventListener('error', () => {
      showPromoImage();
      promoSwitchTimer = setTimeout(showPromoVideo, 3000);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' &&
          ['orders', 'order-details'].includes(currentRoute)) {
        loadCustomerOrders();
      }
      if (document.visibilityState === 'visible' &&
          ['home', 'category'].includes(currentRoute)) {
        refreshStoreProducts();
      }
    });
    window.addEventListener('focus', () => {
      if (['orders', 'order-details'].includes(currentRoute)) {
        loadCustomerOrders();
      }
      if (['home', 'category'].includes(currentRoute)) {
        refreshStoreProducts();
      }
    });
    window.addEventListener('hashchange', applyRoute);
  }

  function setupOrderRealtime() {
    if (!supabase || orderRealtimeChannel || !supabase.channel) return;
    try {
      orderRealtimeChannel = supabase
        .channel('store-realtime')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'orders'
        }, payload => {
          handleRealtimeOrderChange('orders', payload);
        })
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'prep_orders'
        }, payload => {
          handleRealtimeOrderChange('prep_orders', payload);
        })
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'products'
        }, () => {
          refreshStoreProducts();
        })
        .subscribe((status, error) => {
          if (status === 'SUBSCRIBED') {
            console.info('[Store] تم تفعيل Supabase Realtime');
            return;
          }
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.error('[Store] تعذر الاتصال بـ Supabase Realtime', {
              status,
              error
            });
            orderRealtimeChannel = null;
          }
        });
    } catch (error) {
      console.warn('[Store] تعذر تفعيل تحديث الطلبات اللحظي', error);
      orderRealtimeChannel = null;
    }

  }

  function handleRealtimeOrderChange(source, payload) {
    const orderId = payload?.new?.id || payload?.old?.id;
    console.debug('[Store] Realtime order update', {
      orderId,
      source
    });
    if (!orderId) return;

    const nextStatus = payload?.new?.status;
    if (!nextStatus) return;

    const existingOrder = customerOrders.find(order =>
      String(order.id) === String(orderId) &&
      order.source === source
    );
    if (!existingOrder) {
      if (source === 'orders' && ['orders', 'order-details'].includes(currentRoute)) {
        loadCustomerOrders();
      }
      return;
    }

    const normalizedStatus = normalizeOrderStatus(nextStatus);
    customerOrders = customerOrders.map(order =>
      String(order.id) === String(orderId) && order.source === existingOrder.source
        ? {
            ...order,
            status: normalizedStatus,
            cancel_reason: payload?.new?.cancel_reason ||
              payload?.new?.cancellation_reason ||
              order.cancel_reason ||
              ''
          }
        : order
    );
    renderOrders();
    if (currentRoute === 'order-details') renderOrderDetails();
  }

  function refreshStoreProducts() {
    loadProductsPage(true);
    if (currentRoute === 'category') {
      loadCategoryProductsPage(true);
    }
  }

  function initialize() {
    if (elements.whatsappContactLink) {
      elements.whatsappContactLink.href = `https://wa.me/${WHATSAPP_PHONE}`;
    }
    applyPreferences();
    renderDesign();
    renderCart();
    loadOrdersBadge();
    bindEvents();
    if (createSupabaseClient()) {
      setupOrderRealtime();
      loadStoreSettings();
      loadStoreData();
      applyRoute();
    } else {
      applyRoute();
    }
  }

  initialize();
})();
