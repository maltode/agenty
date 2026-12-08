// Кабинет агента: мини-приложение Telegram. Данные с сервера /api/*, вход по подписи Telegram (initData).
// Вне Telegram (просто в браузере) открывается демо с примерными данными, чтобы смотреть вид:
// ?demo=new (анкета), ?demo=learn (учится), ?demo=first (сдал тест, бонусы к первому клиенту), ?demo=bonus_a (включён бонус за первого клиента),
// без параметра (работает), ?tab=team (вкладка «Команда»). Тема всегда тёмно-зелёная (решение Егора 01.12).
// 07.12.2026 (предложение 246): работа агента «знакомишь, продаём мы». Убраны калькулятор «Сколько получу», лестница ставок
// на главной и «подработка» в приглашении; добавлены «Знакомый бизнес» (без теста) и кнопка «Написал владельцу».
(() => {
  'use strict';
  const tg = window.Telegram && window.Telegram.WebApp;
  const INIT = (tg && tg.initData) || new URLSearchParams(location.hash.slice(1)).get('tgWebAppData') || '';
  const QS = new URLSearchParams(location.search);
  const DEMO = !INIT;
  const $app = document.getElementById('app');
  const $tabs = document.getElementById('tabs');
  const $toast = document.getElementById('toast');

  // Состояние экрана
  const S = {
    d: null, tab: 'home', screen: null,
    cf: { url: '', name: '', contact: '' }, cfErr: '', busy: false,
    ho: null, hoErr: '', test: null,
    intro: null, introErr: '',
    hidden: new Set(),
    team: null, teamAgent: null,
  };

  // ---------- иконки Lucide ----------
  const P = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    award: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="8" cy="8" r="6" transform="translate(4 0)"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------- мелочи ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rub = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  const pct = (r) => `${Math.round(r * 100)} %`;
  const nowS = () => Math.floor(Date.now() / 1000);
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MON_IN = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
  const msk = (ts) => new Date((ts + 3 * 3600) * 1000);
  const dm = (ts) => `${msk(ts).getUTCDate()} ${MON[msk(ts).getUTCMonth()]}`;
  const dd = (ts) => `${String(msk(ts).getUTCDate()).padStart(2, '0')}.${String(msk(ts).getUTCMonth() + 1).padStart(2, '0')}`;
  const hm = (ts) => { const d = new Date(ts * 1000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const plural = (n, f) => { const a = Math.abs(n) % 100; const b = a % 10; return f[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b > 1 && b < 5 ? 1 : 2]; };
  const rateFor = (n) => (n >= 5 ? 0.3 : n >= 3 ? 0.25 : 0.2);
  const KIND = { obychny: 'Обычный сайт', slozhny: 'Сложный сайт', krupny: 'Крупный проект', pomoshnik: 'ИИ-помощник' };
  function payout(amount, our, n) {
    const rate = rateFor(n);
    const base = Math.round(Math.min(amount, our) * rate);
    const markup = Math.max(0, amount - our);
    const half = Math.round(markup / 2);
    const tax = Math.round(half * (S.d?.config?.tax ?? 0.06));
    return { rate, base, markup, half, tax, total: base + half - tax };
  }
  const prices = () => S.d?.config?.prices || { obychny: 10000, slozhny: 20000 };
  const host = (u) => {
    try { const x = new URL(/^https?:/i.test(u) ? u : `https://${u}`); return x.hostname.replace(/^www\./, ''); } catch { return u || ''; }
  };
  const haptic = (t = 'success') => { try { tg?.HapticFeedback?.notificationOccurred(t); } catch { /* вне Telegram */ } };
  const openLink = (u) => {
    if (!u) return;
    if (tg && /^https:\/\/t\.me\//.test(u) && tg.openTelegramLink) tg.openTelegramLink(u);
    else if (tg && tg.openLink) tg.openLink(u);
    else window.open(u, '_blank', 'noopener');
  };

  const ERR = {
    empty: 'Вставь ссылку на карточку или контакт владельца.',
    name: 'Напиши название бизнеса.',
    link: 'Не понял ссылку. Нужна карточка 2ГИС или Яндекс Карт, ник Telegram или номер.',
    short: 'Короткую ссылку открыть не вышло. Открой карточку в браузере и скопируй полную ссылку.',
    limit_day: 'На сегодня хватит: не больше 30 закреплений в день.',
    limit_active: 'Уже 60 закреплённых бизнесов. Передай клиентов или освободи лишние.',
    closed: 'С этим бизнесом уже общается команда, ему не пишем.',
    taken: 'Этот бизнес закреплён за другим агентом.',
    price_low: 'Цена не ниже нашей.',
    price_high: 'Обычный сайт не дороже 25 000 ₽. Дороже 100 000 ₽ это уже крупный проект.',
    agree: 'Отметь оба условия: без них клиента не передаём.',
    contact: 'Нужен контакт владельца: ник или номер.',
    claim: 'Закрепление кончилось. Закрепи бизнес заново.',
    dup: 'Этого клиента ты уже передал.',
    kind: 'Выбери тип сайта.',
    know: 'Отметь, откуда знаешь владельца.',
    first: 'Выбери, кто напишет первым.',
    test: 'Сначала сдай тест.',
    profile: 'Сначала заполни анкету.',
    auth: 'Открой кабинет из бота в Telegram.',
    blocked: 'Доступ к кабинету закрыт. Напиши Егору.',
    form: 'Заполни поля.',
    wait: 'Пересдать можно чуть позже.',
    net: 'Нет связи с сервером. Проверь интернет или VPN.',
    server: 'Что-то сломалось. Попробуй ещё раз.',
  };
  const errText = (e) => ERR[e] || ERR.server;

  // ---------- сервер ----------
  // Кабинет лежит на GitHub Pages (из России workers.dev режут после первых 16 КБ), а данные отдаёт воркер бота
  const API = location.hostname.endsWith('github.io') ? 'https://agenty-bot.capybaria-bot.workers.dev' : '';
  async function api(path, body = {}, photo) {
    if (DEMO) return demoApi(path, body);
    const opts = { method: 'POST', headers: { 'X-Init-Data': INIT } };
    if (photo) {
      const fd = new FormData();
      fd.append('data', JSON.stringify(body));
      fd.append('photo', photo, 'screen.jpg');
      opts.body = fd;
    } else {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    try {
      const r = await fetch(API + path, opts);
      return await r.json().catch(() => ({ ok: false, error: 'server' }));
    } catch {
      return { ok: false, error: 'net' };
    }
  }

  async function load() {
    const j = await api('/api/me', { source: tg?.initDataUnsafe?.start_param || '' });
    if (!j.ok) { renderFail(j.error); return; }
    S.d = j;
    if (QS.get('tab')) S.tab = QS.get('tab');
    render();
    if (S.tab === 'team' && j.isAdmin) loadTeam();
  }

  function renderFail(e) {
    $tabs.classList.add('hidden');
    $app.className = 'app no-tabs';
    $app.innerHTML = `<div class="view" style="padding-top:96px">
      <div class="res-ico bad">${ic('alert')}</div>
      <h1 class="h2" style="margin-top:24px">Кабинет не открылся</h1>
      <p class="muted">${esc(errText(e))}</p>
      <button class="btn" data-act="reload" style="margin-top:24px">Попробовать ещё раз</button></div>`;
  }

  // ---------- общий вид ----------
  const isActive = () => S.d?.agent.status === 'active';

  function top() {
    const a = S.d.agent;
    const letter = (a.name || a.tgName || 'А').trim()[0].toUpperCase();
    return `<header class="top"><div class="brand"><span class="brand-mark"></span>Агентская сеть</div>
      <button class="avatar" data-act="profile" aria-label="Профиль">${esc(letter)}</button></header>`;
  }
  const topBack = (label, right = '') =>
    `<header class="top"><button class="back" data-act="back">${ic('left')}${esc(label)}</button><span class="small muted">${right}</span></header>`;

  function render() {
    const a = S.d.agent;
    let html;
    let tabs = true;
    if (a.status === 'new' && !(S.d.isAdmin && S.tab === 'team')) {
      html = (S.d.isAdmin ? '<div class="note small" style="margin-top:16px">Ты в команде. <button class="link-btn" data-act="tab" data-tab="team">' + ic('activity') + 'Открыть «Команду»</button></div>' : '') + vOnboarding();
      tabs = false;
    }
    else if (S.screen) { html = vScreen(); tabs = false; }
    else html = ({ home: vHome, biz: vBiz, clients: vClients, learn: vLearn, team: S.d.isAdmin ? vTeam : vHome }[S.tab] || vHome)();
    $app.className = 'app' + (tabs ? '' : ' no-tabs');
    $app.innerHTML = (DEMO ? '<div class="demo-flag" style="margin-top:16px">Демо вне Telegram: данные примерные</div>' : '') + html;
    $tabs.classList.toggle('hidden', !tabs);
    if (tabs) $tabs.innerHTML = vTabs();
    fx();
    if (tg?.BackButton) { if (S.screen) tg.BackButton.show(); else tg.BackButton.hide(); }
  }

  // Эффекты после отрисовки: салют на экранах успеха (один раз на экран) и счёт суммы на главной (один раз за вход)
  let lastBurst = '';
  function fx() {
    if (!window.FX) return;
    const b = $app.querySelector('[data-burst]');
    const key = b ? b.dataset.burst : '';
    if (b && key !== lastBurst) { haptic('success'); requestAnimationFrame(() => window.FX.burstAt(b)); }
    lastBurst = key;
    const sum = $app.querySelector('[data-count]');
    if (sum && !S.counted) { S.counted = true; window.FX.countUp(sum, Number(sum.dataset.count), rub); }
  }

  function vTabs() {
    const T = [['home', 'Главная', 'home'], ['biz', 'Бизнесы', 'pin'], ['clients', 'Клиенты', 'users'], ['learn', 'Обучение', 'book']];
    if (S.d.isAdmin) T.push(['team', 'Команда', 'activity']);
    // До теста закрыты только «Бизнесы» (2ГИС): знакомый бизнес и клиенты доступны сразу после анкеты
    const locked = !isActive();
    return `<div class="tabs-in${T.length > 4 ? ' n5' : ''}">${T.map(([id, t, i]) =>
      `<button class="tab ${S.tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}" ${S.tab === id ? 'aria-current="page"' : ''}>
        ${ic(locked && id === 'biz' ? 'lock' : i)}<span>${t}</span></button>`).join('')}</div>`;
  }

  // Гильош на карте заработка
  function guil() {
    let p = '';
    for (let k = 0; k < 10; k++) {
      let d = `M0 ${12 + k * 15}`;
      for (let x = 8; x <= 400; x += 8) {
        const y = 12 + k * 15 + Math.sin(x / 36 + k * 0.7) * 10 + Math.sin(x / 15 + k) * 3;
        d += ` L${x} ${y.toFixed(1)}`;
      }
      p += `<path d="${d}"/>`;
    }
    return `<svg class="guil" viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${p}</g></svg>`;
  }

  // ---------- онбординг ----------
  function vOnboarding() {
    const a = S.d.agent;
    const nick = S.d.config?.contactNick || '@axtoya';
    return `<section class="onb view">
      <div class="brand"><span class="brand-mark"></span>Агентская сеть</div>
      <h1 class="h1" style="margin-top:32px">Ты знакомишь нас с бизнесом, продаём мы</h1>
      <p class="muted" style="margin:8px 0 0">Сайты и ИИ-помощники для салонов, студий, мастеров и других небольших бизнесов. Цену, черновик, переписку и оплату ведёт команда.</p>
      <ol class="path">
        <li><span class="path-n">1</span><div><b>Вспомни бизнесы, которые знаешь</b><div class="small muted">Где ты клиент или кто клиент у тебя: салон, мастер, студия, кафе.</div></div></li>
        <li><span class="path-n">2</span><div><b>Познакомь владельца с Егором</b><div class="small muted">Владелец пишет в Telegram ${esc(nick)} «я от [твоё имя]», а ты отмечаешь бизнес в кабинете.</div></div></li>
        <li><span class="path-n">3</span><div><b>Дальше ведём мы</b><div class="small muted">Клиент платит за готовое. После его оплаты тебе 20 % на карту.</div></div></li>
      </ol>
      <p class="small muted" style="margin:16px 0 0">Оклада нет: деньги только с оплаченных заказов. С тебя мы ничего не берём.</p>
      <form class="card card-pad" data-form="profile" style="margin-top:32px" novalidate>
        <h2 class="h3" style="margin-bottom:16px">Давай знакомиться</h2>
        <label class="field"><span class="label">Как тебя зовут</span>
          <input class="input" name="name" autocomplete="given-name" maxlength="60" value="${esc(a.name || a.tgName)}" required></label>
        <label class="field"><span class="label">Город</span>
          <input class="input" name="city" autocomplete="address-level2" maxlength="60" value="${esc(a.city)}" required></label>
        <div class="err-text hidden" id="pf-err"></div>
        <button class="btn btn-block" type="submit" style="margin-top:24px">Дальше</button>
      </form>
    </section>`;
  }

  // ---------- главная ----------
  function vHome() {
    const d = S.d;
    if (!isActive()) return top() + vHomeLearning();
    const mIdx = Number((d.month.key || '').split('-')[1] || new Date().getMonth() + 1) - 1;
    const recent = d.clients.slice(0, 3);
    return top() + `<div class="view">
      <section class="money">${guil()}
        <div class="money-top"><span>Заработано в ${MON_IN[mIdx]}</span></div>
        <div class="money-sum" data-count="${d.month.earned}">${rub(d.month.earned)}</div>
        <div class="money-row">
          <div><div class="small">Ждёт выплаты</div><div class="num">${rub(d.money.due)}</div></div>
          <div><div class="small">Выплачено всего</div><div class="num">${rub(d.money.paid)}</div></div>
        </div>
      </section>

      <div class="actions">
        <button class="btn" data-act="go-claim">Закрепить бизнес</button>
        <button class="btn btn-2" data-act="handoff">${ic('send')}Передать</button>
      </div>
      <button class="ask-row" data-act="intro"><span><b>Знакомый бизнес</b><span class="small muted" style="display:block">Владелец пишет Егору, что он от тебя, продаём мы</span></span>${ic('users')}</button>
      <button class="ask-row" data-act="questions"><span><b>Вопрос команде</b><span class="small muted" style="display:block">Скидка, нестандартный проект, всё, чего нет в обучении</span></span>${ic('msg')}</button>
      ${vBonusNote()}

      ${vExample()}

      ${vInvite()}

      <section class="sec">
        <div class="sec-head"><h2 class="h2">Последние клиенты</h2>${d.clients.length ? '<button class="btn-ghost" data-act="tab" data-tab="clients">Все</button>' : ''}</div>
        ${recent.length ? `<div class="list">${recent.map(vClientRow).join('')}</div>`
          : `<div class="empty">${ic('users')}<h3 class="h3" style="margin-top:8px">Пока никого</h3><p>Начни со знакомых бизнесов. Или закрепи бизнес из 2ГИС, напиши владельцу и передай его, когда он согласится посмотреть черновик.</p></div>`}
      </section>
    </div>`;
  }

  function vHomeLearning() {
    const read = S.d.agent.read || [];
    const total = window.KURS.length;
    const nextSec = window.KURS.find((s) => !read.includes(s.id));
    const a = S.d.agent;
    const wait = a.testNextAt && a.testNextAt > nowS();
    const nick = S.d.config.contactNick || '@axtoya';
    const intro = S.d.clients.filter((c) => c.via === 'intro');
    return `<div class="view">
      <section class="card card-pad">
        <h2 class="h2">С чего начать</h2>
        <p class="small" style="margin:8px 0 0">Вспомни 3 бизнеса, которые знаешь сам: где ты клиент или кто клиент у тебя. Сайт нужен, если его нет или он старый. ИИ-помощник нужен, если сообщений много и владелец не успевает отвечать.</p>
        <p class="small muted" style="margin:8px 0 0">Попроси владельца написать Егору в Telegram ${esc(nick)}, что он от тебя, и отметь бизнес здесь. Обучение и тест для этого не нужны.</p>
        <div class="btn-row" style="margin-top:16px">
          <button class="btn" data-act="intro">Знакомый бизнес</button>
          <button class="btn btn-2" data-act="section" data-id="znakomye">Шаблоны</button>
        </div>
      </section>
      ${intro.length ? `<section class="sec"><div class="sec-head"><h2 class="h2">Твои знакомые бизнесы</h2><span class="small muted">${intro.length}</span></div>
        <div class="list">${intro.slice(0, 3).map(vClientRow).join('')}</div></section>` : ''}
      ${vBonusNote()}
      <section class="card card-pad sec">
        <div class="sec-head" style="margin-bottom:8px"><h2 class="h3">Сам пишешь бизнесам из 2ГИС</h2><span class="small muted">${read.length} из ${total}</span></div>
        <p class="small muted" style="margin:0 0 16px">Обучение и тест нужны, только если хочешь сам писать незнакомым бизнесам и называть свою цену.</p>
        <div class="progress"><i style="width:${Math.round(read.length / total * 100)}%"></i></div>
        <p class="small muted" style="margin:16px 0">${nextSec ? `Следующий раздел: ${esc(nextSec.title)}, ${nextSec.min} мин.` : 'Всё прочитано. Осталось сдать тест.'}</p>
        ${nextSec ? `<button class="btn btn-2 btn-block" data-act="section" data-id="${nextSec.id}">${read.length ? 'Продолжить обучение' : 'Начать обучение'}</button>`
          : `<button class="btn btn-2 btn-block" data-act="test" ${wait ? 'disabled' : ''}>${wait ? `Пересдать после ${hm(a.testNextAt)}` : 'Пройти тест'}</button>`}
      </section>
      ${vExample()}
    </div>`;
  }

  // Бонус к первому клиенту: за скорость (14 дней после теста) или, если команда включила, за первого клиента (30 дней после регистрации)
  const fBonus = () => S.d?.config?.firstBonus || { site: 1000, pomoshnik: 2000 };
  function vBonusNote() {
    const b = S.d.bonus || {};
    const cfg = S.d.config;
    const l = [];
    if (b.mode === 'first') {
      const fb = fBonus();
      const sum = `+${rub(fb.site)} за сайт или +${rub(fb.pomoshnik)} за ИИ-помощника`;
      // клиент уже передан в срок: ждём только его оплату
      if (b.firstPending) l.push(`<b>Бонус за первого клиента:</b> клиент передан вовремя. Когда он оплатит, получишь ещё ${sum}. Один раз.`);
      else if (b.firstOpen) l.push(`<b>Бонус за первого клиента:</b> передай клиента до ${dm(b.firstUntil)}, и когда он оплатит (можно позже), получишь ещё ${sum}. Один раз.`);
    } else if (b.speedOpen) l.push(`<b>Бонус за скорость:</b> передай клиента до ${dm(b.speedUntil)}, и когда он оплатит сайт (можно позже), получишь ещё +${rub(cfg.speedBonus)}. Один раз.`);
    else if (b.speedPending) l.push(`<b>Бонус за скорость:</b> клиент передан в первые ${cfg.speedDays} дней после теста. Когда он оплатит сайт, получишь ещё +${rub(cfg.speedBonus)}.`);
    return l.length ? `<div class="note small sec">${l.join('<br>')}</div>` : '';
  }

  // Приглашение агентов: сервер отдаёт ссылку только после первого оплаченного клиента (или не отдаёт совсем)
  function vInvite() {
    const b = S.d.bonus;
    if (!b?.refLink) return '';
    const bonus = rub(S.d.config.refBonus || 1000);
    const share = `https://t.me/share/url?url=${encodeURIComponent(b.refLink)}&text=${encodeURIComponent('Если знаешь владельцев бизнеса, которым нужен сайт или ИИ-помощник, их можно передавать команде, с которой я работаю. Условия в боте:')}`;
    return `<section class="sec">
      <div class="sec-head"><h2 class="h2">Пригласи агента</h2><span class="small muted">${b.invited} ${plural(b.invited, ['пришёл', 'пришли', 'пришли'])}</span></div>
      <div class="card card-pad">
        <p class="small" style="margin:0">Знаешь человека, у которого много знакомых владельцев бизнеса? Когда его первый клиент оплатит, вы оба получите по ${bonus}. Разово, без процентов с его продаж.</p>
        <div class="tpl" style="margin-top:16px"><div class="tpl-label">Твоя ссылка</div><div class="tpl-text">${esc(b.refLink)}</div>
          <button class="link-btn copy" data-act="copy" data-text="${esc(b.refLink)}">${ic('copy')}Скопировать</button></div>
        <button class="btn btn-2 btn-block" style="margin-top:16px" data-act="open" data-url="${esc(share)}">${ic('send')}Отправить в Telegram</button>
        ${b.refEarned ? `<p class="small muted" style="margin:16px 0 0">Получено за приглашения: ${rub(b.refEarned)}</p>` : ''}
      </div>
    </section>`;
  }

  // Пример выплаты вместо калькулятора «Сколько получу»: фиксированные цифры по нашим ценам
  function vExample() {
    const p = prices();
    const pom = p.pomoshnik || 30000;
    const li = (t, v) => `<li><span>${t}</span><span class="dots"></span><span class="num">${v}</span></li>`;
    return `<section class="sec">
      <div class="sec-head"><h2 class="h2">Пример выплаты</h2></div>
      <div class="card card-pad">
        <p class="small muted" style="margin:0">Знакомый бизнес: 20 % с оплаты клиента, после того как он оплатил готовое.</p>
        <ul class="receipt">
          ${li(`Сайт за ${rub(p.obychny)}`, rub(p.obychny * 0.2))}
          ${li(`Сайт «всё включено» за ${rub(p.slozhny)}`, rub(p.slozhny * 0.2))}
          ${li(`ИИ-помощник за ${rub(pom)}`, rub(pom * (S.d.config.pomoshnikRate || 0.2)))}
        </ul>
        ${isActive() ? '<p class="small muted" style="margin:16px 0 0">Сам нашёл бизнес и назвал свою цену сайта: 20 % от нашей цены и половина наценки минус налог 6 % с этой половины.</p>' : ''}
        <button class="link-btn" style="margin-top:8px" data-act="section" data-id="vyplaty">Все условия выплат</button>
      </div>
    </section>`;
  }

  // ---------- бизнесы ----------
  function vLocked() {
    return top() + `<div class="view"><div class="empty" style="margin-top:24px">${ic('lock')}
      <h2 class="h2" style="margin-top:16px">Откроется после теста</h2>
      <p>Здесь закрепляют бизнесы из 2ГИС, чтобы писать им самому. Для этого нужны обучение и тест на 8 из 10. Знакомый бизнес можно передать уже сейчас.</p>
      <div class="btn-row" style="margin-top:24px">
        <button class="btn" data-act="intro">Знакомый бизнес</button>
        <button class="btn btn-2" data-act="tab" data-tab="learn">К обучению</button>
      </div></div></div>`;
  }

  function vBiz() {
    if (!isActive()) return vLocked();
    const fromTeam = new Set(leadList().map((l) => l.claimId));
    const claims = S.d.claims.filter((c) => !S.hidden.has(c.id) && !fromTeam.has(c.id));
    const active = claims.filter((c) => c.status === 'active');
    const f = S.cf;
    return top() + `<div class="view">
      <h1 class="h1">Бизнесы</h1>
      <p class="small muted" style="margin:8px 0 0">Закрепи бизнес до первого сообщения: ${S.d.config.claimDays} дней его не возьмёт другой агент.</p>
      ${vLeads()}
      <form class="card card-pad sec" data-form="claim" id="claim-form" novalidate>
        <label class="field"><span class="label">Ссылка на карточку 2ГИС или Яндекс Карт</span>
          <input class="input" data-bind="cf.url" inputmode="url" autocomplete="off" placeholder="https://2gis.ru/…/firm/…" value="${esc(f.url)}"></label>
        <label class="field"><span class="label">Название</span>
          <input class="input" data-bind="cf.name" autocomplete="off" maxlength="120" placeholder="Студия ресниц «Взгляд»" value="${esc(f.name)}"></label>
        <label class="field"><span class="label">Контакт владельца, если уже знаешь</span>
          <input class="input" data-bind="cf.contact" autocomplete="off" maxlength="120" placeholder="@nick или +7 900 000-00-00" value="${esc(f.contact)}">
          <span class="hint">Нет карточки? Хватит контакта: ник, номер или Instagram.</span></label>
        ${S.cfErr ? `<div class="err-text">${esc(S.cfErr)}</div>` : ''}
        <button class="btn btn-block" type="submit" style="margin-top:24px" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Проверяю…' : 'Проверить и закрепить'}</button>
      </form>
      <section class="sec">
        <div class="sec-head"><h2 class="h2">Твои бизнесы</h2><span class="small muted">${active.length} ${plural(active.length, ['закреплён', 'закреплено', 'закреплено'])}</span></div>
        ${claims.length ? `<div class="list">${claims.map(vClaimRow).join('')}</div>`
          : `<div class="empty">${ic('search')}<h3 class="h3" style="margin-top:8px">Здесь появятся твои бизнесы</h3><p>Найди в 2ГИС салон или студию без сайта и вставь ссылку на карточку выше.</p></div>`}
      </section>
    </div>`;
  }

  // ---------- готовые бизнесы от команды (первые дни после теста) ----------
  const LD = () => S.d.leads || { list: [], open: false };
  // Лиды, чьё закрепление ещё живо (активно или клиент передан)
  function leadList() {
    const byId = Object.fromEntries(S.d.claims.map((c) => [c.id, c]));
    return LD().list.map((l) => ({ ...l, claim: byId[l.claimId] })).filter((l) => l.claim && !S.hidden.has(l.claimId));
  }
  // Готовое первое сообщение: имя агента подставляем сами
  function leadMsg(l) {
    const me = (S.d.agent.name || '').trim() || '[Имя]';
    // «вашего барбершопа «Барбершоп Kultura»» звучит криво: если ниша уже в названии, только название
    const noun = (l.vashego.split(' ')[1] || '').slice(0, 5).toLowerCase();
    const who = l.vashego && !(noun && l.name.toLowerCase().includes(noun)) ? `${l.vashego} «${l.name}»` : `«${l.name}»`;
    const dlya = l.dlya ? ' ' + l.dlya : '';
    if (l.booking) {
      return `Здравствуйте! У ${who} в 2ГИС запись через ${l.booking}, а своей страницы, где сразу видно работы, цены и как добраться, пока нет. ` +
        `Я ${me}, работаю с командой, которая делает простые сайты${dlya}: услуги и цены, работы, отзывы, а кнопка записи ведёт в ваш ${l.booking}, ничего менять не нужно. ` +
        `Можем бесплатно собрать черновик под «${l.name}», чтобы вы посмотрели. Прислать?`;
    }
    return `Здравствуйте! У ${who} в 2ГИС есть карточка, а своего сайта, где сразу видно работы, цены и как к вам записаться, пока нет. ` +
      `Я ${me}, работаю с командой, которая делает простые сайты${dlya}. Можем бесплатно собрать черновик под «${l.name}», чтобы посмотрели. Прислать?`;
  }
  // Куда писать: Telegram-ник или WhatsApp (туда сразу с текстом)
  const leadChat = (l) => (l.tg ? { url: `https://t.me/${l.tg}`, label: 'Telegram', where: '@' + l.tg }
    : l.phone ? { url: `https://wa.me/${l.phone}?text=${encodeURIComponent(leadMsg(l))}`, label: 'WhatsApp', where: 'WhatsApp +' + l.phone } : null);

  function vLeads() {
    const L = LD();
    const list = leadList();
    if (!list.length) return '';
    const cap = (L.perDay || 10) * (L.days || 3);
    const more = L.open && L.list.length < cap;
    const info = more
      ? `Каждое утро до ${dm(L.until)} приходит ещё до ${L.perDay || 10}. Дальше бизнесы ищешь сам.`
      : 'Готовые бизнесы даём только в первые дни. Дальше ищешь сам, как в разделе «Где искать клиентов».';
    const handed = list.filter((l) => l.claim.status === 'handed').length;
    return `<section class="sec">
      <div class="sec-head"><h2 class="h2">От команды</h2><span class="small muted">${list.length} ${plural(list.length, ['бизнес', 'бизнеса', 'бизнесов'])}${handed ? ', передано ' + handed : ''}</span></div>
      <div class="note small" style="margin-bottom:16px">Мы нашли их в 2ГИС: сайта нет, контакт есть. Уже закреплены за тобой. Открой бизнес: там готовое сообщение с твоим именем. Пиши в рабочее время бизнеса, с 9 до 20 по их времени.</div>
      <div class="list">${list.map(vLeadRow).join('')}</div>
      <p class="small muted" style="margin:16px 0 0">${info}${more ? '' : ' <button class="link-btn" data-act="section" data-id="gde">Открыть раздел</button>'}</p>
    </section>`;
  }

  function vLeadRow(l) {
    const c = l.claim;
    const sub = esc([l.niche, l.addr].filter(Boolean).join(' · ') || host(l.url));
    if (c.status === 'handed') {
      return `<div class="item"><div class="item-main"><div class="item-title wrap">${esc(l.name)}</div><div class="item-sub">${sub}</div></div>
        <span class="badge ok">${ic('check')}Передан</span></div>`;
    }
    const left = Math.max(0, Math.ceil((c.expiresAt - nowS()) / 86400));
    const days = S.d.config.claimDays || 14;
    return `<div class="item"><button class="item-main lead-open" data-act="lead" data-id="${l.id}" aria-label="Открыть: ${esc(l.name)}">
        <div class="item-title wrap">${esc(l.name)}</div><div class="item-sub">${sub}</div>${c.wroteAt ? wroteTag(c) : ''}
        <div class="days ${left <= 2 ? 'low' : ''}"><div class="days-bar"><i style="width:${Math.round(left / days * 100)}%"></i></div><span>${left} ${plural(left, ['день', 'дня', 'дней'])}</span></div></button>
      <button class="icon-btn acc" data-act="lead-write" data-id="${l.id}" aria-label="Написать владельцу" title="Скопировать сообщение и написать">${ic('msg')}</button>
      <button class="icon-btn" data-act="ho-claim" data-id="${c.id}" aria-label="Передать клиента" title="Передать клиента">${ic('send')}</button></div>`;
  }

  function leadSheet(l) {
    const ch = leadChat(l);
    sheet(`<h2 class="h2">${esc(l.name)}</h2>
      <p class="small muted" style="margin:8px 0 0">${esc([l.niche, l.city, l.addr].filter(Boolean).join(' · '))}</p>
      ${ch ? `<p class="small" style="margin:8px 0 0">Куда писать: ${esc(ch.where)}</p>` : ''}
      ${l.note ? `<div class="note small" style="margin-top:16px">${esc(l.note)}</div>` : ''}
      <div style="margin-top:16px">${vTpl(leadMsg(l), 'Первое сообщение')}</div>
      <p class="small muted" style="margin:16px 0 0">Ответил «да» и цена подходит: передай клиента команде, дальше ведём мы.</p>
      ${wroteBtn(l.claim)}
      <div class="btn-row" style="margin-top:16px">
        ${l.url ? `<button class="btn btn-2" data-act="open" data-url="${esc(l.url)}">Карточка 2ГИС</button>` : ''}
        ${ch ? `<button class="btn" data-act="lead-write" data-id="${l.id}" ${l.url ? '' : 'style="grid-column:1/-1"'}>Написать в ${ch.label}</button>` : ''}
        <button class="btn btn-2" data-act="ho-claim" data-id="${l.claimId}" style="grid-column:1/-1">Передать клиента</button>
      </div>`);
  }

  function vClaimRow(c) {
    const left = Math.max(0, Math.ceil((c.expiresAt - nowS()) / 86400));
    const days = S.d.config.claimDays || 14;
    const sub = esc(/^https?:|2gis|yandex/i.test(c.url || '') ? host(c.url) : (c.url || ''));
    if (c.status === 'handed') {
      return `<div class="item"><div class="item-main"><div class="item-title">${esc(c.name)}</div><div class="item-sub">${sub}</div></div>
        <span class="badge ok">${ic('check')}Передан</span></div>`;
    }
    return `<div class="item"><div class="item-main"><div class="item-title wrap">${esc(c.name)}</div><div class="item-sub">${sub}</div>
        <div class="days ${left <= 2 ? 'low' : ''}"><div class="days-bar"><i style="width:${Math.round(left / days * 100)}%"></i></div><span>${left} ${plural(left, ['день', 'дня', 'дней'])}</span></div>
        ${c.wroteAt ? wroteTag(c) : `<button class="link-btn" data-act="wrote" data-id="${c.id}">${ic('msg')}Написал владельцу</button>`}</div>
      <button class="icon-btn acc" data-act="ho-claim" data-id="${c.id}" aria-label="Передать клиента" title="Передать клиента">${ic('send')}</button>
      <button class="icon-btn" data-act="release" data-id="${c.id}" aria-label="Освободить бизнес" title="Освободить">${ic('x')}</button></div>`;
  }

  // «Написал владельцу»: агент отмечает, что первое сообщение ушло (по этой отметке команда видит, кто начал работать)
  const wroteTag = (c) => `<span class="small muted" style="display:inline-flex;gap:4px;align-items:center;margin-top:8px">${ic('check')}Написал ${dm(c.wroteAt)}</span>`;
  const wroteBtn = (c) => (!c || c.status !== 'active' ? ''
    : c.wroteAt ? `<p style="margin:16px 0 0">${wroteTag(c)}</p>`
      : `<button class="btn btn-2 btn-block" style="margin-top:16px" data-act="wrote" data-id="${c.id}">${ic('check')}Написал владельцу</button>`);

  function claimSheet(r) {
    const map = {
      claimed: ['ok', 'check', `«${esc(r.claim?.name)}» твой до ${dm(r.claim?.expiresAt)}`, 'Пиши владельцу по шаблону и нажми у бизнеса «Написал владельцу». Согласится посмотреть черновик и с ценой: передавай клиента.'],
      mine: ['acc', 'pin', r.claim?.handed ? `«${esc(r.claim?.name)}» ты уже передал` : `«${esc(r.claim?.name)}» уже твой`, r.claim?.handed ? 'Статус смотри во вкладке «Клиенты».' : `Закреплён до ${dm(r.claim?.expiresAt)}.`],
      taken: ['bad', 'lock', 'Занят другим агентом', 'Этот бизнес уже закрепили. Бери следующий, их много.'],
      closed: ['bad', 'x', 'С ним уже общается команда', 'Этому бизнесу не пишем. Бери следующий.'],
    };
    const [cls, icon, title, text] = map[r.status] || map.taken;
    sheet(`<div class="res-ico ${cls}">${ic(icon)}</div>
      <h2 class="h2" style="margin-top:16px">${title}</h2><p class="muted">${text}</p>
      <div class="btn-row" style="margin-top:24px">
        ${r.status === 'claimed' ? '<button class="btn btn-2" data-act="section" data-id="soobshchenie">Шаблон</button>' : ''}
        <button class="btn" data-act="sheet-close" ${r.status === 'claimed' ? '' : 'style="grid-column:1/-1"'}>Понятно</button>
      </div>`);
  }

  // ---------- клиенты ----------
  const STEP = { new: 0, work: 1, draft: 2, paid: 3 };
  function vClientRow(c) {
    const idx = STEP[c.status] ?? 0;
    const refused = c.status === 'refused';
    const labels = ['Передан', 'В работе', c.kind === 'pomoshnik' ? 'Демо' : 'Черновик', 'Оплачен'];
    const badge = refused ? '<span class="badge bad">Отказ</span>'
      : c.status === 'paid' ? '<span class="badge ok">Оплачен</span>'
        : `<span class="badge acc">${labels[idx]}</span>`;
    const pay = c.pay ? `<div class="client-pay"><span class="muted">Твоя выплата</span>
        <span><b class="num">${rub(c.pay.payout)}</b> <span class="badge ${c.pay.status === 'paid' ? 'ok' : 'acc'}">${c.pay.status === 'paid' ? 'выплачено' : `до ${dm(c.pay.dueAt)}`}</span></span></div>` : '';
    return `<article class="client">
      <div class="client-head"><div class="item-main"><div class="item-title">${esc(c.name)}</div>
        <div class="item-sub">${c.via === 'intro' ? 'Знакомый · ' : ''}${KIND[c.kind] || ''}${c.price ? ` · ${rub(c.price)}` : ''} · ${dd(c.createdAt)}</div></div>${badge}</div>
      <div class="pipe ${c.status === 'paid' ? 'done' : ''} ${refused ? 'bad' : ''}">${[0, 1, 2, 3].map((i) => `<span class="${(refused ? i === 0 : i <= idx) ? 'on' : ''}"></span>`).join('')}</div>
      <div class="pipe-labels">${labels.map((t, i) => `<span class="${!refused && i === idx ? 'cur' : ''}">${t}</span>`).join('')}</div>
      ${pay}</article>`;
  }

  function vClients() {
    const list = S.d.clients;
    const active = isActive();
    return top() + `<div class="view">
      <h1 class="h1">Клиенты</h1>
      <p class="small muted" style="margin:8px 0 0">${active ? 'Знакомый бизнес передавай сразу, как владелец согласился познакомиться с Егором. Бизнес из 2ГИС передавай, когда владелец хочет посмотреть бесплатный черновик и согласен с твоей ценой.'
        : 'Знакомый бизнес передавай сразу, как владелец согласился познакомиться с Егором. Обучение и тест для этого не нужны.'}</p>
      <div class="${active ? 'btn-row' : ''} sec">
        <button class="btn ${active ? 'btn-2' : 'btn-block'}" data-act="intro">${ic('users')}Знакомый бизнес</button>
        ${active ? `<button class="btn" data-act="handoff">${ic('send')}Из 2ГИС</button>` : ''}
      </div>
      <section class="sec">
        ${list.length ? `<div class="list">${list.map(vClientRow).join('')}</div>`
          : `<div class="empty">${ic('users')}<h3 class="h3" style="margin-top:8px">Здесь будут твои клиенты</h3><p>Статус каждого: передан, в работе, черновик или демо, оплачен. И твоя выплата.</p></div>`}
      </section>
    </div>`;
  }

  // ---------- обучение ----------
  function vLearn() {
    const a = S.d.agent;
    const read = a.read || [];
    const total = window.KURS.length;
    const wait = a.testNextAt && a.testNextAt > nowS();
    const testState = a.status === 'active'
      ? `<span class="badge ok">${ic('check')}Сдан: ${a.testScore} из 10</span>`
      : wait ? `<span class="small muted">Пересдать после ${hm(a.testNextAt)}</span>`
        : `<span class="small muted">Нужно ${S.d.config.passScore} правильных из 10</span>`;
    return top() + `<div class="view">
      <h1 class="h1">Обучение</h1>
      <div class="sec-head" style="margin:16px 0 8px"><span class="small muted">Прочитано ${read.length} из ${total}</span><span class="small muted">≈ ${window.KURS.reduce((s, x) => s + x.min, 0)} мин</span></div>
      <div class="progress"><i style="width:${Math.round(read.length / total * 100)}%"></i></div>
      <div class="card lessons sec">${window.KURS.map((s, i) => {
        const r = read.includes(s.id);
        return `<button class="lesson ${r ? 'is-read' : ''}" data-act="section" data-id="${s.id}">
          <span class="lesson-n">${r ? ic('check') : String(i + 1).padStart(2, '0')}</span>
          <span><span class="h3" style="display:block">${esc(s.title)}</span><span class="small muted">${s.min} мин</span></span>${ic('right')}</button>`;
      }).join('')}</div>
      <section class="card card-pad sec">
        <div class="test-card"><div class="test-ico">${ic('award')}</div>
          <div class="item-main"><div class="h3">Тест: 10 вопросов</div>${testState}</div></div>
        ${a.status === 'active' ? '' : `<button class="btn btn-block" style="margin-top:16px" data-act="test" ${wait ? 'disabled' : ''}>${wait ? 'Пока рано' : 'Пройти тест'}</button>`}
      </section>
    </div>`;
  }

  function vBlock(b) {
    if (b.dyn === 'bonus') {
      const cfg = S.d?.config || {};
      if (cfg.bonusMode === 'first') {
        const fb = fBonus();
        return `<div class="note small"><b>Бонус за первого клиента:</b> если первый клиент передан в первые ${cfg.firstDays || 30} дней после регистрации, с его оплатой ты получишь ещё +${rub(fb.site)} за сайт или +${rub(fb.pomoshnik)} за ИИ-помощника. Один раз.</div>`;
      }
      return `<div class="note small"><b>Бонус за скорость:</b> передашь клиента в первые ${cfg.speedDays || 14} дней после теста, и с его оплатой получишь ещё +${rub(cfg.speedBonus || 1000)}. Один раз.</div>`;
    }
    if (b.p) return `<p>${b.p}</p>`;
    if (b.h) return `<h2 class="h3">${b.h}</h2>`;
    if (b.note) return `<div class="note small">${b.note}</div>`;
    if (b.list) return `<ul>${b.list.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    if (b.steps) return `<ol class="steps">${b.steps.map(([t, d]) => `<li><b>${t}</b><div class="small muted">${d}</div></li>`).join('')}</ol>`;
    if (b.tpl) return vTpl(b.tpl, b.label);
    if (b.links) return `<div>${b.links.map(([t, u, d]) => `<a class="work" href="${esc(u)}" data-act="open" data-url="${esc(u)}"><span><b>${esc(t)}</b><span class="small muted" style="display:block">${esc(d)}</span></span>${ic('ext')}</a>`).join('')}</div>`;
    if (b.qa) {
      return `<div>${b.qa.map(([q, a, n]) => `<details class="qa"><summary>${esc(q)}${ic('right')}</summary>
        <div class="qa-body">${vTpl(a)}${n ? `<div class="note small">${esc(n)}</div>` : ''}</div></details>`).join('')}</div>`;
    }
    return '';
  }
  const vTpl = (text, label) => `<div class="tpl">${label ? `<div class="tpl-label">${esc(label)}</div>` : ''}
    <div class="tpl-text">${esc(text)}</div>
    <button class="link-btn copy" data-act="copy" data-text="${esc(text)}">${ic('copy')}Скопировать</button></div>`;

  function vSection(id) {
    const i = window.KURS.findIndex((s) => s.id === id);
    const s = window.KURS[i];
    const last = i === window.KURS.length - 1;
    const active = isActive();
    return topBack('Обучение', `${i + 1} из ${window.KURS.length}`) + `<article class="read stack view">
      <h1 class="h1">${esc(s.title)}</h1>
      ${s.blocks.map(vBlock).join('')}
    </article>
    <div class="bar"><div class="bar-in"><button class="btn" data-act="section-done" data-id="${s.id}">${last ? (active ? 'Готово' : 'Прочитал, к тесту') : 'Прочитал, дальше'}${ic('right')}</button></div></div>`;
  }

  // ---------- тест ----------
  function vTest() {
    const t = S.test;
    if (!t || t.loading) return topBack('Обучение') + '<div class="sk" style="height:320px;margin-top:24px"></div>';
    if (t.waitUntil) {
      return topBack('Обучение') + `<div class="view" style="padding-top:48px"><div class="res-ico acc">${ic('clock')}</div>
        <h1 class="h2" style="margin-top:16px">Пересдать можно после ${hm(t.waitUntil)}</h1>
        <p class="muted">Пока перечитай разделы, где были ошибки.</p>
        <button class="btn" data-act="back" style="margin-top:24px">К обучению</button></div>`;
    }
    if (t.result) return vTestResult();
    const q = t.qs[t.i];
    const chosen = t.ans[t.i];
    return topBack('Обучение', `Вопрос ${t.i + 1} из ${t.qs.length}`) + `<div class="view">
      <div class="qbar">${t.qs.map((_, k) => `<span class="${k <= t.i ? 'on' : ''}"></span>`).join('')}</div>
      <h1 class="h2" style="margin-top:24px">${esc(q.q)}</h1>
      <div style="margin-top:24px">${q.a.map((x, k) => `<button class="opt ${chosen === k ? 'on' : ''}" data-act="opt" data-k="${k}">
        <span class="opt-l">${'АБВГ'[k]}</span><span>${esc(x)}</span></button>`).join('')}</div>
    </div>
    <div class="bar"><div class="bar-in">
      ${t.i > 0 ? `<button class="btn btn-2" data-act="q-prev" aria-label="Предыдущий вопрос">${ic('left')}</button>` : ''}
      <button class="btn" data-act="q-next" ${chosen === undefined || t.sending ? 'disabled' : ''}>${t.i === t.qs.length - 1 ? (t.sending ? 'Проверяю…' : 'Готово') : 'Дальше'}</button>
    </div></div>`;
  }

  function vTestResult() {
    const r = S.test.result;
    if (r.passed) {
      return topBack('Обучение') + `<div class="view" style="padding-top:48px">
        <div class="done-ico" data-burst="test">${ic('check')}</div>
        <div class="score num" style="margin-top:24px">${r.score} из ${r.total || 10}</div>
        <h1 class="h2" style="margin-top:8px">Тест сдан, кабинет открыт</h1>
        <p class="muted">Теперь закрепляй бизнесы и передавай клиентов. Начни со свежих карточек в 2ГИС: они отвечают охотнее всего.</p>
        <button class="btn btn-block" data-act="go-claim" style="margin-top:24px">Закрепить первый бизнес</button></div>`;
    }
    const titles = (r.topics || []).map((id) => window.KURS.find((s) => s.id === id)).filter(Boolean);
    return topBack('Обучение') + `<div class="view" style="padding-top:48px">
      <div class="res-ico bad">${ic('x')}</div>
      <div class="score num" style="margin-top:24px">${r.score} из ${r.total || 10}</div>
      <h1 class="h2" style="margin-top:8px">Чуть-чуть не хватило</h1>
      <p class="muted">Нужно ${S.d.config.passScore}. Перечитай разделы ниже, пересдать можно после ${hm(r.waitUntil)}.</p>
      <div class="list" style="margin-top:16px">${titles.map((s) => `<button class="item" data-act="section" data-id="${s.id}"><span class="item-main item-title">${esc(s.title)}</span>${ic('right')}</button>`).join('')}</div>
    </div>`;
  }

  // ---------- передача клиента ----------
  function newHo(claimId) {
    return { step: 1, claimId: claimId || null, other: false, url: '', name: '', contact: '', owner: '', kind: 'obychny', price: '', reply: '', wishes: '', photo: null, photoUrl: '', agreeDraft: false, agreePrice: false, done: false };
  }

  function vHandoff() {
    const h = S.ho;
    if (h.done) {
      return topBack('Закрыть') + `<div class="view" style="padding-top:48px">
        <div class="done-ico" data-burst="ho-${esc(h.clientId || '')}">${ic('check')}</div>
        <h1 class="h2" style="margin-top:24px">Клиент у команды</h1>
        <p class="muted">Егор напишет ему в ближайшее время. Статус и выплату увидишь во вкладке «Клиенты».</p>
        <div style="margin-top:24px">${vTpl('Супер! Передаю вас Егору, он соберёт черновик и напишет вам в ближайшее время.', 'Напиши клиенту')}</div>
      </div>
      <div class="bar"><div class="bar-in"><button class="btn" data-act="ho-finish">К клиентам</button></div></div>`;
    }
    const titles = ['Какой бизнес', 'Кто владелец', 'Цена', 'Проверка'];
    let body = '';
    if (h.step === 1) {
      const claims = S.d.claims.filter((c) => c.status === 'active' && !S.hidden.has(c.id));
      body = `${claims.map((c) => `<button class="pick ${h.claimId === c.id && !h.other ? 'on' : ''}" data-act="ho-pick" data-id="${c.id}">
          <span class="radio"></span><span class="item-main"><span class="item-title" style="display:block">${esc(c.name)}</span><span class="item-sub" style="display:block">${esc(host(c.url))}</span></span></button>`).join('')}
        <button class="pick ${h.other ? 'on' : ''}" data-act="ho-other"><span class="radio"></span><span class="item-main"><b>Другой бизнес</b><span class="item-sub" style="display:block">Ещё не закреплён: проверим и закрепим сразу</span></span></button>
        ${h.other ? `<div class="card" style="margin-top:16px">
          <label class="field"><span class="label">Ссылка на карточку 2ГИС или Яндекс Карт</span><input class="input" data-bind="ho.url" inputmode="url" value="${esc(h.url)}" placeholder="https://2gis.ru/…/firm/…"></label>
          <label class="field"><span class="label">Название</span><input class="input" data-bind="ho.name" maxlength="120" value="${esc(h.name)}"></label></div>` : ''}`;
    } else if (h.step === 2) {
      body = `<label class="field"><span class="label">Контакт владельца: ник Telegram или номер WhatsApp</span>
          <input class="input" data-bind="ho.contact" autocomplete="off" maxlength="120" value="${esc(h.contact)}" placeholder="@nick или +7 900 000-00-00"></label>
        <label class="field"><span class="label">Как его зовут</span>
          <input class="input" data-bind="ho.owner" autocomplete="off" maxlength="80" value="${esc(h.owner)}" placeholder="Ирина"></label>`;
    } else if (h.step === 3) {
      body = `<div class="seg">${['obychny', 'slozhny', 'krupny'].map((k) => `<button data-act="ho-kind" data-k="${k}" class="${h.kind === k ? 'on' : ''}">${{ obychny: 'Обычный', slozhny: 'Сложный', krupny: 'Крупный' }[k]}</button>`).join('')}</div>
        ${h.kind === 'krupny'
          ? '<div class="note small" style="margin-top:16px">Крупный проект (опт, личный кабинет, 1С, от 100 000 ₽): цену и сроки не называешь, команда разберёт отдельно. Вознаграждение обсудим под проект.</div>'
          : `<label class="field" style="margin-top:16px"><span class="label">Цена, которую ты назвал, ₽</span>
              <input class="input" data-bind="ho.price" inputmode="numeric" maxlength="7" value="${esc(h.price)}" placeholder="${prices()[h.kind]}">
              <span class="hint">${h.kind === 'obychny' ? 'От 10 000 до 25 000 ₽.' : 'От 20 000 ₽: наша цена за сложный сайт (разделы, онлайн-запись, абонементы, кабинет).'}</span></label>
            <div class="share" id="ho-share">${shareHtml()}</div>`}
        <label class="field" style="margin-top:16px"><span class="label">${h.kind === 'krupny' ? 'Что им нужно' : 'Что он ответил на цену'}</span>
          <textarea class="input" data-bind="ho.reply" maxlength="500" placeholder="${h.kind === 'krupny' ? 'Каталог для оптовых клиентов, связь с 1С' : 'Норм, давайте черновик'}">${esc(h.reply)}</textarea></label>`;
    } else {
      body = `<label class="field"><span class="label">Что ему важно</span>
          <textarea class="input" data-bind="ho.wishes" maxlength="1000" placeholder="Цены и запись в DIKIDI, фото работ, к пятнице">${esc(h.wishes)}</textarea></label>
        <label class="photo" style="margin-top:16px">${h.photoUrl ? `<img src="${h.photoUrl}" alt="" width="56" height="56">` : `<span class="test-ico">${ic('image')}</span>`}
          <span class="item-main"><b>${h.photo ? 'Скриншот добавлен' : 'Скриншот переписки'}</b><span class="small muted" style="display:block">${h.photo ? 'Нажми, чтобы заменить' : 'Чтобы Егор видел, о чём договорились'}</span></span>
          <input type="file" accept="image/*" data-file="ho"></label>
        <div style="margin-top:24px">
          <label class="check"><input type="checkbox" data-bind="ho.agreeDraft" ${h.agreeDraft ? 'checked' : ''}><span class="box">${ic('check')}</span>
            <span>Владелец хочет посмотреть бесплатный черновик</span></label>
          <label class="check"><input type="checkbox" data-bind="ho.agreePrice" ${h.agreePrice ? 'checked' : ''}><span class="box">${ic('check')}</span>
            <span>${h.kind === 'krupny' ? 'Он знает, что цену назовёт команда' : 'Он знает мою цену и согласен, платит за готовый сайт'}</span></label>
        </div>`;
    }
    return topBack(h.step === 1 ? 'Отмена' : 'Назад', `Шаг ${h.step} из 4`) + `<div class="view">
      <div class="stepper">${[1, 2, 3, 4].map((i) => `<span class="${i <= h.step ? 'on' : ''}"></span>`).join('')}</div>
      <h1 class="h1" style="margin:24px 0">${titles[h.step - 1]}</h1>
      ${body}
      ${S.hoErr ? `<div class="err-text" style="margin-top:16px">${esc(S.hoErr)}</div>` : ''}
    </div>
    <div class="bar"><div class="bar-in">
      <button class="btn" data-act="ho-next" ${S.busy ? 'disabled' : ''}>${h.step === 4 ? (S.busy ? 'Отправляю…' : 'Передать клиента') : 'Дальше'}</button>
    </div></div>`;
  }

  function shareHtml() {
    const h = S.ho;
    const price = Number(String(h.price).replace(/\D/g, ''));
    const our = prices()[h.kind];
    if (!price || price < our) return `<span class="small muted">Впиши цену, покажу твою долю</span><span class="num">…</span>`;
    const r = payout(price, our, (S.d.month.paidCount || 0) + 1);
    return `<span class="small">Твоя доля после оплаты<span class="muted" style="display:block">ставка ${pct(r.rate)}${r.markup ? ' + половина наценки' : ''}</span></span><span class="num">${rub(r.total)}</span>`;
  }

  function hoValidate() {
    const h = S.ho;
    if (h.step === 1) {
      if (!h.other && !h.claimId) return 'Выбери бизнес.';
      if (h.other && !h.url.trim()) return 'Вставь ссылку на карточку.';
      if (h.other && h.name.trim().length < 2) return ERR.name;
    }
    if (h.step === 2 && h.contact.trim().length < 3) return ERR.contact;
    if (h.step === 3 && h.kind !== 'krupny') {
      const p = Number(String(h.price).replace(/\D/g, ''));
      if (!p || p < prices()[h.kind]) return `Цена не ниже нашей: ${rub(prices()[h.kind])}.`;
      if (h.kind === 'obychny' && p > (S.d.config.cap || 25000)) return ERR.price_high;
    }
    if (h.step === 4 && (!h.agreeDraft || !h.agreePrice)) return ERR.agree;
    return '';
  }

  async function hoSubmit() {
    const h = S.ho;
    S.busy = true; render();
    const body = {
      claimId: h.other ? null : h.claimId, url: h.other ? h.url : '', name: h.other ? h.name : '',
      contact: h.contact, owner: h.owner, kind: h.kind, price: h.kind === 'krupny' ? null : Number(String(h.price).replace(/\D/g, '')),
      reply: h.reply, wishes: h.wishes, agreeDraft: h.agreeDraft, agreePrice: h.agreePrice,
    };
    const j = await api('/api/client', body, h.photo);
    S.busy = false;
    if (!j.ok) {
      S.hoErr = errText(j.error);
      if (['closed', 'taken', 'claim', 'link', 'short', 'name', 'dup'].includes(j.error)) h.step = 1;
      else if (j.error === 'contact') h.step = 2;
      else if (/^price/.test(j.error) || j.error === 'kind') h.step = 3;
      render(); haptic('error');
      return;
    }
    S.d = j.state;
    h.clientId = j.clientId;
    h.done = true;
    render(); // отклик вибрацией и салют даёт fx()
  }

  // ---------- знакомый бизнес (предложение 246): можно сразу после анкеты, без теста ----------
  // Агент знакомит, продаём мы: цену называет Егор, агенту 20 % с оплаты. Сервер проверяет, не общаемся ли мы уже с бизнесом.
  const KNOW_UI = { client: 'Мой клиент', place: 'Я у них клиент', friend: 'Знакомый' };
  function newIntro() {
    return { kind: 'obychny', name: '', url: '', contact: '', owner: '', know: '', first: 'owner', note: '', photo: null, photoUrl: '', done: false };
  }
  function introOwnerText(x) {
    const nick = S.d.config.contactNick || '@axtoya';
    const what = x.kind === 'pomoshnik' ? 'покажет, как это работает' : 'покажет пример';
    return x.first === 'egor'
      ? `Передал ваш контакт Егору, он напишет в ближайшее время: ${what} и сразу скажет цену.`
      : `Напишите, пожалуйста, Егору в Telegram: ${nick}. Скажите, что вы от меня: он ${what} и сразу скажет цену.`;
  }

  function vIntro() {
    const x = S.intro;
    if (x.done) {
      return topBack('Закрыть') + `<div class="view" style="padding-top:48px">
        <div class="done-ico" data-burst="in-${esc(x.clientId || '')}">${ic('check')}</div>
        <h1 class="h2" style="margin-top:24px">Бизнес закреплён за тобой</h1>
        <p class="muted">${x.first === 'egor' ? 'Егор напишет владельцу в ближайшее время. Статус увидишь во вкладке «Клиенты».'
          : 'Осталось, чтобы владелец написал Егору. Отправь ему это сообщение, статус увидишь во вкладке «Клиенты».'}</p>
        <div style="margin-top:24px">${vTpl(introOwnerText(x), 'Напиши владельцу')}</div>
      </div>
      <div class="bar"><div class="bar-in"><button class="btn" data-act="in-finish">К клиентам</button></div></div>`;
    }
    const pick = (k, title, sub) => `<button class="pick ${x.first === k ? 'on' : ''}" data-act="in-first" data-k="${k}"><span class="radio"></span>
      <span class="item-main"><b>${title}</b><span class="item-sub" style="display:block;white-space:normal">${sub}</span></span></button>`;
    return topBack('Отмена') + `<div class="view">
      <h1 class="h1" style="margin:24px 0 8px">Знакомый бизнес</h1>
      <p class="small muted" style="margin:0">Ты знакомишь, продаём мы: цену называет Егор, тебе 20 % с оплаты клиента. Проверим, не общаемся ли мы с ним уже, и закрепим за тобой.</p>
      <div class="seg sec">${[['obychny', 'Сайт'], ['pomoshnik', 'ИИ-помощник']].map(([k, t]) => `<button data-act="in-kind" data-k="${k}" class="${x.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <label class="field" style="margin-top:16px"><span class="label">Название бизнеса</span>
        <input class="input" data-bind="in.name" autocomplete="off" maxlength="120" value="${esc(x.name)}" placeholder="Студия ресниц «Взгляд»"></label>
      <label class="field"><span class="label">Ссылка на 2ГИС, Яндекс Карты или Instagram</span>
        <input class="input" data-bind="in.url" inputmode="url" autocomplete="off" maxlength="500" value="${esc(x.url)}" placeholder="https://2gis.ru/…/firm/…"></label>
      <label class="field"><span class="label">Контакт владельца: ник Telegram или номер</span>
        <input class="input" data-bind="in.contact" autocomplete="off" maxlength="120" value="${esc(x.contact)}" placeholder="@nick или +7 900 000-00-00">
        <span class="hint">Хватит чего-то одного: ссылки или контакта. По ним проверим, свободен ли бизнес.</span></label>
      <label class="field"><span class="label">Как зовут владельца</span>
        <input class="input" data-bind="in.owner" autocomplete="off" maxlength="80" value="${esc(x.owner)}" placeholder="Ирина"></label>
      <div class="field"><span class="label">Откуда ты его знаешь</span>
        <div class="seg">${Object.entries(KNOW_UI).map(([k, t]) => `<button data-act="in-know" data-k="${k}" class="${x.know === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="field"><span class="label">Кто напишет первым</span>
        ${pick('owner', 'Владелец напишет Егору сам', `Лучше всего: он пишет в Telegram ${esc(S.d.config.contactNick || '@axtoya')}, что от тебя`)}
        ${pick('egor', 'Пусть Егор напишет первым', 'Только если владелец согласен. Нужен его контакт')}</div>
      <label class="field"><span class="label">Что важно знать</span>
        <textarea class="input" data-bind="in.note" maxlength="1000" placeholder="Сайта нет, запись через DIKIDI. Сообщений много, ночью не отвечают">${esc(x.note)}</textarea></label>
      <label class="photo" style="margin-top:16px">${x.photoUrl ? `<img src="${x.photoUrl}" alt="" width="56" height="56">` : `<span class="test-ico">${ic('image')}</span>`}
        <span class="item-main"><b>${x.photo ? 'Скриншот добавлен' : 'Скриншот переписки, если есть'}</b><span class="small muted" style="display:block">${x.photo ? 'Нажми, чтобы заменить' : 'Не обязательно'}</span></span>
        <input type="file" accept="image/*" data-file="in"></label>
      ${S.introErr ? `<div class="err-text" style="margin-top:16px">${esc(S.introErr)}</div>` : ''}
    </div>
    <div class="bar"><div class="bar-in">
      <button class="btn" data-act="in-send" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Проверяю…' : 'Отметить бизнес'}</button>
    </div></div>`;
  }

  function introValidate() {
    const x = S.intro;
    if (x.name.trim().length < 2) return ERR.name;
    if (!x.url.trim() && !x.contact.trim()) return ERR.empty;
    if (!x.know) return ERR.know;
    if (!x.first) return ERR.first;
    if (x.first === 'egor' && x.contact.trim().length < 3) return 'Чтобы Егор написал первым, нужен контакт владельца: ник или номер.';
    return '';
  }

  async function introSubmit() {
    const x = S.intro;
    const e = introValidate();
    if (e) { S.introErr = e; render(); haptic('error'); return; }
    S.busy = true; S.introErr = ''; render();
    const body = { kind: x.kind, name: x.name, url: x.url, contact: x.contact, owner: x.owner, know: x.know, first: x.first, note: x.note };
    const j = await api('/api/intro', body, x.photo);
    S.busy = false;
    if (!j.ok) {
      S.introErr = j.error === 'limit_day' ? 'На сегодня хватит, продолжим завтра.' : errText(j.error);
      render(); haptic('error');
      return;
    }
    S.d = j.state;
    x.clientId = j.clientId;
    x.done = true;
    render(); window.scrollTo(0, 0);
  }

  // Сжимаем скриншот перед отправкой (до 1600 px по длинной стороне)
  async function compress(file) {
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82));
    } catch { return file; }
  }

  // ---------- команда: что делают агенты (видно только чатам команды) ----------
  async function loadTeam(manual) {
    if (S.teamBusy) return;
    S.teamBusy = true;
    if (manual) render();
    const j = await api('/api/team');
    S.teamBusy = false;
    if (!j.ok) { toast(errText(j.error)); render(); return; }
    S.team = j;
    if (S.tab === 'team' && !S.screen) render();
    if (manual) haptic('success');
  }
  async function loadTeamAgent(id) {
    const j = await api('/api/team/agent', { id });
    if (S.screen?.name !== 'agent' || S.screen.id !== id) return;
    if (!j.ok) { toast(errText(j.error)); goBack(); return; }
    S.teamAgent = j;
    render();
  }

  const hmMsk = (ts) => `${String(msk(ts).getUTCHours()).padStart(2, '0')}:${String(msk(ts).getUTCMinutes()).padStart(2, '0')}`;
  const ago = (ts) => {
    if (!ts) return 'нет данных';
    const d = Math.max(0, nowS() - ts);
    if (d < 60) return 'только что';
    if (d < 3600) return Math.floor(d / 60) + ' мин назад';
    if (d < 86400) return Math.floor(d / 3600) + ' ч назад';
    if (d < 7 * 86400) { const n = Math.floor(d / 86400); return n + ' ' + plural(n, ['день', 'дня', 'дней']) + ' назад'; }
    return dd(ts);
  };
  const agoTag = (ts) => '<span class="ago' + (ts && nowS() - ts > 2 * 86400 ? ' old' : '') + '">' + ic('clock') + ago(ts) + '</span>';
  const secTitle = (id) => (window.KURS.find((x) => x.id === id) || {}).title || id;
  const CL_ST = { new: 'передан', work: 'в работе', draft: 'черновик у клиента', paid: 'оплатил', refused: 'отказ' };
  const REMIND_NAME = {
    anketa: 'заполнить анкету', learn: 'дочитать обучение', claim: 'закрепить первый бизнес',
    d3: 'день 3, вспомнить знакомые бизнесы', d7: 'день 7, что мешает (с кнопками)', d14: 'день 14, статус клиента', d30: 'день 30, последнее',
  };
  // Кнопки касания 7-го дня (как в боте, R7_ROWS в src/index.js)
  const R7_NAME = { 1: 'Некому писать', 2: 'Неловко предлагать', 3: 'Нет времени', 4: 'Уже написал(а)' };

  // Одно действие агента словами (без рода: «Тест сдан», а не «сдал»)
  function evText(e) {
    const i = e.info || '';
    switch (e.kind) {
      case 'start': return 'Старт в боте' + (i ? ' · откуда: ' + esc(i) : '');
      case 'open': return 'Вход в кабинет';
      case 'profile': return 'Анкета: ' + esc(i);
      case 'read': return 'Прочитан раздел «' + esc(secTitle(i)) + '»';
      case 'pass': return 'Тест сдан: ' + esc(i) + ' из 10';
      case 'fail': return 'Тест не сдан: ' + esc(i) + ' из 10';
      case 'claim': return 'Закреплён бизнес «' + esc(i) + '»';
      case 'release': return 'Освобождён бизнес «' + esc(i) + '»';
      case 'expire': return 'Кончилось закрепление «' + esc(i) + '»';
      case 'client': return 'Передан клиент «' + esc(i) + '»';
      case 'intro': return 'Передан знакомый бизнес «' + esc(i) + '»';
      case 'wrote': return 'Написал владельцу «' + esc(i) + '»';
      case 'r7': return 'Ответ на 7-й день: ' + esc(R7_NAME[i] || i);
      case 'status': { const k = i.indexOf('|'); return 'Клиент «' + esc(i.slice(k + 1)) + '»: ' + (CL_ST[i.slice(0, k)] || esc(i.slice(0, k))); }
      case 'question': return 'Вопрос: ' + esc(i);
      case 'remind': return 'Бот напомнил: ' + (REMIND_NAME[i] || esc(i));
      case 'lead': return 'Получено готовых бизнесов от команды: ' + esc(i);
      case 'admin_fail': return 'Неверный код команды (/admin)';
      default: return esc(e.kind);
    }
  }
  const evIcon = { start: 'send', open: 'home', profile: 'users', read: 'book', pass: 'award', fail: 'alert', claim: 'pin', release: 'x', expire: 'clock', client: 'send', status: 'wallet', question: 'msg', remind: 'clock', admin_fail: 'lock', lead: 'pin', intro: 'users', wrote: 'msg', r7: 'msg' };
  const evDim = (k) => k === 'open' || k === 'remind' || k === 'expire';

  // Этап агента одной плашкой
  function stage(a, total) {
    if (a.status === 'blocked') return ['bad', 'Заблокирован'];
    if (a.paid) return ['ok', 'Оплатили: ' + a.paid];
    if (a.clients) return ['ok', 'Клиентов: ' + a.clients];
    if (a.inactive) return ['', 'Не начал за 30 дней'];
    if (a.wrote) return ['acc', 'Пишет: ' + a.wrote];
    if (a.status === 'active') return a.claimsActive ? ['acc', 'Ищет: ' + a.claimsActive + ' ' + plural(a.claimsActive, ['бизнес', 'бизнеса', 'бизнесов'])] : ['acc', 'Тест сдан'];
    if (a.status === 'learning') return ['', a.testTries ? 'Тест не сдан' : 'Учится ' + a.read + '/' + total];
    return ['', 'Без анкеты'];
  }

  function vTeam() {
    const T = S.team;
    const head = '<div class="sec-head" style="margin:0"><h1 class="h1">Команда</h1>' +
      '<button class="link-btn" data-act="team-refresh" ' + (S.teamBusy ? 'disabled' : '') + '>' + ic('refresh') + (S.teamBusy ? 'Обновляю…' : 'Обновить') + '</button></div>';
    if (!T) {
      return top() + '<div class="view">' + head + '<div class="empty sec">' + ic('activity') + '<h3 class="h3" style="margin-top:8px">Загружаю агентов…</h3><p>Если долго, нажми «Обновить».</p></div></div>';
    }
    const su = T.summary;
    const kpi = (n, t, sub) => '<div class="kpi"><span class="num">' + n + '</span><span class="small">' + t + '</span>' + (sub ? '<span class="small kpi-sub">' + sub + '</span>' : '') + '</div>';
    const max = Math.max(1, T.funnel[0][1]);
    const fnRows = (rows, base) => rows.map(([t, n], i) => {
      const prev = i ? rows[i - 1][1] : base;
      const conv = (i || base) && prev ? ' <span class="muted">· ' + Math.round(n / prev * 100) + ' %</span>' : '';
      return '<div class="fn-row"><span class="small">' + t + conv + '</span><span class="num small">' + n + '</span>' +
        '<div class="fn-bar"><i style="width:' + Math.round(n / max * 100) + '%"></i></div></div>';
    }).join('');
    const funnel = fnRows(T.funnel);
    // Путь «сам пишу по 2ГИС» отдельно: проценты от заполнивших анкету
    const funnelCold = T.funnelCold ? fnRows(T.funnelCold, T.funnel[1] ? T.funnel[1][1] : 0) : '';
    const byId = Object.fromEntries(T.agents.map((a) => [a.id, a]));
    const agents = T.agents.map((a) => {
      const [cls, label] = stage(a, T.sections);
      const meta = [
        'обучение ' + a.read + '/' + T.sections,
        a.testScore != null ? 'тест ' + a.testScore + '/10' + (a.testTries > 1 ? ' (' + a.testTries + ' попыт.)' : '') : '',
        a.claimsOwn ? 'сам закрепил ' + a.claimsOwn : '',
        a.wrote ? 'написал ' + a.wrote : '',
        a.intro ? 'знакомых ' + a.intro : '',
        a.leads ? 'от команды ' + a.leads : '',
        a.source ? 'откуда: ' + esc(a.source) : '',
      ].filter(Boolean).map((x) => '<span>' + x + '</span>').join('');
      return '<button class="item ag" data-act="team-agent" data-id="' + a.id + '"><div class="item-main">' +
        '<div class="ag-top"><span class="item-title">' + esc(a.name) + '</span><span class="badge ' + cls + '">' + label + '</span></div>' +
        '<div class="item-sub">' + [a.username ? '@' + esc(a.username) : '', esc(a.city)].filter(Boolean).join(' · ') + '</div>' +
        '<div class="ag-meta">' + meta + '</div>' +
        '<div class="ag-last"><span>' + (a.last ? evText(a.last) : 'Пока без действий') + '</span>' + agoTag(a.seenAt) + '</div>' +
        '</div>' + ic('right') + '</button>';
    }).join('');
    const feed = T.feed.map((e) => {
      const a = byId[e.agentId];
      return '<div class="feed-row' + (evDim(e.kind) ? ' dim' : '') + '"><span class="feed-t">' + dd(e.ts) + '<br>' + hmMsk(e.ts) + '</span>' +
        '<span><b>' + esc(a ? a.name : 'Агент ' + e.agentId) + '</b><br>' + evText(e) + '</span></div>';
    }).join('');
    return top() + '<div class="view">' + head +
      '<p class="small muted" style="margin:8px 0 0">Видно только команде. Твой чат в цифры не входит.</p>' +
      '<div class="kpis sec">' +
        kpi(su.agents, plural(su.agents, ['агент', 'агента', 'агентов']), 'за сутки заходили ' + su.active24) +
        kpi(su.working, 'сдали тест', 'работают') +
        kpi(su.claimsActive, 'бизнесов закреплено', 'сейчас') +
        kpi(su.clients, plural(su.clients, ['клиент', 'клиента', 'клиентов']), 'оплатили ' + su.paid) +
      '</div>' +
      (su.payDue || su.payPaid ? '<p class="small muted" style="margin:16px 0 0">Выплаты агентам: к выплате ' + rub(su.payDue) + ', выплачено ' + rub(su.payPaid) + '</p>' : '') +
      '<p class="small ' + ((su.leadsLeft || 0) < 30 ? '' : 'muted') + '" style="margin:8px 0 0">Готовые бизнесы для новичков: в запасе ' + (su.leadsLeft || 0) + ', выдано ' + (su.leadsGiven || 0) +
        ((su.leadsLeft || 0) < 30 ? '. Мало: скажи Claude «пополни готовые бизнесы агентам»' : '') + '</p>' +
      (su.base7 ? '<p class="small" style="margin:8px 0 0"><b>Главная цифра:</b> написали владельцу в первые 7 дней ' + su.wrote7 + ' из ' + su.base7 + ' (' + Math.round(su.wrote7 / su.base7 * 100) + ' %)</p>' : '') +
      '<section class="sec"><div class="sec-head"><h2 class="h2">Воронка</h2></div><div class="card card-pad funnel">' + funnel + '</div></section>' +
      (funnelCold ? '<section class="sec"><div class="sec-head"><h2 class="h2">Сами пишут по 2ГИС</h2></div><div class="card card-pad funnel">' + funnelCold + '</div></section>' : '') +
      '<section class="sec"><div class="sec-head"><h2 class="h2">Агенты</h2><span class="small muted">сначала недавние</span></div>' +
        (agents ? '<div class="list">' + agents + '</div>' : '<div class="empty">' + ic('users') + '<h3 class="h3" style="margin-top:8px">Агентов пока нет</h3><p>Как кто-то откроет бота, он появится здесь.</p></div>') + '</section>' +
      '<section class="sec"><div class="sec-head"><h2 class="h2">Лента</h2><span class="small muted">последние ' + T.feed.length + ', время МСК</span></div>' +
        (feed ? '<div class="card card-pad feed">' + feed + '</div>' : '<div class="empty"><p>Действий пока нет.</p></div>') + '</section>' +
      '</div>';
  }

  function vTeamAgent() {
    const D = S.teamAgent;
    if (!D) return topBack('Команда') + '<div class="view"><div class="empty sec">' + ic('activity') + '<h3 class="h3" style="margin-top:8px">Загружаю…</h3></div></div>';
    const a = D.agent;
    const total = D.sections;
    const t = nowS();
    const kpi = (n, txt) => '<div class="kpi"><span class="num">' + n + '</span><span class="small">' + txt + '</span></div>';
    const clSt = (c) => c.status === 'handed' ? ['ok', 'передан'] : c.status === 'active' && c.expiresAt > t ? ['acc', (c.wroteAt ? 'написал, ' : '') + 'до ' + dm(c.expiresAt)]
      : c.status === 'released' ? ['', 'освобождён'] : ['', 'срок кончился'];
    const claims = D.claims.map((c) => { const [k, l] = clSt(c);
      return '<div class="item"><div class="item-main"><div class="item-title wrap">' + esc(c.name) + '</div><div class="item-sub">' + esc(/^https?:|2gis|yandex/i.test(c.url || '') ? host(c.url) : (c.url || '')) + ' · ' + dd(c.createdAt) + '</div></div><span class="badge ' + k + '">' + l + '</span></div>'; }).join('');
    const clients = D.clients.map((c) =>
      '<div class="item"><div class="item-main"><div class="item-title wrap">' + esc(c.name) + '</div><div class="item-sub">' + (c.via === 'intro' ? 'знакомый · ' : '') + (KIND[c.kind] || '') + (c.price ? ' · ' + rub(c.price) : '') + ' · ' + dd(c.createdAt) + '</div></div>' +
      '<span class="badge ' + (c.status === 'paid' ? 'ok' : c.status === 'refused' ? 'bad' : 'acc') + '">' + (CL_ST[c.status] || c.status) + '</span></div>').join('');
    const qs = D.questions.map((q) => '<div class="feed-row"><span class="feed-t">' + dd(q.createdAt) + '</span><span>' + esc(q.text) + (q.answer ? '<br><span class="muted">Ответ: ' + esc(q.answer) + '</span>' : '<br><span class="muted">Без ответа</span>') + '</span></div>').join('');
    const hist = D.events.map((e) => '<div class="feed-row' + (evDim(e.kind) ? ' dim' : '') + '"><span class="feed-t">' + dd(e.ts) + '<br>' + hmMsk(e.ts) + '</span><span class="ev">' + ic(evIcon[e.kind] || 'right') + '<span>' + evText(e) + '</span></span></div>').join('');
    const left = window.KURS.filter((x) => !a.read.includes(x.id)).map((x) => x.title);
    return topBack('Команда') + '<div class="view">' +
      '<h1 class="h1">' + esc(a.name) + '</h1>' +
      '<p class="small muted" style="margin:8px 0 0">' + [a.username ? '@' + esc(a.username) : '', esc(a.city), a.source ? 'откуда: ' + esc(a.source) : '', 'с ' + dm(a.createdAt)].filter(Boolean).join(' · ') + '</p>' +
      '<p style="margin:8px 0 0">' + agoTag(a.seenAt) + '</p>' +
      (a.username ? '<button class="btn btn-2 btn-block sec" data-act="open" data-url="https://t.me/' + esc(a.username) + '">' + ic('send') + 'Написать в Telegram</button>' : '') +
      '<div class="kpis sec">' +
        kpi(a.read.length + '/' + total, 'обучение') +
        kpi(a.testScore != null ? a.testScore + '/10' : '–', a.testTries ? 'тест, попыток ' + a.testTries : 'тест') +
        kpi(D.claims.length, 'бизнесов всего') +
        kpi(D.clients.length, 'клиентов') +
      '</div>' +
      (D.money.due || D.money.paid ? '<p class="small muted" style="margin:16px 0 0">Выплаты: к выплате ' + rub(D.money.due) + ', выплачено ' + rub(D.money.paid) + '</p>' : '') +
      (left.length && a.status !== 'new' ? '<div class="note small sec">Не прочитано: ' + left.map(esc).join(', ') + '</div>' : '') +
      (claims ? '<section class="sec"><div class="sec-head"><h2 class="h2">Бизнесы</h2><span class="small muted">' + D.claims.length + '</span></div><div class="list">' + claims + '</div></section>' : '') +
      (clients ? '<section class="sec"><div class="sec-head"><h2 class="h2">Клиенты</h2></div><div class="list">' + clients + '</div></section>' : '') +
      (qs ? '<section class="sec"><div class="sec-head"><h2 class="h2">Вопросы</h2></div><div class="card card-pad feed">' + qs + '</div></section>' : '') +
      '<section class="sec"><div class="sec-head"><h2 class="h2">История</h2><span class="small muted">' + D.events.length + '</span></div>' +
        (hist ? '<div class="card card-pad feed">' + hist + '</div>' : '<div class="empty"><p>Действий пока нет.</p></div>') + '</section>' +
      '</div>';
  }

  // ---------- экраны поверх вкладок ----------
  function vScreen() {
    const s = S.screen;
    if (s.name === 'section') return vSection(s.id);
    if (s.name === 'test') return vTest();
    if (s.name === 'handoff') return vHandoff();
    if (s.name === 'intro') return vIntro();
    if (s.name === 'agent') return vTeamAgent();
    return '';
  }
  function openScreen(s) { S.screen = s; closeSheet(); render(); window.scrollTo(0, 0); }
  function goBack() {
    if (document.querySelector('.sheet-wrap')) { closeSheet(); return; }
    const s = S.screen;
    if (s?.name === 'handoff' && S.ho && !S.ho.done && S.ho.step > 1) { S.ho.step--; S.hoErr = ''; render(); return; }
    S.screen = null; render(); window.scrollTo(0, 0);
  }

  // ---------- лист снизу ----------
  function sheet(html) {
    closeSheet(true);
    const w = document.createElement('div');
    w.className = 'sheet-wrap';
    w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grip"></div>${html}</div>`;
    w.addEventListener('click', (e) => { if (e.target === w) closeSheet(); });
    document.body.append(w);
    requestAnimationFrame(() => w.classList.add('show'));
    if (tg?.BackButton) tg.BackButton.show();
  }
  function closeSheet(now) {
    const w = document.querySelector('.sheet-wrap');
    if (!w) return;
    if (now) { w.remove(); return; }
    w.classList.remove('show');
    setTimeout(() => w.remove(), 300);
    if (tg?.BackButton && !S.screen) tg.BackButton.hide();
  }

  function questionsSheet() {
    const qs = S.d.questions || [];
    sheet(`<h2 class="h2">Вопрос команде</h2>
      <p class="small muted">Скидку ниже нашей цены, нестандартный проект, всё, чего нет в обучении. Ответ придёт в бот и появится здесь.</p>
      <textarea class="input" id="q-text" maxlength="1500" placeholder="Клиент хочет интернет-магазин на 30 товаров, сколько это?" style="margin-top:16px"></textarea>
      <div class="err-text hidden" id="q-err"></div>
      <button class="btn btn-block" data-act="q-send" style="margin-top:16px">Отправить</button>
      ${qs.length ? `<div class="sec">${qs.map((q) => `<div class="qhist"><div class="small muted">${dm(q.createdAt)}</div><div>${esc(q.text)}</div>
        ${q.answer ? `<div class="answer small"><b>Команда:</b> ${esc(q.answer)}</div>` : '<div class="small muted" style="margin-top:8px">Ждёт ответа</div>'}</div>`).join('')}</div>` : ''}`);
  }

  function profileSheet() {
    const a = S.d.agent;
    sheet(`<h2 class="h2">${esc(a.name || a.tgName)}</h2>
      <p class="small muted">${esc(a.city)}${a.status === 'active' ? ` · тест сдан, ${a.testScore} из 10` : ' · учится'}</p>
      <div class="note small" style="margin-top:16px"><b>Реквизиты для выплат</b> (номер карты или телефон для СБП и банк) пришли Егору в личку перед первой выплатой. Здесь мы их не храним.</div>
      <div class="btn-row" style="margin-top:24px">
        <button class="btn btn-2" data-act="section" data-id="pravila">Правила</button>
        <button class="btn" data-act="open" data-url="${esc(S.d.config.contact || 'https://t.me/axtoya')}">Написать Егору</button>
      </div>`);
  }

  // ---------- уведомление ----------
  let toastTimer = null;
  function toast(text, undo) {
    clearTimeout(toastTimer);
    $toast.innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Отменить</button>' : ''}`;
    $toast.classList.add('show');
    toastTimer = setTimeout(() => { $toast.classList.remove('show'); }, undo ? 5000 : 2000);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea');
      t.value = text; document.body.append(t); t.select();
      try { document.execCommand('copy'); } catch { /* нет доступа */ }
      t.remove();
    }
    toast('Скопировано'); haptic();
  }

  // ---------- действия ----------
  let undoRelease = null;
  const ACT = {
    reload: () => location.reload(),
    tab: (el) => { S.tab = el.dataset.tab; S.screen = null; closeSheet(); render(); window.scrollTo(0, 0); if (S.tab === 'team') loadTeam(); },
    'team-refresh': () => loadTeam(true),
    'team-agent': (el) => { S.teamAgent = null; openScreen({ name: 'agent', id: Number(el.dataset.id) }); loadTeamAgent(Number(el.dataset.id)); },
    back: () => goBack(),
    profile: () => profileSheet(),
    questions: () => questionsSheet(),
    'sheet-close': () => closeSheet(),
    open: (el) => openLink(el.dataset.url),
    copy: (el) => copy(el.dataset.text),
    'go-claim': () => {
      S.screen = null; S.tab = 'biz'; closeSheet(); render(); window.scrollTo(0, 0);
      setTimeout(() => document.querySelector('[data-bind="cf.url"]')?.focus(), 300);
    },
    intro: () => { closeSheet(true); S.intro = newIntro(); S.introErr = ''; openScreen({ name: 'intro' }); },
    'in-kind': (el) => { S.intro.kind = el.dataset.k; S.introErr = ''; render(); },
    'in-know': (el) => { S.intro.know = el.dataset.k; S.introErr = ''; render(); },
    'in-first': (el) => { S.intro.first = el.dataset.k; S.introErr = ''; render(); },
    'in-send': () => { if (!S.busy) introSubmit(); },
    'in-finish': () => { S.screen = null; S.tab = 'clients'; S.intro = null; render(); window.scrollTo(0, 0); },
    wrote: async (el) => {
      const id = Number(el.dataset.id);
      el.disabled = true;
      const j = await api('/api/claim/wrote', { id });
      if (!j.ok) { el.disabled = false; toast(errText(j.error)); haptic('error'); return; }
      S.d = j; closeSheet(); render(); toast('Отмечено: написал владельцу'); haptic();
    },
    section: (el) => openScreen({ name: 'section', id: el.dataset.id }),
    'section-done': async (el) => {
      const id = el.dataset.id;
      const read = S.d.agent.read || (S.d.agent.read = []);
      if (!read.includes(id)) { read.push(id); api('/api/read', { section: id }); }
      const i = window.KURS.findIndex((s) => s.id === id);
      const next = window.KURS[i + 1];
      if (next) openScreen({ name: 'section', id: next.id });
      else if (!isActive()) ACT.test();
      else goBack();
    },
    test: async () => {
      S.test = { loading: true };
      openScreen({ name: 'test' });
      const j = await api('/api/test');
      if (!j.ok) { S.test = null; S.screen = null; render(); toast(errText(j.error)); return; }
      if (j.passed) { S.test = { result: { passed: true, score: j.score } }; render(); return; }
      S.test = j.waitUntil ? { waitUntil: j.waitUntil } : { qs: j.questions, i: 0, ans: [] };
      render();
    },
    opt: (el) => { S.test.ans[S.test.i] = Number(el.dataset.k); render(); },
    'q-prev': () => { S.test.i--; render(); },
    'q-next': async () => {
      const t = S.test;
      if (t.i < t.qs.length - 1) { t.i++; render(); window.scrollTo(0, 0); return; }
      t.sending = true; render();
      const j = await api('/api/test/submit', { answers: t.ans });
      t.sending = false;
      if (!j.ok) { toast(errText(j.error)); if (j.waitUntil) { S.test = { waitUntil: j.waitUntil }; } render(); return; }
      if (j.state) S.d = j.state;
      S.test = { result: j };
      render(); haptic(j.passed ? 'success' : 'error'); window.scrollTo(0, 0);
    },
    release: (el) => {
      const id = Number(el.dataset.id);
      if (undoRelease) undoRelease.commit();
      S.hidden.add(id); render();
      const timer = setTimeout(async () => {
        undoRelease = null;
        const j = await api('/api/claim/release', { id });
        if (j.ok) S.d = j;
        S.hidden.delete(id);
        if (!S.screen) render();
      }, 5000);
      undoRelease = {
        cancel: () => { clearTimeout(timer); S.hidden.delete(id); undoRelease = null; render(); },
        commit: () => { clearTimeout(timer); api('/api/claim/release', { id }); },
      };
      toast('Бизнес освобождён', true);
    },
    undo: () => { if (undoRelease) undoRelease.cancel(); $toast.classList.remove('show'); },
    handoff: () => { S.ho = newHo(); S.hoErr = ''; openScreen({ name: 'handoff' }); },
    'ho-claim': (el) => { closeSheet(true); S.ho = newHo(Number(el.dataset.id)); S.ho.step = 2; S.hoErr = ''; openScreen({ name: 'handoff' }); },
    lead: (el) => { const l = LD().list.find((x) => x.id === Number(el.dataset.id)); if (l) leadSheet(l); },
    'lead-write': async (el) => {
      const l = LD().list.find((x) => x.id === Number(el.dataset.id));
      const ch = l && leadChat(l);
      if (!ch) return;
      await copy(leadMsg(l));
      openLink(ch.url);
    },
    'ho-pick': (el) => { S.ho.claimId = Number(el.dataset.id); S.ho.other = false; S.hoErr = ''; render(); },
    'ho-other': () => { S.ho.other = true; S.ho.claimId = null; S.hoErr = ''; render(); },
    'ho-kind': (el) => { S.ho.kind = el.dataset.k; S.hoErr = ''; render(); },
    'ho-next': () => {
      const e = hoValidate();
      if (e) { S.hoErr = e; render(); haptic('error'); return; }
      S.hoErr = '';
      if (S.ho.step < 4) { S.ho.step++; render(); window.scrollTo(0, 0); return; }
      hoSubmit();
    },
    'ho-finish': () => { S.screen = null; S.tab = 'clients'; S.ho = null; render(); window.scrollTo(0, 0); },
    'q-send': async () => {
      const el = document.getElementById('q-text');
      const err = document.getElementById('q-err');
      const text = (el?.value || '').trim();
      if (text.length < 3) { err.textContent = 'Напиши вопрос.'; err.classList.remove('hidden'); return; }
      const j = await api('/api/question', { text });
      if (!j.ok) { err.textContent = j.error === 'limit_day' ? 'На сегодня вопросов много. Напиши завтра или Егору.' : errText(j.error); err.classList.remove('hidden'); return; }
      S.d = j; closeSheet(); toast('Вопрос у команды'); haptic(); render();
    },
  };

  async function submitClaim() {
    if (S.busy) return;
    const f = S.cf;
    if (!f.url.trim() && !f.contact.trim()) { S.cfErr = ERR.empty; render(); return; }
    if (f.name.trim().length < 2) { S.cfErr = ERR.name; render(); return; }
    S.busy = true; S.cfErr = ''; render();
    const j = await api('/api/claim', { url: f.url, name: f.name, contact: f.contact });
    S.busy = false;
    if (!j.ok) { S.cfErr = errText(j.error); render(); haptic('error'); return; }
    S.d = j.state;
    if (j.result.status === 'claimed') S.cf = { url: '', name: '', contact: '' };
    render();
    claimSheet(j.result);
    haptic(j.result.status === 'claimed' ? 'success' : 'warning');
  }

  async function submitProfile(form) {
    const name = form.name.value.trim();
    const city = form.city.value.trim();
    const err = document.getElementById('pf-err');
    if (name.length < 2 || city.length < 2) { err.textContent = 'Напиши имя и город.'; err.classList.remove('hidden'); return; }
    const j = await api('/api/profile', { name, city });
    if (!j.ok) { err.textContent = errText(j.error); err.classList.remove('hidden'); return; }
    S.d = j; S.tab = 'home'; render(); window.scrollTo(0, 0); haptic();
  }

  // ---------- события ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = ACT[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.dataset.form;
    if (f === 'claim') submitClaim();
    if (f === 'profile') submitProfile(e.target);
  });
  function setBind(path, v) {
    const [o, k] = path.split('.');
    if (o === 'cf') S.cf[k] = v;
    if (o === 'ho' && S.ho) S.ho[k] = v;
    if (o === 'in' && S.intro) S.intro[k] = v;
  }
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bind && el.type !== 'checkbox') {
      setBind(el.dataset.bind, el.value);
      if (el.dataset.bind === 'ho.price') { const s = document.getElementById('ho-share'); if (s) s.innerHTML = shareHtml(); }
    }
  });
  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.type === 'checkbox' && el.dataset.bind) setBind(el.dataset.bind, el.checked);
    const fo = el.dataset.file === 'ho' ? S.ho : el.dataset.file === 'in' ? S.intro : null;
    if (fo && el.files?.[0]) {
      const blob = await compress(el.files[0]);
      if (fo.photoUrl) URL.revokeObjectURL(fo.photoUrl);
      fo.photo = blob; fo.photoUrl = URL.createObjectURL(blob);
      render();
    }
  });

  // ---------- демо вне Telegram ----------
  function demoState() {
    const t = nowS();
    const kind = QS.get('demo');
    const d = {
      ok: true,
      isAdmin: QS.get('tab') === 'team' || QS.has('admin'),
      agent: { name: 'Анна', city: 'Казань', tgName: 'Анна', status: 'active', testScore: 9, testNextAt: null, read: window.KURS.map((s) => s.id) },
      month: { key: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`, paidCount: 2, earned: 6350 },
      money: { due: 4350, paid: 2000 },
      claims: [
        { id: 11, name: 'Студия ресниц «Взгляд»', url: 'https://2gis.ru/kazan/firm/70000001012345678', status: 'active', createdAt: t - 3 * 86400, expiresAt: t + 11 * 86400, wroteAt: t - 2 * 86400 },
        { id: 12, name: 'Барбершоп «Север»', url: 'https://yandex.ru/maps/org/sever/1234567890/', status: 'active', createdAt: t - 13 * 86400, expiresAt: t + 1 * 86400 },
        { id: 13, name: 'Nail studio «Лак»', url: 'https://2gis.ru/kazan/firm/70000001087654321', status: 'handed', createdAt: t - 8 * 86400, expiresAt: t + 6 * 86400 },
        { id: 21, name: 'Барбершоп Kultura', url: 'https://2gis.ru/kazan/firm/70000001114424660', status: 'active', createdAt: t - 86400, expiresAt: t + 13 * 86400 },
        { id: 22, name: 'Мастер маникюра Настя', url: 'https://2gis.ru/kazan/firm/70000001115743124', status: 'active', createdAt: t - 86400, expiresAt: t + 13 * 86400 },
        { id: 23, name: 'Студия массажа «Реформа»', url: 'https://2gis.ru/kazan/firm/70000001115312377', status: 'active', createdAt: t - 86400, expiresAt: t + 13 * 86400 },
      ],
      leads: {
        open: true, until: t + 2 * 86400, perDay: 10, days: 3,
        list: [
          { id: 1, claimId: 21, name: 'Барбершоп Kultura', niche: 'Барбершоп', vashego: 'вашего барбершопа', dlya: 'для барбершопов', city: 'Казань', addr: 'ул. Баумана, 12', url: 'https://2gis.ru/kazan/firm/70000001114424660', tg: 'kultura_demo', phone: '', booking: 'YCLIENTS', note: 'Запись через YCLIENTS, сайта нет, в 2ГИС 40 отзывов.', givenAt: t - 86400 },
          { id: 2, claimId: 22, name: 'Мастер маникюра Настя', niche: 'Маникюр', vashego: 'вашей студии', dlya: 'для мастеров маникюра', city: 'Казань', addr: 'ул. Чистопольская, 5', url: 'https://2gis.ru/kazan/firm/70000001115743124', tg: 'nail_demo', phone: '', booking: '', note: '', givenAt: t - 86400 },
          { id: 3, claimId: 23, name: 'Студия массажа «Реформа»', niche: 'Массаж', vashego: 'вашей студии', dlya: 'для массажных студий', city: 'Казань', addr: 'пр. Победы, 40', url: 'https://2gis.ru/kazan/firm/70000001115312377', tg: '', phone: '79000000000', booking: '', note: 'Отвечают в WhatsApp.', givenAt: t - 86400 },
        ],
      },
      clients: [
        { id: 6, name: 'Автосервис «Мотор»', kind: 'pomoshnik', price: null, via: 'intro', status: 'draft', createdAt: t - 3600, pay: null },
        { id: 5, name: 'Тату-студия Ink Point', kind: 'obychny', price: 12000, status: 'work', createdAt: t - 86400, pay: null },
        { id: 4, name: 'Массаж «Тепло»', kind: 'slozhny', price: 22000, status: 'draft', createdAt: t - 3 * 86400, pay: null },
        { id: 3, name: 'Nail studio «Лак»', kind: 'obychny', price: 15000, status: 'paid', createdAt: t - 6 * 86400, pay: { payout: 4350, status: 'due', dueAt: t + 2 * 86400 } },
        { id: 2, name: 'Студия танца Shine', kind: 'obychny', price: 10000, status: 'paid', createdAt: t - 12 * 86400, pay: { payout: 2000, status: 'paid', dueAt: t - 9 * 86400 } },
      ],
      questions: [{ id: 1, text: 'У салона старый сайт на Tilda без цен. Пишем?', answer: 'Пишем: сайт без цен и записи считаем «нет нормального сайта».', createdAt: t - 2 * 86400, answeredAt: t - 2 * 86400 + 3600 }],
      config: { prices: { obychny: 10000, slozhny: 20000, pomoshnik: 30000 }, cap: 25000, tax: 0.06, claimDays: 14, passScore: 8, contact: 'https://t.me/axtoya',
        contactNick: '@axtoya', pomoshnikRate: 0.2, bonusMode: 'speed', speedBonus: 1000, speedDays: 14, refBonus: 1000, firstBonus: { site: 1000, pomoshnik: 2000 }, firstDays: 30 },
      // приглашение видно только после первого оплаченного клиента: у демо-агента он есть
      bonus: { mode: 'speed', speedUntil: t - 86400, speedOpen: false, newbieRef: false, firstUntil: null, firstOpen: false, firstPending: false,
        refLink: 'https://t.me/sajty_agent_bot?start=ref_1001', invited: 2, refEarned: 1000 },
      now: t,
    };
    // ?demo=first: тест сдан вчера, первого клиента ещё нет (приглашения не видно)
    if (kind === 'first') {
      d.month = { ...d.month, paidCount: 0, earned: 0 }; d.money = { due: 0, paid: 0 }; d.clients = [];
      d.bonus = { ...d.bonus, speedUntil: t + 13 * 86400, speedOpen: true, newbieRef: true, refLink: null, invited: 0, refEarned: 0 };
    }
    if (kind === 'new' || kind === 'learn' || kind === 'bonus_a') {
      d.agent = { name: '', city: '', tgName: 'Анна', status: kind === 'new' ? 'new' : 'learning', testScore: null, testNextAt: null, read: kind === 'learn' ? ['korotko', 'znakomye', 'shagi'] : [] };
      if (kind !== 'new') { d.agent.name = 'Анна'; d.agent.city = 'Казань'; }
      d.month = { ...d.month, paidCount: 0, earned: 0 }; d.money = { due: 0, paid: 0 }; d.claims = []; d.clients = []; d.questions = [];
      d.bonus = { ...d.bonus, speedUntil: null, refLink: null, invited: 0, refEarned: 0 };
    }
    // ?demo=bonus_a: включён бонус за первого клиента (BONUS_MODE=first), у агента один знакомый бизнес
    if (kind === 'bonus_a') {
      d.config = { ...d.config, bonusMode: 'first' };
      d.bonus = { ...d.bonus, mode: 'first', firstUntil: t + 27 * 86400, firstOpen: true, firstPending: true };
      d.clients = [{ id: 7, name: 'Салон «Лотос»', kind: 'obychny', price: null, via: 'intro', status: 'new', createdAt: t - 7200, pay: null }];
    }
    return d;
  }
  const DEMO_Q = [
    { q: 'Кому из этих бизнесов мы пишем?', a: ['Барбершоп, в карточке 2ГИС в поле «Сайт» ссылка только на Instagram', 'Сеть из 40 салонов со своим сайтом', 'База отдыха без сайта', 'Любой бизнес из списка подряд, одним текстом'] },
    { q: 'Когда клиент платит?', a: ['50 % вперёд, остальное после', 'Сразу после первого сообщения', 'Только когда сайт готов и ему нравится', 'Агенту наличными'] },
  ];
  function demoTeam() {
    const t = nowS();
    const H = 3600, D = 86400;
    const ag = [
      { id: 11, name: 'Игорь', username: 'igor_k', city: 'Самара', source: 'mari', status: 'active', testScore: 9, testTries: 1, passedAt: t - 3 * D, read: 10, createdAt: t - 4 * D, seenAt: t - 2 * H, claimsAll: 7, claimsOwn: 4, leads: 3, claimsActive: 6, clients: 1, paid: 0, intro: 0, wrote: 5, wroteFirst: t - 3 * D, last: { kind: 'client', info: 'Барбершоп «Север»', ts: t - 2 * H } },
      { id: 12, name: 'Мария', username: 'masha_smm', city: 'Казань', source: 'smm_chat', status: 'learning', testScore: null, testTries: 0, passedAt: null, read: 2, createdAt: t - 2 * D, seenAt: t - 5 * H, claimsAll: 1, claimsActive: 0, clients: 1, paid: 0, intro: 1, wrote: 1, wroteFirst: t - 5 * H, last: { kind: 'intro', info: 'Салон «Лотос»', ts: t - 5 * H } },
      { id: 13, name: 'Дмитрий', username: '', city: 'Пермь', source: 'ref_11', status: 'learning', testScore: 6, testTries: 1, passedAt: null, read: 10, createdAt: t - 8 * D, seenAt: t - 26 * H, claimsAll: 0, claimsActive: 0, clients: 0, paid: 0, intro: 0, wrote: 0, wroteFirst: null, last: { kind: 'r7', info: '2', ts: t - 26 * H } },
      { id: 14, name: 'Ольга', username: 'olga_v', city: 'Омск', source: 'mari', status: 'learning', testScore: null, testTries: 0, passedAt: null, read: 3, createdAt: t - 32 * D, seenAt: t - 3 * D, claimsAll: 0, claimsActive: 0, clients: 0, paid: 0, intro: 0, wrote: 0, wroteFirst: null, inactive: true, last: { kind: 'read', info: 'gde', ts: t - 3 * D } },
      { id: 15, name: 'Вика', username: 'vika', city: '', source: 'wolf', status: 'new', testScore: null, testTries: 0, passedAt: null, read: 0, createdAt: t - 30 * H, seenAt: t - 30 * H, claimsAll: 0, claimsActive: 0, clients: 0, paid: 0, intro: 0, wrote: 0, wroteFirst: null, last: { kind: 'start', info: 'wolf', ts: t - 30 * H } },
    ];
    const feed = [
      { id: 9, agentId: 11, kind: 'client', info: 'Барбершоп «Север»', ts: t - 2 * H },
      { id: 8, agentId: 11, kind: 'open', info: null, ts: t - 2 * H - 600 },
      { id: 7, agentId: 12, kind: 'intro', info: 'Салон «Лотос»', ts: t - 5 * H },
      { id: 6, agentId: 15, kind: 'remind', info: 'anketa', ts: t - 6 * H },
      { id: 5, agentId: 14, kind: 'remind', info: 'd30', ts: t - 6 * H },
      { id: 4, agentId: 11, kind: 'wrote', info: 'Студия ресниц «Взгляд»', ts: t - D },
      { id: 3, agentId: 13, kind: 'r7', info: '2', ts: t - 26 * H },
      { id: 2, agentId: 15, kind: 'start', info: 'wolf', ts: t - 30 * H },
      { id: 1, agentId: 14, kind: 'read', info: 'gde', ts: t - 3 * D },
    ];
    const n = (f) => ag.filter(f).length;
    return {
      ok: true, now: t, sections: 10, agents: ag, feed,
      summary: { agents: ag.length, active24: n((x) => x.seenAt > t - D), working: n((x) => x.status === 'active'), claimsActive: 6, clients: 2, paid: 0, payDue: 0, payPaid: 0, leadsLeft: 84, leadsGiven: 16, wrote7: 2, base7: 4 },
      funnel: [['Открыли бота', 5], ['Заполнили анкету', 4], ['Написали владельцу или передали знакомый', 2], ['Передали клиента', 2], ['Клиент оплатил', 0]],
      funnelCold: [['Прочитали обучение', 2], ['Сдали тест', 1], ['Закрепили бизнес сами', 1]],
    };
  }
  function demoTeamAgent(id) {
    const t = nowS();
    const a = demoTeam().agents.find((x) => x.id === id) || demoTeam().agents[0];
    return {
      ok: true, sections: 10,
      agent: { ...a, tgName: a.name, read: window.KURS.slice(0, a.read).map((x) => x.id) },
      claims: a.claimsAll ? [
        { id: 1, name: 'Барбершоп «Север»', url: 'https://2gis.ru/samara/firm/70000001012345678', status: 'handed', createdAt: t - 2 * 86400, expiresAt: t + 12 * 86400 },
        { id: 2, name: 'Студия маникюра «Лак»', url: 'https://2gis.ru/samara/firm/70000001087654321', status: 'active', createdAt: t - 86400, expiresAt: t + 13 * 86400, wroteAt: t - 3600 },
      ] : [],
      clients: a.clients ? [{ id: 1, name: 'Барбершоп «Север»', kind: 'obychny', price: 12000, status: 'new', createdAt: t - 7200 }] : [],
      events: demoTeam().feed.filter((e) => e.agentId === a.id),
      questions: [],
      money: { due: 0, paid: 0 },
    };
  }
  async function demoApi(path, body) {
    await new Promise((r) => setTimeout(r, 250));
    if (!S.d) S.d = demoState();
    const d = JSON.parse(JSON.stringify(S.d));
    const t = nowS();
    if (path === '/api/me') return demoState();
    if (path === '/api/team') return demoTeam();
    if (path === '/api/team/agent') return demoTeamAgent(body.id);
    if (path === '/api/profile') { d.agent = { ...d.agent, name: body.name, city: body.city, status: 'learning' }; return d; }
    if (path === '/api/read') return { ok: true };
    if (path === '/api/test') return { ok: true, questions: DEMO_Q };
    if (path === '/api/test/submit') { d.agent.status = 'active'; d.agent.testScore = 9; return { ok: true, passed: true, score: 9, total: 10, state: d }; }
    if (path === '/api/question') { d.questions.unshift({ id: t, text: body.text, answer: null, createdAt: t }); return d; }
    if (path === '/api/claim/release') { d.claims = d.claims.filter((c) => c.id !== body.id); return d; }
    if (path === '/api/claim') {
      if (/taken|занят/i.test(body.url + body.name)) return { ok: true, result: { status: 'taken' }, state: d };
      const c = { id: t, name: body.name, url: body.url || body.contact, status: 'active', createdAt: t, expiresAt: t + 14 * 86400 };
      d.claims.unshift(c);
      return { ok: true, result: { status: 'claimed', claim: c }, state: d };
    }
    if (path === '/api/intro') {
      if (/taken|занят/i.test(body.url + body.name)) return { ok: false, error: 'taken' };
      d.clients.unshift({ id: t, name: body.name, kind: body.kind, price: null, via: 'intro', status: 'new', createdAt: t, pay: null });
      return { ok: true, clientId: t, state: d };
    }
    if (path === '/api/claim/wrote') { d.claims = d.claims.map((c) => (c.id === body.id ? { ...c, wroteAt: c.wroteAt || t } : c)); return d; }
    if (path === '/api/client') {
      const name = body.name || d.claims.find((c) => c.id === body.claimId)?.name || 'Клиент';
      d.clients.unshift({ id: t, name, kind: body.kind, price: body.price, status: 'new', createdAt: t, pay: null });
      d.claims = d.claims.map((c) => (c.id === body.claimId ? { ...c, status: 'handed' } : c));
      return { ok: true, clientId: t, state: d };
    }
    return { ok: false, error: 'server' };
  }

  // ---------- старт ----------
  // Шапка и низ Telegram в цвет кабинета: зелёный верх, чёрный низ под вкладками
  if (tg) {
    try {
      tg.ready(); tg.expand();
      tg.setHeaderColor?.('#071A12'); tg.setBackgroundColor?.('#071A12');
      tg.setBottomBarColor?.('#030806');
      tg.BackButton?.onClick(goBack);
    } catch { /* старый клиент Telegram */ }
  }
  load();
})();
