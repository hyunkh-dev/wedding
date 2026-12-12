(() => {
  'use strict';
  const SITE_URL = 'https://hyunkh-dev.github.io/wedding/';
  const ADDRESS = '경기 부천시 원미구 송내대로 239, 부천터미널 소풍 7층 라온제나홀';
  const SHARE_TITLE = '현국환 · 맹재희, 결혼합니다';
  const SHARE_TEXT = '2027년 2월 13일 토요일 오후 2시\n소풍컨벤션웨딩홀 7층 라온제나홀';
  let toastTimer;
  let sharePending = false;
  const toast = document.querySelector('#toast');

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  async function copy(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        notify(successMessage);
        return;
      } catch { /* Use the selectable fallback when clipboard access is unavailable. */ }
    }
    const dialog = document.querySelector('#copy-dialog');
    const value = document.querySelector('#copy-value');
    value.value = text;
    if (!dialog.open) dialog.showModal();
    value.focus();
    value.select();
  }

  async function share() {
    if (sharePending) return;
    if (navigator.share) {
      sharePending = true;
      try {
        await navigator.share({title: SHARE_TITLE, text: SHARE_TEXT, url: SITE_URL});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      } finally { sharePending = false; }
    }
    await copy(SITE_URL, '청첩장 링크를 복사했어요.');
  }

  document.querySelectorAll('[data-share]').forEach(button => button.addEventListener('click', share));
  document.querySelectorAll('[data-copy-address]').forEach(button => button.addEventListener('click', () => copy(ADDRESS, '예식장 주소를 복사했어요.')));
  document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', () => copy(SITE_URL, '청첩장 링크를 복사했어요.')));
  const mapDialog = document.querySelector('#map-dialog');
  document.querySelector('[data-open-map]').addEventListener('click', () => mapDialog.showModal());
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });

  function setupSlider(slider) {
    const track = slider.querySelector('[data-slider-track]');
    const slides = [...track.children];
    const previous = slider.querySelector('[data-slider-prev]');
    const next = slider.querySelector('[data-slider-next]');
    const dots = slider.querySelector('[data-slider-dots]');
    if (slides.length < 2) return;
    const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = index => Math.max(0, Math.min(slides.length - 1, index));
    let current = 0;
    let moving = false;
    let settleTimer;

    function goTo(index) {
      const target = clamp(index);
      // 이동이 끝나기 전에 또 눌러도 그다음 사진으로 이어지도록 목적지를 먼저 표시합니다.
      moving = true;
      show(target);
      track.scrollTo({left: target * track.clientWidth, behavior: calmMotion.matches ? 'auto' : 'smooth'});
    }

    const dotButtons = slides.map((slide, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `사진 ${index + 1} / ${slides.length} 보기`);
      dot.addEventListener('click', () => goTo(index));
      dots.append(dot);
      return dot;
    });

    function show(index) {
      current = index;
      dotButtons.forEach((dot, position) => {
        if (position === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
    }

    function syncWithScroll() {
      if (!track.clientWidth) return;
      const index = clamp(Math.round(track.scrollLeft / track.clientWidth));
      if (index !== current) show(index);
    }

    track.addEventListener('scroll', () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => { moving = false; syncWithScroll(); }, 200);
      if (!moving) syncWithScroll();
    }, {passive: true});
    track.addEventListener('pointerdown', () => { moving = false; });
    track.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
    });
    previous.addEventListener('click', () => goTo(current - 1));
    next.addEventListener('click', () => goTo(current + 1));
    [previous, next, dots].forEach(control => { control.hidden = false; });
    show(0);

    // 첫 화면이 다 뜬 뒤 나머지 사진을 미리 받아, 넘길 때 빈 화면이 보이지 않게 합니다.
    const loadRest = () => slides.forEach(slide => slide.querySelector('img').setAttribute('loading', 'eager'));
    if (document.readyState === 'complete') loadRest();
    else window.addEventListener('load', loadRest, {once: true});
  }
  document.querySelectorAll('[data-slider]').forEach(setupSlider);

  function updateCountdown() {
    const parts = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const get = type => Number(parts.find(part => part.type === type).value);
    const today = Date.UTC(get('year'), get('month') - 1, get('day'));
    const days = Math.round((Date.UTC(2027, 1, 13) - today) / 86400000);
    const line = document.querySelector('#countdown');
    if (days > 0) {
      line.replaceChildren(document.createTextNode('국환과 재희의 결혼식이 '));
      const count = document.createElement('strong');
      count.textContent = `${days}일`;
      line.append(count, document.createTextNode(' 남았습니다.'));
    } else if (days === 0) {
      line.textContent = '오늘, 국환과 재희가 결혼합니다.';
    } else {
      line.textContent = '저희의 시작을 함께해 주셔서 감사합니다.';
    }
  }
  updateCountdown();
  setInterval(updateCountdown, 60000);

  if ('IntersectionObserver' in window) {
    const links = [...document.querySelectorAll('.bottom-nav a')];
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(link => {
          const selected = link.hash === `#${entry.target.id}`;
          link.classList.toggle('active', selected);
          if (selected) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, {rootMargin:'-10% 0px -55% 0px', threshold:0});
    document.querySelectorAll('main section[id]').forEach(section => observer.observe(section));
  }
})();
