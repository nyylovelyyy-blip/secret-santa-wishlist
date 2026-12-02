import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR_PROJECT') && !SUPABASE_ANON_KEY.includes('YOUR_'));
const supabase = supabaseReady ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const translations = {
  ru: {
    tagline: 'Make a wish. Share the magic.', budget: 'Бюджет подарка',
    add: 'Добавить себя', participants: 'Участники', empty: 'Пока здесь никого нет.',
    first: 'Стань первым участником!', name: 'Имя и фамилия', nameHint: 'Например, Алина Иванова',
    create: 'Создать мой список', cancel: 'Отмена', wishes: 'Мой Wish List',
    addWish: 'Добавить желание', title: 'Что ты хочешь?', titleHint: 'Например, книга или наушники',
    url: 'Ссылка на товар (необязательно)', note: 'Комментарий (необязательно)',
    photo: 'Фото (необязательно)', save: 'Сохранить', delete: 'Удалить',
    back: '← К участникам', count: 'желаний', emptyWish: 'Пока нет пожеланий.',
    addFirst: 'Добавь то, что хотел(а) бы получить 🎁', edit: 'Редактировать список',
    private: 'Ссылка для редактирования', copied: 'Ссылка скопирована',
    copy: 'Копировать ссылку', public: 'Эта страница доступна всем участникам.',
    owner: 'Только человек с секретной ссылкой может изменять этот список.',
    config: 'Сайт пока работает в режиме предпросмотра.',
    configHelp: 'Чтобы данные сохранялись для всех участников, подключи Supabase по инструкции в README.',
    loading: 'Загружаем...', error: 'Не удалось загрузить данные. Проверь подключение.',
    invalid: 'Укажи своё имя.', duplicate: 'Участник с таким именем уже есть.',
    saved: 'Список сохранён.', photoLarge: 'Фото слишком большое. Выбери изображение до 8 МБ.',
    photoError: 'Не удалось обработать фото. Попробуй другое изображение.',
    noEdit: 'У тебя нет доступа к редактированию этого списка.',
    keepLink: 'Сохрани эту ссылку. Она понадобится для редактирования.',
    lang: 'Қазақша', removeConfirm: 'Удалить это желание?'
  },
  kk: {
    tagline: 'Арманда. Тілегіңмен бөліс.', budget: 'Сыйлық бюджеті',
    add: 'Өзіңді қосу', participants: 'Қатысушылар', empty: 'Әзірге ешкім жоқ.',
    first: 'Бірінші қатысушы бол!', name: 'Аты-жөні', nameHint: 'Мысалы, Алина Иванова',
    create: 'Тізімімді жасау', cancel: 'Болдырмау', wishes: 'Менің Wish List тізімім',
    addWish: 'Тілек қосу', title: 'Не алғың келеді?', titleHint: 'Мысалы, кітап немесе құлаққап',
    url: 'Тауар сілтемесі (міндетті емес)', note: 'Түсініктеме (міндетті емес)',
    photo: 'Фото (міндетті емес)', save: 'Сақтау', delete: 'Жою',
    back: '← Қатысушыларға', count: 'тілек', emptyWish: 'Әзірге тілектер жоқ.',
    addFirst: 'Алғың келетін сыйлықтарды қос 🎁', edit: 'Тізімді өңдеу',
    private: 'Өңдеуге арналған құпия сілтеме', copied: 'Сілтеме көшірілді',
    copy: 'Сілтемені көшіру', public: 'Бұл парақша барлық қатысушыларға қолжетімді.',
    owner: 'Бұл тізімді тек құпия сілтемесі бар адам өзгерте алады.',
    config: 'Сайт әзірге алдын ала қарау режимінде.',
    configHelp: 'Деректер барлық қатысушыларға сақталуы үшін README нұсқаулығымен Supabase қос.',
    loading: 'Жүктелуде...', error: 'Деректер жүктелмеді. Қосылымды тексер.',
    invalid: 'Атыңды енгіз.', duplicate: 'Мұндай қатысушы бар.',
    saved: 'Тізім сақталды.', photoLarge: 'Фото тым үлкен. 8 МБ-қа дейінгі суретті таңда.',
    photoError: 'Фотоны өңдеу мүмкін болмады. Басқа сурет таңда.',
    noEdit: 'Бұл тізімді өңдеуге рұқсатың жоқ.',
    keepLink: 'Бұл сілтемені сақтап қой. Өңдеу үшін қажет болады.',
    lang: 'Русский', removeConfirm: 'Бұл тілекті жоясың ба?'
  }
};

let lang = localStorage.getItem('ss-lang') || 'ru';
let participants = [];
let activeParticipant = null;
let editing = false;
let currentItems = [];
let notice = '';
let modal = null;
const demoMode = !supabaseReady;

const t = key => translations[lang][key] || key;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const safeUrl = value => {
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch { return ''; }
};
const safePhoto = value => (typeof value === 'string' && value.startsWith('data:image/')) ? value : '';
const toHex = bytes => [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async value => toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
const randomToken = () => toHex(crypto.getRandomValues(new Uint8Array(32)));
const route = () => {
  const parts = location.pathname.split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
};
const tokenFromUrl = () => new URLSearchParams(location.hash.slice(1)).get('key');

function showNotice(message) {
  notice = message;
  render();
  if (message) setTimeout(() => { if (notice === message) { notice = ''; render(); } }, 3500);
}

const fileToDataUrl = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

// Фотоны кішірейтеп сығамыз, сонда база тез жұмыс істейді
async function compressImage(file, maxSide = 700, quality = 0.8) {
  const src = await fileToDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function loadParticipants() {
  if (demoMode) {
    participants = JSON.parse(localStorage.getItem('ss-demo-participants') || '[]');
    return;
  }
  const { data, error } = await supabase.from('participants')
    .select('id,name,items,created_at').order('created_at', { ascending: true });
  if (error) throw error;
  participants = data || [];
}

async function refreshActive() {
  const id = activeParticipant.id;
  await loadParticipants();
  activeParticipant = participants.find(p => p.id === id) || activeParticipant;
  currentItems = structuredClone(activeParticipant.items || []);
}

async function createParticipant(name) {
  const token = randomToken();
  const tokenHash = await hash(token);
  if (demoMode) {
    if (participants.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new Error('duplicate');
    const p = { id: crypto.randomUUID(), name, items: [], tokenHash, demoToken: token, created_at: new Date().toISOString() };
    participants.push(p);
    localStorage.setItem('ss-demo-participants', JSON.stringify(participants));
    return { p, token };
  }
  const { data, error } = await supabase.rpc('create_participant', {
    p_name: name, p_token_hash: tokenHash
  });
  if (error) {
    if (/duplicate/i.test(error.message || '')) throw new Error('duplicate');
    throw error;
  }
  return { p: data, token };
}

async function saveItems(items) {
  if (!activeParticipant || !editing) throw new Error('noEdit');
  if (demoMode) {
    const p = participants.find(x => x.id === activeParticipant.id);
    p.items = items;
    localStorage.setItem('ss-demo-participants', JSON.stringify(participants));
  } else {
    const { error } = await supabase.rpc('save_wishlist', {
      p_participant_id: activeParticipant.id,
      p_token: tokenFromUrl(),
      p_items: items
    });
    if (error) throw error;
  }
  activeParticipant.items = items;
}

async function goHome() {
  history.pushState({}, '', '/');
  activeParticipant = null;
  editing = false;
  modal = null;
  render();
  try { await loadParticipants(); render(); } catch (e) { console.error(e); }
}

function openParticipant(id) {
  const p = participants.find(x => x.id === id);
  if (!p) return;
  activeParticipant = p;
  editing = false;
  currentItems = structuredClone(p.items || []);
  history.pushState({}, '', `/p/${encodeURIComponent(id)}`);
  render();
}

function renderWishCard(item, index) {
  const photo = safePhoto(item.photo);
  const url = safeUrl(item.url);
  return `<article class="wish-card">
    ${photo ? `<img class="wish-photo" src="${esc(photo)}" alt="">` : `<div class="wish-placeholder">🎁</div>`}
    <div class="wish-info"><h3>${esc(item.title)}</h3>
      ${item.note ? `<p>${esc(item.note)}</p>` : ''}
      ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${lang === 'ru' ? 'Посмотреть товар' : 'Тауарды көру'} ↗</a>` : ''}
    </div>
    ${editing ? `<button class="icon-btn remove" data-remove="${index}" aria-label="${t('delete')}">×</button>` : ''}
  </article>`;
}

function render() {
  document.documentElement.lang = lang;
  const id = route();
  const participantId = id && id !== 'p' ? decodeURIComponent(id) : null;
  if (participantId && !activeParticipant) {
    activeParticipant = participants.find(p => p.id === participantId) || null;
    editing = Boolean(activeParticipant && tokenFromUrl());
    currentItems = structuredClone(activeParticipant?.items || []);
  }
  if (!participantId) { activeParticipant = null; editing = false; }

  const app = document.querySelector('#app');
  app.innerHTML = `
    <header class="topbar">
      <a class="brand" href="/" data-home><span class="brand-icon">✳</span> SECRET SANTA</a>
      <button class="lang-btn" data-lang>${t('lang')}</button>
    </header>
    <main>
      <section class="hero">
        <div class="snow snow-one">✧</div><div class="snow snow-two">❄</div>
        <p class="eyebrow">A LITTLE MAGIC FOR EVERYONE</p>
        <h1>Secret <em>Santa</em></h1>
        <p class="hero-sub">${t('tagline')}</p>
        <div class="budget"><span>✦</span> ${t('budget')}: <strong>10 000 ₸</strong></div>
      </section>
      ${demoMode ? `<div class="notice warning">⚠ ${t('config')} ${t('configHelp')}</div>` : ''}
      ${notice ? `<div class="notice">${esc(notice)}</div>` : ''}
      ${participantId ? renderProfile() : renderHome()}
    </main>
    <footer>MADE WITH <span>♥</span> AND A LITTLE CHRISTMAS MAGIC</footer>
    ${modal ? renderModal() : ''}`;
  bindEvents();
}

function renderHome() {
  const adminKey = sessionStorage.getItem('ss-admin-key') || '';
  const isOwner = Boolean(adminKey);

  return `<section class="content">
    <div class="section-heading"><div><p class="eyebrow">THE GIFT LIST</p><h2>${t('participants')}</h2></div>
      <span class="count">${participants.length}</span></div>
    <div class="participant-grid">
      ${participants.map((p, i) => `<div class="participant-card-wrap" style="position:relative;">
        <button class="participant-card" data-open="${esc(p.id)}" style="width:100%;">
          <span class="avatar">${['🎄', '🎁', '⭐', '❄️', '🧦'][i % 5]}</span>
          <span class="participant-name">${esc(p.name)}</span>
          <span class="wish-count">${(p.items || []).length} ${t('count')}</span><span class="arrow">↗</span>
        </button>
        ${isOwner ? `<button type="button" class="icon-btn remove" data-delete-participant="${esc(p.id)}" aria-label="${t('delete')}" style="position:absolute; top:8px; right:8px; z-index:2;">×</button>` : ''}
      </div>`).join('')}
      ${!participants.length ? `<div class="empty-state"><div>🕯️</div><h3>${t('empty')}</h3><p>${t('first')}</p></div>` : ''}
    </div>
    <button class="primary add-person" data-add>+ ${t('add')}</button>
    <div style="margin-top: 16px; text-align: center;">
      ${isOwner
        ? `<button type="button" class="secondary" data-admin-logout>Владелец режимінен шығу</button>`
        : `<button type="button" class="secondary" data-admin-login>🔑 Владелец</button>`}
    </div>
  </section>`;
}

function renderProfile() {
  if (!activeParticipant) return `<section class="content"><p>${t('error')}</p><button class="secondary" data-home>${t('back')}</button></section>`;
  return `<section class="content profile">
    <button class="back-link" data-home>${t('back')}</button>
    <div class="profile-head"><div class="profile-avatar">🎁</div><p class="eyebrow">A SPECIAL WISH LIST</p>
      <h2>${esc(activeParticipant.name)}</h2><p>${t('public')}</p></div>
    <div class="section-heading"><h2>${t('wishes')}</h2>${editing ? `<button class="text-btn" data-add-wish>＋ ${t('addWish')}</button>` : ''}</div>
    ${currentItems.length ? `<div class="wish-grid">${currentItems.map(renderWishCard).join('')}</div>` :
      `<div class="empty-state small"><div>✨</div><h3>${t('emptyWish')}</h3><p>${t('addFirst')}</p></div>`}
    ${editing ? `<div class="owner-panel"><p>🔐 ${t('owner')}</p><button class="secondary" data-copy>${t('copy')}</button></div>` : ''}
  </section>`;
}

function renderModal() {
  if (modal === 'participant') return `<div class="modal-backdrop" data-close><form class="modal" id="participant-form">
    <button type="button" class="modal-close" data-close>×</button><p class="eyebrow">JOIN THE MAGIC</p><h2>${t('add')}</h2>
    <label>${t('name')}<input name="name" maxlength="60" required placeholder="${t('nameHint')}"></label>
    <div class="form-actions"><button type="button" class="secondary" data-close>${t('cancel')}</button><button class="primary">${t('create')}</button></div>
  </form></div>`;
  if (modal === 'wish') return `<div class="modal-backdrop" data-close><form class="modal" id="wish-form">
    <button type="button" class="modal-close" data-close>×</button><p class="eyebrow">MAKE A WISH</p><h2>${t('addWish')}</h2>
    <label>${t('title')}<input name="title" maxlength="100" required placeholder="${t('titleHint')}"></label>
    <label>${t('url')}<input name="url" type="url" placeholder="https://..."></label>
    <label>${t('note')}<textarea name="note" rows="3" maxlength="300"></textarea></label>
    <label>${t('photo')}<input name="photo" type="file" accept="image/*"></label>
    <div class="form-actions"><button type="button" class="secondary" data-close>${t('cancel')}</button><button class="primary">${t('save')}</button></div>
  </form></div>`;
  return '';
}

function bindEvents() {
  document.querySelectorAll('[data-home]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); goHome(); }));
  document.querySelector('[data-lang]')?.addEventListener('click', () => {
    lang = lang === 'ru' ? 'kk' : 'ru';
    localStorage.setItem('ss-lang', lang);
    render();
  });
  document.querySelector('[data-add]')?.addEventListener('click', () => { modal = 'participant'; render(); });
document.querySelector('[data-admin-login]')?.addEventListener('click', () => {
    const key = prompt(lang === 'ru' ? 'Введите ключ владельца:' : 'Владелец кілтін енгіз:');
    if (key && key.trim()) {
      sessionStorage.setItem('ss-admin-key', key.trim());
      render();
    }
  });

  document.querySelector('[data-admin-logout]')?.addEventListener('click', () => {
    sessionStorage.removeItem('ss-admin-key');
    render();
  });

  document.querySelectorAll('[data-delete-participant]').forEach(el => {
    el.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = el.dataset.deleteParticipant;
      const adminKey = sessionStorage.getItem('ss-admin-key') || '';
      const confirmText = lang === 'ru' ? 'Удалить этого участника и его список?' : 'Бұл қатысушыны және оның тізімін өшіресің бе?';
      if (!confirm(confirmText)) return;

      if (supabase) {
        const { data, error } = await supabase.rpc('delete_participant_admin', {
          p_participant_id: targetId,
          p_admin_key: adminKey
        });
        if (error || !data) {
          alert(lang === 'ru' ? 'Неверный ключ владельца или ошибка.' : 'Владелец кілті қате немесе өшіру мүмкін болмады.');
          sessionStorage.removeItem('ss-admin-key');
          render();
          return;
        }
      }

      participants = participants.filter(p => p.id !== targetId);
      render();
    });
  document.querySelector('[data-add]')?.addEventListener('click', () => { modal = 'participant'; render(); });
  document.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', () => openParticipant(el.dataset.open)));
  document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', e => {
    if (e.target === el || e.target.closest('.modal-close')) { modal = null; render(); }
  }));

  document.querySelector('#participant-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name') || '').trim();
    if (!name) { showNotice(t('invalid')); return; }
    try {
      const { p, token } = await createParticipant(name);
      await loadParticipants();
      activeParticipant = participants.find(x => x.id === p.id) || p;
      modal = null;
      editing = true;
      currentItems = [];
      history.pushState({}, '', `/p/${encodeURIComponent(p.id)}#key=${encodeURIComponent(token)}`);
      render();
      alert(`${t('private')}\n\n${location.href}\n\n${t('keepLink')}`);
    } catch (err) {
      console.error(err);
      showNotice(err.message === 'duplicate' ? t('duplicate') : t('error'));
    }
  });

  document.querySelector('[data-add-wish]')?.addEventListener('click', () => { modal = 'wish'; render(); });
  document.querySelector('#wish-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get('photo');
    let photo = '';
    try {
      if (file && file.size) {
        if (file.size > 8 * 1024 * 1024) { showNotice(t('photoLarge')); return; }
        photo = await compressImage(file);
      }
    } catch (err) { console.error(err); showNotice(t('photoError')); return; }
    const item = {
      id: crypto.randomUUID(),
      title: String(fd.get('title') || '').trim(),
      url: safeUrl(String(fd.get('url') || '').trim()),
      note: String(fd.get('note') || '').trim(),
      photo
    };
    if (!item.title) return;
    try {
      await saveItems([...currentItems, item]);
      modal = null;
      await refreshActive();
      showNotice(t('saved'));
    } catch (err) {
      console.error(err);
      showNotice(err.message === 'noEdit' ? t('noEdit') : t('error'));
    }
  });

  document.querySelectorAll('[data-remove]').forEach(el => el.addEventListener('click', async () => {
    if (!confirm(t('removeConfirm'))) return;
    const next = currentItems.filter((_, i) => i !== Number(el.dataset.remove));
    try {
      await saveItems(next);
      await refreshActive();
      showNotice(t('saved'));
    } catch (err) {
      console.error(err);
      showNotice(t('error'));
    }
  }));

  document.querySelector('[data-copy]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); showNotice(t('copied')); }
    catch (err) { console.error(err); }
  });
}

function renderInitialRoute() {
  const id = route();
  if (id && id !== 'p') {
    const p = participants.find(x => x.id === decodeURIComponent(id));
    if (p) {
      activeParticipant = p;
      const token = tokenFromUrl();
      editing = Boolean(token && (demoMode ? p.demoToken === token : true));
      currentItems = structuredClone(p.items || []);
    }
  }
  render();
}

window.addEventListener('popstate', () => { activeParticipant = null; renderInitialRoute(); });
(async () => {
  try { await loadParticipants(); renderInitialRoute(); }
  catch (e) {
    console.error(e);
    document.querySelector('#app').innerHTML = `<main class="content"><p>${t('error')}</p></main>`;
  }
})();
