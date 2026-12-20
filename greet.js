/* Порция — приветствие при открытии. 9 мини-мультфильмов и 10 заставок + зимние (снеговик, мишка с какао, ёлочка), показываются не при каждом входе. */
(function () {
  'use strict';
  const STORE = 'porcia.greet';
  const GAP = 3 * 3600e3;   // показывать, если не заходила 3 часа и больше
  const EVERY = 1; // по одной сцене за вход
  // МСК (UTC+3). Для календаря и часов читаем только UTC-поля сдвинутой даты.
  const msk = (d = new Date()) => new Date(d.getTime() + 3 * 3600e3);
  const DUR = 3000, OUT = 700;

  const GREET = { morning: 'Доброе утро', day: 'Добрый день', evening: 'Добрый вечер', night: 'Доброй ночи' };
  const V = [
    {id:'aurora',when:['evening', 'night'],film:'#080f27',name:'Северное сияние',sub:['Загадай желание, звезда летит','Мы оставили тебе место рядом']},
    {id:'cover',when:['morning', 'night'],film:'#26162f',name:'Под одеялом',sub:['Ещё минутку обнимашек?','Мы согрели тебе местечко']},
    {id:'grove',when:['evening'],film:'#071b26',name:'Светлячки',sub:['Ой, кто это сел на лапку?','Лови от нас огонёк']},
    {id:'carriage',when:['evening', 'night'],film:'#10152e',name:'Ночной поезд',sub:['Котик уснул на первой странице','Почитаем ещё главу?']},
    {id:'parcel',when:['morning', 'day'],film:'#2d1535',name:'Кот в коробке',sub:['Твой подарок замурлыкал','Слышишь? В коробке кто-то есть']},
    {id:'sled',when:['day'],film:'#1b234c',name:'С ветерком',sub:['Держись, мы с горки!','До самой ёлки наперегонки!']},
    {id:'meadow',when:['day'],film:'#3d2049',name:'Пикник',sub:['У котика гостья на носу','Тихо, а то спугнём']},
    {id:'cocoaDate',when:['morning', 'evening'],film:'#20162e',name:'Какао на двоих',sub:['Мы добавили щепотку любви','Тебе с зефирками?']},
    {id:'lunar',when:['night'],film:'#111331',name:'Лунная колыбельная',sub:['Тише, месяц нас качает','Пусть тебе приснится сказка']},
    { id: 'moon', name: 'Лунная ночь', when: ['evening', 'night'], sub: { evening: 'Пусть вечер будет уютным', night: 'Звёзды уже зажглись' } },
    { id: 'bear', name: 'Мишка с шариком', sub: 'Мишка соскучился' },
    { id: 'uni', name: 'Единорог и радуга', sub: 'Сегодня всё получится' },
    { id: 'box', name: 'Шкатулка', sub: 'Пора собирать стразики' },
    { id: 'waves', name: 'Перламутр', sub: 'Как хорошо, что ты здесь' },
    { id: 'bunny', name: 'Зайка с сердечком', sub: 'Зайка уже ждёт' },
    { id: 'stars', name: 'Звездопад', when: ['evening', 'night'], sub: 'Загадай желание' },
    { id: 'bubbles', name: 'Мыльные пузыри', sub: 'Пусть всё будет легко' },
    { id: 'bloom', name: 'Сакура', off: 'winter', sub: 'Ты сегодня прекрасна' },
    { id: 'crown', name: 'Диадема', sub: 'Корона уже на месте' },
    // Зимние: с 20 ноября до конца февраля; ёлочка — с 15 декабря по 8 января
    { id: 'snow', name: 'Снеговик', season: 'winter', sub: ['На улице мороз, а тут тепло', 'Снег идёт — самое время для уюта', 'Снеговик передаёт привет', 'Шапку надела? Снеговик проверил'] },
    { id: 'cocoa', name: 'Мишка с какао', season: 'winter', sub: ['Мишка сварил тебе какао', 'Какао с зефирками уже ждёт', 'Укутывайся теплее — и за дела', 'Тёплый плед, какао и ты — идеально'] },
    { id: 'tree', name: 'Ёлочка', season: 'ny', sub: () => msk().getUTCMonth() === 0
      ? ['С Новым годом! Пусть он будет сияющим', 'Новый год — новые маленькие победы', 'Ёлочка ещё стоит — праздник продолжается']
      : ['Скоро Новый год — загадывай желание', 'Ёлочка уже в стразиках', 'Пахнет мандаринами и чудесами'] },
  ];
  const isWinter = (d = msk()) => { const m = d.getUTCMonth(); return m === 11 || m < 2 || (m === 10 && d.getUTCDate() >= 20); };
  const isNY = (d = msk()) => { const m = d.getUTCMonth(), dd = d.getUTCDate(); return (m === 11 && dd >= 15) || (m === 0 && dd <= 8); };
  const fits = (v, date) => (!v.season || (v.season === 'ny' ? isNY(date) : isWinter(date))) && !(v.off === 'winter' && isWinter(date));
  // ---------- День рождения Сони: только 20 ноября 2026 ----------
  // Весь день при каждом входе (если не заходила хотя бы минуту) — праздничная заставка, они идут по кругу.
  // Самый первый вход — большой праздник с фейерверком и конфетти, после него приложение показывает открытку от мишки.
  const BDAY = { y: 2026, m: 11, d: 20, age: 26, key: '2026-11-20' };
  const BDAY_GAP = 60e3;
  const bdayToday = (d = new Date()) => d.getFullYear() === BDAY.y && d.getMonth() + 1 === BDAY.m && d.getDate() === BDAY.d;
  const BV = [
    { id: 'bparty', name: 'Праздник', bday: 1, dur: 5600, fw: { rockets: 9, confetti: 150, burst: 1 }, sub: 'Тебе 26 — сегодня твой день 💜' },
    { id: 'bcake', name: 'Торт', bday: 1, sub: 'Загадай желание — мишка испёк торт 🎂' },
    { id: 'bballoons', name: 'Шарики', bday: 1, sub: 'Все 26 шариков не влезли, но эти — тебе 🎈' },
    { id: 'bgift', name: 'Подарок', bday: 1, fw: { rockets: 0, confetti: 60 }, sub: 'Сегодня все стразики — тебе 💎' },
    { id: 'bstars', name: 'Салют', bday: 1, dur: 3800, fw: { rockets: 5, confetti: 0 }, sub: 'Пусть этот год будет волшебным ✨' },
  ];
  const BDAY_ROT = ['bcake', 'bballoons', 'bgift', 'bstars', 'bparty'];
  const byId = id => V.find(v => v.id === id) || BV.find(v => v.id === id);
  const todOf = (d = new Date()) => { const h = msk(d).getUTCHours(); return h < 5 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 23 ? 'evening' : 'night'; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Расцветки стразиков — те же, что в приложении (index.html, gemFill-*)
  const GEM_FILLS = {
    '': ['#FFE3F1', '#F3A9D0', '#B7A4FF'], '-lilac': ['#F2E6FF', '#C6A6FF', '#8E7CF0'], '-blue': ['#E3F3FF', '#94C8F5', '#7F92FF'],
    '-mint': ['#E0FFF3', '#86DDBE', '#5EAFE0'], '-gold': ['#FFF6D2', '#F6CC62', '#EE9460'], '-ruby': ['#FFE2E6', '#F38FA4', '#C9579A'],
    '-peach': ['#FFF1E8', '#FFC4A8', '#F3958C'], '-peri': ['#EEF0FF', '#B8C1FF', '#8C97EE'], '-aqua': ['#E4FFFB', '#9EE6E0', '#6BBFDB'],
    '-opal': ['#FFFFFF', '#E6DCFF', '#CDEFF0', '#FFCFE6'], '-candy': ['#FFE3F2', '#E8C6FF', '#A9CFFF'], '-champ': ['#FFF8EE', '#F2D7B6', '#D9A98E'],
    '-orchid': ['#F8E9FF', '#DDB1F4', '#B07FDC'], '-coral': ['#FFE9E4', '#FFB3A7', '#EE8597'],
  };
  const GEMS = Object.keys(GEM_FILLS).map(c => 'pg-gem' + c);
  const ico = (id, cls, style) => `<svg class="${cls}" style="${style || ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
  const pic = (vb, cls, inner, style) => `<svg class="${cls}" style="${style || ''}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;

  // ---------- Картинки ----------
  const GEM_PATH = 'M12 2.5l6.7 2.8 2.8 6.7-2.8 6.7-6.7 2.8-6.7-2.8L2.5 12l2.8-6.7z';
  const SPRITE = `<svg id="pg-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    ${Object.entries(GEM_FILLS).map(([c, s]) => `<linearGradient id="pg-gF${c}" x1="0" y1="0" x2="1" y2="1">${s.map((col, i) => `<stop offset="${(i / (s.length - 1)).toFixed(2)}" stop-color="${col}"/>`).join('')}</linearGradient>`).join('')}
    <radialGradient id="pg-gCore" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".25"/></radialGradient>
    <linearGradient id="pg-spF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4FB"/><stop offset="1" stop-color="#FFC2E0"/></linearGradient>
    <linearGradient id="pg-spF2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC2E0"/><stop offset="1" stop-color="#B49CFF"/></linearGradient>
    <radialGradient id="pg-bead" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#F7B9DA"/><stop offset="1" stop-color="#A98BF0"/></radialGradient>
    <linearGradient id="pg-moonF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6D6"/><stop offset="1" stop-color="#FFD98A"/></linearGradient>
    <linearGradient id="pg-goldF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B3"/><stop offset=".55" stop-color="#F6C75E"/><stop offset="1" stop-color="#E89A4C"/></linearGradient>
    <linearGradient id="pg-hornF" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#F3B95F"/></linearGradient>
    <linearGradient id="pg-balF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC8E0"/><stop offset="1" stop-color="#E86FA6"/></linearGradient>
    <linearGradient id="pg-boxF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C8A6F4"/><stop offset="1" stop-color="#9A72DC"/></linearGradient>
    <linearGradient id="pg-lidF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9C0FA"/><stop offset="1" stop-color="#B58DEB"/></linearGradient>
    <linearGradient id="pg-pillowF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBD3E6"/><stop offset="1" stop-color="#E89BC2"/></linearGradient>
    <linearGradient id="pg-hatF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC6E0"/><stop offset="1" stop-color="#B994F5"/></linearGradient>
    <linearGradient id="pg-cakeF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC9DE"/><stop offset="1" stop-color="#F29CC2"/></linearGradient>
    <linearGradient id="pg-cake2F" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9DCFF"/><stop offset="1" stop-color="#C3A6F5"/></linearGradient>
    <radialGradient id="pg-flameF" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".5" stop-color="#FFD66B"/><stop offset="1" stop-color="#FF9C6B"/></radialGradient>
    <linearGradient id="pg-giftF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9C3FA"/><stop offset="1" stop-color="#A784EA"/></linearGradient>
    <linearGradient id="pg-giftL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9DCFF"/><stop offset="1" stop-color="#C4A8F5"/></linearGradient>
  </defs>
    <symbol id="pg-gemShape" viewBox="0 0 24 24"><path d="M12 7l3.5 1.5L17 12l-1.5 3.5L12 17l-3.5-1.5L7 12l1.5-3.5z" fill="url(#pg-gCore)" opacity=".92"/><path d="M12 2.5V7M18.7 5.3l-3.2 3.2M21.5 12H17M18.7 18.7l-3.2-3.2M12 21.5V17M5.3 18.7l3.2-3.2M2.5 12H7M5.3 5.3l3.2 3.2" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/><circle cx="9.4" cy="8.7" r="1.3" fill="#fff"/></symbol>
    ${Object.keys(GEM_FILLS).map(c => `<symbol id="pg-gem${c}" viewBox="0 0 24 24"><path d="${GEM_PATH}" fill="url(#pg-gF${c})"/><use href="#pg-gemShape"/></symbol>`).join('')}
    <symbol id="pg-spark" viewBox="0 0 24 24"><path d="M12 1.5c.7 5.6 3.4 8.6 10.5 10.5-7.1 1.9-9.8 4.9-10.5 10.5-.7-5.6-3.4-8.6-10.5-10.5C8.6 10.1 11.3 7.1 12 1.5z" fill="url(#pg-spF)"/></symbol>
    <symbol id="pg-spark2" viewBox="0 0 24 24"><path d="M12 1.5c.7 5.6 3.4 8.6 10.5 10.5-7.1 1.9-9.8 4.9-10.5 10.5-.7-5.6-3.4-8.6-10.5-10.5C8.6 10.1 11.3 7.1 12 1.5z" fill="url(#pg-spF2)"/></symbol>
    <symbol id="pg-flake" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a} 12 12)" d="M12 12V2.6M12 6.4l-2.6-2.3M12 6.4l2.6-2.3M12 9.4l-1.8-1.6M12 9.4l1.8-1.6"/>`).join('')}</g><circle cx="12" cy="12" r="1.6" fill="currentColor"/></symbol>
    <symbol id="pg-heartp" viewBox="0 0 24 22"><path d="M12 21C5 16 1 12 1 7.2 1 3.8 3.6 1.2 6.8 1.2c2.2 0 4 1.1 5.2 3 1.2-1.9 3-3 5.2-3 3.2 0 5.8 2.6 5.8 6 0 4.8-4 8.8-11 13.8z" fill="url(#pg-balF)"/><path d="M5.5 5.2c-1 .8-1.4 2-1.2 3.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".75"/></symbol>
    <symbol id="pg-petal" viewBox="0 0 20 20"><path d="M10 1c5 4 7 10 0 18C3 11 5 5 10 1z" fill="#FFB7D2"/><path d="M10 4c1.6 3 1.8 7 0 11" stroke="#FFE1EC" stroke-width="1.4" fill="none" stroke-linecap="round"/></symbol>
  </svg>`;

  const pv = (v, d) => `var(${v},${d})`;
  const BEAR = `
    <ellipse cx="44" cy="111" rx="12" ry="7" style="fill:${pv('--plush-3', '#D5B8E8')}"/><ellipse cx="76" cy="111" rx="12" ry="7" style="fill:${pv('--plush-3', '#D5B8E8')}"/>
    <ellipse cx="60" cy="94" rx="29" ry="22" style="fill:${pv('--plush', '#E9D3F3')}"/>
    <ellipse cx="33" cy="90" rx="9" ry="13" transform="rotate(-28 33 90)" style="fill:${pv('--plush', '#E9D3F3')}"/>
    <ellipse cx="88" cy="80" rx="9" ry="13" transform="rotate(-150 88 80)" style="fill:${pv('--plush', '#E9D3F3')}"/>
    <path d="M60 107c-7-4.6-10.5-8.4-10.5-12.2 0-2.6 2-4.6 4.6-4.6 2.4 0 4.3 1.3 5.9 3.4 1.6-2.1 3.5-3.4 5.9-3.4 2.6 0 4.6 2 4.6 4.6 0 3.8-3.5 7.6-10.5 12.2z" style="fill:${pv('--blush', '#F4A9C8')}"/>
    <circle cx="33" cy="27" r="12.5" style="fill:${pv('--plush', '#E9D3F3')}"/><circle cx="87" cy="27" r="12.5" style="fill:${pv('--plush', '#E9D3F3')}"/>
    <circle cx="33" cy="28" r="6.5" style="fill:${pv('--blush', '#F4A9C8')}"/><circle cx="87" cy="28" r="6.5" style="fill:${pv('--blush', '#F4A9C8')}"/>
    <ellipse cx="60" cy="52" rx="35" ry="31" style="fill:${pv('--plush', '#E9D3F3')}"/>
    <path d="M60 22.5v11" style="stroke:${pv('--plush-3', '#D5B8E8')}" stroke-width="1.6" stroke-dasharray="2.4 2.4" stroke-linecap="round"/>
    <ellipse cx="60" cy="64" rx="15" ry="11" style="fill:${pv('--plush-2', '#F8EEFB')}"/>
    <ellipse cx="40" cy="61" rx="5.5" ry="3.4" style="fill:${pv('--blush', '#F4A9C8')}" opacity=".75"/><ellipse cx="80" cy="61" rx="5.5" ry="3.4" style="fill:${pv('--blush', '#F4A9C8')}" opacity=".75"/>
    <circle cx="46" cy="50" r="3.8" style="fill:${pv('--plush-ink', '#3B2C47')}"/><circle cx="74" cy="50" r="3.8" style="fill:${pv('--plush-ink', '#3B2C47')}"/>
    <circle cx="47.4" cy="48.6" r="1.3" fill="#fff"/><circle cx="75.4" cy="48.6" r="1.3" fill="#fff"/>
    <path d="M55.6 59.2c0-1.8 8.8-1.8 8.8 0 0 2.2-2.4 3.9-4.4 3.9s-4.4-1.7-4.4-3.9z" style="fill:${pv('--plush-ink', '#3B2C47')}"/>
    <path d="M60 63v2.6M60 65.6c-1.2 1.9-3.6 2.2-5 .8M60 65.6c1.2 1.9 3.6 2.2 5 .8" fill="none" style="stroke:${pv('--plush-ink', '#3B2C47')}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M77 21l-9-6.5v13zM77 21l9-6.5v13z" style="fill:${pv('--blush', '#F4A9C8')}"/><circle cx="77" cy="21" r="3.4" fill="url(#pg-bead)" stroke="#fff" stroke-width="1"/>`;
  const UNICORN = `
    <circle cx="96" cy="44" r="22" fill="#C9AEFF"/><circle cx="104" cy="70" r="19" fill="#F7A8CF"/><circle cx="98" cy="94" r="16" fill="#9FD3F7"/><circle cx="108" cy="112" r="12" fill="#FFD6A8"/>
    <path d="M58 86c-4 18-6 34-6 54h48c0-22-4-38-12-56z" fill="#FFF8FD"/>
    <ellipse cx="66" cy="66" rx="34" ry="28" transform="rotate(-18 66 66)" fill="#FFF8FD"/>
    <ellipse cx="40" cy="80" rx="20" ry="15" transform="rotate(-18 40 80)" fill="#FFE1EE"/>
    <ellipse cx="31" cy="80" rx="2.2" ry="2.8" fill="#D88AB2"/><ellipse cx="41" cy="77" rx="2.2" ry="2.8" fill="#D88AB2"/>
    <path d="M34 89c4 3 10 3 14-1" fill="none" stroke="#9C5C86" stroke-width="2" stroke-linecap="round"/>
    <path d="M74 32l9-18 7 20z" fill="#FFF8FD"/><path d="M77 30l6-11 4 12z" fill="#FFC6DE"/>
    <path d="M58 40L50 4l17 31z" fill="url(#pg-hornF)"/><path d="M53 16l9 4M55 24l9 4M57 31l8 3" stroke="#E7A04E" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M68 38c6-10 20-14 30-6-4 2-6 6-6 10-6-6-16-6-24-4z" fill="#F7A8CF"/><path d="M62 40c2-8 10-12 16-10-4 3-5 7-4 11-4-2-8-2-12-1z" fill="#C9AEFF"/>
    <path d="M60 64c3 4 9 4 12 0" fill="none" stroke="#3B2C47" stroke-width="2.4" stroke-linecap="round"/><path d="M61 66l-3 3M65 67.5l-1 3.6M70 66.5l1.5 3.4" stroke="#3B2C47" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="56" cy="76" rx="6" ry="3.6" fill="#F7A8CF" opacity=".7"/>
    <circle cx="62" cy="114" r="5" fill="url(#pg-bead)" stroke="#fff" stroke-width="1"/><path d="M57 110c-6-4-12-2-14 3M67 110c6-4 12-2 14 3" fill="none" stroke="#F7A8CF" stroke-width="4" stroke-linecap="round"/>`;
  const MOON = `
    <mask id="pg-moonCut"><rect width="120" height="120" fill="#fff"/><circle cx="86" cy="40" r="42" fill="#000"/></mask>
    <circle cx="60" cy="60" r="50" fill="url(#pg-moonF)" mask="url(#pg-moonCut)"/>
    <circle cx="30" cy="70" r="5" fill="#F6C46A" opacity=".5" mask="url(#pg-moonCut)"/><circle cx="44" cy="96" r="3.5" fill="#F6C46A" opacity=".5"/>
    <path d="M28 58c3 3 7 3 10 0" fill="none" stroke="#6A4A78" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M38 76c3 4 9 4 12 0" fill="none" stroke="#6A4A78" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="25" cy="68" rx="5" ry="3" fill="#F7A8CF" opacity=".8"/>`;
  const CLOUD = '<path d="M24 66C10 66 2 57 2 47c0-11 9-19 20-19 2-14 14-24 29-24 12 0 22 6 27 16 4-3 10-5 16-5 15 0 27 11 28 25h2c13 0 24 8 24 19s-10 17-22 17z" fill="#FFFFFF"/>';
  const BALLOON = '<path d="M40 92C22 80 6 66 6 46 6 32 16 22 28 22c6 0 10 3 12 7 2-4 6-7 12-7 12 0 22 10 22 24 0 20-16 34-34 46z" fill="url(#pg-balF)"/><path d="M22 34c-4 3-6 8-5 13" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".7"/><path d="M36 92l4 6 4-6z" fill="#E86FA6"/><path d="M40 98c-6 12 6 20 0 32s-8 14-14 20" stroke="#B48BD8" stroke-width="2" fill="none" stroke-linecap="round"/>';
  const BIGHEART = '<path d="M50 88C20 66 2 48 2 28 2 13 13 2 27 2c9 0 17 5 23 13C56 7 64 2 73 2c14 0 25 11 25 26 0 20-18 38-48 60z" fill="#FFFFFF"/>';
  const BOX = `
    <ellipse cx="85" cy="124" rx="70" ry="6" fill="#7A52B8" opacity=".18"/>
    <rect x="12" y="58" width="146" height="64" rx="14" fill="url(#pg-boxF)"/>
    <rect x="12" y="58" width="146" height="12" rx="6" fill="#F6CC62"/>
    <path d="M30 96c10-8 20 8 30 0s20 8 30 0 20 8 30 0 20 8 30 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M85 104c-6-4-9-7-9-10 0-2 2-4 4-4s3.5 1 5 3c1.5-2 3-3 5-3s4 2 4 4c0 3-3 6-9 10z" fill="#F6CC62"/>
    <g class="pg-lid"><rect x="8" y="34" width="154" height="26" rx="12" fill="url(#pg-lidF)"/><rect x="8" y="50" width="154" height="10" rx="5" fill="#F6CC62"/><circle cx="85" cy="40" r="6" fill="url(#pg-bead)" stroke="#fff" stroke-width="1.5"/></g>`;
  const BUNNY = `
    <g transform="rotate(-10 52 72)"><g class="pg-ear"><ellipse cx="52" cy="40" rx="15" ry="36" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="2"/><ellipse cx="52" cy="45" rx="7.5" ry="25" fill="#F9B8D3"/></g></g>
    <g transform="rotate(12 88 72)"><g class="pg-ear pg-ear-r"><ellipse cx="88" cy="40" rx="15" ry="36" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="2"/><ellipse cx="88" cy="45" rx="7.5" ry="25" fill="#F9B8D3"/></g></g>
    <ellipse cx="48" cy="170" rx="14" ry="7" fill="#F3DCEA"/><ellipse cx="92" cy="170" rx="14" ry="7" fill="#F3DCEA"/>
    <ellipse cx="70" cy="148" rx="42" ry="28" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="2"/>
    <ellipse cx="70" cy="100" rx="44" ry="37" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="2"/>
    <circle cx="54" cy="98" r="4.2" fill="#3B2C47"/><circle cx="86" cy="98" r="4.2" fill="#3B2C47"/>
    <circle cx="55.4" cy="96.6" r="1.4" fill="#fff"/><circle cx="87.4" cy="96.6" r="1.4" fill="#fff"/>
    <ellipse cx="43" cy="110" rx="7" ry="4" fill="#F9B8D3" opacity=".85"/><ellipse cx="97" cy="110" rx="7" ry="4" fill="#F9B8D3" opacity=".85"/>
    <path d="M66 105.5h8l-4 4.2z" fill="#F38FB4" stroke="#F38FB4" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M70 110v3M70 113c-1.5 2.5-4.5 2.8-6 1M70 113c1.5 2.5 4.5 2.8 6 1" stroke="#3B2C47" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M70 166c-10-6.5-15.5-12-15.5-17.5 0-3.8 2.9-6.6 6.6-6.6 3.6 0 6.4 2 8.9 5 2.5-3 5.3-5 8.9-5 3.7 0 6.6 2.8 6.6 6.6 0 5.5-5.5 11-15.5 17.5z" fill="url(#pg-balF)"/>
    <ellipse cx="53" cy="150" rx="9" ry="7" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="1.5"/><ellipse cx="87" cy="150" rx="9" ry="7" fill="#FFF6FA" stroke="#EBD3E4" stroke-width="1.5"/>
    <use href="#pg-gem-ruby" x="90" y="58" width="16" height="16"/>`;
  function starPath(cx, cy, R, r) {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const a = (-90 + k * 36) * Math.PI / 180, rr = k % 2 ? r : R;
      d += (k ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + 'z';
  }
  const STAR = `
    <path d="${starPath(70, 72, 58, 30)}" fill="url(#pg-goldF)" stroke="#F6C75E" stroke-width="12" stroke-linejoin="round"/>
    <path d="M48 52c-4 4-5 9-4 13" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".7"/>
    <circle cx="58" cy="76" r="4.2" fill="#3B2C47"/><circle cx="82" cy="76" r="4.2" fill="#3B2C47"/>
    <circle cx="59.4" cy="74.6" r="1.4" fill="#fff"/><circle cx="83.4" cy="74.6" r="1.4" fill="#fff"/>
    <ellipse cx="50" cy="86" rx="6" ry="3.6" fill="#F7A8CF" opacity=".85"/><ellipse cx="90" cy="86" rx="6" ry="3.6" fill="#F7A8CF" opacity=".85"/>
    <path d="M65 86c3 3.5 7 3.5 10 0" stroke="#3B2C47" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  function flower(x, y, s, dl) {
    let p = '';
    for (let k = 0; k < 5; k++) p += `<ellipse cx="0" cy="-9" rx="7" ry="9.5" fill="#FFC3DA" transform="rotate(${k * 72})"/><ellipse cx="0" cy="-10" rx="3" ry="4.5" fill="#FFE3EE" transform="rotate(${k * 72})"/>`;
    let dots = '';
    for (let k = 0; k < 5; k++) { const a = (k * 72 + 36) * Math.PI / 180; dots += `<circle cx="${(Math.cos(a) * 5.5).toFixed(1)}" cy="${(Math.sin(a) * 5.5).toFixed(1)}" r="1.3" fill="#F28FB3"/>`; }
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="pg-fl" style="--dl:${dl}s">${p}<circle r="4.2" fill="#FFF0B8"/>${dots}</g></g>`;
  }
  const BRANCH = `
    <path class="pg-twig" d="M310 30C260 50 230 80 205 125S150 215 70 250" stroke="#9A6A78" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path class="pg-twig" d="M205 125c-25-6-45 0-62 16" stroke="#9A6A78" stroke-width="5" fill="none" stroke-linecap="round" style="--dl:.5s"/>
    <path class="pg-twig" d="M150 205c12 22 10 42-4 58" stroke="#9A6A78" stroke-width="5" fill="none" stroke-linecap="round" style="--dl:.6s"/>
    ${[[268, 46, 1.1, .5], [232, 92, .9, .6], [192, 148, 1.25, .72], [146, 142, .85, .82], [176, 196, 1, .9], [118, 228, 1.1, 1], [72, 248, .85, 1.1], [144, 262, .8, 1.18], [250, 72, .55, 1.25], [96, 214, .5, 1.3]]
      .map(([x, y, sc, dl]) => flower(x, y, sc * 1.45, dl)).join('')}
    <circle cx="214" cy="120" r="4" fill="#FF9EC4"/><circle cx="164" cy="218" r="3.5" fill="#FF9EC4"/><circle cx="286" cy="34" r="3.5" fill="#FF9EC4"/>`;
  function tiara() {
    const pts = [[22, 102], [34, 62], [52, 88], [72, 46], [88, 80], [100, 20], [112, 80], [128, 46], [148, 88], [166, 62], [178, 102]];
    let d = 'M' + pts.map(p => p.join(' ')).join(' L') + ' Q100 84 22 102z';
    let pearls = '';
    for (let x = 34; x <= 166; x += 11) { const t = (x - 22) / 156, y = 102 - 36 * t + 36 * t * t; pearls += `<circle cx="${x}" cy="${(y + 7).toFixed(1)}" r="3.3" fill="#FFFFFF" stroke="#F3D7EA" stroke-width=".8"/>`; }
    const gem = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pg-gF${c})" stroke="#fff" stroke-width="1.2"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .3}" fill="#fff"/>`;
    const sp = (x, y, s, dl) => `<use class="pg-tsp" href="#pg-spark" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" style="--dl:${dl}s"/>`;
    return `<path d="${d}" fill="url(#pg-goldF)" stroke="#F6C75E" stroke-width="6" stroke-linejoin="round"/>
      <path d="M22 106Q100 88 178 106" stroke="#E89A4C" stroke-width="3" fill="none" opacity=".5"/>
      ${pearls}${gem(100, 36, 10, '-ruby')}${gem(72, 60, 7, '-lilac')}${gem(128, 60, 7, '-lilac')}${gem(36, 74, 5.5, '-blue')}${gem(164, 74, 5.5, '-blue')}${gem(100, 76, 6, '-mint')}
      ${sp(112, 22, 16, 1.2)}${sp(62, 46, 12, 1.4)}${sp(140, 48, 12, 1.55)}${sp(26, 64, 10, 1.7)}${sp(176, 64, 10, 1.8)}`;
  }
  const PILLOW = '<path d="M22 28Q110 2 198 28Q214 52 198 74Q110 98 22 74Q6 52 22 28z" fill="url(#pg-pillowF)"/><path d="M40 40Q110 22 180 40" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/><circle cx="20" cy="26" r="6" fill="url(#pg-goldF)"/><circle cx="200" cy="26" r="6" fill="url(#pg-goldF)"/><circle cx="20" cy="76" r="6" fill="url(#pg-goldF)"/><circle cx="200" cy="76" r="6" fill="url(#pg-goldF)"/>';

  // ---------- День рождения: картинки ----------
  // праздничный колпачок поверх головы мишки (в координатах мишки 120×120)
  // ---------- Зима ----------
  const SNOWMAN = `
    <ellipse cx="70" cy="168" rx="50" ry="6" fill="#9AA8D8" opacity=".3"/>
    <path d="M44 116l-26-16M30 108l-4-10M30 108l-10 1M96 116l26-18M110 107l3-10M110 107l10 0" stroke="#9A7A68" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <circle cx="70" cy="128" r="40" fill="#FFFFFF" stroke="#D3DBF3" stroke-width="1.2"/><path d="M31 138a40 40 0 0 0 78 0q-39 20-78 0z" fill="#E4EAFB"/>
    <use href="#pg-gem-lilac" x="64" y="104" width="12" height="12"/><use href="#pg-gem" x="64" y="122" width="12" height="12"/><use href="#pg-gem-mint" x="64" y="140" width="12" height="12"/>
    <circle cx="70" cy="70" r="29" fill="#FFFFFF" stroke="#D3DBF3" stroke-width="1.2"/><path d="M43 80a29 29 0 0 0 54 0q-27 13-54 0z" fill="#E9EEFC"/>
    <circle cx="60" cy="66" r="3.4" fill="#3B2C47"/><circle cx="80" cy="66" r="3.4" fill="#3B2C47"/><circle cx="61.2" cy="64.8" r="1.1" fill="#fff"/><circle cx="81.2" cy="64.8" r="1.1" fill="#fff"/>
    <ellipse cx="52" cy="76" rx="5" ry="3" fill="#F7A8CF" opacity=".8"/><ellipse cx="88" cy="76" rx="5" ry="3" fill="#F7A8CF" opacity=".8"/>
    <path d="M70 70.5l15 3.5-15 3z" fill="#FFAE6B"/><path d="M63 82q7 5 14 0" stroke="#3B2C47" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M43 91q27 11 54 0l1.6 8.4q-28.6 13-57.2 0z" fill="#F7A8CF"/><path d="M82 97l4.4 24 8.6-2-4.4-23.6z" fill="#F28FBF"/><path d="M83.4 104.4l8.2-1.8M84.6 111.4l8.2-1.8" stroke="#fff" stroke-width="2" opacity=".7"/>
    <path d="M47 50c0-17 10.4-27 23-27s23 10 23 27z" fill="#C9AEFF"/><path d="M57 27c-2 6-2.6 14-2 21M70 23.6V48M83 27c2 6 2.6 14 2 21" stroke="#B49CFF" stroke-width="1.4" fill="none"/>
    <rect x="43" y="45" width="54" height="10" rx="5" fill="#B49CFF"/><circle cx="70" cy="21" r="7" fill="#FFFFFF"/><circle cx="68" cy="19" r="2" fill="#E9EEFC"/>`;
  const SCARF = `<path d="M36.4 73.2Q60 87 83.6 73.2a5.6 5.6 0 0 1 1.6 8.4Q60 97 34.8 81.6a5.6 5.6 0 0 1 1.6-8.4z" fill="#F7A8CF"/><path d="M41 77.6q1.6 3.6.6 7.4M49 81q1.2 3.8.4 7.6M60 82.4v7.6M71 81q-1.2 3.8-.4 7.6M79 77.6q-1.6 3.6-.6 7.4" stroke="#fff" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round" fill="none"/>`;
  const MUG = `<g fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"><path class="pg-steam" d="M71 89.2q-1.8-2.5 0-5t0-5"/><path class="pg-steam pg-steam2" d="M75.6 88.6q-1.8-2.5 0-5t0-5"/></g>
    <path d="M79.6 94.2h1.6a3.5 3.5 0 0 1 0 7h-1.6" fill="none" stroke="#7CC4AB" stroke-width="2.4"/><path d="M66.8 91.6h13.2l-.9 10.6a3 3 0 0 1-3 2.7h-5.4a3 3 0 0 1-3-2.7z" fill="#9ED9C4"/>
    <path d="M68 93.6l.7 8.4" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="73.4" cy="91.8" rx="6.6" ry="1.7" fill="#8B5E4A"/>
    <rect x="70" y="89.8" width="2.9" height="2.4" rx=".8" fill="#fff"/><rect x="73.6" y="89.4" width="2.9" height="2.4" rx=".8" fill="#FFE3EE"/>
    <path d="M72.4 99.3c-1.9-1.3-2.8-2.3-2.8-3.3 0-.7.5-1.3 1.3-1.3.6 0 1.1.3 1.5.9.4-.6.9-.9 1.5-.9.8 0 1.3.6 1.3 1.3 0 1-.9 2-2.8 3.3z" fill="#fff" fill-opacity=".85"/>
    <ellipse cx="82" cy="100.4" rx="5.6" ry="4.8" transform="rotate(28 82 100.4)" style="fill:${pv('--plush', '#E9D3F3')}"/><path d="M79.4 102.8q1.4 1 2.8.6M81.6 103.6q1.4.8 2.8.2" fill="none" style="stroke:${pv('--plush-3', '#D5B8E8')}" stroke-width=".8" stroke-linecap="round"/>`;
  const SANTA = `<path d="M37 29C38 13 52 3 68 4.5c11 1 18 8 24 14.5 3.2 3.5 6.4 5.4 9.6 5.8-4 3.6-10.4 3.4-15.6-.4 1.8 3.2 2.6 6.4 2 9.6z" fill="#EC8394"/><path d="M50 10c5-3.2 12-4.2 18-3.2" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/><path d="M33.6 31.4c8.6-9.8 44.2-9.8 52.8 0l-.4 8.2c-10-7.8-41.6-7.8-52 0z" fill="#fff"/><g fill="#fff"><circle cx="36" cy="35.2" r="3.4"/><circle cx="47" cy="29.6" r="3.4"/><circle cx="60" cy="28" r="3.4"/><circle cx="73" cy="29.6" r="3.4"/><circle cx="84" cy="35.2" r="3.4"/></g><circle cx="102" cy="25" r="6.2" fill="#fff"/>`;
  // Мишка с какао: правая лапка опущена и держит кружку, сердечко «переезжает» на кружку; под Новый год — в колпаке
  function cocoaBear(ny) {
    let b = BEAR.replace('cx="88" cy="80" rx="9" ry="13" transform="rotate(-150 88 80)"', 'cx="87" cy="90" rx="9" ry="13" transform="rotate(28 87 90)"').replace(/<path d="M60 107c[^>]*\/>/, '');
    if (ny) b = b.replace(/<path d="M77 21l[\s\S]*$/, SANTA);
    return b + SCARF + MUG;
  }
  const TREE = `
    <ellipse cx="80" cy="190" rx="66" ry="7" fill="#1B1436" opacity=".25"/>
    <rect x="72" y="160" width="16" height="22" rx="3" fill="#B08A73"/>
    <path d="M80 86L140 160Q80 174 20 160z" fill="#6FC3A3"/><path d="M80 50L126 112Q80 124 34 112z" fill="#7FCFB0"/><path d="M80 22L112 70Q80 80 48 70z" fill="#8FD9BC"/>
    <path d="M80 30L60 64M80 58L50 104M80 94L42 150" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
    <g class="pg-lights" fill="none" stroke="#FFE08A" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 7"><path d="M56 66Q80 80 104 64"/><path d="M42 106Q80 124 120 102"/><path d="M30 150Q80 172 132 146"/></g>
    ${[['-ruby', 74, 54], ['-lilac', 58, 88], ['-aqua', 98, 84], ['', 76, 100], ['-gold', 46, 128], ['-mint', 84, 134], ['-peri', 112, 124], ['-coral', 60, 150], ['-candy', 102, 152]]
      .map(([c, x, y], i) => `<use class="pg-orn" style="--dl:${(0.9 + i * 0.12).toFixed(2)}s" href="#pg-gem${c}" x="${x - 7}" y="${y - 7}" width="14" height="14"/>`).join('')}
    <path class="pg-tstar" d="M80 1l4.4 9 9.9 1.4-7.2 7 1.7 9.8L80 23.6l-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z" fill="#FFE08A" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
    <rect x="18" y="166" width="32" height="24" rx="3" fill="#F7A8CF"/><rect x="31.5" y="166" width="5" height="24" fill="#fff"/><path d="M34 166c-6-7-12-2-6 0M34 166c6-7 12-2 6 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <rect x="110" y="170" width="30" height="20" rx="3" fill="#C9AEFF"/><rect x="122.5" y="170" width="5" height="20" fill="#FFE08A"/><path d="M125 170c-6-6-11-1-5 0M125 170c6-6 11-1 5 0" stroke="#FFE08A" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const HAT = `<g transform="rotate(-10 60 22)"><path d="M45 25L60 -10L75 25z" fill="url(#pg-hatF)"/><path d="M49.5 15.5l17-4.6M53.6 6.2l11.2-3" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/><circle cx="60" cy="-11" r="5.4" fill="#FFE08A" stroke="#fff" stroke-width="1.2"/><path d="M44 25.5q16 5.5 32 0" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`;
  const CAKE = `
    <ellipse cx="100" cy="186" rx="88" ry="10" fill="#FFFFFF" opacity=".9"/>
    <rect x="22" y="122" width="156" height="62" rx="14" fill="url(#pg-cakeF)"/>
    <path d="M22 136c0-8 6-14 14-14h128c8 0 14 6 14 14v4c-6 0-8 10-14 10s-8-10-14-10-8 14-14 14-8-14-14-14-8 10-14 10-8-10-14-10-8 16-14 16-8-16-14-16-8 10-14 10-8-10-14-10-8 12-14 12-8-12-14-12z" fill="#FFF6FA"/>
    <rect x="48" y="76" width="104" height="50" rx="12" fill="url(#pg-cake2F)"/>
    <path d="M48 88c0-7 5-12 12-12h80c7 0 12 5 12 12v3c-5 0-7 9-12 9s-7-9-12-9-7 12-12 12-7-12-12-12-7 9-12 9-7-9-12-9-7 12-12 12-7-12-12-12z" fill="#FFF6FA"/>
    ${[[40, 160, '#F7A8CF'], [64, 170, '#9EE6E0'], [92, 162, '#FFE08A'], [120, 172, '#C9A8FF'], [150, 160, '#9EE6E0'], [70, 114, '#FFE08A'], [100, 118, '#F7A8CF'], [130, 112, '#9EE6E0']].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="9" height="3.6" rx="1.8" fill="${c}" transform="rotate(${(i * 37) % 70 - 35} ${x + 4} ${y + 2})"/>`).join('')}
    <g font-family="ui-rounded,'SF Pro Rounded',system-ui,sans-serif" font-weight="900" font-size="46" text-anchor="middle" fill="url(#pg-goldF)" stroke="#fff" stroke-width="2.4" paint-order="stroke"><text x="82" y="78">2</text><text x="118" y="78">6</text></g>
    <g class="pg-flame" style="transform-origin:82px 38px"><path d="M82 18c5 7 7 11 7 15a7 7 0 0 1-14 0c0-4 2-8 7-15z" fill="url(#pg-flameF)"/></g>
    <g class="pg-flame pg-f2" style="transform-origin:118px 38px"><path d="M118 18c5 7 7 11 7 15a7 7 0 0 1-14 0c0-4 2-8 7-15z" fill="url(#pg-flameF)"/></g>`;
  const GIFT = `
    <rect x="22" y="70" width="116" height="76" rx="10" fill="url(#pg-giftF)"/>
    <rect x="72" y="70" width="16" height="76" fill="#F7A8CF"/>
    <g class="pg-glid"><rect x="14" y="50" width="132" height="26" rx="8" fill="url(#pg-giftL)"/><rect x="72" y="50" width="16" height="26" fill="#F48DB8"/>
    <path d="M80 50C66 30 46 30 48 42s22 10 32 8zM80 50c14-20 34-20 32-8s-22 10-32 8z" fill="#F7A8CF" stroke="#fff" stroke-width="2"/><circle cx="80" cy="49" r="6" fill="#F48DB8" stroke="#fff" stroke-width="2"/></g>`;
  const balloonSVG = (c, style) => `<svg class="pg-a pg-bln" viewBox="0 0 60 130" aria-hidden="true" style="left:var(--x);${style}"><path d="M30 70C14 60 3 48 3 32 3 16 15 4 30 4s27 12 27 28c0 16-11 28-27 38z" fill="${c}"/><path d="M15 22c-3 4-4 9-3 14" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".65"/><path d="M26 70l4 6 4-6z" fill="${c}"/><path d="M30 76c-5 10 5 18 0 28s-6 12-10 22" stroke="#C9B8E8" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;

  // Фейерверк и конфетти на холсте (внутри заставки или поверх всего экрана)
  const FW_COLS = ['#FFB3D9', '#C9A8FF', '#9EE6E0', '#FFE08A', '#FFC4A8', '#B8C1FF', '#FFFFFF', '#F7A8CF'];
  function fireworks(host, o, fixed) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    const cv = document.createElement('canvas');
    cv.className = 'pg-fw';
    if (fixed) cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1500;pointer-events:none';
    host.insertBefore(cv, host.firstChild);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = (fixed ? window.innerWidth : host.clientWidth) || 360; H = (fixed ? window.innerHeight : host.clientHeight) || 640; cv.width = W * dpr; cv.height = H * dpr; };
    size();
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const parts = [], rockets = [], conf = [];
    const col = () => FW_COLS[Math.floor(Math.random() * FW_COLS.length)];
    const nR = o.rockets || 0, dur = (o.dur || 4.6) * 1000;
    for (let i = 0; i < nR; i++) rockets.push({ at: 150 + i * (Math.min(3000, dur - 1400) / Math.max(1, nR)) + rnd(-120, 120), x: rnd(.15, .85) * W, y: H + 10, ty: rnd(.12, .42) * H, c: col(), live: false, done: false });
    const addConf = (n, burst) => {
      for (let i = 0; i < n; i++) {
        const b = burst ? { x: W / 2 + rnd(-20, 20), y: H * .55, vx: rnd(-420, 420), vy: rnd(-760, -260) } : { x: rnd(0, W), y: rnd(-H * .6, -10), vx: rnd(-30, 30), vy: rnd(60, 170) };
        conf.push(Object.assign(b, { w: rnd(5, 9), h: rnd(8, 13), r: rnd(0, 6.28), vr: rnd(-8, 8), sw: rnd(0, 6.28), c: col(), round: Math.random() < .25 }));
      }
    };
    if (o.burst) addConf(70, true);
    addConf(o.confetti || 0, false);
    let t0 = performance.now(), last = t0, raf = 0, alive = true;
    function boom(r) {
      const n = Math.round(rnd(46, 70)), sp = rnd(170, 260), c2 = col();
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd(-.05, .05), v = sp * rnd(.55, 1); parts.push({ x: r.x, y: r.ty, px: r.x, py: r.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: rnd(.55, .85), c: Math.random() < .7 ? r.c : c2 }); }
    }
    function frame(now) {
      if (!alive) return;
      const dt = Math.min(.04, (now - last) / 1000), el = now - t0; last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rockets) {
        if (r.done) continue;
        if (!r.live && el >= r.at) r.live = true;
        if (!r.live) continue;
        const py = r.y; r.y -= (r.y - r.ty) * 4.2 * dt + 140 * dt;
        ctx.strokeStyle = r.c; ctx.lineWidth = 2.2; ctx.globalAlpha = .9;
        ctx.beginPath(); ctx.moveTo(r.x, py + 10); ctx.lineTo(r.x, r.y); ctx.stroke();
        if (r.y <= r.ty + 4) { r.done = true; boom(r); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.px = p.x; p.py = p.y; p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + 120 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life); ctx.strokeStyle = p.c; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(p.px - p.vx * .03, p.py - p.vy * .03); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = conf.length - 1; i >= 0; i--) {
        const c = conf[i];
        c.vy = Math.min(c.vy + 520 * dt, 190); c.vx *= 1 - 1.2 * dt; c.sw += 3 * dt; c.r += c.vr * dt;
        c.x += (c.vx + Math.sin(c.sw) * 30) * dt; c.y += c.vy * dt;
        if (c.y > H + 20) { conf.splice(i, 1); continue; }
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.scale(1, Math.abs(Math.cos(c.sw * 1.7)) * .7 + .3);
        ctx.globalAlpha = el > dur - 600 ? Math.max(0, (dur - el) / 600) : 1; ctx.fillStyle = c.c;
        if (c.round) { ctx.beginPath(); ctx.arc(0, 0, c.w / 2, 0, 6.29); ctx.fill(); } else ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (el < dur || parts.length) raf = requestAnimationFrame(frame); else stop();
    }
    function stop() { alive = false; cancelAnimationFrame(raf); cv.remove(); }
    raf = requestAnimationFrame(frame);
    return stop;
  }
  // Конфетти поверх всего экрана (для открытки)
  const confetti = (n, burst, host) => fireworks(host || document.body, { confetti: n || 90, burst: burst !== false, dur: 3.6 }, !host);

  // ---------- Стили ----------
  const dk =(sel, body) => `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) ${sel}{${body}}}\n:root[data-theme="dark"] ${sel}{${body}}`;
  const CSS = `
.pg{position:absolute;inset:0;z-index:30;overflow:hidden;font-family:var(--font-body,-apple-system,system-ui,sans-serif);-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pg.pg-fixed{position:fixed;z-index:1000;background-color:var(--pg-top)!important}/* Цвет верхнего края каждой заставки — им же красится полоса с часами, чтобы фон был единым */
.pg-v-moon{--pg-top:#1E1338}
.pg-v-waves{--pg-top:#1A1226}
.pg-v-stars{--pg-top:#141A3D}
.pg-v-bear{--pg-top:#FFE6F1}
.pg-v-uni{--pg-top:#D9EBFF}
.pg-v-box{--pg-top:#D9C4F5}
.pg-v-bunny{--pg-top:#E4FBF1}
.pg-v-bubbles{--pg-top:#E3F1FF}
.pg-v-bloom{--pg-top:#FFF1F4}
.pg-v-crown{--pg-top:#E0CCF8}
${dk('.pg-v-bear', '--pg-top:#2E1C40')}
${dk('.pg-v-uni', '--pg-top:#1F2350')}
${dk('.pg-v-box', '--pg-top:#17111F')}
${dk('.pg-v-bunny', '--pg-top:#1C2B33')}
${dk('.pg-v-bubbles', '--pg-top:#14213D')}
${dk('.pg-v-bloom', '--pg-top:#2E1A2E')}
${dk('.pg-v-crown', '--pg-top:#1A1226')}
.pg svg{display:block;overflow:visible}
.pg-a{position:absolute}
.pg-out{animation:pgOut .7s cubic-bezier(.6,0,.4,1) forwards}
@keyframes pgOut{to{opacity:0;transform:scale(1.08);filter:blur(4px)}}
.pg-hello{position:absolute;left:24px;right:24px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:5}
.pg-h{font:800 31px/1.08 var(--font-display,ui-rounded,system-ui,sans-serif);letter-spacing:-.01em;animation:pgRise .7s .35s cubic-bezier(.2,.9,.3,1.2) both}
.pg-s{margin-top:8px;font-size:15px;opacity:.85;animation:pgRise .6s .6s ease-out both}
@keyframes pgRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.pg-sp{position:absolute;width:var(--s,14px);height:var(--s,14px);animation:pgTw var(--d,1.6s) var(--dl,0s) ease-in-out infinite both}
@keyframes pgTw{0%,100%{transform:scale(.3) rotate(0);opacity:.2}50%{transform:scale(1) rotate(20deg);opacity:1}}
.pg-gm{position:absolute;width:var(--s,18px);height:var(--s,18px)}
.pg-dot{width:var(--s,3px);height:var(--s,3px);border-radius:50%;background:#fff;box-shadow:0 0 6px #fff}
.pg-drift{animation:pgDrift var(--d,2.4s) var(--dl,0s) ease-out both}
@keyframes pgDrift{from{transform:translateY(40px);opacity:0}30%{opacity:1}to{transform:translateY(-120px);opacity:0}}
.pg-cloud{width:170px}
@keyframes pgCloudL{from{transform:translateX(-120%)}to{transform:none}}
@keyframes pgCloudR{from{transform:translateX(120%)}to{transform:none}}
@keyframes pgUp{from{transform:translateY(110%)}to{transform:none}}

/* 1 Луна */
.pg-v-moon{background:radial-gradient(120% 70% at 50% 110%,#E9A6D3 0%,#8A5BC8 35%,#3A2366 70%,#1E1338 100%);color:#fff}
.pg-v-moon .pg-moon{right:18px;top:calc(env(safe-area-inset-top,0px) + 170px);width:150px;animation:pgMoonIn 1.2s .1s cubic-bezier(.2,.9,.3,1.15) both,pgBob 3s 1.3s ease-in-out infinite}
@keyframes pgMoonIn{from{transform:translate(60px,-80px) rotate(-30deg) scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes pgBob{50%{transform:translateY(-6px) rotate(-3deg)}}
.pg-v-moon .pg-cloud{bottom:70px;left:0;opacity:.95;animation:pgCloudL 1.4s .2s ease-out both}
.pg-v-moon .pg-cloud.pg-c2{width:130px;right:-20px;left:auto;bottom:120px;animation-name:pgCloudR;opacity:.8}
.pg-fall{animation:pgFall var(--d,1.6s) var(--dl,0s) ease-in both}
@keyframes pgFall{from{transform:translate(0,-60px) rotate(0);opacity:0}20%{opacity:1}to{transform:translate(var(--dx,60px),var(--dy,360px)) rotate(360deg);opacity:0}}

/* 2 Мишка */
.pg-v-bear{background:linear-gradient(170deg,#FFE6F1 0%,#F6DDF5 45%,#E3D6FF 100%);color:#4A2A73}
.pg-v-bear .pg-bear{width:200px;left:50%;bottom:24px;margin-left:-100px;animation:pgUp 1s .15s cubic-bezier(.2,.9,.3,1.35) both}
.pg-v-bear .pg-balloon{width:82px;left:50%;bottom:190px;margin-left:40px;transform-origin:30% 100%;animation:pgBalloon 1.4s .5s cubic-bezier(.2,.8,.3,1) both,pgSway 2.6s 1.9s ease-in-out infinite}
@keyframes pgBalloon{from{transform:translateY(160px) scale(.4);opacity:0}to{transform:none;opacity:1}}
@keyframes pgSway{50%{transform:rotate(-6deg) translateY(-6px)}}
.pg-burst{left:50%;top:52%;animation:pgBurst 1.3s var(--dl,.9s) cubic-bezier(.1,.8,.3,1) both}
@keyframes pgBurst{from{transform:translate(-50%,-50%) scale(.2);opacity:0}15%{opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(var(--r,200deg)) scale(1);opacity:.9}}
.pg-v-bear .pg-heartbg{left:50%;top:46%;width:260px;margin-left:-130px;opacity:.35;animation:pgPulse 1.6s .2s ease-out both}
@keyframes pgPulse{from{transform:scale(.3);opacity:0}60%{opacity:.45}to{transform:scale(1);opacity:.3}}
${dk('.pg-v-bear', 'background:linear-gradient(170deg,#2E1C40 0%,#3A2150 50%,#22183A 100%);color:#FBEFFF')}
${dk('.pg-v-bear .pg-heartbg path', 'fill:#B794F6')}

/* 3 Единорог */
.pg-v-uni{background:linear-gradient(180deg,#D9EBFF 0%,#F3E6FF 55%,#FFE3F0 100%);color:#45307A}
.pg-v-uni .pg-rainbow{left:-10%;width:120%;bottom:180px}
.pg-v-uni .pg-rainbow path{fill:none;stroke-linecap:round;stroke-dasharray:520;stroke-dashoffset:520;animation:pgDraw 1.1s ease-out forwards}
.pg-v-uni .pg-rainbow path:nth-child(2){animation-delay:.12s}.pg-v-uni .pg-rainbow path:nth-child(3){animation-delay:.24s}.pg-v-uni .pg-rainbow path:nth-child(4){animation-delay:.36s}.pg-v-uni .pg-rainbow path:nth-child(5){animation-delay:.48s}
@keyframes pgDraw{to{stroke-dashoffset:0}}
.pg-v-uni .pg-uni{width:200px;right:-6px;bottom:40px;transform-origin:50% 100%;animation:pgHop 1.1s .5s cubic-bezier(.2,.9,.3,1.3) both,pgNod 2.4s 1.8s ease-in-out infinite}
@keyframes pgHop{0%{transform:translate(140%,0)}60%{transform:translate(-6%,-30px)}100%{transform:none}}
@keyframes pgNod{50%{transform:rotate(-3deg)}}
.pg-v-uni .pg-cloud{width:150px;left:-20px;bottom:150px;animation:pgCloudL 1.2s .3s ease-out both}
.pg-v-uni .pg-cloud.pg-c2{width:120px;left:auto;right:10px;bottom:300px;animation:pgCloudR 1.2s .4s ease-out both}
${dk('.pg-v-uni', 'background:linear-gradient(180deg,#1F2350 0%,#3A2A66 55%,#5A2D5E 100%);color:#fff')}
${dk('.pg-v-uni .pg-cloud', 'opacity:.85')}

/* 4 Шкатулка */
.pg-v-box{background:radial-gradient(90% 60% at 50% 75%,#FFFFFF 0%,#F3E8FF 45%,#D9C4F5 100%);color:#4A2A73}
.pg-v-box .pg-glow{left:50%;bottom:120px;width:300px;height:300px;margin-left:-150px;border-radius:50%;background:radial-gradient(circle,rgba(255,220,245,.95) 0%,rgba(255,220,245,0) 65%);animation:pgGlow 1.2s .8s ease-out both}
@keyframes pgGlow{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
.pg-v-box .pg-box{width:170px;left:50%;margin-left:-85px;bottom:90px;animation:pgBoxIn .7s .1s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes pgBoxIn{from{transform:translateY(60px) scale(.7);opacity:0}to{transform:none;opacity:1}}
.pg-lid{transform-box:fill-box;transform-origin:0% 100%;animation:pgLid .7s .75s cubic-bezier(.2,.9,.3,1.4) both}
@keyframes pgLid{to{transform:rotate(-13deg) translate(-2px,-4px)}}
.pg-fly{left:50%;bottom:190px;animation:pgFly 1.4s var(--dl,1s) cubic-bezier(.2,.7,.4,1) both}
@keyframes pgFly{0%{transform:translate(-50%,0) scale(.3);opacity:0}15%{opacity:1}60%{transform:translate(calc(-50% + var(--dx)*.7),calc(var(--dy)*1.1)) scale(1.1) rotate(180deg)}100%{transform:translate(calc(-50% + var(--dx)),var(--dy)) scale(1) rotate(360deg);opacity:1}}
.pg-v-box .pg-h{background:linear-gradient(90deg,#6A3FB5 0%,#E26AA8 40%,#FFFFFF 50%,#E26AA8 60%,#6A3FB5 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pgRise .7s .35s cubic-bezier(.2,.9,.3,1.2) both,pgShine 2.2s .9s ease-in-out both}
@keyframes pgShine{from{background-position:100% 0}to{background-position:0 0}}
${dk('.pg-v-box', 'background:radial-gradient(90% 60% at 50% 75%,#4A2F70 0%,#2A1B40 55%,#17111F 100%);color:#F3E8FF')}
${dk('.pg-v-box .pg-glow', 'background:radial-gradient(circle,rgba(255,170,220,.45) 0%,rgba(255,170,220,0) 65%)')}
${dk('.pg-v-box .pg-h', 'background-image:linear-gradient(90deg,#E4D2FF 0%,#FF9CCB 40%,#FFFFFF 50%,#FF9CCB 60%,#E4D2FF 100%)')}

/* 5 Перламутр */
.pg-v-waves{background:#1A1226;color:#fff}
.pg-v-waves .pg-orb{left:-35%;width:170%;aspect-ratio:1;bottom:-380px;border-radius:50%;background:conic-gradient(from 200deg,#F7B6D8,#B79CFF,#8FD3F6,#FFD7A8,#F7B6D8);filter:blur(2px);animation:pgOrb 2.6s cubic-bezier(.2,.8,.2,1) both,pgSpin 12s linear infinite}
.pg-v-waves .pg-orb::after{content:"";position:absolute;inset:2.5%;border-radius:50%;background:radial-gradient(circle at 50% 30%,#3A2560 0%,#1A1226 60%)}
@keyframes pgOrb{from{transform:translateY(30%) scale(.9);opacity:0}to{transform:none;opacity:1}}
@keyframes pgSpin{to{rotate:360deg}}
.pg-v-waves .pg-haze{left:-20%;right:-20%;bottom:60px;height:300px;background:radial-gradient(60% 40% at 50% 60%,rgba(247,182,216,.55),rgba(183,156,255,.25) 50%,transparent 75%);animation:pgOrb 2s .2s ease-out both}
.pg-v-waves .pg-gm{animation:pgRise .8s var(--dl,1s) cubic-bezier(.2,.9,.3,1.3) both}

/* 6 Зайка */
.pg-v-bunny{background:linear-gradient(170deg,#E4FBF1 0%,#FDF0F6 50%,#FFDDEB 100%);color:#4A2A73}
.pg-v-bunny .pg-bunny{width:210px;left:50%;margin-left:-105px;bottom:10px;animation:pgUp 1s .15s cubic-bezier(.2,.9,.3,1.35) both}
.pg-ear{transform-box:fill-box;transform-origin:50% 100%;animation:pgEar 1.4s 1.1s ease-in-out infinite}
.pg-ear-r{animation-name:pgEarR;animation-delay:1.3s}
@keyframes pgEar{50%{transform:rotate(-9deg)}}
@keyframes pgEarR{50%{transform:rotate(9deg)}}
.pg-float{bottom:var(--b,200px);left:var(--x);width:var(--s,22px);height:var(--s,22px);animation:pgFloat var(--d,2.2s) var(--dl,.8s) ease-out both}
@keyframes pgFloat{from{transform:translateY(30px) scale(.4);opacity:0}20%{opacity:1}to{transform:translate(var(--dx,0),-260px) scale(1) rotate(var(--r,0deg));opacity:0}}
${dk('.pg-v-bunny', 'background:linear-gradient(170deg,#1C2B33 0%,#2D2340 55%,#3D2038 100%);color:#fff')}

/* 7 Звездопад */
.pg-v-stars{background:linear-gradient(180deg,#141A3D 0%,#3B2A6E 55%,#7A4C9E 100%);color:#fff}
.pg-shoot{transform:rotate(28deg);transform-origin:0 0}
.pg-shoot i{display:block;width:150px;height:3px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),#FFE7F4);box-shadow:0 0 8px rgba(255,200,235,.7);animation:pgShoot 1s var(--dl,.2s) ease-in both;position:relative}
.pg-shoot i::after{content:"";position:absolute;right:-4px;top:-3.5px;width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 12px 4px rgba(255,214,240,.9)}
@keyframes pgShoot{from{transform:translateX(-180px);opacity:0}15%{opacity:1}80%{opacity:1}to{transform:translateX(520px);opacity:0}}
.pg-v-stars .pg-dot{animation:pgTw var(--d,2s) var(--dl,0s) ease-in-out infinite both}
.pg-v-stars .pg-cloud{width:200px;left:50%;margin-left:-100px;bottom:36px;opacity:.95;animation:pgUp 1s .1s ease-out both}
.pg-v-stars .pg-star{width:140px;left:50%;margin-left:-70px;bottom:78px;animation:pgDrop 1.1s .6s cubic-bezier(.3,1.35,.5,1) both,pgBob 2.6s 1.8s ease-in-out infinite}
@keyframes pgDrop{from{transform:translateY(-520px) rotate(-40deg);opacity:0}30%{opacity:1}to{transform:none;opacity:1}}

/* 8 Пузыри */
.pg-v-bubbles{background:linear-gradient(180deg,#E3F1FF 0%,#EFE4FF 50%,#FFE6F3 100%);color:#45307A}
.pg-bub{left:var(--x);bottom:-120px;width:var(--s);height:var(--s);animation:pgBub var(--d,3s) var(--dl,0s) cubic-bezier(.3,.6,.4,1) both}
@keyframes pgBub{from{transform:translateY(0);opacity:0}10%{opacity:1}to{transform:translateY(calc(-1 * var(--h,760px)));opacity:1}}
.pg-bub>i{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 30% 28%,rgba(255,255,255,.95) 0 9%,rgba(255,255,255,.15) 26%,rgba(183,156,255,.12) 62%,rgba(247,182,216,.5) 100%);border:1.5px solid rgba(255,255,255,.75);box-shadow:inset -4px -6px 14px rgba(143,211,246,.35),inset 4px 4px 10px rgba(247,182,216,.3);animation:pgWob 1.8s ease-in-out infinite alternate}
.pg-bub>i svg{width:42%;height:42%}
@keyframes pgWob{from{transform:translateX(-10px) scale(1,.96)}to{transform:translateX(10px) scale(.96,1)}}
.pg-v-bubbles .pg-bear{width:150px;left:-24px;bottom:-34px;transform:rotate(12deg);animation:pgPeek 1s .3s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes pgPeek{from{transform:translateY(120%) rotate(12deg)}to{transform:rotate(12deg)}}
${dk('.pg-v-bubbles', 'background:linear-gradient(180deg,#14213D 0%,#2B2050 55%,#3D1F45 100%);color:#fff')}

/* 9 Сакура */
.pg-v-bloom{background:linear-gradient(170deg,#FFF1F4 0%,#FFE1EC 50%,#F1E3FF 100%);color:#5A2A63}
.pg-v-bloom .pg-branch{right:-16px;top:34%;width:340px}
.pg-twig{stroke-dasharray:420;stroke-dashoffset:420;animation:pgDraw .9s var(--dl,.1s) ease-out forwards}
.pg-fl{transform-box:fill-box;transform-origin:center;animation:pgPop .6s var(--dl,.6s) cubic-bezier(.2,.9,.3,1.5) both}
@keyframes pgPop{from{transform:scale(0) rotate(-90deg)}to{transform:none}}
.pg-petal{top:-30px;left:var(--x);width:var(--s,16px);height:var(--s,16px);animation:pgPetal var(--d,3s) var(--dl,0s) linear both}
@keyframes pgPetal{0%{transform:translate(0,0) rotate(0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx,80px),800px) rotate(var(--r,540deg));opacity:.9}}
${dk('.pg-v-bloom', 'background:linear-gradient(170deg,#2E1A2E 0%,#3A1F3A 50%,#261B3D 100%);color:#FFE9F2')}
${dk('.pg-v-bloom .pg-twig', 'stroke:#C99AA8')}

/* 10 Диадема */
.pg-v-crown{background:radial-gradient(80% 55% at 50% 50%,#FFFFFF 0%,#F6E9FF 45%,#DCC6F7 100%);color:#4A2A73}
.pg-crownset{left:50%;top:44%;width:240px;margin-left:-120px}
.pg-rays{left:50%;top:50%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.85) 0 8deg,rgba(255,255,255,0) 8deg 24deg);-webkit-mask:radial-gradient(circle,#000 0 22%,transparent 62%);mask:radial-gradient(circle,#000 0 22%,transparent 62%);animation:pgGlow 1s .9s ease-out both,pgSpin 16s linear infinite}
.pg-tiara{position:relative;width:220px;margin:0 auto -26px;animation:pgDrop 1s .45s cubic-bezier(.3,1.35,.5,1) both}
.pg-pillow{position:relative;width:240px;animation:pgBoxIn .7s .1s cubic-bezier(.2,.9,.3,1.3) both}
.pg-tsp{transform-box:fill-box;transform-origin:center;animation:pgTw 1.4s var(--dl,1.2s) ease-in-out infinite both}
${dk('.pg-v-crown', 'background:radial-gradient(80% 55% at 50% 50%,#4D3570 0%,#2A1D40 55%,#160F20 100%);color:#fff')}
${dk('.pg-rays', 'background:repeating-conic-gradient(from 0deg,rgba(255,220,245,.28) 0 8deg,rgba(255,220,245,0) 8deg 24deg)')}

/* ===== День рождения ===== */
.pg-fw{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
.pg.duo canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.pg.duo .pg-hello{top:max(calc(env(safe-area-inset-top,0px) + 22px),16%);transform:translateY(-15%);text-align:center;color:#fff4ec}
.pg.duo .pg-h{font-size:clamp(22px,7.2vw,29px);line-height:1.16;overflow-wrap:anywhere;text-wrap:balance}
.pg.duo .pg-h br{display:none}
.pg.duo .pg-s{font:500 16px/1.35 var(--font-body,system-ui,sans-serif);color:#f9e3ed;text-wrap:balance}
.pg-bday .pg-hello{z-index:6}
.pg-bday .pg-h{font-size:32px}
.pg-v-bparty{--pg-top:#1B1233;background:linear-gradient(180deg,#1B1233 0%,#33205A 55%,#6B3D8E 100%);color:#fff}
.pg-v-bstars{--pg-top:#0F1433;background:linear-gradient(180deg,#0F1433 0%,#24205A 60%,#4D2D78 100%);color:#fff}
.pg-v-bcake{--pg-top:#FFE9F2;background:linear-gradient(170deg,#FFE9F2 0%,#FBE3F6 50%,#ECDDFF 100%);color:#5A2A63}
.pg-v-bballoons{--pg-top:#DDEBFF;background:linear-gradient(180deg,#DDEBFF 0%,#F1E5FF 55%,#FFE4F0 100%);color:#45307A}
.pg-v-bgift{--pg-top:#F1E6FF;background:radial-gradient(90% 60% at 50% 72%,#FFFFFF 0%,#F4E9FF 45%,#E0CCF8 100%);color:#4A2A73}
${dk('.pg-v-bcake', '--pg-top:#2A1A38;background:linear-gradient(170deg,#2A1A38 0%,#3A2150 55%,#2A1E48 100%);color:#FFEFF7')}
${dk('.pg-v-bballoons', '--pg-top:#1D2350;background:linear-gradient(180deg,#1D2350 0%,#33266A 55%,#4E2A60 100%);color:#fff')}
${dk('.pg-v-bgift', '--pg-top:#261A3A;background:radial-gradient(90% 60% at 50% 72%,#4A2F70 0%,#2E1F48 55%,#1B1428 100%);color:#F3E8FF')}
.pg-v-bparty .pg-bear,.pg-v-bballoons .pg-bear{width:190px;left:50%;bottom:22px;margin-left:-95px;animation:pgUp 1s .2s cubic-bezier(.2,.9,.3,1.35) both}
.pg-v-bparty .pg-big26,.pg-v-bstars .pg-big26{left:0;right:0;top:40%;text-align:center;font:900 120px/1 var(--font-display,ui-rounded,system-ui,sans-serif);background:linear-gradient(135deg,#FFD6EC 0%,#F7A8CF 30%,#C9A8FF 65%,#9EE6E0 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 18px rgba(247,168,207,.45));animation:pgNum 1s .5s cubic-bezier(.2,.9,.3,1.4) both}
.pg-v-bstars .pg-big26{top:46%;font-size:140px}
@keyframes pgNum{from{transform:scale(.3) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}
.pg-v-bcake .pg-cake{width:250px;left:50%;margin-left:-125px;bottom:70px;animation:pgBoxIn .8s .15s cubic-bezier(.2,.9,.3,1.3) both}
.pg-flame{animation:pgFlick .5s ease-in-out infinite alternate}
.pg-f2{animation-delay:.25s}
@keyframes pgFlick{from{transform:scale(.9,1.08) rotate(-3deg)}to{transform:scale(1.06,.92) rotate(3deg)}}
.pg-out .pg-flame{animation:pgBlow .4s ease-in forwards}
@keyframes pgBlow{to{transform:scale(0) translateY(-6px);opacity:0}}
.pg-bln{bottom:-150px;width:var(--w,70px);animation:pgRiseB var(--d,3s) var(--dl,0s) cubic-bezier(.3,.6,.4,1) both}
@keyframes pgRiseB{from{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-55vh) rotate(4deg)}to{transform:translateY(-120vh) rotate(-3deg)}}
.pg-v-bballoons .pg-bear{bottom:-6px}
.pg-v-bgift .pg-gift{width:190px;left:50%;margin-left:-95px;bottom:96px;animation:pgBoxIn .7s .1s cubic-bezier(.2,.9,.3,1.3) both}
.pg-glid{transform-box:fill-box;transform-origin:50% 100%;animation:pgGLid .6s .8s cubic-bezier(.2,.9,.3,1.5) both}
@keyframes pgGLid{to{transform:translateY(-34px) rotate(-14deg)}}
.pg-v-bgift .pg-fly{bottom:210px}

/* ===== Зима ===== */
.pg-v-snow{--pg-top:#DCE8FF;background:linear-gradient(180deg,#DCE8FF 0%,#ECE4FF 55%,#FFF0F8 100%);color:#3F2E72}
.pg-v-cocoa{--pg-top:#FFE8F1;background:linear-gradient(170deg,#FFE8F1 0%,#FBE4F1 50%,#E9DDFF 100%);color:#5A2A63}
.pg-v-tree{--pg-top:#221A44;background:linear-gradient(180deg,#221A44 0%,#3B2968 60%,#6A4590 100%);color:#fff}
${dk('.pg-v-snow', '--pg-top:#16203F;background:linear-gradient(180deg,#16203F 0%,#2A2451 55%,#3B2A55 100%);color:#fff')}
${dk('.pg-v-cocoa', '--pg-top:#2A1A38;background:linear-gradient(170deg,#2A1A38 0%,#3A2150 55%,#2A1E48 100%);color:#FFEFF7')}
.pg-hill{left:-15%;right:-15%;bottom:-70px;height:170px;border-radius:50% 50% 0 0/100% 100% 0 0;background:linear-gradient(180deg,#FFFFFF,#EEF2FF);animation:pgUp .9s .05s ease-out both}
.pg-v-tree .pg-hill{background:linear-gradient(180deg,#E9EDFF,#C6CDEC)}
${dk('.pg-hill', 'background:linear-gradient(180deg,#DDE4F7,#B9C3E3)')}
.pg-snowf{top:-30px;left:var(--x);width:var(--s,14px);height:var(--s,14px);color:#fff;filter:drop-shadow(0 0 2px rgba(110,130,210,.6));animation:pgSnow var(--d,4s) var(--dl,0s) linear both}
.pg-v-cocoa .pg-snowf{color:#C7B3F5;filter:none}
${dk('.pg-v-cocoa .pg-snowf', 'color:#E6DAFF')}
@keyframes pgSnow{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}50%{transform:translate(var(--dx,30px),45vh) rotate(160deg)}85%{opacity:.9}100%{transform:translate(0,92vh) rotate(320deg);opacity:0}}
.pg-v-snow .pg-snowman{width:250px;left:50%;margin-left:-125px;bottom:34px;animation:pgUp 1s .15s cubic-bezier(.2,.9,.3,1.35) both}
.pg-v-cocoa .pg-glow{left:50%;bottom:20px;width:420px;height:420px;margin-left:-210px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,224,.55) 0%,rgba(255,196,224,0) 65%);animation:pgOrb 1.4s .1s ease-out both}
.pg-v-cocoa .pg-bear{width:290px;left:50%;margin-left:-145px;bottom:10px;animation:pgUp 1s .15s cubic-bezier(.2,.9,.3,1.35) both}
.pg-steam{animation:pgSteam 1.6s .9s ease-in-out infinite both}
.pg-steam2{animation-delay:1.4s}
@keyframes pgSteam{0%{opacity:0;transform:translateY(3px)}40%{opacity:.9}100%{opacity:0;transform:translateY(-6px)}}
.pg-v-tree .pg-tree{width:270px;left:50%;margin-left:-135px;bottom:28px;animation:pgBoxIn .8s .15s cubic-bezier(.2,.9,.3,1.3) both}
.pg-v-tree .pg-dot{animation:pgTw var(--d,2s) var(--dl,0s) ease-in-out infinite both}
.pg-orn{transform-box:fill-box;transform-origin:center;animation:pgOrn 1.6s var(--dl,1s) ease-in-out infinite both}
@keyframes pgOrn{0%,100%{opacity:.8;transform:scale(.9)}50%{opacity:1;transform:scale(1.14)}}
.pg-tstar{transform-box:fill-box;transform-origin:center;animation:pgDrop .9s .5s cubic-bezier(.3,1.35,.5,1) both}
.pg-lights{animation:pgLights 1s .8s steps(2,jump-none) infinite}
@keyframes pgLights{from{stroke:#FFE08A}to{stroke:#FFC2E0}}

.pg-still,.pg-still *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}
`;

  function ensure() {
    if (document.getElementById('pg-css')) return;
    const st = document.createElement('style'); st.id = 'pg-css'; st.textContent = CSS; document.head.appendChild(st);
    const box = document.createElement('div'); box.innerHTML = SPRITE; document.body.insertBefore(box.firstElementChild, document.body.firstChild);
  }

  // ---------- Сцены ----------
  function scene(id) {
    let h = '';
    const g = i => GEMS[i % GEMS.length];
    switch (id) {
      case 'moon':
        for (let i = 0; i < 16; i++) h += ico('pg-spark', 'pg-sp', `left:${rnd(4, 92)}%;top:${rnd(18, 70)}%;--s:${rnd(8, 18)}px;--d:${rnd(1.2, 2.4)}s;--dl:${rnd(0, 1.2)}s`);
        for (let i = 0; i < 9; i++) h += ico(g(i), 'pg-gm pg-fall', `left:${rnd(5, 85)}%;top:${rnd(30, 42)}%;--s:${rnd(14, 22)}px;--d:${rnd(1.6, 2.4)}s;--dl:${rnd(.5, 1.6)}s;--dx:${rnd(-40, 70)}px;--dy:${rnd(220, 360)}px`);
        h += pic('0 0 120 120', 'pg-a pg-moon', MOON) + pic('0 0 160 70', 'pg-a pg-cloud', CLOUD) + pic('0 0 160 70', 'pg-a pg-cloud pg-c2', CLOUD);
        return h;
      case 'bear':
        h += pic('0 0 100 90', 'pg-a pg-heartbg', BIGHEART);
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rnd(-.2, .2), r = rnd(110, 170); h += ico(g(i), 'pg-gm pg-burst', `--s:${rnd(16, 26)}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--dl:${rnd(.85, 1.1)}s;--r:${rnd(120, 360)}deg`); }
        for (let i = 0; i < 8; i++) h += ico('pg-spark2', 'pg-sp', `left:${rnd(5, 90)}%;top:${rnd(30, 70)}%;--s:${rnd(10, 18)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.3, 1.4)}s`);
        h += pic('0 0 80 150', 'pg-a pg-balloon', BALLOON) + pic('0 0 120 120', 'pg-a pg-bear', BEAR);
        return h;
      case 'uni': {
        const cols = ['#F7A8CF', '#FFD6A8', '#FFF1A8', '#A8E6CF', '#B9C8FF'];
        h += pic('0 0 400 220', 'pg-a pg-rainbow', cols.map((c, i) => `<path d="M${30 + i * 14} 220A${170 - i * 14} ${170 - i * 14} 0 0 1 ${370 - i * 14} 220" stroke="${c}" stroke-width="14"/>`).join(''));
        h += pic('0 0 160 70', 'pg-a pg-cloud', CLOUD) + pic('0 0 160 70', 'pg-a pg-cloud pg-c2', CLOUD);
        for (let i = 0; i < 12; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `right:${rnd(70, 190)}px;bottom:${rnd(170, 300)}px;--s:${rnd(10, 20)}px;--d:${rnd(1, 1.8)}s;--dl:${rnd(1.2, 2)}s`);
        h += pic('0 0 140 140', 'pg-a pg-uni', UNICORN);
        return h;
      }
      case 'box':
        h += '<div class="pg-a pg-glow"></div>';
        for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + (i / 13) * .9), r = rnd(120, 170); h += ico(g(i), 'pg-gm pg-fly', `--s:${rnd(18, 26)}px;--dx:${-Math.cos(a) * r}px;--dy:${Math.sin(a) * r * 1.2}px;--dl:${(1 + i * .06).toFixed(2)}s`); }
        for (let i = 0; i < 10; i++) h += ico('pg-spark2', 'pg-sp', `left:${rnd(10, 85)}%;top:${rnd(35, 65)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(1, 2)}s`);
        h += pic('0 0 170 130', 'pg-a pg-box', BOX);
        return h;
      case 'waves':
        h += '<div class="pg-a pg-orb"></div><div class="pg-a pg-haze"></div>';
        for (let i = 0; i < 40; i++) h += `<i class="pg-a pg-dot pg-drift" style="left:${rnd(0, 100)}%;top:${rnd(40, 92)}%;--s:${rnd(2, 4)}px;--d:${rnd(1.6, 2.8)}s;--dl:${rnd(0, 1.4)}s"></i>`;
        for (let i = 0; i < 5; i++) h += ico(g(i + 1), 'pg-gm', `left:${18 + i * 15}%;top:${rnd(62, 70)}%;--s:${rnd(16, 22)}px;--dl:${(1 + i * .1).toFixed(2)}s`);
        for (let i = 0; i < 8; i++) h += ico('pg-spark', 'pg-sp', `left:${rnd(5, 92)}%;top:${rnd(40, 75)}%;--s:${rnd(8, 14)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.4, 1.6)}s`);
        return h;
      case 'bunny':
        for (let i = 0; i < 10; i++) h += ico('pg-heartp', 'pg-a pg-float', `--x:${rnd(8, 84)}%;--b:${rnd(180, 300)}px;--s:${rnd(16, 28)}px;--d:${rnd(1.8, 2.6)}s;--dl:${rnd(.7, 1.6)}s;--dx:${rnd(-40, 40)}px;--r:${rnd(-30, 30)}deg`);
        for (let i = 0; i < 6; i++) h += ico(g(i), 'pg-gm pg-sp', `left:${rnd(6, 88)}%;top:${rnd(32, 60)}%;--s:${rnd(14, 20)}px;--d:${rnd(1.4, 2.2)}s;--dl:${rnd(.3, 1.2)}s`);
        for (let i = 0; i < 6; i++) h += ico('pg-spark2', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(30, 62)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.2, 1.4)}s`);
        h += pic('0 0 140 180', 'pg-a pg-bunny', BUNNY);
        return h;
      case 'stars':
        for (let i = 0; i < 46; i++) h += `<i class="pg-a pg-dot" style="left:${rnd(0, 100)}%;top:${rnd(22, 80)}%;--s:${rnd(1.5, 3.5)}px;--d:${rnd(1.4, 2.6)}s;--dl:${rnd(0, 1.5)}s"></i>`;
        [[-10, 24, .25], [20, 30, .9], [-30, 44, 1.5]].forEach(([x, y, dl]) => { h += `<div class="pg-a pg-shoot" style="left:${x}%;top:${y}%"><i style="--dl:${dl}s"></i></div>`; });
        for (let i = 0; i < 6; i++) h += ico(g(i + 2), 'pg-gm pg-sp', `left:${rnd(8, 88)}%;top:${rnd(34, 62)}%;--s:${rnd(14, 20)}px;--d:${rnd(1.4, 2.2)}s;--dl:${rnd(.6, 1.6)}s`);
        h += pic('0 0 160 70', 'pg-a pg-cloud', CLOUD) + pic('0 0 140 150', 'pg-a pg-star', STAR);
        return h;
      case 'bubbles':
        for (let i = 0; i < 14; i++) {
          const s = rnd(34, 92), gem = i % 3 === 0 ? ico(g(i / 3), '', '') : '';
          h += `<div class="pg-a pg-bub" style="--x:${rnd(-4, 84)}%;--s:${s.toFixed(0)}px;--d:${rnd(2.6, 3.4)}s;--dl:${rnd(0, .8)}s;--h:${rnd(280, 560).toFixed(0)}px"><i style="animation-delay:-${rnd(0, 1.8).toFixed(2)}s">${gem}</i></div>`;
        }
        for (let i = 0; i < 7; i++) h += ico('pg-spark', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(30, 70)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.3, 1.5)}s`);
        h += pic('0 0 120 120', 'pg-a pg-bear', BEAR);
        return h;
      case 'bloom':
        for (let i = 0; i < 16; i++) h += ico('pg-petal', 'pg-a pg-petal', `--x:${rnd(-10, 95)}%;--s:${rnd(12, 22)}px;--d:${rnd(2.6, 3.8)}s;--dl:${rnd(0, 1.4)}s;--dx:${rnd(30, 140)}px;--r:${rnd(300, 720)}deg`);
        for (let i = 0; i < 5; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `right:${rnd(30, 260)}px;top:${rnd(38, 64)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(1, 1.8)}s`);
        h += pic('0 0 300 300', 'pg-a pg-branch', BRANCH);
        return h;
      case 'crown':
        h += `<div class="pg-a pg-crownset"><div class="pg-a pg-rays"></div>${pic('0 0 200 120', 'pg-tiara', tiara())}${pic('0 0 220 100', 'pg-pillow', PILLOW)}</div>`;
        for (let i = 0; i < 10; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(30, 75)}%;--s:${rnd(10, 18)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.8, 1.8)}s`);
        for (let i = 0; i < 6; i++) h += ico(g(i), 'pg-gm pg-sp', `left:${rnd(6, 88)}%;top:${rnd(64, 86)}%;--s:${rnd(14, 20)}px;--d:${rnd(1.6, 2.4)}s;--dl:${rnd(1, 1.8)}s`);
        return h;
      // --- зима ---
      case 'snow':
        h += '<div class="pg-a pg-hill"></div>';
        for (let i = 0; i < 24; i++) h += ico('pg-flake', 'pg-a pg-snowf', `--x:${rnd(-4, 98)}%;--s:${rnd(10, 24)}px;--d:${rnd(3.4, 5.2)}s;--dl:${rnd(0, 1.6)}s;--dx:${rnd(-40, 40)}px`);
        for (let i = 0; i < 5; i++) h += ico('pg-spark2', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(34, 58)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.6, 1.6)}s`);
        h += pic('0 0 140 175', 'pg-a pg-snowman', SNOWMAN);
        return h;
      case 'cocoa':
        for (let i = 0; i < 18; i++) h += ico('pg-flake', 'pg-a pg-snowf', `--x:${rnd(-4, 98)}%;--s:${rnd(10, 20)}px;--d:${rnd(3.4, 5.2)}s;--dl:${rnd(0, 1.6)}s;--dx:${rnd(-40, 40)}px`);
        for (let i = 0; i < 6; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(32, 58)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.6, 1.6)}s`);
        h += '<div class="pg-a pg-glow"></div>';
        for (let i = 0; i < 5; i++) h += ico('pg-heartp', 'pg-a pg-float', `--x:${rnd(53, 59)}%;--b:${rnd(88, 100)}px;--s:${rnd(12, 20)}px;--d:${rnd(2, 2.6)}s;--dl:${(1 + i * .35).toFixed(2)}s;--dx:${rnd(-30, 30)}px;--r:${rnd(-25, 25)}deg`);
        h += pic('0 0 120 120', 'pg-a pg-bear', cocoaBear(isNY()));
        return h;
      case 'tree':
        for (let i = 0; i < 30; i++) h += `<i class="pg-a pg-dot" style="left:${rnd(0, 100)}%;top:${rnd(20, 60)}%;--s:${rnd(1.5, 3)}px;--d:${rnd(1.4, 2.6)}s;--dl:${rnd(0, 1.5)}s"></i>`;
        h += '<div class="pg-a pg-hill"></div>';
        for (let i = 0; i < 18; i++) h += ico('pg-flake', 'pg-a pg-snowf', `--x:${rnd(-4, 98)}%;--s:${rnd(9, 18)}px;--d:${rnd(3.6, 5.4)}s;--dl:${rnd(0, 1.6)}s;--dx:${rnd(-40, 40)}px`);
        h += pic('0 0 160 200', 'pg-a pg-tree', TREE);
        return h;
      // --- день рождения ---
      case 'bparty':
        h += '<div class="pg-a pg-big26" aria-hidden="true">26</div>';
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rnd(-.2, .2), r = rnd(120, 175); h += ico(g(i), 'pg-gm pg-burst', `--s:${rnd(16, 24)}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--dl:${rnd(1.1, 1.4)}s;--r:${rnd(120, 360)}deg`); }
        for (let i = 0; i < 8; i++) h += ico('pg-spark', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(30, 62)}%;--s:${rnd(10, 18)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.4, 1.6)}s`);
        h += pic('0 0 120 120', 'pg-a pg-bear', BEAR + HAT);
        return h;
      case 'bstars':
        for (let i = 0; i < 40; i++) h += `<i class="pg-a pg-dot" style="left:${rnd(0, 100)}%;top:${rnd(22, 92)}%;--s:${rnd(1.5, 3.2)}px;--d:${rnd(1.4, 2.6)}s;--dl:${rnd(0, 1.5)}s;animation:pgTw var(--d) var(--dl) ease-in-out infinite both"></i>`;
        h += '<div class="pg-a pg-big26" aria-hidden="true">26</div>';
        for (let i = 0; i < 7; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `left:${rnd(10, 85)}%;top:${rnd(40, 70)}%;--s:${rnd(12, 20)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.6, 1.6)}s`);
        return h;
      case 'bcake':
        for (let i = 0; i < 10; i++) h += ico(i % 2 ? 'pg-spark2' : 'pg-spark', 'pg-sp', `left:${rnd(6, 90)}%;top:${rnd(30, 58)}%;--s:${rnd(10, 18)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(.6, 1.6)}s`);
        for (let i = 0; i < 6; i++) h += ico(g(i + 6), 'pg-gm pg-sp', `left:${rnd(6, 88)}%;top:${rnd(32, 56)}%;--s:${rnd(14, 20)}px;--d:${rnd(1.4, 2.2)}s;--dl:${rnd(.4, 1.2)}s`);
        h += pic('0 0 200 200', 'pg-a pg-cake', CAKE);
        return h;
      case 'bballoons': {
        const cols = ['#F7A8CF', '#C9A8FF', '#9EE6E0', '#FFE08A', '#FFC4A8', '#B8C1FF', '#FFB3D9'];
        for (let i = 0; i < 16; i++) h += balloonSVG(cols[i % cols.length], `--x:${rnd(-6, 88).toFixed(1)}%;--w:${rnd(52, 84).toFixed(0)}px;--d:${rnd(2.8, 3.8).toFixed(2)}s;--dl:${rnd(0, 1.1).toFixed(2)}s`);
        h += pic('0 0 120 120', 'pg-a pg-bear', BEAR + HAT);
        return h;
      }
      case 'bgift':
        for (let i = 0; i < 16; i++) { const a = Math.PI * (1.05 + (i / 15) * .9), r = rnd(110, 170); h += ico(g(i), 'pg-gm pg-fly', `--s:${rnd(18, 26)}px;--dx:${-Math.cos(a) * r}px;--dy:${Math.sin(a) * r * 1.2}px;--dl:${(1 + i * .05).toFixed(2)}s`); }
        for (let i = 0; i < 8; i++) h += ico('pg-spark2', 'pg-sp', `left:${rnd(10, 85)}%;top:${rnd(35, 62)}%;--s:${rnd(10, 16)}px;--d:${rnd(1.2, 2)}s;--dl:${rnd(1, 2)}s`);
        h += pic('0 0 160 150', 'pg-a pg-gift', GIFT);
        return h;
    }
    return h;
  }

  function hello(v, o) {
    const t = o.tod || todOf(), n = String(o.name || '').trim();
    let sub = typeof v.sub === 'function' ? v.sub() : v.sub;
    if (Array.isArray(sub)) sub = sub[Math.floor(Math.random() * sub.length)];
    else if (typeof sub !== 'string') sub = sub[t] || Object.values(sub)[0];
    if (v.bday) return `<div class="pg-hello"><div class="pg-h">С днём рождения${n ? `,<br>${esc(n)}` : ''}!</div><div class="pg-s">${esc(sub)}</div></div>`;
    return `<div class="pg-hello"><div class="pg-h">${n ? `${GREET[t]},<br>${esc(n)}` : GREET[t] + '!'}</div><div class="pg-s">${esc(sub)}</div></div>`;
  }

  // ---------- Показ ----------
  // Полоса с часами iPhone: старые iOS берут цвет из theme-color, iOS 26 — у элемента у верхнего края (.toptint в index.html).
  // На время заставки красим её в цвет верха заставки, потом приложение возвращает свой цвет (событие porcia:greet-done).
  function barTint(c) {
    if (!c) return () => {};
    const r = document.documentElement, metas = [...document.querySelectorAll('meta[name="theme-color"]')];
    const prev = metas.map(m => m.getAttribute('content'));
    // Заставка во весь экран iPhone для окраски полосы не берёт — тогда он смотрит на фон страницы.
    // Поэтому на время заставки красим и фон страницы, и невидимую полоску поднимаем над заставкой.
    const bg = [r.style.backgroundColor, r.style.backgroundImage];
    r.style.setProperty('--pg-bar', c);
    r.classList.add('pg-bar');
    r.style.backgroundColor = c;
    r.style.backgroundImage = 'none';
    metas.forEach(m => m.setAttribute('content', c));
    return () => {
      if (r.style.getPropertyValue('--pg-bar') !== c) return;
      r.style.removeProperty('--pg-bar');
      r.classList.remove('pg-bar');
      r.style.backgroundColor = bg[0];
      r.style.backgroundImage = bg[1];
      metas.forEach((m, i) => m.setAttribute('content', prev[i]));
      window.dispatchEvent(new Event('porcia:greet-done'));
    };
  }
  // begin mini
  function playShort(canvas,v,reduce){
const {sin,cos,sqrt,pow,exp,abs,PI:pi,min,max}=Math,tau=2*pi
const sat=x=>max(0,min(1,x)),sm=x=>sat(x)**2*(3-2*sat(x)),step=(a,b,t)=>sm((t-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t,bump=(t,center,w)=>exp(-(((t-center)/w)**2)), ss=(a,b,c,d,t)=>step(a,b,t)-step(c,d,t)
let seed=3493
function rand(){return (seed=seed*16807%2147483647)/2147483647}
let W,H,g,ink,world,shade,T=0,shine=0,zoom=1,dy=0
function newLayer(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{alpha:true});c.lineJoin='round';c.lineCap='round';return c
}
const rgba=(v,a)=>'rgba('+v+','+sat(a)+')'
function group(x,y,r,fn,sx=1,sy=sx){g.save();g.translate(x,y);if(r)g.rotate(r);if(sx!==1||sy!==1)g.scale(sx,sy);fn();g.restore()}
function alpha(a,f){if(a<=0)return;g.save();g.globalAlpha*=sat(a);f();g.restore()}
function fill(path,c,edge,width){let p=typeof path==='string'?new Path2D(path):path;if(c){g.fillStyle=c;g.fill(p)}if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}return p}
const path=(p,c,w)=>fill(p,null,c,w)
function ellipse(x,y,rx,ry,c,r=0,edge,w){let p=new Path2D();p.ellipse(x,y,abs(rx),abs(ry),r,0,tau);return fill(p,c,edge,w)}
function disc(x,y,r,c){return ellipse(x,y,r,r,c)}
function clip(p,fn){g.save();g.clip(p);fn();g.restore()}
function stops(grad,colors){colors.forEach((v,i)=>Array.isArray(v)?grad.addColorStop(v[0],v[1]):grad.addColorStop(i/(colors.length-1),v));return grad}
function lin(x,y,w,h,...cols){return stops(g.createLinearGradient(x,y,w,h),cols)}
function rad(x,y,r,...cols){return stops(g.createRadialGradient(x,y,0,x,y,r),cols)}
function halo(x,y,w,h,color,a){group(x,y,0,()=>disc(0,0,1,rad(0,0,1,rgba(color,a),rgba(color,a*.46),rgba(color,0))),w,h)}
function poly(points,c){let p=new Path2D;points.forEach(([x,y])=>p.lineTo(x,y));p.closePath();return fill(p,c)}
function tuft(x,y,h,v,fog){
 group(x,y,0,()=>{
 let cols=[['#21446a','#19294d','#121b37'],['#182d51','#121932','#0c1229'],['#121b37','#0c1027','#080b21']][fog]
 const leaf=lin(-24,0,33,0,...cols),snow=lin(0,-29,0,10,'#7fcbd5','#3a6496','#253660')
 fill('M-3 3L-1 -188L3 3Z',cols[2])
 for(let i=0;i<8;i++){
 let t=i/8,y=-12-i*22
 for(let j of [-1,1]){
 let a=(1.03-t*.8)*(.78+rand()*.28),b=(.92+rand()*.22)*(1-t*.27)
 group(0,y,-.021-t*.06,()=>{
 let p=fill('M-4 -46 Q4 -49 13 -32 Q26 -11 43 -2 Q51 1 43 7 Q35 14 29 11 C24 20 9 22 3 19 L-6 10Z',lin(24,-28,36,14,cols[0],cols[1],cols[2]))
 clip(p,()=>{
 fill('M-7 -49L15 -40L50 0 Q40 9 30 3 Q18 6 8 -6 Q3 -10 -7 -12Z',lin(10,-36,3,7,rgba('81,196,213',.45),rgba('48,95,156',.58),rgba('68,99,156',.01)))
 path('M7 -42 Q22 -13 44 0',rgba('132,229,232',j===v?.45:.13),2.6)
 })
 },a*j,b)
 }
 }
 fill('M-1 -218 Q2 -220 4 -203 Q7 -187 17 -174 Q14 -168 1 -177 L-1 -173 Q-6 -167 -16 -173 Q-9 -184 -6 -198Z',lin(0,-216,0,-169,'#367395',cols[0],cols[1]))
 },h/218,h/218)
}
function ridge(i){
 let pts=[],b=[]
 for(let j=0;j<=96;j++){
 let x=j*10-30,edge=abs(x-459)/486,peak=43*sin(.014*x+1.9*i)+26*sin(.031*x+1.1*i)+12*sin(.066*x+.6*i)
 let y=990+19*i-(115-i*23)*edge-peak*(edge+.21)*.71-4*rand()
 pts.push([x,y]);b.push([x,y+rand()*(26+edge*39)])
 }
 let p=poly([...pts,[930,1026],[-30,1026]],lin(0,864,0,1025,['#386d8d','#244973','#112c52'][i],['#215371','#1c3c61','#0a1a39'][i]))
 clip(p,()=>{
 poly([...pts,...b.reverse()],lin(0,841,0,1032,'#4391a7aa','#6aa6ba12'))
 for(let j=0;j<90;j++){let [x,y]=pts[j];let a=x<450?1:-1;poly([[x,y],[x+a*19,y+6],[x+a*(31+rand()*152),y+53+rand()*93]],rgba('6,17,51',rand()*.135))}
 })
}
function landscape(){
 seed=666;g=newLayer(960,1011);g.translate(30,-660)
 for(let i=0;i<3;i++)ridge(i)
 halo(439,1017,428,36,'64,191,201',.28)
 for(let s of [-1,1])group(s===1?0:900,0,0,()=>{
 let hill=fill('M-32 898Q32 966 155 1006Q236 1027 324 1037 Q115 1069 -30 1053Z',lin(0,920,0,1046,'#20476c','#101932'))
 for(let j=0;j<23;j++){
 let x=rand()*259
 tuft(x,1001+47*x/259,13+25*rand()*(1-.82*x/259),1,0)
 }
 for(let i=0;i<9;i++){
 let x=-12+i*25
 tuft(x,1130+rand()*34,80+rand()*103-44*i/8,1,1)
 }
 fill('M-32 982 Q171 1086 326 1134 L309 1187 H-34Z',lin(0,1073,0,1139,'#162345','#0a112a'))
 let ps=s===1?[[157,1183,168],[85,1195,261],[-10,1176,343],[221,1203,101]]:[[171,1184,131],[108,1199,198],[28,1191,293],[203,1190,95]]
 for(let [x,y,h] of ps)tuft(x,y,h,1,2)
 },s,1)
 const floor=fill('M-32 1210 C82 1202 108 1157 218 1166 C332 1170 343 1131 455 1140 Q613 1132 761 1170 Q823 1173 930 1203 V1668 H-32Z',lin(0,1132,0,1625,'#4e8daf',[.12,'#365687'],[.32,'#1a2450'],[.66,'#0e122c'],'#060a1a'))
 clip(floor,()=>{
 for(let j=0;j<49;j++){
 let x=-50+rand()*1000,y=1162+rand()*337
 halo(x,y,65+rand()*176,10+rand()*50,rand()<.5?'112,168,222':'7,12,42',.055+rand()*.09)
 }
 for(let i=0;i<2900;i++){
 let x=rand()*960-30,y=rand()*345+1145
 ellipse(x,y,.23+rand()*1.25,rand()*.74,rgba('164,215,254',.05+rand()*.25))
 }
 for(let j=0;j<34;j++){let x=rand()*1090-90,y=rand()*166+1250
 path('M'+x+' '+y+'q73 -13 172 -11',rgba('136,182,239',.035*rand()),.8+rand()*3)}
 })
 const front='M-24 1352 Q101 1279 258 1309 T563 1363 Q735 1356 938 1289 V1653 H-30Z'
 fill(front,lin(0,1312,0,1599,'#17224a68','#111737ab','#060a1a'))
 world=g.canvas;g=ink
}
function backdrop(t){
 g.drawImage(world,-30,660,960,1920/1.9)
 halo(440,1154,447,71,'67,247,218',.06+shine*.24)
 halo(531,1042,290,111,'77,237,214',.05+shine*.078)
 for(let j=0;j<106;j++){
 let x=rand()*1012-54,y=1056+rand()*317
 let u=.5+.5*sin(t*(1+rand())+x*.32)
 if(y<1117&&x>238&&x<671)ellipse(x+sin(t*.42+j)*3,y,3+rand()*24,.66,rgba('162,255,236',(.043+.2*u)*shine))
 else if(y>=1187&&u>.92)star(x,y,.7+rand()*2.9,(u-.92)*7.4)
 }
}
function star(x,y,r,a){
 alpha(a,()=>group(x,y,0,()=>{
 fill('M0 -1Q.12 -.04 .72 0Q.06 .09 0 1Q-.07 .1 -.72 0Q-.09 -.08 0 -1','#eaffff')
 halo(0,0,2,2,'143,229,255',.24)
 },r))
}
function flecks(t,near=false){
 seed=near?313:184
 for(let i=0;i<(near?16:92);i++){
 let x0=rand()*1160-126,y0=rand()*1620-60,vel=rand(),u=sin(i*4.4+t*.6)
 let x=(x0+(11+vel*17)*t+15*u+1270)%1160-112,y=(y0+t*(21+vel*36))%1610-20
 let r=near?2+vel*3.2:.67+1.26*vel
 let a=(.33+.18*u)*(near?.56:1)
 if(near&&x>227&&x<711&&y>668&&y<1200)a*=.11
 if(near)halo(x,y,r*1.35,r*1.36,'201,222,255',a)
 else disc(x,y,r,rgba('207,234,255',a))
 }
}


const dark='#292040',skin='#c399e0',candy='#f68daa',mint='#84f6de'
function closeEyes(t,arr){return max(0,...arr.map(a=>bump(t,a,.081)))}
function feetShadow(x,y,r,depth,al=.76){
 halo(x,y,r,depth,'10,5,39',al);halo(x,y+3,r*1.5,depth*1.25,'24,14,55',al*.46)
}
function fluff(){}
function eye(x,y,scale,blink,dx,cat=false){
 if(scale<.025)return
 group(x,y,0,()=>{
 let o=1-blink
 if(o>.26)group(0,0,0,()=>{
 ellipse(0,0,8.1,11.9,'#301e3d')
 ellipse(dx,1.3,6.6,9.3,lin(0,-5,0,13,'#160f29','#4a2645','#a45457'))
 disc(-2.2+dx,-4.8,2.77,'#fff6ee');disc(2.9+dx,4,1.18,'#ffb9cf')
 },1,o)
 else path('M-11 -3Q0 9 11 -3','#311b39',4.6)
 },scale,1)
}
function snout(t,cat,smile){
 let c=cat?'#973b42':'#44233c'
 if(smile>.06)ellipse(0,14,10,9*smile,'#59213c')
 if(smile>.4)ellipse(0,18,6,3*smile,'#ff9295')
 path('M0 1L0 10Q-9 22 -17 11 M0 10Q10 22 17 10','#402139',3.65)
 fill('M-10 -2C-11 -10 12 -10 10 -2C7 8 -6 9 -10 -2Z',c)
 ellipse(-3,-4.5,3,1.36,'#efa3a663',-.21)
}
// Reveal the profile against the actual cheek contour, then let it pass behind.
function cheekMask(p,dist,side,fn){
 if(dist<=0)return fn()
 let mask=new Path2D()
 mask.rect(-240,-240,480,480)
 mask.addPath(p,new DOMMatrix().translate(side*46*(1-dist),0))
 g.save();g.clip(mask,'evenodd');fn();g.restore()
}
function bearHead(ang,roll,closed,joy){
 const yaw=abs(ang),c=cos(yaw),s=sin(yaw),profile=s**5,back=step(1.43,2.66,yaw),look=-s
 group(0,0,roll,()=>{
 let ear=(j)=>{
  let x=87*j*abs(c)+s*15,y=-65-6*s*j
  group(x,y,.2*j,()=>{
   let e=ellipse(0,0,33+profile*1.7,34,lin(-10,-32,7,32,'#d7c8ff','#b68acf','#78599e'),0,'#624575',2)
   if(c>-.08)alpha(step(-.08,.42,c),()=>ellipse(0,1,21,21,lin(0,-15,0,23,'#d66e91','#ffbdc7')))
   fluff(e,[-32,-32,64,64],68,'253,226,255')
   path('M-31 -6Q-25 -37 3 -33Q23 -32 30 -14',rgba('132,251,226',.19+shine*.77),3.7)
   path('M-27 -17l-2 -8 6 4m28 -10l6 -4 -2 5',rgba('214,210,239',.47),1.85)
  })
 }
 if(abs(c)>.09)ear(-1)
 ear(1)
 let p=fill('M-104 9C-105 -41 -71 -92 -7 -94Q-2 -100 5 -96L12 -96L8 -93C66 -92 104 -53 106 5C110 63 66 92 1 92C-66 92 -108 61 -104 9Z',rad(22,-39,154,'#dcb8ef','#b48cd2','#775694','#523c74'),'#614478',2.45)
 clip(p,()=>{
 halo(-73,-74,135,100,'126,247,226',shine*.46)
 halo(88,-45,72,108,'167,207,255',.45)
 halo(-8,88,103,33,'213,114,169',.32)
 })
 fluff(p,[-106,-95,212,187],1130,'255,223,248',4)
 
  
 path('M-102 21Q-111 -19 -84 -54Q-61 -90 -3 -93Q60 -99 91 -48',rgba('111,255,224',.112+.79*shine),3.7)
 path('M-98 -23Q-86 -58 -54 -74 M67 -73Q88 -58 96 -37','#ffe3fc6b',2.4);if(profile>.29){
  let base=new Path2D();base.rect(-164,-160,328,320)
  let r=1.04-.89*step(.29,.92,profile)
  base.moveTo(106*r,0);base.ellipse(0,0,106*r,96*r,0,0,tau)
  g.save();g.clip(base,'evenodd');ear(1);g.restore()
 }
 for(let j of [-1,1]){
 let a=-yaw+j*.603,xx=97*sin(a)
 if(cos(a)>0)alpha(step(.0,.37,cos(a))*step(1.93,1.6,yaw),()=>{
 ellipse(xx,26,21*max(.35,cos(a)),10,'#f6819ec9',-.04*j);halo(xx,27,26,17,'255,135,163',.38)
 })
 }
 for(let j of [-1,1]){
 let a=-yaw+j*.381,cq=cos(a),xx=98*sin(a),yy=3+j*profile*1.9
 if(cq>.02){
 let sc=step(.02,.48,cq)*(.82+.18*cq)
 eye(xx,yy,sc,closed,-1.2*s)
 alpha(sc,()=>group(xx,-24-joy*6,0,()=>path('M-9 2Q-1 -5 9 1','#6b426c',3.9),j,1))
 }
 }
 if(yaw<2.1){
 const d=step(1.52,2.095,yaw)
 let x=-93*s+16*d,fade=1-.18*d,w=(39-12*profile)*fade
 cheekMask(p,d,1,()=>{
 ellipse(x,31,w,24*fade,lin(0,6,0,58,'#ffefdf','#f7cbe0','#d3a9d2'),0,'#94649433',1.2)
 group(x-14*s,23,0,()=>snout(T,false,joy),fade*(1-.37*s),fade)
 })
 }
 let shade=step(1.2,pi,yaw)
 if(shade>0)clip(p,()=>alpha(.63*shade,()=>fill(p,lin(-7,-91,0,92,'#49509911','#231644','#241639'))))
 })
}
function bArm(j,a,wave,front,visible=true){
 if(!visible)return
 group(0,0,a,()=>{
 const f=front?lin(-25,-8,32,89,'#b586cf','#d2ade9','#966bad'):lin(0,0,6,104,'#876196','#674885')
 let p=fill('M-24 0C-34 25 -37 64 -30 89C-25 118 26 124 31 88C37 56 24 29 24 0C24 -30 -18 -31 -24 0Z',f,'#67447e',2.3)
 fluff(p,[-36,-24,72,142],133,'250,211,255')
 path('M-30 30Q-41 83 -18 102',rgba('163,247,244',.11+shine*.56),2.9)
 if(wave>.02)group(0,78,pi,()=>alpha(wave,()=>{
 halo(0,0,30,31,'245,190,255',.36)
 ellipse(0,4,15,12,'#dc739a');ellipse(0,1,13,10,'#fd9cb0')
 for(let j of [-1,0,1])ellipse(j*14,-15+4*j*j,5.3,6.9,'#ffadc1',j*.38)
 }),.32+.68*wave,1)
 })
}
function scarfEnd(x,y,r,sway,side){
 group(x,y,r,()=>{
 let p=fill('M-20 1 Q-9 34 '+(sway-21)+' 98 L'+(sway+19)+' 98 Q29 49 19 -3Z',lin(-29,0,29,60,'#fb8b9b','#d45782','#852f5d'),'#6a2854',2)
 clip(p,()=>{for(let i=-16;i<=15;i+=7)path('M'+i+' 0q9 42 '+sway+' 101','#ffb3af52',2.32)})
 for(let i=-17;i<20;i+=7)path('M'+(sway+i)+' 97 l'+(i*.17-2)+' 14','#dc6580',5.48)
 path('M'+(sway-20)+' 93h37','#983554',2)
 },side,1)
}
function scarfBand(c,w){
 group(0,0,0,()=>{
 let p=fill('M-90 -11Q-85 -24 -54 -22Q-7 -16 47 -22Q80 -25 88 -10Q94 4 88 16C84 36 -82 36 -89 17C-93 10 -94 -2 -90 -11Z',lin(0,-19,0,30,'#f496a5','#c94472','#922f58'),'#6b2850',2.2)
 clip(p,()=>{
 path('M-96 -7Q0 12 96 -7 M-96 6Q0 30 96 6','#ff98aa95',3.6)
 path('M-96 -12Q-1 10 96 -12 M-96 3Q0 25 96 3 M-96 17Q0 35 96 17','#812a5369',2.2)
 for(let j=-90;j<=88;j+=5)path('M'+j+' -20l-8 56','#ffd0c127',1.03)
 })
 },w,1)
}
function bear(t,B){
 const {x,y,walk,stride,turn,sit,wave,pose,happy,lean}=B
 const sw=sin(stride)*walk,rot=turn,front=cos(rot),side=sin(rot),rear=step(1.27,2.66,rot)
 const breath=1.99*sin(2.57*t),bounce=-7.65*abs(sw)+3*walk,y0=-199+sit*54+bounce+breath
 let arm=(j,near)=>{
 let a= -j*(.265+.18*sit)-sw*(j*.58)+side*.075
 let p=j===1?wave:0
 if(j===1)a=lerp(a,-2.37+(.316*sin((t-4.68)*6.69)+.05)*pose,p)
 let xx=j*(80-60*side)*(.99+.054*sit),yy=y0+43+sit*1.6
 group(xx,yy,0,()=>bArm(j,a,p,near),1-.07*sit,1-.352*sit)
 }
 group(x,y,0,()=>{
 for(let j of [-1,1]){
 let p=sw*j,h=walk*max(0,-j*cos(stride)),fx=j*(39*abs(front)+12*(1-walk)*side)+p*38
 let lift=h*21+14*(j===1?bump(t,8.05,.17):bump(t,8.72,.17))
 let fold=step(.02,.95,sit)
 group(lerp(fx,88*j,fold),-38-lift-5*fold,sw*j*.254,()=>{
 if(fold<.96)alpha(1-step(.02,.94,fold),()=>fill('M-28 -31Q-45 38 -10 39L14 39Q36 39 30 -31Z',lin(0,-29,0,43,'#795391','#b486c8'),'#63467d',2.2))
 ellipse(-side*8,13,35,25,rad(0,3,45,'#cbabe6','#9771b3','#604475'),0,'#65407e',2.1)
 },1,1)
 }
 arm(-1,false);if(rear>.39)alpha(step(.39,.55,rear),()=>arm(1,false))
 
 const ty=y0+97-21*sit,bl=163-sit*19,br=92+sit*11-8*side
 group(0,ty,0,()=>{
 let p=fill('M-63 -80C-98 -48 -107 44 -82 66Q-61 86 0 84Q70 86 88 60C111 19 92 -39 60 -83Q1 -127 -63 -80Z',rad(16,-11,126,'#d2a4e7','#ab81c6','#614477'),'#543567',2)
 clip(p,()=>{
 halo(-80,-36,70,128,'98,238,216',.75*shine)
 if(front>.08)alpha(step(.08,.75,front),()=>ellipse(-68*side,13,56,61,lin(0,-52,0,75,'#e7b5d4','#eed2dc','#c897cb')))
 if(rear>.1)halo(0,25,152,125,'37,22,82',.77*rear)
 })
 fluff(p,[-102,-93,204,182],704,'248,199,251',3.7)
 },br/96,(bl+.2*breath)/184)
 
 if(rear>.4)group(24*side,-24-34*(1-sit),0,()=>{
 let p=ellipse(0,0,25,24,rad(-4,-9,30,'#a786c8','#8e6ab1','#5d447e'),0,'#593e72',2)
 fluff(p,[-26,-26,52,52],106,'224,193,239')
 },step(.4,.96,rear))
 const drape=.067*sin(2.96*t)+.18*walk
 const tailEnd=()=>scarfEnd(46+12*side,y0+3,-.24-drape*(1-rear)-.422*side+.039*sin(t*2.79)*rear,6+walk*14+4*sin(2*t)*rear,1);if(rear<.65)tailEnd()
 if(rear<.76)alpha(1-step(.55,.76,rear),()=>arm(1,true))
 group(0,y0,0,()=>scarfBand(front,1-.156*side))
 if(rear>=.65)tailEnd()
 const glance=ss(3.21,3.98,4.11,4.79,t),head=max(0,rot+.35*glance-.14*wave+.19*ss(7.29,7.82,8.49,8.98,t))
 const xx=-side*7-lean*12+sin(stride+.23)*walk*2.4
 group(xx,y0-82+3.45*happy+4.4*glance+3.54*lean,0,()=>bearHead(min(head,pi),-.038*sw-.14*glance+.092*wave-.106*lean,closeEyes(t,[2.32,4.03,5.72,6.91,7.74]),happy))
 })
}





const marm='#f7944c',toast='#a44b32',creamOrange='#ffd494'
function catEar(x,y,rot,s,front,w,far){
 group(x,y,rot,()=>{
 let ear=fill('M-28 17 Q-22 -15 -3 -46 Q3 -55 10 -42 Q27 -19 27 16 Q1 24 -28 17Z',lin(0,-46,6,18,'#ffcb7c','#ed8645','#d96a3d'),'#934333',2.2)
 if(front>.08)alpha(step(.04,.51,front),()=>fill('M-17 1Q-9 -28 2 -35Q14 -17 16 6 Q3 -3 -17 1Z',lin(0,-33,0,6,'#ac443c','#fb9474','#ffd188')))
 path('M-25 4Q-9 -43 1 -47Q6 -50 12 -37',rgba('129,253,207',.16+shine*.62),3.05)
 },s*w,1)
}
function kittenHead(yaw,tilt,shut,t,nuzzle){
 const c=cos(yaw),s=sin(yaw),side=abs(s),back=step(1.38,2.7,yaw)
 group(0,0,tilt,()=>{
 const ear=(i)=>{
 let r=.35*i+(.197*bump(t,4.62,.092)-.184*bump(t,4.79,.11)+.24*bump(t,13.07,.116)-.15*bump(t,13.22,.11))*i
 let xx=45*i*abs(c)-s*8,yy=-35+side*i*5
 catEar(xx,yy,r,i,c,1-.23*side+min(i,0)*.20*side,i===1)
 }
 if(abs(c)>.08)ear(1)
 ear(-1)
 let p=fill('M-72 -2 C-65 -43 -45 -60 -7 -61 L-1 -65 L2 -61 L12 -64 L8 -60 Q61 -62 73 -5 L77 3 L72 3 L78 12 L74 15 C70 46 36 61 3 62 C-39 62 -74 40 -75 15 L-79 14 L-73 7 L-78 3Z',rad(-24,-29,115,'#ffbd68','#f89147','#bc5134'),'#793536',2.15)
 clip(p,()=>{
 halo(0,50,95,67,'255,203,127',.68)
 group(s*30,-4,0,()=>{
 for(let j of [-1,0,1])group(j*22,0,-.17*j,()=>{
 fill('M-7 -64 C-8 -42 -4 -28 1 -26 C6 -24 9 -49 8 -68Z',lin(0,-60,2,-23,'#ba4d2d','#d36430'))
 })
 })
 for(let j of [-1,1])group(j*73,-11,0,()=>{
 fill('M8 -2 Q-34 4 -39 13Q-40 20 8 12Z M6 20 Q-30 20 -34 26Q-34 32 6 34Z',toast)
 },j*(1-.64*j*s),1)
 if(c>-.32)alpha(step(-.24,.76,c),()=>ellipse(s*57,52,54,39,lin(0,18,0,65,'#ffdc9b','#ffc288')))
 if(back>0)alpha(.657*back,()=>fill(p,lin(-44,-54,34,48,'#6d352655','#6a2b3f','#3e203e')))
 halo(-67,-51,62,90,'133,255,199',.59*shine)
 })
 fluff(p,[-75,-62,150,122],560,'255,231,173',3.65)
 path('M-74 0Q-63 -56 -12 -60Q38 -65 56 -39',rgba('113,249,210',.16+.78*shine),3.18)
 if(side>.81){
  let base=new Path2D();base.rect(-100,-112,210,210)
  let r=1.04-.92*step(.81,.996,side)
  base.moveTo(76*r,0);base.ellipse(0,0,76*r,64*r,0,0,tau)
  g.save();g.clip(base,'evenodd');ear(-1);g.restore()
 }
 if(yaw<1.98){
 for(let j of [-1,1]){
 let a=yaw+j*.46,vis=step(0,.52,cos(a)),xx=61*sin(a)
 eye(xx,6,.86*vis,shut,1,true)
 alpha(vis,()=>ellipse(xx+9*j,21,12,5,'#ff796ab9'))
 }
 let d=step(1.49,1.97,yaw),w=1-.14*d,mx=65*s-14*d
 cheekMask(p,d,-1,()=>group(mx,22,0,()=>{
 ellipse(-9,0,14,11,'#ffda9d');ellipse(9,0,14,11,'#ffda9d')
 group(2*s,-5,0,()=>snout(t,true,0),.624,.624)
 },w*(1-.26*side),w))
 }
 for(let j of [-1,1]){
 alpha(.83*(1-.7*back)*(.97-.48*s*j)*step(2.04,1.5,yaw),()=>{
 for(let l of [0,1,2]){
 let x=j*(38+back*29)+s*18,y=18+l*7
 path('M'+x+' '+y+'q'+(j*26)+' '+(-5+l*4)+' '+(j*(45-back*23))+' '+(l*9-10),'#ffe3bd',1.33)
 }
 })
 }
 })
}
function tailPath(phase,u,sit){
 let tl=new Path2D()
 let a=step(.02,.94,sit),x=-14-79*phase,y=-62-7*phase
 let vals=[x,y,x-96,y+30,x-116,y-45-u*18,x-121,y-96-u*26,x-126,y-146-u*25,x-166-u*21,y-144-u*17,x-166-u*22,y-114-u*20]
 if(phase<.95){let l=1-phase;for(let i=2;i<vals.length;i+=2)vals[i]+=l*(i>10?45:24)}
 let b=[-38,-43,-80,-29,-98,-55,-106,-26,-109,-3,-63+u*3,-11,-4+u*5,-16+u*3]
 let p=vals.map((e,i)=>lerp(e,b[i],a))
 // Let the tip sweep round the side before it comes to rest in front.
 let loop=[0,0,-12,4,-48,5,-50,13,-55,59,-40,69,-37,62]
 for(let j=0;j<p.length;j++)p[j]+=loop[j]*sin(a*pi)
 function piece(t){
 let k=t>.5?6:0,b=(t>.5?t-.5:t)*2,v=1-b
 return [0,1].map(i=>v*v*v*p[k+i]+3*b*v*v*p[k+i+2]+3*b*b*v*p[k+i+4]+b*b*b*p[k+i+6])
 }
 return piece
}
function drawTail(fn,sit,from=0){
 const chunk=(a,b,c,w)=>{
 let p=new Path2D()
 for(let j=0;j<=32;j++)p.lineTo(...fn(lerp(max(a,from),b,j/32)))
 path(p,c,w)
 }
 chunk(0,1,'#763c38',33);chunk(0,1,lin(0,-206,-68,12,'#ffc079','#e47436','#dc803d'),29.5)
 for(let j=0;j<6;j++){
 let t=.136+j*.144,a=fn(t-.004),b=fn(t+.004),d=Math.atan2(b[1]-a[1],b[0]-a[0])
 if(t<from)continue;let [x,y]=fn(t)
 group(x,y,d,()=>{
 fill('M-6 -14Q1 -18 8 -14 Q11 0 7 14Q0 16 -7 14 Q-1 -2 -6 -14Z','#b5502d')
 })
 }
 chunk(.953,1,'#ffca82',29)
 if(sit>.2)alpha((sit-.2)*.7,()=>chunk(0,1,'#3b1a3a88',31))
}
function kitten(t,C){
 const {x,y,walk,stride,turn,sit,lean}=C,side=sin(turn),rear=step(1.43,2.78,turn),f=cos(turn)
 const bounce=-5.15*abs(sin(stride))*walk, swing=sin(2.84*t)*.81,blip=sin(3.63*t)
 const joy=ss(5.2,5.63,6.37,6.81,t)
 group(x,y,0,()=>{
 let hx=side*43+lean*26,hy=-170+49*side+sit*16+bounce+1.94*blip+9*lean
 let tip=tailPath(min(1,side+.12*walk),swing*(1-.69*sit),sit)
 drawTail(tip,sit)
 function leg(j,hind,over=false){
 let far=j===1,cycle=stride+(far?pi:0)+(hind?pi:0),xx=j*29*f+(hind?-86:32)*side+walk*23*sin(cycle)
 let h=walk*max(0,cos(cycle))*20+side*7*max(0,sin(t*16+j*1.6))*step(7.5,8,t)
 let up=hind?-66:-75
 let k=step(.18,.84,f)
 if(hind){
  xx=lerp(xx,j*23,step(.44,.94,f));h+=4*step(.19,.89,abs(f))
 }
 if(over){ 
  if(k<=0)return
  alpha(k,()=>group(xx+side*7,-15-h,0,()=>{
   fill('M-16 -57 Q-21 -31 -16 3 Q-4 14 14 6 Q17 -30 16 -51Z',lin(-8,-57,-5,2,'#ee874500','#e88738','#f5a651'))
   path('M-15 -39q11 6 22 3 M-15 -28q8 6 21 3','#c26134bb',4.2)
   ellipse(0,3,22,13,lin(0,-10,0,16,'#ffe0a2','#f7a458'),0,'#954234',1.45)
   path('M-5 14q-1 -5 1 -8M5 14q1 -6 -1 -9','#ac5747',1.41)
  }))
  return
 }
 group(xx,-h,0,()=>{
 let sh=hind?-13:12
 let c=far&&side>.52?'#c46233':lin(-11,-9,24,-65,'#fdb857','#f2843f','#c1572e')
 fill('M-15 '+up+' Q-21 -31 -15 -15 L13 -14 Q14 -57 19 '+up+'Z',c,'#984637',1.86)
 ellipse(side*7,-12,22,13,lin(0,-26,0,0,'#ffda9d','#eca053'),-.09,'#984637',1.98)
 alpha(1-rear,()=>path('M-4 -1q1 -5 0 -7M7 -1q1 -5 1 -7','#c17a51',1.3))
 },1,1-.82*sit)
 }
 if(sit<.88){
 leg(1,true);leg(1,false)
 leg(-1,true)
 leg(-1,false)
 }
 const wid=62+side*35+sit*18,ht=73-24*side+3*sit
 group(-side*29-7*lean,-89+14*side+14*sit+bounce,0,()=>{
 const body=fill('M-70 31C-73 -14 -48 -70 -3 -72Q44 -75 67 -8C78 39 61 69 21 70L-16 70Q-69 70 -70 31Z',rad(-28,-26,116,'#ffb665','#ed843b','#af4f32'),'#803833',2)
 clip(body,()=>{
 alpha(1-step(.28,.92,side),()=>{for(let j of [0,1,2]){
 group(-67,-43+j*33, .17,()=>fill('M-14 -14 Q59 -12 50 4 Q43 8 -12 3Z','#af4f2dc9'))
 }
 });if(side>.19)alpha(step(.19,.89,side),()=>{
 for(let i=0;i<3;i++)group(-44+i*25,-71,-.07,()=>fill('M-6 0 Q-6 55 5 62Q9 38 6 1Z','#b7552e'))
 })
 if(f>.1)alpha(f,()=>ellipse(side*68,26,34,54,'#ffc986'))
 if(rear>0)alpha(.69*rear,()=>fill(body,lin(-52,-60,46,74,'#40253833','#6c293a','#49152f')))
 halo(-58,-42,40,100,'126,252,205',shine*.81)
 })
 fluff(body,[-70,-70,140,140],339,'255,208,156',3.73)
 path('M-69 23Q-69 -52 -20 -69',rgba('99,236,198',.18+shine*.92),3)
 },wid/71,ht/71)
 if(sit>.13)alpha(step(.13,.54,sit),()=>drawTail(tip,sit,.5))
 leg(-1,false,true);leg(1,false,true)
 let gaze=turn+.6*ss(2.88,3.8,4.15,4.97,t)+.26*ss(5.05,5.63,6.97,7.37,t)+.20*ss(7.21,7.96,8.29,8.94,t)
 group(hx,hy,0,()=>kittenHead(min(pi,gaze),.039*walk*sin(stride)-.106*ss(3.12,3.85,4.11,4.97,t)-.094*joy+.33*lean,max(joy,closeEyes(t,[2.17,4.49,7.3])),t,lean))
 })
}





function rect(x,y,w,h,c,r=0,edge,l=2){
 const p=new Path2D()
 if(r&&p.roundRect)p.roundRect(x,y,w,h,r);else p.rect(x,y,w,h)
 return fill(p,c,edge,l)
}
function heart(x,y,s){
 group(x,y,0,()=>{
 halo(0,0,68,67,'255,126,167',.53)
 fill('M0 26C-61 -14 -16 -40 0 -18C19 -40 58 -12 0 26',lin(-18,-28,12,25,'#ffc4c7','#fb7ca7'),'#ffe3d4',2)
 ellipse(-13,-14,5,3,'#ffefe9',-.51)
 },s)
}
function sky(t){
 for(let i=0;i<94;i++){
  const x=rand()*900,y=rand()*940
  if(y<95||y<432&&x>94&&x<806)continue
  let k=.54+.38*cos(i+3*t)
  if(i%7)disc(x,y,1+rand()*1.7,rgba('255,228,220',k))
  else star(x,y,6+rand()*6,k)
 }
}
function aurora(t){
 shine=.53+.44*step(.12,2.4,t)
 rect(0,-550,900,3000,lin(0,0,0,1200,topColor,[.28,'#0e1a39'],[.7,'#134263'],[.88,'#23717e'],[.997,'#091a38'],'#060a1a'))
 sky(t)
 for(let row=1;row>=0;row--){
  for(let i=-12;i<203;i++){
   let x=i*5,f=x/900,b=sin(f*9+1.39*t+row),y=863-253*f+41*b+row*117+16*sin(f*16+t*2)
   let h=(208+40*sin(4*f+t)+25*cos(i*2.7+t))*(1-.37*row)
   let k=(.075+shine*.215)*(.68+.095*sin(.4*i+t)+.038*sin(i*1.77))*(row?.42:1)
   let v=.5+.5*cos(f*8-t*1.45)
   let rgb=Math.round(71+101*v)+','+Math.round(250-126*v)+','+Math.round(215+40*v)
   fill('M'+x+' '+(y+28)+'l-16 0 37 '+(-h-28)+'h17Z',lin(x,y-h,x,y+28,rgba(rgb,0),[.68,rgba(rgb,k*.37)],[.85,rgba(rgb,k)],rgba(rgb,0)))
  }
 }
 const u=step(.16,1.58,t)
 alpha(sin(u*pi),()=>{let x=795-u*517,y=426+u*216
 path('M'+x+' '+y+'l156 -65',lin(x,y,x+156,y-65,'#feffff','#c4e7ff00'),3);star(x,y,22,1);halo(x,y,36,36,'161,230,252',.66)})
 backdrop(t);rect(0,1599,900,1000,"#060a1a");flecks(t)
 const lean=step(.85,2.26,t)
 group(450,1206,0,()=>{
 feetShadow(78,0,150,21);feetShadow(-99,0,116,16)
 bear(t,{x:78,y:0,walk:0,stride:0,turn:pi,sit:1,wave:0,pose:0,happy:0,lean})
 kitten(t,{x:-103+18*lean,y:4,walk:0,stride:0,turn:pi,sit:1,lean})
 },1.2)
 flecks(t,true)
}
function cover(t){
 rect(0,-550,900,3000,lin(0,0,0,1590,topColor,'#532d51','#201632'))
 sky(t)
 halo(115,932,703,640,'255,146,101',.37)
 rect(21,623,858,785,rad(370,730,771,'#a25776','#653550','#391f3d'),128,'#cc829055',7)
 g.setLineDash([12,13]);rect(40,643,820,739,null,112,'#edad9c99',3);g.setLineDash([])
 for(let j of [-1,1])group(450+j*184,922,.126*j,()=>{
  rect(-214,-210,428,400,rad(-76,-151,422,'#e5a595','#b96b80','#733654'),98,'#70364e',4)
  rect(-196,-194,392,366,null,92,'#ffdec455',4)
 },j===1?.93:1,1)
 let close=step(.62,1.31,t),nest=step(1,2.05,t)
 let y=872+8*sin(t*3)
 group(294+40*nest,y+28*nest,.05+.1*nest,()=>bearHead(0,.01,close,0),1.68)
 group(613-42*nest,y+33+33*nest,-.01-.27*nest,()=>kittenHead(0,0,step(.22,.91,t),t+2.91,0),1.67)
 let up=step(.7,1.83,t)
 group(0,1082-71*up+6*sin(3*t),0,()=>{
 const blanket=fill('M-25 -85 Q154 -132 347 -42 Q458 0 572 -43 Q784 -113 926 -55 V1300H-25Z',lin(0,-103,0,555,'#bf6683',[.11,'#823e61'],[.43,'#54304f'],'#211733'),'#fdac9a',7)
 clip(blanket,()=>{
  for(let i=-14;i<15;i++)for(let r of [-1,1])path('M'+(450+110*i)+' -160l'+r*1300+' 1300','#f7a4b622',4)
  path('M-25 -63 Q154 -110 347 -20 Q458 22 572 -21 Q784 -91 926 -33','#ffbcc076',5)
  for(let i=0;i<36;i++)star(rand()*908,52+rand()*400,4+rand()*11,.72)
  fill('M464 95A64 64 0 1 0 508 188Q409 197 464 95','#ffd39c')
 })
 for(let [x,c] of [[169,'#be92d1'],[343,'#be92d1'],[668,'#ffb758']]){
  ellipse(x,x===169?-80:x===343?-26:-58,37,29,lin(0,-79,0,15,c,x===668?'#c16b40':'#84518b'),.11,'#713956',4)
 }
 })
 let h=step(.84,2.54,t);if(h>0)heart(462+12*sin(h*5),706-176*h,(1.08+.07*sin(8*t))*step(0,.28,h))
}
function grove(t){
 rect(0,-550,900,3000,lin(0,0,0,1570,topColor,'#113735','#08172a'))
 halo(441,899,676,730,'103,167,119',.36)
 for(let j=0;j<20;j++){
 let x=rand()*920
 fill('M'+x+' 1270q15 -419 -31 -856l-13 -10q44 552 14 877',lin(0,388,0,1070,'#12293800','#08273586'))
 }
 for(let s of [-1,1])group(s===1?0:900,0,0,()=>{
  path('M-25 957 Q115 555 89 381M24 690 Q63 549 161 485','#0a2128',18)
  for(let i=0;i<76;i++){
   let y=350+rand()*591,x=rand()*(236-(y-350)*.26)
   ellipse(x,y,16,45,lin(x,y-48,x,y+34,'#275644','#0c282f'),rand()*3)
  }
 },s,1)
 fill('M-30 1182 Q445 1038 930 1170V2200H-30Z',lin(0,1117,0,1520,'#467150','#163635','#06191f'))
 for(let i=0;i<190;i++){let x=rand()*900,y=1162+rand()*195;ellipse(x,y,8+rand()*20,1+rand()*4,'#a6c76c29')}
 const raise=step(.16,1.08,t)
 feetShadow(529,1172,184,22);feetShadow(292,1172,121,16)
 group(527,1173,0,()=>bear(t,{x:0,y:0,sit:1,walk:0,wave:raise,pose:0,stride:0,turn:0,lean:0,happy:raise}),1.37)
 group(266,1170,0,()=>kitten(t+2.17,{x:0,y:0,sit:0,walk:0,stride:0,turn:0,lean:0}),1.3)
 function bug(x,y,r){
  halo(x,y,75*r,75*r,'255,192,50',.48)
  halo(x,y,28*r,28*r,'255,237,103',.92)
  disc(x,y,5*r,'#fffed9')
 }
 for(let i=0;i<34;i++){
  let x=rand()*900+23*sin(2*t+i),y=437+rand()*882+31*cos(1.7*t+i)
  if(y>686&&y<1178&&x>135&&x<765)continue
  bug(x,y,.23+.56*(.5+.5*sin(3*t+i)))
 }
 const j=step(.02,1.31,t),leave=step(1.98,2.96,t)
 bug(148+554*j+46*sin(j*6.28)-271*leave,630+344*j-89*sin(j*pi*2)-403*leave-55*sin(leave*pi),1.3)
 for(let s of [-1,1])group(s===1?0:900,0,0,()=>{
  for(let i=0;i<29;i++){
   let x=rand()*199,y=1261+rand()*196
   ellipse(x,y,12+rand()*11,55+rand()*33,lin(x,y-70,x,y+70,'#457454','#09252d'),rand()*2-1)
  }
 },s,1)
}
function carriage(t){
 rect(0,-550,900,3000,lin(0,0,0,1670,topColor,'#382442','#10132e'))
 const pane=rect(-42,458,984,634,'#0e1632',141,'#99615b',14)
 clip(pane,()=>{
 rect(-50,452,1000,662,lin(0,458,0,1004,'#162553','#625785','#f29e86'))
 halo(689,612,146,146,'255,188,144',.46);disc(689,612,51,'#ffecbb')
 for(let j=0;j<2;j++)for(let i=0;i<19;i++){
 let x=(i*78+1800-t*(j?163:69))%1482-203,y=739+143*j-rand()*133
 rect(x,y,81,518,j?'#17233e':'#33365a')
 for(let k=0;k<4;k++)for(let row=0;row<8;row++){
 if(rand()<.52)rect(x+8+k*17,y+14+row*24,9,13,rand()<.48?'#ffcd88':'#cc8790',2)
 }
 }
 for(let i=0;i<74;i++)disc((rand()*1170+1170-t*181)%1170-90,446+(rand()*600+t*61)%600,1.2+rand()*2.9,'#ffefdfab')
 for(let i=0;i<4;i++){let x=(i*401+1604-t*414)%1604-93;rect(x,779,13,322,'#101531');halo(x,777,83,63,'255,141,81',.59);disc(x,777,9,'#ffedba')}
 })
 rect(-60,1002,1020,571,lin(0,1004,0,1519,'#bb6972','#5a365c','#151731'),73,'#ffc397',5)
 for(let i=0;i<9;i++)rect(16+i*112,1021,91,446,'#35183736',50)
 halo(88,740,423,566,'255,174,79',.44)
 path('M105 459V623','#a5745e',5)
 ellipse(105,636,34,32,'#ffe8ae')
 fill('M31 632Q46 559 105 559Q163 560 181 632Z',lin(50,600,161,620,'#553350','#c06e58','#683c51'),'#ffc581',4)
 halo(105,646,145,143,'255,184,73',.63)
 rect(-39,1241,987,804,lin(0,1241,0,1579,'#994e69','#3e284b','#15152f'),59)
 feetShadow(445,1236,389,39)
 group(0,4*sin(t*5),0,()=>{
 let blink=closeEyes(t,[.51,2.63])
 ellipse(319,1107,155,140,'#aa7ebe')
 group(318,876+13*cos(t*3),.08*sin(t*2),()=>bearHead(0,0,blink,step(.88,1.6,t)),1.54)
 for(let j of [-1,1]){
 ellipse(318+j*60,883,47,38,'#9ccdfc22',0,'#472d4a',6)
 path('M'+(318+j*60-26)+' 875l18 -15','#fff6fd98',5)
 }
 path('M305 879q13 -9 26 0','#472d4a',6)
 group(318,1100,0,()=>{
 for(let j of [-1,1])group(0,0,0,()=>{
 fill('M0 -15 Q61 -51 142 -31 L136 103Q58 92 0 124Z','#ffd6ab','#693450',6)
 fill('M0 0 Q64 -35 151 -11L139 118Q61 102 0 136Z',lin(0,2,123,56,'#933955','#cb5671'),'#64324e',5)
 path('M16 8Q69 -19 138 -2L125 104Q52 93 16 117Z','#ffbf82',3)
 star(79,50,24,.84)
 },j,1)
 let u=step(.32,1.36,t),w=cos(u*pi)
 if(abs(w)>.025)group(0,-8,0,()=>fill('M0 0 Q67 -66 122 -27V5Q46 -9 0 9Z','#ffe0b4'),w,1+sin(u*pi)*2.1)
 for(let j of [-1,1])ellipse(j*137,58,43,56,rad(j*132,33,81,'#e1baeb','#986799'),.4*j,'#71436a',4)
 })
 ellipse(662,1150,159,93,rad(661,1102,177,'#ffc466','#bf5432'))
 for(let i=0;i<3;i++)ellipse(705+i*29,1090+9*i,8,31,'#af4b28',-.34)
 group(574,1100+24*step(.77,1.96,t),-.23,()=>kittenHead(0,0,step(.44,1.2,t),t+3,0),1.38)
 ellipse(569,1217,58,21,'#ffc480')
 path('M777 1149Q851 1223 665 1231','#ed873e',39)
 path('M685 1230L642 1231','#ffcb84',38)
 })
}
// The close-ups use the same head poses as the original short films.
function wash(mid,low){
 rect(-600,-1400,2100,4500,lin(0,0,0,1610,topColor,mid,low))
}
function friend(x,y,s,tilt,eyes,smile,look=0){
 group(x,y,0,()=>{
  ellipse(0,130,99,98,rad(-30,86,158,'#d0a5e2','#a27bc0','#553865'),0,'#563768',2)
  ellipse(0,151,63,64,lin(0,94,0,204,'#f8cfd8','#d198b4'))
  group(0,83,0,()=>scarfBand(1,.92))
  group(0,0,tilt,()=>bearHead(look,0,eyes,smile),look<0?-1:1,1)
 },s)
}
function ginger(x,y,s,tilt,eyes,t){
 group(x,y,0,()=>{
  ellipse(0,83,68,66,rad(-22,53,115,'#ffa44c','#e17a33','#a34530'),0,'#864230',2)
  ellipse(0,104,40,47,'#ffcb86')
  kittenHead(0,tilt,eyes,t,0)
 },s)
}
function paw(x,y,k,cat=false,a=0){
 group(x,y,a,()=>{
 ellipse(0,0,31,25,rad(-9,-12,45,...(cat?['#ffdc97','#fca554','#ca5d32']:['#e1baeb','#bc8bd7','#9268ac'])),0,cat?'#91442f':'#694574',2)
 if(cat)path('M-8 22q-2 -5 0 -12M8 22q2 -5 0 -12','#c57444',2)
 },k)
}
function reach(x,y,endX,endY,r,cat=false){
 // Single shoulder-to-paw outline, aligned with the point of contact.
 const length=Math.hypot(endX-x,endY-y)
 group(endX,endY,Math.atan2(x-endX,endY-y),()=>{
  const h=length*52/r
  const p=new Path2D()
  p.moveTo(-26,-6)
  p.bezierCurveTo(-24,-h*.55,-31,-h-21,-1,-h-23)
  p.bezierCurveTo(26,-h-25,24,-h*.52,27,-7)
  p.bezierCurveTo(40,34,-39,36,-26,-6)
  p.closePath()
  fill(p,rad(-9,0,h+32,...(cat?['#ffdc97','#fca554','#ca5d32']:['#e1baeb','#bc8bd7','#9268ac'])),cat?'#91442f':'#694574',2)
  if(cat)path('M-8 22q-2 -5 0 -12M8 22q2 -5 0 -12','#c57444',1.8)
 },r/52)
}
function sparkBurst(x,y,t){
 for(let j=0;j<20;j++){
 const h=step(.02+j%4*.04,1.51+j%6*.1,t),a=j*2.39
 star(x+sin(a)*(116+164*h),y+cos(a)*(114+147*h)-74*h,6+10*(j%3)/2,sin(h*pi))
 }
}
function parcel(t){
 wash('#743b69','#261934'); sky(t)
 halo(470,934,631,659,'249,151,113',.4)
 for(let j=0;j<34;j++)halo(rand()*904,469+rand()*701,37,37,'255,211,149',.12+.12*sin(j+3*t))
 rect(-10,1150,920,1100,lin(0,1150,0,1600,'#a85e69','#502847','#24172c'))
 feetShadow(451,1214,427,53)
 const pop=step(.83,1.55,t),up=step(.52,1.12,t),tilt=.049*sin(24*t)*(1-step(.43,.67,t))
 group(291,1202,0,()=>bear(t,{x:0,y:0,sit:1,walk:0,wave:step(1.19,1.77,t),pose:ss(1.55,1.93,2.38,2.88,t),turn:0,lean:0,stride:0,happy:pop}),-1.42,1.42)
 group(623,1208,tilt,()=>{
 rect(-158,-261,316,262,'#822d51',19)
 group(0,-248,0,()=>{
 let p=new Path2D();p.rect(-157,-401,314,411)
 clip(p,()=>ginger(0,168-302*pop-20*bump(t,1.42,.155),1.65,.115*sin(4*t),max(1-pop,closeEyes(t,[2.24])),t+3))
 })
 rect(-159,-255,318,255,lin(-159,-260,160,-3,'#ffb8ad','#dc5579','#983158'),18,'#782b4e',4)
 rect(-33,-256,66,255,lin(-38,0,34,0,'#ffc075','#ffedb5','#ec9d54'))
 for(let i=0;i<4;i++)for(let j of [-1,1])star(j*(76+i%2*42),-45-i*54,11,.59)
 if(pop>.7)for(let j of [-1,1]){
 const a=step(.7,.97,pop)
 if(a>.03){reach(76*j,-252-26*a,87*j,-246,54*a,true);}
 }
 group(543*up,-263-539*up+341*up**4,up*1.35,()=>{
 const ribbon=lin(0,-111,0,24,'#fff6d0','#ffc46a','#e98342')
 rect(-171,-32,342,58,lin(0,-32,0,26,'#ffcdaf','#ff7792'),12,'#963051',3)
 rect(-35,-32,70,58,ribbon)
 for(let j of [-1,1])group(0,-34,0,()=>path('M0 0C48 -107 158 -4 0 0',ribbon,19),j,1)
 ellipse(0,-34,24,17,'#ffe692')
 })
 })
 sparkBurst(618,830,t-1.05)
 let h=step(1.36,2.45,t);if(h)heart(484,714-151*h,1.29*step(0,.37,h))
}
function sled(t){
 wash('#637cb9','#fad1cf')
 disc(678,571,84,'#ffedcb');halo(678,571,246,246,'255,213,147',.44)
 const u=1-(1-min(t/2.83,1))**2
 for(let r=0;r<3;r++){
 let y=783+r*96,speed=[157,334,707][r]
 let pts=[[-24,1380]]
 for(let i=-1;i<51;i++)pts.push([20*i,y+65*sin((i*20+u*speed)/176+r)])
 poly([...pts,[960,1380]],lin(0,y-54,0,y+230,['#68659e','#495487','#283560'][r],'#1b2449'))
 }
 for(let i=0;i<10;i++){
 let x=((i*159+1650-1220*u)%1590)-143
 tuft(x,1100,183+98*sin(i*8)+74,1,1)
 }
 rect(0,1094,900,1200,lin(0,1094,0,1665,'#c7e3fe','#6e85b4','#1d2449'))
 for(let i=0;i<24;i++)ellipse((i*311+3240-2250*u)%1100-100,1118+rand()*282,22+47*rand(),3,'#f7f5ff38')
 let x=329+143*u
 feetShadow(x,1192,347,29,.46)
 group(x,1188-9*abs(sin(t*7))*(1-u),.02*sin(6*t)*(1-u),()=>{
 path('M-252 -88V-8 M161 -84V-8','#813a4f',20)
 path('M-318 -2H212 Q323 0 318 -88 Q314 -139 275 -102','#943850',24)
 path('M-318 -7H212 Q316 -6 312 -88 Q308 -129 275 -104','#ffba78',8)
 g.save();g.beginPath();g.rect(-330,-620,660,494);g.clip()
 friend(-99,-343,1.43,-.07,closeEyes(t,[.53,2.29]),1,-.18)
 ginger(124,-267,1.32,.08*sin(t*4),ss(.58,1.01,1.5,2,t),t+1.88)
 g.restore()
 rect(-290,-191,548,116,lin(0,-191,0,-75,'#ff9b83','#db4a60','#8c3555'),28,'#742b4f',4)
 rect(-304,-193,573,19,'#ffddb1',9)
 for(let i=0;i<7;i++)star(i*72-225,-132,18,.74)
 for(let i of [-1,1]){paw(-107+i*95,-183,1.24);paw(129+i*57,-183,1,true)}
 })
 for(let j=0;j<85;j++){
 let a=(t*2+j*.612)%1
 disc(x-233-a*217,1188-353*(1-u)*a*(1-a),2+rand()*7,rgba('255,255,255',(1-a)*.85*(1-u)))
 }
 flecks(2*t);flecks(t,true)
}
function meadow(t){
 wash('#88527f','#f4ac86')
 halo(432,840,690,540,'255,195,119',.46)
 for(let i=0;i<34;i++)halo(rand()*903,520+rand()*401,32,32,'255,218,191',.14+.09*sin(i+t*2))
 for(let i=0;i<4;i++)ellipse(237+i%2*522,1173+i*53,717,309,lin(0,898+i*47,0,1319,'#496569','#17424a'))
 rect(0,1244,900,1200,lin(0,1244,0,1588,'#1c474a','#142637'))
 function flowers(n,y){
 for(let i=0;i<n;i++){
 let x=rand()*920,ty=y+rand()*247
 group(x,ty,.18*sin(2*t+i),()=>{
 path('M0 0L1 58','#739473',3)
 ellipse(-11,30,7,18,'#749e88',-.9)
 let c=['#ff9bb5','#efb4ee','#ffedcf'][i%3]
 for(let j=0;j<5;j++)ellipse(12*sin(j*1.257),12*cos(j*1.257),8,12,c,-j*1.257)
 disc(0,0,8,'#ffb347')
 },.42+rand()*.63)
 }
 }
 flowers(72,928)
 const cloth=poly([[-54,1347],[123,1103],[777,1103],[954,1347]],lin(0,1103,0,1347,'#ffd3ac','#dd8c91'))
 clip(cloth,()=>{for(let i=-6;i<=6;i++)path('M'+(450+62*i)+' 1096l'+(24*i)+' 260','#b645663b',33)
 for(let i=0;i<6;i++)rect(0,1110+i*46,910,22,'#ac3b6238')})
 feetShadow(451,1202,361,36)
 group(315,1200,0,()=>bear(t,{x:0,y:0,sit:1,walk:0,wave:0,pose:0,turn:0,lean:0,stride:0,happy:step(.81,1.66,t)}),-1.6,1.6)
 const blink=ss(1.35,1.54,1.87,2.1,t)
 path('M660 1169Q790 1198 767 1060Q758 1011 727 1042','#bc5d2f',43)
 path('M736 1036Q730 1036 724 1046','#ffcc7e',41)
 ginger(610,1007,1.41,.03*sin(5*t),blink,t+3)
 for(let j of [-1,1]){reach(610+51*j,1143,610+58*j,1185,53,true);}
 flowers(51,1311)
 const u=step(.02,1.46,t),w=step(1.92,2.98,t)
 group(131+479*u+63*sin(tau*u)+171*w,619+399*u-96*sin(u*pi)-426*w, .38*sin(t*5)*(1-u+w),()=>{
 for(let j of [-1,1])group(0,0,0,()=>{
 fill('M0 -4C-18 -45 -63 -37 -34 -8C-64 4 -14 44 0 0',lin(0,-29,-7,26,'#ffdfae','#ff829a','#ac598f'),'#ffdeca',2)
 ellipse(-25,-15,6,9,'#ffe7db',-.72)
 },j*(.61+.37*cos(t*19)),1)
 ellipse(0,0,4,14,'#5e3052')
 path('M0 -11Q-2 -18 -9 -20M0 -11Q3 -18 9 -20','#5e3052',2)
 })
}
function cocoaDate(t){
 wash('#382653','#bd715b')
 const w=rect(55,411,790,956,'#432544',350,'#794258',20)
 clip(w,()=>{
 rect(51,403,802,994,lin(0,416,0,1086,'#283467','#935f99','#ffb47f'))
 halo(638,726,251,260,'255,210,165',.7);disc(638,726,70,'#ffe2af')
 for(let j=0;j<13;j++)tuft(85+62*j,1077,235+99*sin(j*7),1,0)
 flecks(t)
 path('M450 400V1160M38 745H855','#613553',20)
 })
 rect(0,1088,902,1099,lin(0,1088,0,1434,'#e39c77','#512e49','#291d38'))
 for(let j=0;j<12;j++)path('M0 '+(1114+j*53)+'Q470 '+(1132+j*53)+' 900 '+(1114+j*53),'#52273b22',4)
 const nn=step(.31,1.5,t),h=step(1.02,2.61,t)
 friend(277,855,1.44,.08+.08*nn,ss(.81,1.22,1.71,2.19,t),step(1.32,2.1,t),-.13)
 ginger(618,948+19*nn,1.61,-.17*nn,step(.44,1.38,t),t+3)
 rect(-3,1101,906,1200,lin(0,1100,0,1546,'#bc765f','#66354a','#291d38'))
 for(let j=0;j<9;j++)path('M0 '+(1128+j*49)+'q600 25 900 -3','#fbad8555',2)
 for(let j of [-1,1]){reach(618+j*70,1065,618+j*74,1099,53,true);reach(277+j*92,1036,277+j*96,1099,71);}
 feetShadow(435,1228,163,26)
 ellipse(435,1218,158,30,'#ffbc9b',0,'#7c4554',5)
 path('M502 1114C601 1088 600 1187 506 1178','#7ac6bf',28)
 fill('M344 1080 Q336 1218 400 1221 H466Q528 1221 522 1080Z',lin(344,1080,524,1084,'#6ab6b3','#96e1cd','#448993'),'#375669',4)
 ellipse(433,1080,89,19,'#723a39',0,'#c7ffdf',8)
 for(let i=0;i<3;i++)group(406+i*29,1077-7*(i%2),.21*sin(i*3+1),()=>rect(-12,-10,24,19,['#ffe3bd','#fff6eb','#ffbcbc'][i],5))
 heart(433,1153,.96)
 for(let j of [-1,1]){
 let a=sin(4*t+j)*24
 path('M'+(434+18*j)+' 1053 q'+a+' -24 0 -48t0 -52',lin(0,1053,0,953,'#fff5d894','#fff5d800'),8)
 }
 if(h>0)heart(445+10*sin(t*3),994-374*h,.23+1.23*step(.06,.68,h))
}
function lunar(t){
 wash('#393779','#151b47');sky(t)
 const k=sin(2.07*t)
 for(let j=0;j<61;j++)star(rand()*920,952+rand()*813,4+10*rand(),.45+.35*sin(t*2+j))
 function cloud(x,y,s){
 group(x,y,0,()=>{
 fill('M-282 3Q-288 -58 -215 -62Q-181 -174 -69 -129Q-10 -246 115 -166Q195 -161 215 -85Q329 -64 279 17C234 68 -210 73 -282 3',lin(0,-197,0,57,'#fff0ee','#bdb2ed','#6868b4'),'#d7cafa',3)
 },s)
 }
 alpha(.31,()=>{cloud(57+27*k,1261,.87);cloud(867+32*k,636,.73);cloud(912-52*k,1467,1.05)})
 group(439+16*k,918+28*sin(2*t),.055*k,()=>{
 halo(0,0,518,519,'255,180,99',.29)
 fill('M-41 -395C-509 -263 -409 387 53 326Q284 296 333 39C139 338 -288 16 -41 -395',lin(-258,-372,164,335,'#fff5c3','#ffc576','#ff9d67'),'#ffe4b2',6)
 for(let i=0;i<5;i++)disc(-267+19*(i%2)+9*i,-157+73*i,9+4*(i%3),'#ea965842')
 friend(16,-12,1.24,.104+.1*step(.53,1.82,t),step(.74,1.71,t),0)
 ginger(181,71,1.19,-.29,step(.11,.88,t),t+3)
 cloud(55,336,1.04)
 for(let i of [-1,1]){reach(16+i*70,118,16+i*71,168,57);reach(181+i*36,149,181+i*38,197,42,true);}
 for(let i of [-1,1]){let u=step(.39+i*.26,2.46+i*.19,t)
 star(86+59*i+u*24,-143-113*u,19+7*sin(4*t+i),u)}
 })
}


const draw={aurora,cover,grove,carriage,parcel,sled,meadow,cocoaDate,lunar}[v.id]
const topColor=v.film
ink=g=canvas.getContext('2d')
if(!g)return ()=>{}
const w=canvas.clientWidth||393,h=canvas.clientHeight||852
const px=min(2,window.devicePixelRatio||1,900/w,1880/h)
canvas.width=Math.round(w*px);canvas.height=Math.round(h*px)
const scale=min(canvas.width/900,canvas.height/1500)
const off=(canvas.height-scale*1600)*.5
if(v.id==='aurora')landscape()
let raf=0,last=-100,epoch=performance.now()
function paint(now){
 if(!canvas.isConnected)return
 if(now-last>37){
 last=now;seed=2481
 T=reduce?2.45:(now-epoch)/1000
 g.lineCap="round";g.lineJoin="round";g.setTransform(1,0,0,1,0,0)
 g.fillStyle=topColor;g.fillRect(0,0,canvas.width,canvas.height)
 g.setTransform(scale,0,0,scale,(canvas.width-900*scale)/2,off)
 draw(T)
 }
 if(!reduce&&T<3.68)raf=requestAnimationFrame(paint)
}
paint(epoch)
return ()=>{cancelAnimationFrame(raf);if(world)world.width=1;canvas.width=1}
}



  // end mini
  let current = null;
  function play(id, o = {}) {
    ensure();
    const v = byId(id) || V[0];
    if (current) current.kill();
    const host = o.container || document.body;
    const el = document.createElement('div');
    el.className = 'pg pg-v-' + v.id + (v.bday ? ' pg-bday' : '') + (o.container ? '' : ' pg-fixed');
    el.setAttribute('aria-hidden', 'true');
    if (v.film) {
      el.classList.add('duo');
      el.style.setProperty('--pg-top',v.film);
      el.style.backgroundColor=v.film;
      el.innerHTML='<canvas></canvas>'+hello(v,o).replace(',<br>',', ');
    } else el.innerHTML = scene(v.id) + hello(v, o);
    host.appendChild(el);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) el.classList.add('pg-still');
    const untint = o.container ? () => {} : barTint(getComputedStyle(el).getPropertyValue('--pg-top').trim());
    const dur = reduce ? 1400 : (o.duration || v.dur || DUR);
    const fwStop = v.fw ? fireworks(el, Object.assign({ dur: dur / 1000 + .4 }, v.fw)) : () => {};
    let done = false, t2 = null;
    const skip = event => {
      if (!['Tab','Escape','Enter',' '].includes(event.key)) return;
      event.preventDefault(); event.stopImmediatePropagation(); finish();
    };
    if (!o.container) document.addEventListener('keydown', skip, true);
    const kill = () => { document.removeEventListener('keydown', skip, true); clearTimeout(t1); clearTimeout(t2); fwStop(); stopShort(); el.remove(); untint(); if (current && current.el === el) current = null; };
    const finish = () => {
      if (done) return; done = true; clearTimeout(t1);
      el.classList.add('pg-out');
      t2 = setTimeout(() => { kill(); o.onDone && o.onDone(); }, reduce ? 50 : OUT);
    };
    let stopShort=()=>{};
    const t1 = setTimeout(finish, dur);
    if(v.film)try{stopShort=playShort(el.querySelector('canvas'),v,reduce)}catch(err){console.warn('Приветствие',err)}
    el.addEventListener('click', finish);
    current = { el, finish, kill, id: v.id };
    return current;
  }

  // ---------- Когда и какую показывать ----------
  function prefs() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function setPrefs(p) { try { localStorage.setItem(STORE, JSON.stringify(p)); return true; } catch (e) { return false; } }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function due(p) { return p.on !== false && Date.now() - (p.last || 0) >= GAP; }
  function mode(p) {
    return ['classic','mix'].includes(p.mode) ? p.mode : 'films';
  }
  function pick(p, t, date) {
    const eligible = V.filter(v => fits(v, date) && (!v.when || v.when.includes(t)));
    delete p.left;
    delete p.filmsSeen;
    if (mode(p) === 'films' || (mode(p) === 'mix' && !byId(p.cur)?.film)) {
      const month = date.getUTCMonth();
      const favorites = isWinter(date) ? ['sled', 'aurora'] :
        month >= 2 && month <= 7 ? ['meadow', 'grove'] : [];
      const pool = eligible.filter(v => v.film && v.id !== p.lastFilm);
      // Сезонная история получает двойной вес в своём временном окне.
      const choices = pool.concat(pool.filter(v => favorites.includes(v.id)));
      if (choices.length) {
        p.lastFilm = choices[Math.floor(Math.random() * choices.length)].id;
        return p.cur = p.lastFilm;
      }
    }
    const classic = eligible.filter(v => !v.film && v.id !== p.lastClassic);
    const seasonal = classic.filter(v => v.season);
    if (seasonal.length && Math.random() < .5) {
      p.cur = seasonal[Math.floor(Math.random() * seasonal.length)].id;
    } else {
      const ids = classic.map(v => v.id);
      if (!Array.isArray(p.order)) p.order = [];
      p.order = p.order.filter(id => byId(id) && !byId(id).film);
      if (!p.order.some(id => ids.includes(id))) p.order.push(...shuffle(ids));
      p.cur = p.order.splice(p.order.findIndex(id => ids.includes(id)), 1)[0];
    }
    return p.lastClassic = p.cur;
  }
  function maybe() {
    const p = prefs();
    if (bdayToday()) {
      // день рождения: заставка при каждом входе (не чаще раза в минуту), даже если приветствие выключено
      const first = p.bdayFirst !== BDAY.key;
      if (!first && Date.now() - (p.last || 0) < BDAY_GAP) return false;
      let id;
      if (first) { id = 'bparty'; p.bdayFirst = BDAY.key; p.bdayI = 0; }
      else { id = BDAY_ROT[(p.bdayI || 0) % BDAY_ROT.length]; p.bdayI = (p.bdayI || 0) + 1; }
      p.last = Date.now();
      if (!setPrefs(p)) return false;
      play(id, { name: p.name, duration: first ? 5600 : 3600 });
      return true;
    }
    if (!due(p)) return false;
    const now = new Date(), t = todOf(now), id = pick(p, t, msk(now));
    p.last = Date.now();
    if (!setPrefs(p)) return false; // без памяти не показываем, иначе заставка была бы при каждом входе
    play(id, { name: p.name, tod: t });
    return true;
  }
  const previews = {films:0, classic:0, mix:0};
  function showNext() {
    const p = prefs(), kind = mode(p);
    const list = V.filter(v => kind === 'mix' || !!v.film === (kind === 'films'));
    const v = list[previews[kind]++ % list.length];
    play(v.id, {name:p.name});
    return v;
  }

  window.PorciaGreet = { V, BV, BDAY, bdayToday, confetti, play, prefs, setPrefs, mode, maybe, showNext, todOf, GAP, EVERY };

  // Автозапуск только внутри приложения (на демо-странице его нет)
  if (document.documentElement.hasAttribute('data-porcia')) {
    try { maybe(); } catch (e) { /* приветствие не должно ломать приложение */ }
    document.documentElement.classList.remove('pg-hold');
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt >= (bdayToday() ? BDAY_GAP : GAP)) { try { maybe(); } catch (e) { /* ничего */ } }
    });
  }
})();
