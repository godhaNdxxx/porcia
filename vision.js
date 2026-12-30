/* ==========================================================================
   Порция Vision 2.0 — фокусные интеракции и расслабляющее кольцо калорий
   - Обратная сторона кольца калорий: 3 тактильных антистресса прямо ВНУТРИ круга
     (Рябь на воде / Мини-пузырьки / Дыхательный цветок)
   - Самочувствие дня (7 состояний + плавный нативный ползунок + 18 тегов и свои)
   - Привычки: удержание + плавный пастельный салют + дуга полёта сердечка
   - iOS 18 tonal icon badges для Настроек + чистая полоска БЖУ + каскад вкладок
   ========================================================================== */
(() => {
  'use strict';

  const H = window.PorciaVisionHost;
  if (!H) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reducedMotion = () =>
    document.documentElement.classList.contains('vision-reduced-motion') ||
    H.isCalm?.() ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MOODS = [
    { ico: '🌧️', label: 'Тяжело', color: '#7A86D9', note: 'Когда совсем нет сил. Мишка просто рядом, без советов.' },
    { ico: '😮‍💨', label: 'Вымотана', color: '#9688D6', note: 'Усталость накопилась — береги себя сегодня.' },
    { ico: '☁️', label: 'Так себе', color: '#76A8D8', note: 'День немного не клеится, можно идти в полсилы.' },
    { ico: '🫧', label: 'Нормально', color: '#64BEBC', note: 'Спокойный день без качелей — хорошее базовое состояние.' },
    { ico: '🌿', label: 'Приятно', color: '#63CCA0', note: 'Спокойно, комфортно и легко на душе.' },
    { ico: '💜', label: 'Хорошо', color: '#B794F6', note: 'Тёплый настрой — всё даётся легко.' },
    { ico: '✨', label: 'Супер', color: '#F29BB8', note: 'Много сил, тепла и вдохновения!' }
  ];
  const MOOD_MAX = MOODS.length - 1;
  const MOOD_DEFAULT = 4;

  const QUICK_DEFAULT_TAGS = [
    'Выспалась',
    'Не выспалась',
    'Хотелось сладкого',
    'Много работы',
    'Спокойный день'
  ];

  const TAG_GROUPS = [
    { title: 'Сон и восстановление', items: ['Выспалась', 'Не выспалась', 'Поздно легла', 'Дневной отдых'] },
    { title: 'Тело и ощущения', items: ['Лёгкость в теле', 'Отёчность', 'Дни цикла', 'Болит голова', 'Мышцы ноют'] },
    { title: 'Питание и ритм', items: ['Перебор кофе', 'Хотелось сладкого', 'Поздний ужин', 'Мало воды'] },
    { title: 'День и эмоции', items: ['Активный день', 'Спокойный день', 'Много работы', 'Стресс', 'Приятная встреча'] }
  ];
  const MAX_DAY_TAGS = 3;

  const PREF_COLORS = {
    setLimit: '#C9A7FF',
    setProtein: '#6FE0C6',
    setWater: '#7DD8F2',
    setAct: '#F7C478',
    setLook: '#F4A9C8',
    setBear: '#E0B5FF',
    setXmas: '#8CE0B8',
    setDetail: '#B794F6',
    setFoods: '#F5B885',
    setAi: '#9AC4FF',
    setBackup: '#A7B8F8',
    setDanger: '#FF7D8C'
  };

  let ringFlipped = false;
  let ringZenMode = 'pond'; // pond | bubbles | breathe
  let ringCleanup = null;
  let lastActiveView = '';
  let moodDragging = false;
  let audioCtx = null;

  /* Настоящие нарезанные звуки капель воды (12 файлов) и пузырьков (4 чистых файла) + мгновенное воспроизведение через Web Audio API */
  const DROP_URLS = Array.from({ length: 12 }, (_, i) => `./drop-${String(i + 1).padStart(2, '0')}.mp3`);
  const POP_URLS = Array.from({ length: 4 }, (_, i) => `./pop-${String(i + 1).padStart(2, '0')}.mp3`);
  const MED_URL = './meditate.mp3';

  const sfxCache = { drop: new Array(DROP_URLS.length).fill(null), pop: new Array(POP_URLS.length).fill(null), med: [null] };
  let sfxPreloaded = false;
  let lastDropIdx = -1;
  let lastPopIdx = -1;
  let waterEchoBus = null;

  // Request the media route only while somebody is using the ring.
  let previousRoute = null;
  let primed = false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const mediaUrls = new Map();
  const players = new Set();
  function soundEnabled() {
    return H.getState()?.settings?.ringSound !== false;
  }
  function prepareMedia() {
    if (!ios || navigator.audioSession || !soundEnabled()) return;
    for (const url of [...DROP_URLS, ...POP_URLS, MED_URL]) {
      if (mediaUrls.has(url)) continue;
      mediaUrls.set(url, null);
      fetch(url).then(r => {
        if (!r.ok) throw Error('audio');
        return r.blob();
      }).then(blob => mediaUrls.set(url, URL.createObjectURL(blob)))
        .catch(() => mediaUrls.delete(url));
    }
  }
  function nativeClip(url, loop = false, onFailure) {
    const player = new Audio(mediaUrls.get(url) || url);
    player.loop = loop;
    players.add(player);
    player.onended = () => players.delete(player);
    player.play().catch(() => {
      if (!players.delete(player)) return;
      if (onFailure) onFailure();
      else H.toast('Коснись кольца ещё раз, чтобы включить звук');
    });
    return player;
  }
  function releaseRoute() {
    for (const player of players) player.pause();
    players.clear();
    if (previousRoute !== null) {
      try { navigator.audioSession.type = previousRoute; } catch {}
      previousRoute = null;
    }
  }
  function ensureAudio(forBreathing = false) {
    if (!soundEnabled()) return null;
    try {
      if (ios && navigator.audioSession) {
        if (previousRoute === null) previousRoute = navigator.audioSession.type;
        navigator.audioSession.type = 'playback';
      }
      if (ios && navigator.audioSession?.type !== 'playback') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = new AC();
        primed = false;
      }
      const ac = audioCtx;
      if (ios && ac.state === 'interrupted') {
        ac.resume().catch(() => {});
        return null;
      }
      if (ac.state !== 'running') {
        primed = false;
        // Дыхание ожидает результат resume() в start(), включая повторную попытку.
        if (!forBreathing) ac.resume().catch(() => { primed = false; });
      }
      if (!primed) {
        const wake = ac.createBufferSource();
        wake.buffer = ac.createBuffer(1, 1, ac.sampleRate);
        wake.connect(ac.destination);
        wake.start();
        primed = true;
      }
      if (!sfxPreloaded) preloadSfx(ac);
      return ac;
    } catch { return null; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      primed = false;
      clearRingInteractive();
      ringFlipped = false;
      const ring = $('#summary .ring.flipped');
      if (ring) {
        ring.classList.remove('flipped');
        ring.closest('.v-ring-col')?.classList.remove('is-flipped');
        $('.v-ring-back', ring)?.setAttribute('aria-hidden', 'true');
      }
    }
  });

  /* Тёплое угасающее эхо (2 мягких отвода + lowpass-фильтр, каждый повтор тише и глубже) */
  function getWaterEchoBus(ac) {
    if (waterEchoBus && waterEchoBus.ac === ac) return waterEchoBus.input;
    const input = ac.createGain();
    const dry = ac.createGain();
    dry.gain.value = 0.92;
    input.connect(dry);
    dry.connect(ac.destination);

    // Первый мягкий отвод эха (0.22 с)
    const d1 = ac.createDelay(1.0);
    d1.delayTime.value = 0.22;
    const f1 = ac.createBiquadFilter();
    f1.type = 'lowpass';
    f1.frequency.value = 1450;
    const fb1 = ac.createGain();
    fb1.gain.value = 0.44;
    const wet1 = ac.createGain();
    wet1.gain.value = 0.46;

    // Второй более глубокий отвод эха (0.39 с) — создаёт объёмный угасающий шлейф ~2 секунды
    const d2 = ac.createDelay(1.0);
    d2.delayTime.value = 0.39;
    const f2 = ac.createBiquadFilter();
    f2.type = 'lowpass';
    f2.frequency.value = 980;
    const fb2 = ac.createGain();
    fb2.gain.value = 0.38;
    const wet2 = ac.createGain();
    wet2.gain.value = 0.34;

    input.connect(d1);
    d1.connect(f1);
    f1.connect(wet1);
    wet1.connect(ac.destination);
    f1.connect(fb1);
    fb1.connect(d1);

    f1.connect(d2);
    d2.connect(f2);
    f2.connect(wet2);
    wet2.connect(ac.destination);
    f2.connect(fb2);
    fb2.connect(d2);

    waterEchoBus = { ac, input };
    return input;
  }

  let soundEpoch = 0;
  const decoding = new Map();
  function loadOneBuffer(ac, group, idx, url) {
    if (sfxCache[group][idx]) return Promise.resolve(sfxCache[group][idx]);
    if (decoding.has(url)) return decoding.get(url);
    const pending = fetch(url)
      .then(r => (r.ok ? r.arrayBuffer() : null))
      .then(buf => (buf ? ac.decodeAudioData(buf.slice(0)) : null))
      .then(decoded => { if (decoded) sfxCache[group][idx] = decoded; return decoded; })
      .catch(() => null)
      .finally(() => decoding.delete(url));
    decoding.set(url, pending);
    return pending;
  }

  function preloadSfx(ac) {
    sfxPreloaded = true;
    DROP_URLS.forEach((u, i) => loadOneBuffer(ac, 'drop', i, u));
    POP_URLS.forEach((u, i) => loadOneBuffer(ac, 'pop', i, u));
    loadOneBuffer(ac, 'med', 0, MED_URL);
  }

  function playDecodedBuffer(ac, buffer, gainVal, rate, dest) {
    if (!buffer) return false;
    try {
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      gain.gain.value = gainVal;
      src.connect(gain);
      gain.connect(dest || ac.destination);
      src.start(0);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* 1) Настоящие живые капли воды с плавным угасающим эхом */
  function playWaterDrop(seed) {
    const ac = ensureAudio();
    if (!soundEnabled()) return;
    let idx = Math.abs(Math.round(seed)) % DROP_URLS.length;
    if (!ac) { nativeClip(DROP_URLS[idx]); return; }
    if (idx === lastDropIdx) idx = (idx + 1 + Math.floor(Math.random() * 5)) % DROP_URLS.length;
    lastDropIdx = idx;
    const rate = 0.96 + Math.random() * 0.1;
    const dest = getWaterEchoBus(ac);
    const ready = sfxCache.drop[idx] || sfxCache.drop.find(Boolean);
    if (ready) {
      playDecodedBuffer(ac, ready, 0.56, rate, dest);
    } else {
      const epoch = soundEpoch;
      loadOneBuffer(ac, 'drop', idx, DROP_URLS[idx]).then(buf => epoch === soundEpoch && soundEnabled() && playDecodedBuffer(ac, buf, 0.56, rate, dest));
    }
  }

  /* 2) Настоящие мягкие хлопки пузырьков */
  function playBubblePop(seed) {
    const ac = ensureAudio();
    if (!soundEnabled()) return;
    let idx = Math.abs(Math.round(seed)) % POP_URLS.length;
    if (!ac) { nativeClip(POP_URLS[idx]); return; }
    if (idx === lastPopIdx) idx = (idx + 1) % POP_URLS.length;
    lastPopIdx = idx;
    const rate = 0.92 + Math.random() * 0.2;
    const ready = sfxCache.pop[idx] || sfxCache.pop.find(Boolean);
    if (ready) {
      playDecodedBuffer(ac, ready, 0.52, rate, ac.destination);
    } else {
      const epoch = soundEpoch;
      loadOneBuffer(ac, 'pop', idx, POP_URLS[idx]).then(buf => epoch === soundEpoch && soundEnabled() && playDecodedBuffer(ac, buf, 0.52, rate, ac.destination));
    }
  }

  /* 3) Нежная живая медитативная музыка (бесшовный эмбиент-луп meditate.mp3 с плавным fade-in / fade-out и дыханием громкости) */
  function createMeditationMusic() {
    const ac = ensureAudio(true);
    if (!soundEnabled()) return { stop() {}, onPhase() {} };
    let stopped = false;
    let retried = false;
    let retryTimer = null;
    let player = null;
    let src = null;
    const master = ac?.createGain();
    master?.connect(ac.destination);

    function failed(blocked = false) {
      if (stopped || !soundEnabled()) return;
      if (retried) {
        H.toast(blocked
          ? 'Звук не включился. Таймер идёт. Останови дыхание и запусти снова.'
          : 'Звук недоступен. Таймер идёт. Проверь интернет и перезапусти дыхание.');
        return;
      }
      retried = true;
      retryTimer = setTimeout(start, 1000);
    }

    async function start() {
      if (stopped || !soundEnabled()) return;
      try {
        if (!ac) {
          player = nativeClip(MED_URL, true, failed);
          return;
        }
        if (ac.state !== 'running') {
          let timeout;
          try {
            await Promise.race([
              ac.resume(),
              new Promise(resolve => { timeout = setTimeout(resolve, 2000); })
            ]);
          } catch {
            return failed(true);
          } finally {
            clearTimeout(timeout);
          }
          if (stopped || !soundEnabled()) return;
          if (ac.state !== 'running') return failed(true);
        }
        const buf = await loadOneBuffer(ac, 'med', 0, MED_URL);
        if (stopped || !soundEnabled()) return;
        if (!buf) return failed();
        if (ac.state !== 'running') return failed(true);
        const now = ac.currentTime;
        src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(master);
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.38, now + 2.4);
        src.start(now);
      } catch {
        src?.disconnect();
        src = null;
        failed();
      }
    }
    start();

    return {
      onPhase(phase) {
        if (stopped || !src) return;
        const t = ac.currentTime;
        // Едва заметное тёплое «дыхание» громкости в такт вдоху и выдоху
        const vol = phase === 'inhale' ? 0.42 : phase === 'hold' ? 0.37 : 0.31;
        master.gain.setTargetAtTime(vol, t, 1.4);
      },
      stop() {
        if (stopped) return;
        stopped = true;
        clearTimeout(retryTimer);
        if (player) {
          players.delete(player);
          player.pause();
        }
        if (!src) {
          master?.disconnect();
          return;
        }
        try {
          const t = ac.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
          const s = src;
          setTimeout(() => { try { s?.stop(); } catch (e) {} }, 1400);
        } catch (e) {}
      }
    };
  }

  function readMood(S, day) {
    const raw = S.visionMood?.[day];
    if (raw == null) return null;
    if (typeof raw === 'number') return { level: Math.max(0, Math.min(MOOD_MAX, raw)), tags: [] };
    if (typeof raw === 'object' && typeof raw.level === 'number') {
      const tags = Array.isArray(raw.tags) ? raw.tags.filter(Boolean) : (raw.tag ? [raw.tag] : []);
      return { level: Math.max(0, Math.min(MOOD_MAX, raw.level)), tags };
    }
    return null;
  }

  function customTags(S) {
    if (!Array.isArray(S.visionMoodTags)) S.visionMoodTags = [];
    return S.visionMoodTags;
  }

  function normalizeZenMode(m) {
    return (m === 'pond' || m === 'bubbles' || m === 'breathe') ? m : 'pond';
  }

  /* ========================================================================
     1. РАССЛАБЛЯЮЩАЯ ИНТЕРАКТИВНАЯ ОБРАТНАЯ СТОРОНА КОЛЬЦА КАЛОРИЙ
        3 режима прямо ВНУТРИ перевёрнутого круга:
        - pond    : Рябь на воде (только одиночные касания = 1 капля + мягкий звук воды)
        - bubbles : 7 пастельных мини-пузырьков (мягкий «чпок» + плавное надувание)
        - breathe : Дыхательный цветок (живая мягкая анимация в покое + раскрытие при удержании)
     ======================================================================== */
  function clearRingInteractive() {
    releaseRoute();
    soundEpoch++;
    if (ringCleanup) {
      ringCleanup();
      ringCleanup = null;
    }
  }

  function mountRingBackInteractive(backEl, rawMode) {
    clearRingInteractive();
    prepareMedia();
    backEl.innerHTML = '';
    const mode = normalizeZenMode(rawMode);

    /* --- 1. Рябь на воде (только одиночные нажатия — каждое со звуком мягкой капли) --- */
    if (mode === 'pond') {
      backEl.innerHTML = '<canvas class="v-ring-canvas"></canvas><span class="v-ring-over">Коснись воды</span>';
      const canvas = $('.v-ring-canvas', backEl);
      const hintEl = $('.v-ring-over', backEl);
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const S = 136;
      canvas.width = S * dpr;
      canvas.height = S * dpr;
      ctx.scale(dpr, dpr);

      const ripples = [];
      const motes = Array.from({ length: 10 }, (_, i) => ({
        x: Math.random() * S, y: Math.random() * S,
        r: 1 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.18, vy: -0.14 - Math.random() * 0.14, ph: i
      }));
      const cols = ['#C9A7FF', '#9AC4FF', '#F4A9C8', '#7DD8F2', '#6FE0C6'];
      let cIdx = 0, rafId = null;

      function drop(x, y, withSound) {
        const col = cols[cIdx++ % cols.length];
        ripples.push({ x, y, r: 3, maxR: 62 + Math.random() * 24, a: 0.85, col, w: 2 });
        ripples.push({ x, y, r: 1, maxR: 38 + Math.random() * 16, a: 0.5, col, w: 1.2 });
        if (withSound) {
          const pitchSeed = Math.round((1 - Math.max(0, Math.min(1, y / S))) * 9) + (cIdx % 3);
          playWaterDrop(pitchSeed);
        }
      }

      drop(S / 2, S / 2, false);

      const toXY = ev => {
        const b = canvas.getBoundingClientRect();
        return {
          x: ((ev.clientX - b.left) / Math.max(1, b.width)) * S,
          y: ((ev.clientY - b.top) / Math.max(1, b.height)) * S
        };
      };

      // Только одиночные нажатия — без зажатия и рисования шлейфа
      canvas.addEventListener('click', ev => {
        if (ev.button && ev.button !== 0) return;
        ev.stopPropagation();
        hintEl?.classList.add('faded');
        const p = toXY(ev);
        drop(p.x, p.y, true);
      });

      let t = 0;
      function frame() {
        t += 0.025;
        ctx.clearRect(0, 0, S, S);
        for (const m of motes) {
          m.x += m.vx; m.y += m.vy;
          if (m.y < -4) { m.y = S + 4; m.x = Math.random() * S; }
          if (m.x < -4) m.x = S + 4;
          if (m.x > S + 4) m.x = -4;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(238,224,255,${(0.24 + 0.24 * Math.sin(t + m.ph)).toFixed(2)})`;
          ctx.fill();
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += reducedMotion() ? 1.4 : 0.72;
          rp.a *= 0.974;
          if (rp.r >= rp.maxR || rp.a <= 0.02) { ripples.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = rp.col;
          ctx.globalAlpha = rp.a;
          ctx.lineWidth = rp.w;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        rafId = requestAnimationFrame(frame);
      }
      frame();
      ringCleanup = () => { if (rafId) cancelAnimationFrame(rafId); };
      return;
    }

    /* --- 2. 7 пастельных пузырьков с мягким «чпоком» --- */
    if (mode === 'bubbles') {
      const pts = [
        [50, 50, '#C9A7FF'],
        [50, 21, '#F4A9C8'],
        [75, 35, '#7DD8F2'],
        [75, 65, '#6FE0C6'],
        [50, 79, '#F7C478'],
        [25, 65, '#A7B8F8'],
        [25, 35, '#F29EC8']
      ];
      backEl.innerHTML = `<div class="v-rbub-wrap">${pts.map(([x, y, c], i) =>
        `<button type="button" class="v-rbub" data-rb="${i}" style="left:${x}%;top:${y}%;--bc:${c}" aria-label="Лопнуть пузырёк"></button>`
      ).join('')}</div>`;
      const timers = [];
      let popN = 0;
      backEl.querySelector('.v-rbub-wrap').addEventListener('click', ev => {
        ev.stopPropagation();
        const b = ev.target.closest('.v-rbub');
        if (!b || b.classList.contains('popped')) return;
        b.classList.remove('regrow');
        b.classList.add('popped');
        popN++;
        playBubblePop(popN + Number(b.dataset.rb || 0));
        const r = b.getBoundingClientRect();
        burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 6);
        timers.push(setTimeout(() => {
          if (!b.isConnected) return;
          b.classList.remove('popped');
          b.classList.add('regrow');
        }, 2100 + Math.random() * 800));
      });
      ringCleanup = () => timers.forEach(clearTimeout);
      return;
    }

    /* --- 3. Дыхательный цветок: при нажатии запускается 2-минутная дыхательная сессия (4-2-6) + медитативная музыка --- */
    const petals = [
      [0, '#C9A7FF'], [45, '#F4A9C8'], [90, '#9AC4FF'], [135, '#6FE0C6'],
      [180, '#D7B2FF'], [225, '#F6B5D2'], [270, '#8AD0F8'], [315, '#7DE4C8']
    ];
    const R = 63, C = 2 * Math.PI * R;
    backEl.innerHTML = `
      <div class="v-rbreath" role="button" tabindex="0" aria-label="Запустить дыхательную сессию на 2 минуты">
        <svg class="v-rbreath-prog" viewBox="0 0 132 132" aria-hidden="true">
          <circle cx="66" cy="66" r="${R}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/>
          <circle class="v-rbp-arc" cx="66" cy="66" r="${R}" fill="none" stroke="url(#enamel)" stroke-width="3.2" stroke-linecap="round"
            stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" transform="rotate(-90 66 66)"/>
        </svg>
        <div class="v-rflower">
          ${petals.map(([a, c]) => `<div class="v-rpetal" style="--ang:${a}deg;--pc:${c}"></div>`).join('')}
          <div class="v-rcore"></div>
        </div>
        <span class="v-rbreath-txt">Старт 2:00</span>
      </div>`;
    const zone = $('.v-rbreath', backEl);
    const txt = $('.v-rbreath-txt', backEl);
    const arc = $('.v-rbp-arc', backEl);

    const TOTAL_MS = 120000;
    const CYCLE = [
      { key: 'inhale', label: 'Вдох', ms: 4000 },
      { key: 'hold', label: 'Пауза', ms: 2000 },
      { key: 'exhale', label: 'Выдох', ms: 6000 }
    ];
    let running = false;
    let startAt = 0;
    let tickTimer = null;
    let music = null;
    let lastPhaseKey = '';

    const fmtLeft = ms => {
      const sec = Math.max(0, Math.ceil(ms / 1000));
      const m = Math.floor(sec / 60);
      const s = String(sec % 60).padStart(2, '0');
      return `${m}:${s}`;
    };

    function stopSession(completed) {
      running = false;
      clearInterval(tickTimer);
      tickTimer = null;
      if (music) { music.stop(); music = null; }
      zone.classList.remove('active', 'phase-inhale', 'phase-hold', 'phase-exhale');
      lastPhaseKey = '';
      if (completed) {
        arc.setAttribute('stroke-dashoffset', '0');
        txt.textContent = 'Готово ✨';
        const r = zone.getBoundingClientRect();
        burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 12);
        H.bearSay?.('Две минуты спокойного дыхания — ты умница 💜');
      } else {
        arc.setAttribute('stroke-dashoffset', C.toFixed(1));
        txt.textContent = 'Старт 2:00';
      }
    }

    function updateSession() {
      if (!running) return;
      const elapsed = Date.now() - startAt;
      if (elapsed >= TOTAL_MS) {
        stopSession(true);
        return;
      }
      const frac = Math.min(1, elapsed / TOTAL_MS);
      arc.setAttribute('stroke-dashoffset', (C * (1 - frac)).toFixed(1));

      // Текущая фаза 12-секундного цикла (4 с вдох, 2 с пауза, 6 с выдох)
      const inCycle = elapsed % 12000;
      const phase = inCycle < 4000 ? CYCLE[0] : inCycle < 6000 ? CYCLE[1] : CYCLE[2];
      if (phase.key !== lastPhaseKey) {
        lastPhaseKey = phase.key;
        zone.classList.remove('phase-inhale', 'phase-hold', 'phase-exhale');
        zone.classList.add('phase-' + phase.key);
        music?.onPhase(phase.key);
      }
      txt.textContent = `${phase.label} ${fmtLeft(TOTAL_MS - elapsed)}`;
    }

    function toggleSession(ev) {
      ev?.stopPropagation?.();
      if (running) {
        stopSession(false);
        return;
      }
      running = true;
      startAt = Date.now();
      zone.classList.add('active');
      music = createMeditationMusic();
      updateSession();
      tickTimer = setInterval(updateSession, 200);
    }

    zone.addEventListener('click', toggleSession);
    zone.addEventListener('keydown', ev => {
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); toggleSession(ev); }
    });
    ringCleanup = () => {
      running = false;
      clearInterval(tickTimer);
      if (music) { music.stop(); music = null; }
    };
  }

  function enhanceSummary() {
    const sum = $('#summary');
    if (!sum) return;
    if (H.getUI().view !== 'today') return;
    const ring = $('.ring', sum);
    const S = H.getState();
    const ringDisabled = S.settings.ringZenMode === 'off';

    if (ring && !ring.dataset.vFlip && !ringDisabled) {
      ring.dataset.vFlip = '1';
      ring.classList.add('v-ring-flip');
      if (ringFlipped) ring.classList.add('flipped');

      const curZen = normalizeZenMode(S.settings.ringZenMode || ringZenMode);
      ringZenMode = curZen;

      const col = document.createElement('div');
      col.className = 'v-ring-col' + (ringFlipped ? ' is-flipped' : '');
      ring.replaceWith(col);
      col.appendChild(ring);

      // Мини-панель под кольцом видна ТОЛЬКО когда кольцо перевёрнуто: 3 режима + стрелка возврата
      const ctrl = document.createElement('div');
      ctrl.className = 'v-ring-controls';
      ctrl.setAttribute('role', 'group');
      ctrl.setAttribute('aria-label', 'Выбор антистресса в кольце');
      const modes = [
        ['pond', '🌊', 'Рябь на воде'],
        ['bubbles', '🫧', 'Мини-пузырьки'],
        ['breathe', '🌸', 'Дыхательный цветок']
      ];
      const backArrowSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
      ctrl.innerHTML =
        modes.map(([k, ic, lbl]) => `<button type="button" class="v-rc-btn" data-rz="${k}" aria-pressed="${curZen === k}" title="${lbl}" aria-label="${lbl}">${ic}</button>`).join('') +
        `<button type="button" class="v-rc-btn v-rc-back" data-rz-back="1" title="Вернуться к калориям" aria-label="Вернуться к калориям">${backArrowSvg}</button>`;
      col.appendChild(ctrl);

      const frontContent = ring.innerHTML;
      ring.innerHTML = `
        <div class="v-ring-inner">
          <div class="v-ring-front" role="button" tabindex="0" title="Нажми на кольцо, чтобы передохнуть">${frontContent}</div>
          <div class="v-ring-back" aria-hidden="${!ringFlipped}"></div>
        </div>`;

      const frontEl = $('.v-ring-front', ring);
      const backEl = $('.v-ring-back', ring);

      const setFlipped = (next) => {
        ringFlipped = next;
        ring.classList.toggle('flipped', next);
        col.classList.toggle('is-flipped', next);
        backEl.setAttribute('aria-hidden', String(!next));
        if (next) {
          mountRingBackInteractive(backEl, S.settings.ringZenMode && S.settings.ringZenMode !== 'off' ? S.settings.ringZenMode : ringZenMode);
        } else {
          clearRingInteractive();
        }
      };

      frontEl.addEventListener('click', () => { if (!ringFlipped) setFlipped(true); });
      frontEl.addEventListener('keydown', ev => {
        if ((ev.key === 'Enter' || ev.key === ' ') && !ringFlipped) { ev.preventDefault(); setFlipped(true); }
      });

      ctrl.addEventListener('click', ev => {
        if (ev.target.closest('[data-rz-back]')) { setFlipped(false); return; }
        const btn = ev.target.closest('[data-rz]');
        if (!btn) return;
        const m = btn.dataset.rz;
        ringZenMode = m;
        S.settings.ringZenMode = m;
        H.save();
        $$('[data-rz]', ctrl).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        mountRingBackInteractive(backEl, m);
      });

      if (ringFlipped) mountRingBackInteractive(backEl, curZen);
    }

  }

  /* ========================================================================
     2. САМОЧУВСТВИЕ ДНЯ — НАТИВНЫЙ ПЛАВНЫЙ ПОЛЗУНОК + ПОНЯТНЫЕ ТЕГИ + ДНЕВНИК
     ======================================================================== */
  function toggleDayTag(day, tagName) {
    const S = H.getState();
    if (!S.visionMood || typeof S.visionMood !== 'object') S.visionMood = {};
    const cur = readMood(S, day) || { level: MOOD_DEFAULT, tags: [] };
    const exists = cur.tags.includes(tagName);
    let nextTags;
    if (exists) {
      nextTags = cur.tags.filter(t => t !== tagName);
    } else {
      if (cur.tags.length >= MAX_DAY_TAGS) {
        H.toast(`Можно выбрать до ${MAX_DAY_TAGS} тегов на день`);
        return false;
      }
      nextTags = [...cur.tags, tagName];
    }
    S.visionMood[day] = { level: cur.level, tags: nextTags };
    H.save();
    renderMoodCard(true);
    return true;
  }

  function openMoodTagsSheet() {
    const ui = H.getUI();
    const day = ui.day;

    function drawSheet() {
      const S = H.getState();
      const cur = readMood(S, day) || { level: MOOD_DEFAULT, tags: [] };
      const mine = customTags(S);

      const groupsHtml = TAG_GROUPS.map(g => `
        <div class="v-tag-grp">
          <div class="v-tag-grp-title">${esc(g.title)}</div>
          <div class="v-tag-list">
            ${g.items.map(name => `<button type="button" class="v-tag-pill" data-vt-pick="${esc(name)}" aria-pressed="${cur.tags.includes(name)}">${esc(name)}</button>`).join('')}
          </div>
        </div>`).join('');

      const mineHtml = mine.length ? `
        <div class="v-tag-grp">
          <div class="v-tag-grp-title">Мои теги</div>
          <div class="v-tag-list">
            ${mine.map(name => `<button type="button" class="v-tag-pill" data-vt-pick="${esc(name)}" aria-pressed="${cur.tags.includes(name)}"><span>${esc(name)}</span><span class="v-tag-del" role="button" tabindex="0" data-vt-del="${esc(name)}" aria-label="Удалить тег ${esc(name)}">×</span></button>`).join('')}
          </div>
        </div>` : '';

      H.openSheet(`
        <div class="v-tag-sheet">
          <div>
            <h2>Теги самочувствия</h2>
            <p class="small muted" style="margin:4px 0 0">Отметь до ${MAX_DAY_TAGS} причин, которые повлияли на день (<span data-vt-count aria-live="polite">${cur.tags.length}</span> из ${MAX_DAY_TAGS}), или добавь свою.</p>
          </div>
          <form class="v-tag-form" id="vTagForm" autocomplete="off">
            <input id="vTagInput" type="text" maxlength="24" placeholder="Например: После массажа">
            <button type="submit" class="btn">Добавить</button>
          </form>
          ${mineHtml}
          ${groupsHtml}
          <button type="button" class="btn block" data-act="sheet-close">Готово</button>
        </div>
      `);

      const sheet = $('#sheet');
      const form = $('#vTagForm', sheet);
      const input = $('#vTagInput', sheet);

      form?.addEventListener('submit', ev => {
        ev.preventDefault();
        const val = input.value.trim().replace(/\s+/g, ' ');
        if (!val) return;
        const S2 = H.getState();
        const list = customTags(S2);
        const allBuiltIn = TAG_GROUPS.flatMap(g => g.items);
        if (!list.includes(val) && !allBuiltIn.includes(val)) {
          list.unshift(val);
          H.save();
        }
        const cur2 = readMood(S2, day) || { level: MOOD_DEFAULT, tags: [] };
        if (!cur2.tags.includes(val) && cur2.tags.length < MAX_DAY_TAGS) {
          S2.visionMood[day] = { level: cur2.level, tags: [...cur2.tags, val] };
          H.save();
          renderMoodCard(true);
        }
        drawSheet();
      });

      const panel = $('.v-tag-sheet', sheet);
      panel.addEventListener('click', ev => {
        const del = ev.target.closest('[data-vt-del]');
        if (del) {
          ev.stopPropagation();
          const name = del.dataset.vtDel;
          const S2 = H.getState();
          S2.visionMoodTags = customTags(S2).filter(t => t !== name);
          const cur2 = readMood(S2, day);
          if (cur2 && cur2.tags.includes(name)) {
            S2.visionMood[day] = { level: cur2.level, tags: cur2.tags.filter(t => t !== name) };
          }
          H.save();
          renderMoodCard(true);
          drawSheet();
          return;
        }
        const pick = ev.target.closest('[data-vt-pick]');
        if (pick) {
          if (!toggleDayTag(day, pick.dataset.vtPick)) return;
          const selected = readMood(H.getState(), day).tags;
          $('[data-vt-count]', panel).textContent = String(selected.length);
          for (const button of $$('[data-vt-pick]', panel)) {
            button.setAttribute('aria-pressed', String(selected.includes(button.dataset.vtPick)));
          }
        }
      });
    }

    drawSheet();
  }

  function paintMoodVisual(card, ratio, idx, syncRange) {
    const safeIdx = Math.max(0, Math.min(MOOD_MAX, idx));
    const m = MOODS[safeIdx] || MOODS[MOOD_DEFAULT];
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    card.style.setProperty('--m-col', m.color);

    const fill = $('.v-mood-fill', card);
    const thumb = $('.v-mood-thumb', card);
    const thumbIco = $('.v-mood-thumb span', card);
    const badge = $('.v-mood-badge', card);
    const note = $('.v-mood-note', card);
    const range = $('#vMoodRange', card);

    if (fill) fill.style.width = (clampedRatio * 100).toFixed(2) + '%';
    if (thumb) thumb.style.left = `calc(19px + (100% - 38px) * ${clampedRatio.toFixed(4)})`;
    if (thumbIco && thumbIco.textContent !== m.ico) thumbIco.textContent = m.ico;
    if (badge && badge.textContent !== `${m.ico} ${m.label}`) badge.textContent = `${m.ico} ${m.label}`;
    if (note && note.textContent !== m.note) note.textContent = m.note;
    if (range) {
      if (syncRange) range.value = String(Math.round(clampedRatio * 100));
      range.setAttribute('aria-valuetext', m.label);
    }
  }

  function renderMoodCard(forceTagsRebuild) {
    if (moodDragging) return;
    const anchor = $('#v-act #actGems');
    if (!anchor || H.getUI().view !== 'act') return;

    const S = H.getState();
    const ui = H.getUI();
    if (!S.visionMood || typeof S.visionMood !== 'object') S.visionMood = {};
    const entry = readMood(S, ui.day) || { level: MOOD_DEFAULT, tags: [] };
    const cur = entry.level;
    const selectedTags = entry.tags;

    const quickPool = [...new Set([...selectedTags, ...customTags(S), ...QUICK_DEFAULT_TAGS])].slice(0, 5);
    const tagsSig = ui.day + '|' + selectedTags.join(',') + '|' + quickPool.join(',');

    let card = $('#vMoodCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'vMoodCard';
      card.className = 'card v-mood-card';
      card.innerHTML = `
        <div class="v-mood-head">
          <h2>Самочувствие</h2>
          <span class="v-mood-badge"></span>
        </div>
        <div class="v-mood-slider" id="vMoodSlider">
          <div class="v-mood-rail">
            <div class="v-mood-fill"></div>
          </div>
          <div class="v-mood-dots" aria-hidden="true">${MOODS.map(() => '<i></i>').join('')}</div>
          <div class="v-mood-thumb" aria-hidden="true"><span></span></div>
          <input type="range" id="vMoodRange" class="v-mood-range" min="0" max="100" step="1" value="67" aria-label="Самочувствие дня">
        </div>
        <div class="v-mood-poles" aria-hidden="true">
          <span>Тяжело</span>
          <span>Нормально</span>
          <span>Супер</span>
        </div>
        <div class="v-mood-tags" id="vMoodTags" role="group" aria-label="Что повлияло"></div>
        <p class="v-mood-note"></p>`;
      anchor.after(card);

      const slider = $('#vMoodSlider', card);
      const range = $('#vMoodRange', card);
      let startIdx = cur;

      const saveLevel = (nextLevel, announceBear) => {
        const S2 = H.getState();
        const d2 = H.getUI().day;
        if (!S2.visionMood || typeof S2.visionMood !== 'object') S2.visionMood = {};
        const prev = readMood(S2, d2) || { level: MOOD_DEFAULT, tags: [] };
        S2.visionMood[d2] = { level: nextLevel, tags: prev.tags };
        H.save();
        if (announceBear && d2 === H.today()) {
          H.bearSay?.(MOODS[nextLevel].note);
        }
      };

      const startDrag = () => {
        moodDragging = true;
        slider.classList.add('dragging');
        startIdx = (readMood(H.getState(), H.getUI().day) || { level: MOOD_DEFAULT }).level;
      };

      const commitRange = () => {
        const ratio = Number(range.value) / 100;
        const idx = Math.round(ratio * MOOD_MAX);
        moodDragging = false;
        slider.classList.remove('dragging');
        paintMoodVisual(card, idx / MOOD_MAX, idx, true);
        saveLevel(idx, idx !== startIdx);
      };

      const cancelDrag = () => {
        moodDragging = false;
        slider.classList.remove('dragging');
        renderMoodCard(false);
      };
      range.addEventListener('pointercancel', cancelDrag);
      range.addEventListener('touchcancel', cancelDrag);
      range.addEventListener('pointerdown', startDrag);
      range.addEventListener('mousedown', startDrag);
      range.addEventListener('touchstart', startDrag, { passive: true });
      range.addEventListener('input', () => {
        const ratio = Number(range.value) / 100;
        const idx = Math.round(ratio * MOOD_MAX);
        paintMoodVisual(card, ratio, idx, false);
      });
      range.addEventListener('change', commitRange);
      range.addEventListener('pointerup', () => { if (moodDragging) commitRange(); });
      range.addEventListener('touchend', () => { if (moodDragging) commitRange(); });

      card.addEventListener('click', ev => {
        if (ev.target.closest('[data-vtag-more]')) { openMoodTagsSheet(); return; }
        const tg = ev.target.closest('[data-vtag]');
        if (tg) toggleDayTag(H.getUI().day, tg.dataset.vtag);
      });
    }

    paintMoodVisual(card, cur / MOOD_MAX, cur, true);

    const tagsEl = $('#vMoodTags', card);
    if (tagsEl && (forceTagsRebuild || tagsEl.dataset.sig !== tagsSig)) {
      tagsEl.dataset.sig = tagsSig;
      tagsEl.innerHTML =
        quickPool.map(tName => `<button type="button" class="v-mood-tag" data-vtag="${esc(tName)}" aria-pressed="${selectedTags.includes(tName)}">${esc(tName)}</button>`).join('') +
        '<button type="button" class="v-mood-tag v-mood-tag-add" data-vtag-more="1">+ Тег</button>';
    }
  }

  function enhanceDiaryMoods() {
    const diaryView = $('#v-diary');
    if (!diaryView || diaryView.hidden) return;
    const S = H.getState();

    const sum = $('#diarySum');
    if (sum && !$('.v-diary-moods', sum)) {
      const td = H.today();
      const cells = [];
      let count = 0;
      for (let i = 6; i >= 0; i--) {
        const d = H.addDays(td, -i);
        const entry = readMood(S, d);
        const m = entry ? MOODS[entry.level] : null;
        if (m) count++;
        const shortDay = i === 0 ? 'Сег' : H.fmtShort(d).split(' ')[0];
        const tip = m ? m.label + (entry.tags.length ? ' (' + entry.tags.join(', ') + ')' : '') : 'Не отмечено';
        cells.push(`
          <div class="v-dm-cell${m ? ' has' : ''}"${m ? ` style="--mc:${m.color}"` : ''} title="${esc(tip)}">
            <span class="e">${m ? m.ico : '—'}</span>
            <span>${shortDay}</span>
          </div>`);
      }
      const wrap = document.createElement('div');
      wrap.className = 'v-diary-moods';
      wrap.innerHTML = `
        <div class="v-diary-moods-head">
          <span>Самочувствие за 7 дней</span>
          <b>${count} из 7</b>
        </div>
        <div class="v-diary-moods-row">${cells.join('')}</div>`;
      sum.appendChild(wrap);
    }

    $$('#diaryList .drow').forEach(row => {
      if (row.dataset.vMoodDone) return;
      row.dataset.vMoodDone = '1';
      const d = row.dataset.day;
      const entry = readMood(S, d);
      if (!entry) return;
      const m = MOODS[entry.level];
      if (!m) return;
      const wrap = document.createElement('span');
      wrap.className = 'v-drow-mood-wrap';
      wrap.innerHTML = `<span class="v-drow-mood" style="--mc:${m.color}">${m.ico} ${m.label}</span>` +
        entry.tags.map(t => `<span class="v-drow-tag">${esc(t)}</span>`).join('');
      row.appendChild(wrap);
    });
  }

  /* ========================================================================
     3. ПЛАВНЫЙ ПАСТЕЛЬНЫЙ САЛЮТ ПРИВЫЧЕК (Not Boring Habits #1821026793)
     ======================================================================== */
  function burstSparkles(x, y, count = 14) {
    if (reducedMotion()) return;
    const colors = ['#F4A9C8', '#C9A7FF', '#6FE0C6', '#F7C478', '#9AC4FF'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'v-spark';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 28 + Math.random() * 36;
      const col = colors[i % colors.length];
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.background = col;
      el.style.color = col;
      document.body.appendChild(el);
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 14;
      el.animate([
        { transform: 'translate(-50%,-50%) scale(.35)', opacity: 0 },
        { transform: `translate(calc(-50% + ${(tx * 0.48).toFixed(1)}px), calc(-50% + ${(ty * 0.48).toFixed(1)}px)) scale(1.15)`, opacity: 0.9, offset: 0.3 },
        { transform: `translate(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px)) scale(0.3)`, opacity: 0 }
      ], {
        duration: 1080 + Math.random() * 240,
        delay: Math.random() * 80,
        easing: 'cubic-bezier(.16, .84, .32, 1)'
      }).onfinish = () => el.remove();
    }
  }

  function enhanceHabits() {
    $$('#habBody .hab-row').forEach(row => {
      if (row.dataset.vHold) return;
      row.dataset.vHold = '1';
      const ico = $('.ico', row);
      if (ico && !$('.v-hold-ring', ico)) {
        ico.insertAdjacentHTML('beforeend', `<svg class="v-hold-ring" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18"/></svg>`);
      }

      const mainBtn = $('.hab-main', row);
      if (!mainBtn) return;
      const kind = row.dataset.kind;
      if (kind !== 'check' && kind !== 'quit') return;

      let holdTimer = null;
      let committedByHold = false;

      mainBtn.addEventListener('pointerdown', () => {
        if (row.classList.contains('done')) return;
        committedByHold = false;
        row.classList.add('v-holding');
        holdTimer = setTimeout(() => {
          committedByHold = true;
          row.classList.remove('v-holding');
          const rect = mainBtn.getBoundingClientRect();
          burstSparkles(rect.left + 32, rect.top + rect.height / 2);
          H.hbToggle(row.dataset.id);
          setTimeout(() => {
            const fresh = document.querySelector(`#habBody .hab-row[data-id="${row.dataset.id}"]`);
            if (fresh) fresh.classList.add('v-pop');
          }, 20);
        }, reducedMotion() ? 40 : 520);
      });

      const cancelHold = () => {
        clearTimeout(holdTimer);
        row.classList.remove('v-holding');
      };
      mainBtn.addEventListener('pointerup', cancelHold);
      mainBtn.addEventListener('pointerleave', cancelHold);
      mainBtn.addEventListener('pointercancel', cancelHold);

      mainBtn.addEventListener('click', ev => {
        if (committedByHold) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          committedByHold = false;
          return;
        }
        if (!row.classList.contains('done')) {
          const rect = mainBtn.getBoundingClientRect();
          burstSparkles(rect.left + 32, rect.top + rect.height / 2);
        }
      }, true);
    });
  }

  /* ========================================================================
     4. iOS 18 Тональные квадраты в Настройках + Каскад при смене вкладок
     ======================================================================== */
  function enhanceSettingsIcons() {
    const more = $('#v-more');
    if (!more || more.hidden) return;
    $$('#v-more > .card').forEach(card => {
      const h2 = $('h2:first-child', card);
      if (!h2) return;
      const pin = $('svg.pin', h2);
      if (!pin || pin.parentElement?.classList.contains('v-pref-ico')) return;
      const badge = document.createElement('span');
      badge.className = 'v-pref-ico';
      badge.style.setProperty('--pi-c', PREF_COLORS[card.id] || 'var(--accent)');
      pin.replaceWith(badge);
      badge.appendChild(pin);
    });

    // Настройка антистресса на обратной стороне кольца внутри «Оформление» (#setLook)
    const look = $('#setLook');
    if (look && !look.classList.contains('fold') && !$('.v-ring-pref', look)) {
      const S = H.getState();
      const curMode = S.settings.ringZenMode || ringZenMode || 'pond';
      const soundOn = S.settings.ringSound !== false;
      const box = document.createElement('div');
      box.className = 'v-ring-pref';
      const opts = [
        ['pond', '🌊 Рябь'],
        ['bubbles', '🫧 Пузырьки'],
        ['breathe', '🌸 Цветок'],
        ['off', 'Выкл']
      ];
      box.innerHTML = `
        <div class="v-ring-pref-lbl">Обратная сторона кольца</div>
        <div class="v-ring-pref-grid" role="group" aria-label="Режим обратной стороны кольца">
          ${opts.map(([k, n]) => `<button type="button" class="seg" data-rpref="${k}" aria-pressed="${curMode === k}">${n}</button>`).join('')}
        </div>
        <label class="swrow" style="border:0;padding:4px 0 0">
          <span>Тихий звук в кольце<small>Капли воды, пузырьки и музыка для дыхания</small></span>
          <input type="checkbox" switch id="vRingSoundSw" ${soundOn ? 'checked' : ''} aria-label="Тихий звук в кольце">
        </label>`;
      look.appendChild(box);

      box.addEventListener('click', ev => {
        const b = ev.target.closest('[data-rpref]');
        if (!b) return;
        const m = b.dataset.rpref;
        S.settings.ringZenMode = m;
        if (m !== 'off') ringZenMode = m;
        else ringFlipped = false;
        H.save();
        $$('[data-rpref]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        H.renderSummary?.();
      });
      $('#vRingSoundSw', box)?.addEventListener('change', ev => {
        S.settings.ringSound = ev.target.checked;
        H.save();
      });
    }
  }

  function animateViewEntrance() {
    const ui = H.getUI();
    if (!ui || ui.view === lastActiveView) return;
    lastActiveView = ui.view;
    if (ui.view !== 'today') { clearRingInteractive(); ringFlipped = false; }
    if (reducedMotion()) return;
    const sec = document.getElementById('v-' + ui.view);
    if (!sec || sec.hidden) return;
    const cards = [...sec.querySelectorAll(':scope > .card:not([hidden]), :scope > .mealcards > .card')].slice(0, 5);
    cards.forEach((c, idx) => {
      c.classList.remove('v-enter');
      c.style.animationDelay = (idx * 32) + 'ms';
      void c.offsetWidth;
      c.classList.add('v-enter');
    });
  }

  /* ========================================================================
     SPOTLIGHT И ПЕРЕКЛЮЧАТЕЛЬ АНТИСТРЕСС-РЕЖИМОВ ВНУТРИ КОЛЬЦА
     ======================================================================== */
  function pulseEl(el) {
    if (!el || reducedMotion()) return;
    el.classList.remove('v-spotlight-pulse');
    void el.offsetWidth;
    el.classList.add('v-spotlight-pulse');
  }

  function setRingZen(mode) {
    const S = H.getState();
    ringZenMode = mode;
    S.settings.ringZenMode = mode;
    H.save();
    H.closeSheet();
    H.switchTab('today');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      enhanceSummary();
      const ring = $('#summary .ring');
      const col = ring?.closest('.v-ring-col');
      const backEl = ring ? $('.v-ring-back', ring) : null;
      if (ring && backEl) {
        ringFlipped = true;
        ring.classList.add('flipped');
        col?.classList.add('is-flipped');
        backEl.setAttribute('aria-hidden', 'false');
        $$('[data-rz]', col).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rz === mode)));
        mountRingBackInteractive(backEl, mode);
        pulseEl($('#summary'));
      }
    }, 100);
  }

  function runSpotlight(id) {
    H.closeSheet();
    if (id === 'ring-pond' || id === 'ring-bubbles' || id === 'ring-breathe') {
      setRingZen(id.replace('ring-', ''));
    } else if (id === 'meals') {
      H.switchTab('today');
      setTimeout(() => {
        const mc = $('#entries .mcard');
        if (mc) { mc.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' }); pulseEl(mc); }
      }, 120);
    } else if (id === 'mood') {
      H.switchTab('act');
      setTimeout(() => {
        const mc = $('#vMoodCard');
        if (mc) { mc.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' }); pulseEl(mc); }
      }, 120);
    } else if (id === 'mood-diary') {
      H.switchTab('diary');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        pulseEl($('#diarySum'));
      }, 140);
    } else if (id === 'habits') {
      H.switchTab('habits');
      setTimeout(() => {
        const first = $('#habBody .hab-row:not(.done)') || $('#habBody .hab-row');
        if (first) { first.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' }); pulseEl(first); }
      }, 150);
    } else if (id === 'settings') {
      H.switchTab('more');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        const first = $('#v-more > .card');
        if (first) pulseEl(first);
      }, 150);
    } else if (id === 'whatsnew') {
      H.switchTab('today');
      setTimeout(() => {
        H.openWhatsNew?.();
      }, 120);
    } else if (id === 'design') {
      H.switchTab('today');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        pulseEl($('#summary'));
      }, 120);
    }
  }

  let rafSync = null;
  function syncVision() {
    if (rafSync) return;
    rafSync = requestAnimationFrame(() => {
      rafSync = null;
      enhanceSummary();
      renderMoodCard(false);
      enhanceDiaryMoods();
      enhanceHabits();
      enhanceSettingsIcons();
      animateViewEntrance();
    });
  }

  const mo = new MutationObserver(syncVision);
  ['#app', '#summary', '#water', '#v-diary', '#habBody'].forEach(sel => {
    const el = $(sel);
    if (el) mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  });
  const moreEl = $('#v-more');
  if (moreEl) mo.observe(moreEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });

  window.PorciaVision = { runSpotlight, setRingZen, openMoodTagsSheet, syncVision };
  syncVision();
})();
