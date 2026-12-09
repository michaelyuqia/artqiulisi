const header = document.querySelector('.header');
const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-menu');

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 0);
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

  for (const thumbnail of thumbnails) {
    thumbnail.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      for (const link of thumbnails) link.removeAttribute('aria-current');
      thumbnail.setAttribute('aria-current', 'true');
      stage.href = thumbnail.href;
      const image = stage.querySelector('img');
      image.src = thumbnail.href;
      image.alt = thumbnail.dataset.alt;
    });
  }

  if (lightbox && typeof lightbox.showModal === 'function') {
    stage.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = lightbox.querySelector('img');
      image.src = stage.href;
      image.alt = stage.querySelector('img').alt;
      lightbox.showModal();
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
