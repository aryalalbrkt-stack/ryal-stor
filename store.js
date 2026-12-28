(function () {
  'use strict';

  let supabase = null;
  const DESIGN_KEY = 'ryali_admin_design';
  const CART_KEY = 'ryali_store_cart';
  const RECENT_ORDERS_KEY = 'ryali_recent_orders';
  const ORDERS_BADGE_KEY = 'ryali_orders_badge';
  const PHONE_ACCOUNT_KEY = 'ryali_phone_account';
  const CLIENT_SESSION_KEY = 'ryali_client_session';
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
  let searchTimer = null;
  let currentSession = null;
  let customerProfile = null;
  let phoneAccount = loadPhoneAccount();
  let clientSession = loadClientSession();

  const elements = {
    toastContainer: document.getElementById('toastContainer'),
    storeLogo: document.getElementById('storeLogo'),
    storeName: document.getElementById('storeName'),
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
    promoBannersSlider: document.getElementById('promo-banners-slider'),
    promoVideoBox: document.getElementById('promo-video-box'),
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
    emailAuthForm: document.getElementById('emailAuthForm'),
    phoneAuthForm: document.getElementById('phoneAuthForm'),
    authEmail: document.getElementById('authEmail'),
    authPhone: document.getElementById('authPhone'),
    countryCode: document.getElementById('countryCode'),
    profileForm: document.getElementById('profileForm'),
    profileFullName: document.getElementById('profileFullName'),
    profilePhone: document.getElementById('profilePhone'),
    profileEmail: document.getElementById('profileEmail'),
    profileAddress: document.getElementById('profileAddress'),
    profileAccountType: document.getElementById('profileAccountType'),
    profileAccountEmail: document.getElementById('profileAccountEmail'),
    upgradeAccountBtn: document.getElementById('upgradeAccountBtn'),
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
    cartDrawer: document.getElementById('cartDrawer'),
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
    pickupTime: document.getElementById('pickupTime')
  };

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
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
      return { name: 'ريال البركة', logo: {}, banners: [], video: {} };
    }
  }

  function renderDesign() {
    const design = loadDesign();
    elements.storeName.textContent = design.name;
    document.title = `${design.name} - فرع الدمام`;
    const logoSource = mediaSource(design.logo);
    elements.storeLogo.innerHTML = logoSource
      ? `<img src="${esc(logoSource)}" alt="${esc(design.name)}" />`
      : '<i class="fa-solid fa-store"></i>';

    const bannerSources = design.banners
      .map(banner => ({ src: mediaSource(banner), text: banner.text || '' }))
      .filter(banner => banner.src);
    renderPromo(bannerSources, mediaSource(design.video), design.name);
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

    const icons = [];
    const banners = [];
    const videos = [];

    rows.forEach(media => {
      const source = resolvePromoMediaUrl(media);
      if (!source) return;
      const placement = promoPlacement(media);
      const mediaType = promoMediaType(media);
      const isVideo = placement === 'video' || mediaType === 'video' || isVideoMedia(media, source);

      if (placement === 'icon' || placement === 'icons' || mediaType === 'icon') {
        icons.push({
          ...media,
          source,
          iconSource: promoIconSource(media) || (!isVideo ? source : ''),
          isVideo
        });
      } else if (
        placement === 'video' ||
        placement === 'videos' ||
        (placement !== 'banner' && placement !== 'banners' && isVideo)
      ) {
        videos.push({ ...media, source });
      } else {
        banners.push({ ...media, source });
      }
    });

    elements.ryaliPromoBelowSearch.classList.toggle('hidden', !banners.length && !videos.length);
    elements.promoIconsStrip.classList.add('hidden');
    elements.promoBannersSlider.classList.toggle('hidden', !banners.length);
    elements.promoVideoBox.classList.toggle('hidden', !videos.length);

    elements.promoIconsStrip.innerHTML = icons.map((media, index) => `
      <button type="button" class="promo-icon-button" data-promo-icon="${index}" aria-label="${esc(promoMediaLabel(media) || 'عرض ترويجي')}">
        <span class="promo-icon-media">
          ${media.iconSource
            ? `<img src="${esc(media.iconSource)}" alt="" />`
            : '<i class="fa-solid fa-film" aria-hidden="true"></i>'}
          ${media.isVideo ? '<i class="fa-solid fa-play" aria-hidden="true"></i>' : ''}
        </span>
        ${promoMediaLabel(media) ? `<span class="promo-icon-label">${esc(promoMediaLabel(media))}</span>` : ''}
      </button>
    `).join('');

    elements.promoBannersSlider.innerHTML = banners.map((media, index) => `
      <article class="promo-banner-slide ${index === 0 ? 'active' : ''}" data-promo-banner="${index}">
        <img src="${esc(media.source)}" alt="${esc(promoMediaLabel(media) || 'بنر ترويجي')}" />
        ${promoMediaLabel(media) ? `<span>${esc(promoMediaLabel(media))}</span>` : ''}
      </article>
    `).join('');

    elements.promoIconsStrip.querySelectorAll('[data-promo-icon]').forEach(button => {
      button.addEventListener('click', () => {
        const media = icons[Number(button.dataset.promoIcon)];
        if (!media) return;
        if (media.isVideo) {
          openPromoVideoPreview(media.source);
          return;
        }
        const index = findPromoBannerIndex(media, banners);
        const banner = elements.promoBannersSlider.querySelector(`[data-promo-banner="${index}"]`);
        if (!banner) return;
        elements.promoBannersSlider.querySelectorAll('.promo-banner-slide').forEach(slide =>
          slide.classList.toggle('active', slide === banner)
        );
        elements.promoBannersSlider.scrollTo({
          left: banner.offsetLeft - elements.promoBannersSlider.offsetLeft,
          behavior: 'smooth'
        });
      });
    });

    if (videos.length) {
      elements.promoVideoPlayer.src = videos[0].source;
      elements.promoVideoPlayer.load();
      playPromoVideoWithRetry(elements.promoVideoPlayer);
    } else {
      elements.promoVideoPlayer.removeAttribute('src');
      elements.promoVideoPlayer.load();
    }
  }

  function loadRyaliPromoBelowSearch(rows) {
    renderRyaliPromoBelowSearch(rows || []);
  }

  function clearPromoMedia() {
    elements.ryaliPromoBelowSearch.classList.add('hidden');
    elements.promoIconsStrip.classList.add('hidden');
    elements.promoBannersSlider.classList.add('hidden');
    elements.promoVideoBox.classList.add('hidden');
    elements.promoIconsStrip.innerHTML = '';
    elements.promoBannersSlider.innerHTML = '';
    elements.promoVideoPlayer.pause();
    elements.promoVideoPlayer.removeAttribute('src');
    elements.promoVideoPlayer.load();
  }

  function playPromoVideoWithRetry(video) {
    if (!video) return;
    const attempt = () => video.play().catch(() => {});
    attempt();

    const retryOnce = () => {
      attempt();
      document.removeEventListener('touchstart', retryOnce);
      window.removeEventListener('scroll', retryOnce);
    };
    document.addEventListener('touchstart', retryOnce, { once: true, passive: true });
    window.addEventListener('scroll', retryOnce, { once: true, passive: true });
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
      return stored && typeof stored.isGuest === 'boolean' ? stored : null;
    } catch (error) {
      console.error('[Store] تعذر قراءة جلسة العميل', error);
      return null;
    }
  }

  function saveClientSession(session) {
    clientSession = session;
    try {
      localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      reportError('saveClientSession', error, 'تم تسجيل الدخول، لكن تعذر حفظ الجلسة على هذا الجهاز.');
    }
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
      `https://wa.me/966509993781?text=${encodeURIComponent(message)}`;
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

    function updateRecentOrderStatus(orderId, status) {
      const recent = loadRecentOrders();
      const next = recent.map(order =>
        String(order.id) === String(orderId) ? { ...order, status } : order
      );
      try {
        localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
      } catch (error) {
        console.error('[Store] تعذر تحديث حالة الطلب المحلية', error);
      }
    }
  }

  function saveRecentOrder(order, items) {
    const recent = loadRecentOrders();
    const snapshot = {
      id: order.id,
      order_number: order.order_number || null,
      created_at: order.created_at || new Date().toISOString(),
      pickup_time: order.pickup_time || '',
      status: order.status || 'new',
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
    elements.cartDrawer.inert = false;
    elements.cartDrawer.classList.remove('hidden');
    elements.cartDrawer.setAttribute('aria-hidden', 'false');
    setActiveNavigation('cart');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && elements.cartDrawer.contains(activeElement)) {
      activeElement.blur();
    }
    elements.cartDrawer.inert = true;
    elements.cartDrawer.classList.add('hidden');
    elements.cartDrawer.setAttribute('aria-hidden', 'true');
    setActiveNavigation(currentRoute === 'category' || currentRoute === 'product'
      ? 'categories'
      : currentRoute);
    document.body.style.overflow = '';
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
    if (productsLoading) return;
    if (reset) {
      productsPage = 0;
      products = [];
    }
    productsLoading = true;
    elements.productsLoading.classList.remove('hidden');
    elements.loadMoreProductsBtn.disabled = true;
    try {
      const from = productsPage * PRODUCTS_PAGE_SIZE;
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
      products = reset ? pageProducts : [...products, ...pageProducts];
      productsPage += 1;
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
    }
  }

  async function loadCategoryProductsPage(reset = false) {
    if (categoryProductsLoading) return;
    if (reset) {
      categoryProductsPage = 0;
      categoryProducts = [];
    }
    categoryProductsLoading = true;
    elements.categoryProductsLoading.classList.remove('hidden');
    elements.loadMoreCategoryProductsBtn.disabled = true;
    try {
      const from = categoryProductsPage * PRODUCTS_PAGE_SIZE;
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
      categoryProducts = reset ? pageProducts : [...categoryProducts, ...pageProducts];
      categoryProductsPage += 1;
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

  async function loadCustomerProfile() {
    if (clientSession?.identityType === 'email') {
      customerProfile = {
        full_name: '',
        phone: '',
        email: clientSession.email,
        default_address: ''
      };
      elements.profileAccountType.textContent = 'حساب عميل مسجّل';
      elements.profileAccountEmail.textContent = clientSession.email;
      elements.upgradeAccountBtn.classList.add('hidden');
      elements.profileEmail.value = clientSession.email;
      fillCheckoutFromProfile();
      return;
    }
    if (!currentSession?.user?.id) return;
    const anonymous = isAnonymousSession(currentSession);
    const phoneLogin = Boolean(phoneAccount);
    elements.profileAccountType.textContent = phoneLogin
      ? 'حساب عميل برقم الجوال'
      : anonymous
        ? 'حساب زائر'
        : 'حساب عميل مسجّل';
    elements.profileAccountEmail.textContent = currentSession.user.email ||
      phoneAccount?.phone || currentSession.user.phone || 'لا توجد بيانات تواصل';
    elements.upgradeAccountBtn.classList.toggle('hidden', !anonymous || phoneLogin);
    if (phoneLogin) {
      customerProfile = phoneAccount;
      elements.profileFullName.value = phoneAccount.full_name || '';
      elements.profilePhone.value = phoneAccount.phone || '';
      elements.profileEmail.value = phoneAccount.email || '';
      elements.profileAddress.value = phoneAccount.default_address || '';
      fillCheckoutFromProfile();
      return;
    }
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, phone, email, default_address')
        .eq('id', currentSession.user.id)
        .maybeSingle();
      if (error) throw error;
      customerProfile = data || null;
      elements.profileFullName.value = data?.full_name || '';
      elements.profilePhone.value = data?.phone || '';
      elements.profileEmail.value = data?.email || currentSession.user.email || '';
      elements.profileAddress.value = data?.default_address || '';
      fillCheckoutFromProfile();
    } catch (error) {
      reportError('loadCustomerProfile', error, 'تعذر تحميل بيانات الملف الشخصي.');
    }
  }

  async function saveCustomerProfile(event) {
    event.preventDefault();
    if (!currentSession?.user?.id) {
      toast('يرجى تسجيل الدخول أولاً.', 'error');
      return;
    }
    const payload = {
      id: currentSession.user.id,
      full_name: elements.profileFullName.value.trim(),
      phone: elements.profilePhone.value.trim(),
      email: elements.profileEmail.value.trim(),
      default_address: elements.profileAddress.value.trim()
    };
    if (phoneAccount) {
      phoneAccount = payload;
      try {
        localStorage.setItem(PHONE_ACCOUNT_KEY, JSON.stringify(payload));
      } catch (error) {
        reportError('savePhoneProfile', error, 'تعذر حفظ بيانات الجوال على هذا الجهاز.');
        return;
      }
      customerProfile = payload;
      fillCheckoutFromProfile();
      showToast('تم حفظ بيانات العميل بنجاح.');
      return;
    }
    try {
      const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
      if (error) throw error;
      customerProfile = payload;
      fillCheckoutFromProfile();
      toast('تم حفظ بيانات العميل بنجاح.');
    } catch (error) {
      reportError('saveCustomerProfile', error, 'تعذر حفظ بيانات الملف الشخصي.');
    }
  }

  async function signInWithEmail() {
    try {
      const email = elements.authEmail.value.trim();
      if (!email) {
        showToast('يرجى إدخال البريد الإلكتروني.', 'error');
        return;
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${location.origin}${location.pathname}#profile` }
      });
      if (error) throw error;
      saveClientSession({ identityType: 'email', email, isGuest: false });
      showToast('تم إرسال رابط تسجيل الدخول إلى بريدك الإلكتروني.');
    } catch (error) {
      reportError('signInWithEmail', error, 'تعذر إرسال رابط تسجيل الدخول. تحقق من البريد الإلكتروني.');
    }
  }

  async function signInWithPhone() {
    try {
      const countryCode = elements.countryCode.value;
      const localPhone = elements.authPhone.value.trim().replace(/[^\d]/g, '');
      const nationalPhone = localPhone.replace(/^0+/, '');
      const phone = `${countryCode}${nationalPhone}`;
      if (!nationalPhone || !/^\+[1-9]\d{7,14}$/.test(phone)) {
        showToast('أدخل رقم الجوال بشكل صحيح مثل 05XXXXXXXX.', 'error');
        return;
      }
      if (!supabase) throw new Error('عميل Supabase غير مهيأ.');
      try {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
        currentSession = data.session;
      } catch (error) {
        console.error('[Store] تعذر إنشاء جلسة Supabase للجوال', error);
      }
      savePhoneAccount(phone);
      saveClientSession({ identityType: 'phone', phone, isGuest: false });
      showToast('تم تسجيل الدخول برقم الجوال.');
      navigateTo('profile');
    } catch (error) {
      reportError('signInWithPhone', error, 'تعذر تسجيل الدخول برقم الجوال.');
    }
  }

  async function signInAsGuest() {
    try {
      saveClientSession({ identityType: 'guest', isGuest: true });
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      currentSession = data.session;
      toast('تم الدخول كزائر.');
      navigateTo('profile');
    } catch (error) {
      reportError('signInAsGuest', error, 'تعذر تسجيل الدخول كزائر. يمكنك متابعة التصفح كزائر محلي.');
      saveClientSession({ identityType: 'guest', isGuest: true });
      navigateTo('home');
    }
  }

  async function signOutCustomer() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      currentSession = null;
      customerProfile = null;
      phoneAccount = null;
      clearClientSession();
      try {
        localStorage.removeItem(PHONE_ACCOUNT_KEY);
      } catch (error) {
        console.error('[Store] تعذر حذف حساب الجوال المحلي', error);
      }
      toast('تم تسجيل الخروج.');
      navigateTo('auth');
    } catch (error) {
      reportError('signOutCustomer', error, 'تعذر تسجيل الخروج.');
    }
  }

  function orderStatusMeta(status) {
    const statuses = {
      new: { label: 'قيد المراجعة', cls: 'status-new' },
      preparing: { label: 'قيد التجهيز', cls: 'status-preparing' },
      ready: { label: 'جاهز', cls: 'status-ready' },
      completed: { label: 'مكتمل', cls: 'status-completed' },
      cancelled: { label: 'ملغي', cls: 'status-cancelled' }
    };
    return statuses[status] || { label: status || 'جديد', cls: 'status-new' };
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

  function orderTimeline(status) {
    const steps = [
      { key: 'new', label: 'تم استلام الطلب', detail: 'جديد / قيد المراجعة' },
      { key: 'preparing', label: 'قيد التجهيز', detail: 'جارٍ تجهيز منتجاتك' },
      { key: 'ready', label: 'جاهز للاستلام', detail: 'طلبك جاهز لاستلامه' },
      { key: 'completed', label: 'مكتمل', detail: 'تم استلام الطلب بنجاح' }
    ];
    const currentIndex = steps.findIndex(step => step.key === status);
    const cancelled = status === 'cancelled';
    return `
      ${cancelled ? `
        <div class="order-cancelled-banner">
          <i class="fa-solid fa-ban"></i>
          <div><strong>تم إلغاء الطلب</strong><span>لم يعد هذا الطلب ضمن مسار التجهيز.</span></div>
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
    const status = orderStatusMeta(order.status);
    const items = Array.isArray(order.items) ? order.items : [];
    const canCancel = !['ready', 'completed', 'cancelled'].includes(order.status);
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
          <div><span>وقت الاستلام</span><strong>${esc(order.pickup_time ? formatDate(order.pickup_time) : 'غير محدد')}</strong></div>
          <div><span>اسم العميل</span><strong>${esc(order.customer_name || 'غير متوفر')}</strong></div>
          <div><span>رقم الجوال</span><strong>${esc(order.phone || 'غير متوفر')}</strong></div>
          <div class="order-notes"><span>الملاحظات</span><strong>${esc(order.notes || 'لا توجد ملاحظات')}</strong></div>
        </div>
      </article>

      <article class="order-details-card">
        <div class="order-section-heading">
          <div><span class="eyebrow">حالة الطلب</span><h2>مسار متابعة الطلب</h2></div>
        </div>
        ${orderTimeline(order.status)}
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
            return `
              <div class="order-detail-item">
                ${image
                  ? `<img src="${esc(image)}" alt="${esc(item.name)}" />`
                  : '<div class="order-detail-placeholder"><i class="fa-solid fa-box"></i></div>'}
                <div class="order-detail-item-copy">
                  <strong>${esc(item.name || 'منتج')}</strong>
                  <span>الكمية: ${qty} × ${formatMoney(price)}</span>
                </div>
                <strong class="order-detail-item-total">${formatMoney(price * qty)}</strong>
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
    if (!order || ['ready', 'completed', 'cancelled'].includes(order.status)) return;
    openModal(elements.cancelOrderModal);
  }

  async function cancelCustomerOrder() {
    const order = findCustomerOrder(currentOrderId);
    if (!order || ['ready', 'completed', 'cancelled'].includes(order.status)) return;
    elements.confirmCancelOrderBtn.disabled = true;
    elements.confirmCancelOrderBtn.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ الإلغاء...';
    try {
      if (supabase) {
        const { error } = await supabase
          .from('prep_orders')
          .update({ status: 'cancelled' })
          .eq('id', order.id);
        if (error) throw error;
      }
      customerOrders = customerOrders.map(entry =>
        String(entry.id) === String(order.id) ? { ...entry, status: 'cancelled' } : entry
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
      orderStatusFilter === 'all' || order.status === orderStatusFilter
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
            <span><i class="fa-solid fa-clock"></i> الاستلام: ${esc(order.pickup_time ? formatDate(order.pickup_time) : 'غير محدد')}</span>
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
    const localOrders = loadRecentOrders();
    customerOrders = localOrders;
    renderOrders();
    if (currentRoute === 'order-details') renderOrderDetails();
    if (!supabase) {
      return;
    }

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

      const remoteWithItems = filteredRemoteOrders.map(order => ({
        ...order,
        items: remoteItems.filter(item => item.prep_order_id === order.id)
      }));
      const merged = [...remoteWithItems, ...localOrders]
        .filter((order, index, all) => all.findIndex(item => item.id === order.id) === index);
      customerOrders = merged;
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
    } else if (route === 'auth') {
      if (isRegisteredClient()) navigateTo('home');
      else showView('auth');
    } else if (route === 'profile') {
      showView('profile');
      ensureSupabaseSession()
        .then(loadCustomerProfile)
        .catch(error => reportError('applyProfileRoute', error, 'تعذر تحميل الحساب. يرجى تسجيل الدخول مجدداً.'));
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
      await loadProductsPage(true);
      applyRoute();
    } catch (error) {
      reportError('loadStoreData', error, 'تعذر تحميل المنتجات حالياً. تحقق من اتصالك وحاول مرة أخرى.');
      elements.productsGrid.innerHTML = '';
      elements.productsEmpty.classList.remove('hidden');
    }
  }

  function setPickupMinimum() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    elements.pickupTime.min = now.toISOString().slice(0, 16);
  }

  function openCheckout() {
    if (!cart.length) {
      toast('السلة فارغة.', 'error');
      return;
    }
    if (!isRegisteredClient()) {
      showToast('يجب تسجيل الدخول أولاً لإتمام الطلب. تم الاحتفاظ بمحتويات السلة.', 'error');
      closeCart();
      navigateTo('auth');
      return;
    }
    closeCart();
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
    if (!customerName || !phone || !pickupTime) {
      toast('يرجى إدخال الاسم ورقم الجوال ووقت الاستلام.', 'error');
      return;
    }

    submitting = true;
    elements.submitOrderBtn.disabled = true;
    elements.submitOrderBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تأكيد الطلب...';
    let orderId = null;
    try {
      await ensureSupabaseSession();
      const session = await ensureSupabaseSession();
      const customerEmail = clientSession?.identityType === 'email'
        ? clientSession.email
        : customerProfile?.email || session.user.email || '';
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
        ...order,
        pickup_time: pickupTime,
        status: 'new',
        total: cartTotal(),
        customer_name: customerName,
        phone,
        notes,
        email: customerEmail,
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
    document.querySelectorAll('[data-auth-tab]').forEach(button =>
      button.addEventListener('click', () => {
        document.querySelectorAll('[data-auth-tab]').forEach(tab =>
          tab.classList.toggle('active', tab === button)
        );
        elements.emailAuthForm.classList.toggle('hidden', button.dataset.authTab !== 'email');
        elements.phoneAuthForm.classList.toggle('hidden', button.dataset.authTab !== 'phone');
      })
    );
    elements.emailAuthForm.addEventListener('submit', event => {
      event.preventDefault();
      signInWithEmail();
    });
    elements.phoneAuthForm.addEventListener('submit', event => {
      event.preventDefault();
      signInWithPhone();
    });
    document.getElementById('guestSignInBtn').addEventListener('click', signInAsGuest);
    elements.profileForm.addEventListener('submit', saveCustomerProfile);
    elements.upgradeAccountBtn.addEventListener('click', () => navigateTo('auth'));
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
      button.addEventListener('click', () => {
        if (button.dataset.navRoute !== 'cart') navigateTo(button.dataset.navRoute);
      })
    );
    elements.openCartBtn.addEventListener('click', openCart);
    elements.mobileCartBtn.addEventListener('click', openCart);
    document.querySelectorAll('[data-close-drawer]').forEach(button =>
      button.addEventListener('click', closeCart)
    );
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
    elements.loadMoreProductsBtn.addEventListener('click', () => loadProductsPage(false));
    elements.loadMoreCategoryProductsBtn.addEventListener('click', () => loadCategoryProductsPage(false));
    window.addEventListener('hashchange', applyRoute);
  }

  function initialize() {
    renderDesign();
    renderCart();
    loadOrdersBadge();
    bindEvents();
    if (createSupabaseClient()) {
      loadStoreData();
      applyRoute();
    } else {
      applyRoute();
    }
  }

  initialize();
})();
