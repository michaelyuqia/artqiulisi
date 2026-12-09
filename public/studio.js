document.documentElement.classList.add('js');

function showImageCredit(image) {
  if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-image-credit') || image.hidden) return;
  const mat = document.createElement('span');
  mat.className = 'image-credit-mat';
  mat.textContent = image.dataset.imageCredit || image.alt;
  image.after(mat);
  image.hidden = true;
}

document.addEventListener('error', event => showImageCredit(event.target), true);
for (const image of document.querySelectorAll('img[data-image-credit]')) {
  if (image.complete && image.naturalWidth === 0) showImageCredit(image);
}

const inquiryForm = document.querySelector('.inquiry-form');
if (inquiryForm) {
  const catalogue = inquiryForm.elements.catalogue;
  catalogue.value = new URLSearchParams(location.search).get('work') || '';
  inquiryForm.addEventListener('submit', event => {
    event.preventDefault();
    const topic = inquiryForm.elements.topic.value;
    const catalogueId = catalogue.value.trim().replace(/[\r\n]+/g, ' ');
    const subject = '[' + topic + ']' + (catalogueId ? ' — ' + catalogueId : '');
    const body = [...inquiryForm.querySelectorAll('[data-mail-label]')]
      .filter(field => field.value.trim())
      .map(field => field.dataset.mailLabel + ': ' + field.value.trim().replace(/\r?\n/g, '\r\n'))
      .join('\r\n');
    location.href = inquiryForm.action + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });
}

const header = document.querySelector('.header');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-menu');

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

if (typeof menu.showModal === 'function') {
  const mobile = window.matchMedia('(max-width: 860px)');
  header.classList.add('has-menu');
  menuToggle.hidden = false;
  menuToggle.addEventListener('click', () => menu.showModal());
  mobile.addEventListener('change', () => {
    if (!mobile.matches && menu.open) menu.close();
  });
}

const filters = document.querySelector('[data-work-filters]');
if (filters) {
  const chips = Array.from(filters.querySelectorAll('[data-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-work-card]'));
  const count = filters.querySelector('[data-count-one]');

  function applyFilter(chip) {
    const key = chip.dataset.filter;
    let total = 0;
    for (const card of cards) {
      const visible = key === 'baker-house' ? card.hasAttribute('data-baker') :
        !card.hasAttribute('data-reserved') && (key === 'all' || card.dataset.medium === key);
      card.hidden = !visible;
      if (visible) total += 1;
    }
    for (const link of chips) {
      link.removeAttribute('aria-current');
      link.setAttribute('aria-pressed', String(link === chip));
    }
    chip.setAttribute('aria-current', 'page');
    count.textContent = (total === 1 ? count.dataset.countOne : count.dataset.countMany)
      .replace('{count}', total);
  }

  function syncFilter() {
    const path = location.pathname.replace(/\/?$/, '/');
    const chip = chips.find(link => link.pathname === path) || chips[0];
    applyFilter(chip);
    for (const link of document.querySelectorAll('a.language')) {
      link.href = path.startsWith('/zh/') ? chip.pathname.slice(3) : '/zh' + chip.pathname;
    }
  }

  for (const chip of chips) {
    chip.addEventListener('keydown', event => {
      if (event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) chip.click();
    });
    chip.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.pathname !== chip.pathname || location.hash) history.pushState(null, '', chip.pathname);
      syncFilter();
      document.querySelector('.work-index').scrollIntoView({ block: 'start' });
    });
  }
  window.addEventListener('popstate', syncFilter);
  syncFilter();
}

const lot = document.querySelector('.lot');
if (lot) {
  const lightbox = lot.querySelector('.lot-lightbox');
  const stage = lot.querySelector('[data-lot-image]');
  const thumbnails = Array.from(lot.querySelectorAll('[data-lot-thumb]'));

  const stageImage = stage?.querySelector('img');
  const stageSizes = stageImage?.sizes;
  let animateStageImage = stageImage && !stageImage.complete;
  stageImage?.addEventListener('load', () => {
    if (animateStageImage) stageImage.classList.add('is-loaded');
  });

  if ('IntersectionObserver' in window) {
    const inquiry = lot.querySelector('[data-lot-inquire]');
    const sticky = lot.querySelector('.lot-sticky');
    const footer = document.querySelector('.footer');
    const stickyHeaderHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
    let inquiryPassed = false;
    let footerVisible = true;

    const updateSticky = () => { sticky.hidden = !inquiryPassed || footerVisible; };
    new IntersectionObserver(([entry]) => {
      inquiryPassed = !entry.isIntersecting && entry.boundingClientRect.bottom <= entry.rootBounds.top;
      updateSticky();
    }, { rootMargin: `-${stickyHeaderHeight}px 0px 0px` }).observe(inquiry);
    new IntersectionObserver(([entry]) => {
      footerVisible = entry.isIntersecting;
      updateSticky();
    }).observe(footer);
    // A jump can skip the intersection entirely, leaving the observer state unchanged.
    document.addEventListener('scrollend', () => {
      inquiryPassed = inquiry.getBoundingClientRect().bottom <= stickyHeaderHeight;
      updateSticky();
    });
  }

  function updateLotImage(image, source, src, alt, sizes) {
    if (image.hidden) {
      image.nextElementSibling?.remove();
      image.hidden = false;
    }
    for (const attribute of ['width', 'height', 'data-image-credit']) {
      const value = source.getAttribute(attribute);
      if (value !== null) image.setAttribute(attribute, value || alt);
      else image.removeAttribute(attribute);
    }
    image.alt = alt;
    if (source.srcset) {
      image.sizes = sizes;
      image.srcset = source.srcset;
    } else {
      image.removeAttribute('srcset');
      image.removeAttribute('sizes');
    }
    image.src = src;
  }

  for (const thumbnail of thumbnails) {
    thumbnail.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      for (const link of thumbnails) link.removeAttribute('aria-current');
      thumbnail.setAttribute('aria-current', 'true');
      stage.href = thumbnail.href;
      animateStageImage = true;
      stageImage.classList.remove('is-loaded');
      updateLotImage(stageImage, thumbnail.querySelector('img'), thumbnail.href, thumbnail.dataset.alt, stageSizes);
    });
  }

  if (lightbox && typeof lightbox.showModal === 'function') {
    const closeButton = lightbox.querySelector('button');
    lightbox.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      // The close button is the only tab stop in this modal.
      event.preventDefault();
      closeButton.focus();
    });
    lightbox.addEventListener('close', () => stage.focus({ preventScroll: true }));
    stage.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      updateLotImage(lightbox.querySelector('img'), stageImage, stage.href, stageImage.alt, '100vw');
      lightbox.showModal();
      closeButton.focus();
    });
  }

  const actions = lot.querySelector('.lot-actions');
  const share = actions.querySelector('[data-share]');
  const status = actions.querySelector('[data-share-status]');
  actions.hidden = false;

  share.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin).href;
    status.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ title: lot.querySelector('h1').textContent, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = share.dataset.copied;
    } catch {
      window.prompt(share.dataset.copyLabel, url);
    }
  });

  actions.querySelector('[data-print]').addEventListener('click', async () => {
    const images = Array.from(document.querySelectorAll('.lot-factsheet img'));
    for (const image of images) image.loading = 'eager';
    await Promise.allSettled(images.map(image => image.decode()));
    window.print();
  });
}
