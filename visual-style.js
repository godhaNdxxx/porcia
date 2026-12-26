(() => {
  const find = (selector, within = document) => within.querySelector(selector);
  const all = (selector, within = document) => [...within.querySelectorAll(selector)];
  const svg = (box, content, attributes = '') =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" aria-hidden="true" ' + attributes + '>' + content + '</svg>';
  const diamond = (suffix, x, y, size, attributes = '',index) =>
    '<use href="#' + window.PorciaJewel.id(suffix,index) + '" x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" ' + attributes + '/>';
  const colorNames = {
    '': 'Розовый', '-lilac': 'Сиреневый', '-mint': 'Мятный', '-blue': 'Голубой',
    '-opal': 'Опаловый', '-candy': 'Лавандовый', '-gold': 'Золотистый'
  };
  const icons = {
    today: ['#f5b6d6', '<path class="paper-icon" d="M12 20.2c-1.8-1.2-8-5.1-8-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8 2.5c0 5-6.2 8.9-8 10.1Z"/><path d="M7.5 10.7c0-1 .7-1.7 1.6-2"/>'],
    act: ['#f7cb94', '<path class="paper-icon" d="M4.8 11.2 8.2 6.8l3.2 3.3 3.4 1.8 3.8.8c1.3.3 2.1 1.3 2.1 2.8v2.2a1.2 1.2 0 0 1-1.2 1.2H4.5a1.2 1.2 0 0 1-1.2-1.2v-4.2c0-.9.5-1.7 1.5-2.3Z"/><path d="M3.5 16h17m-9.2-4.6-1.2 1.6m3.8-.9-.9 1.6"/>'],
    habits: ['#98e3c7', '<rect class="paper-icon" x="4" y="4" width="16" height="16" rx="5"/><path d="m8.6 12.2 2.4 2.5 4.8-5.2"/>'],
    diary: ['#d6b5f5', '<path class="paper-icon" d="M5.5 3.8h11.8c1.2 0 2.2 1 2.2 2.2v13.2H6.5a2.5 2.5 0 0 1-2.5-2.5V5.3c0-.8.7-1.5 1.5-1.5Z"/><path d="M6.5 16h12.8M8.4 3.8V16m4.8-12.2v6.6l2-1.4 2 1.4V3.8"/>'],
    sudoku: ['#9edcf0', '<rect class="paper-icon" x="3.8" y="3.8" width="16.4" height="16.4" rx="4.5"/><path d="M9.2 4.2v15.6m5.6-15.6v15.6M4.2 9.2h15.6M4.2 14.8h15.6"/>'],
    more: ['#f0b9b5', '<circle class="paper-icon" cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="2.7"/><path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5"/>']
  };
  const iconPairs = all('.tab').map(tab => {
    const original = find('svg', tab);
    const [color, drawing] = icons[tab.dataset.tab];
    const fragment = document.createElement('template');
    fragment.innerHTML = svg('0 0 24 24', drawing,
      'style="--paper-icon:' + color + '" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"');
    return [original, fragment.content.firstElementChild];
  });
  document.body.insertAdjacentHTML('beforeend', svg('0 0 1 1',
    '<defs><linearGradient id="waterBody" x2="0" y2="1"><stop stop-color="#91dfff" stop-opacity=".93"/><stop offset=".58" stop-color="#39b4ef"/><stop offset="1" stop-color="#148bd4"/></linearGradient>' +
    '<linearGradient id="waterEdge" x2="1" y2="1"><stop stop-color="#d5edff"/><stop offset=".48" stop-color="#839acc"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient>' +
    '<linearGradient id="glassBase" x2="1" y2="0"><stop stop-color="#9bb9e7" stop-opacity=".34"/><stop offset=".48" stop-color="#8199c0" stop-opacity=".05"/><stop offset="1" stop-color="#a9c5e9" stop-opacity=".29"/></linearGradient>' +
    '<linearGradient id="liquidSheen" x2="1" y2="0"><stop stop-color="#e1fcff"/><stop offset=".67" stop-color="#8bddff"/><stop offset="1" stop-color="#c5f6ff"/></linearGradient>' +
    '<linearGradient id="enamel" x2="1" y2="1"><stop stop-color="#f8bee9"/><stop offset=".42" stop-color="#9f88eb"/><stop offset=".76" stop-color="#89d6e8"/><stop offset="1" stop-color="#f8d7f0"/></linearGradient></defs>',
    'width="0" height="0" style="position:absolute"'));

  function glassArt(index) {
    const body = 'M2.1 6.4Q2.6 20.8 5 30c1.2 4.5 16.8 4.5 18 0 2.4-9.2 2.9-23.6 2.9-23.6Z';
    const clip = 'decor-glass-' + index;
    return '<g class="glass-print"><defs><clipPath id="' + clip + '"><path d="' + body + '"/></clipPath></defs>' +
      '<ellipse class="glass-halo" cx="14" cy="34" rx="9" ry="2.3" fill="#54b5ff"/>' +
      '<path d="' + body + '" fill="url(#glassBase)"/>' +
      '<g clip-path="url(#' + clip + ')"><g class="glass-liquid">' +
      '<path d="M2 12.2q4-3 7-2.2l5 1q2 .5 5-.3 4-1.2 7 1.1V40H2Z" fill="url(#waterBody)"/>' +
      '<path d="M2 12.2q4-3 7-2.2l5 1q2 .5 5-.3 4-1.2 7 1.1-3.1 2.5-6.5 2.6-3.5.4-7.5-.55-5.8-1.3-10 .2Z" fill="url(#liquidSheen)"/>' +
      '<g fill="#b4edff" opacity=".72"><circle cx="11" cy="22.1" r=".75"/><circle cx="16" cy="24.4" r="1"/><circle cx="18.2" cy="20" r=".65"/></g></g></g>' +
      '<path d="' + body + '" stroke="url(#waterEdge)" stroke-width="1" fill="none"/>' +
      '<ellipse cx="14" cy="6.3" rx="11.9" ry="2.75" stroke="url(#waterEdge)" fill="#375079" fill-opacity=".29" stroke-width="1"/>' +
      '<path d="m5.4 11.6.7 6.8M8.2 30.1q5.8-2.2 11.6 0" fill="none" stroke="#e3f0ff" stroke-opacity=".72" stroke-width="1.25" stroke-linecap="round"/></g>';
  }

  const positions = [[53,31],[38,54],[65,51],[53,63],[27,77],[76,77],[43,86],[61,91],[30,99],[76,99]];
  const tree = (colors, marked = false, attributes = '') => svg('0 0 104 117',
    '<path d="M25 108q27-8 55 0-23 10-55 0Z" fill="#87c7b9" opacity=".18"/>' +
    '<rect x="45" y="93" width="14" height="14" rx="3" fill="#be9a80"/>' +
    '<path d="M52 14Q41 35 33 42h7Q30 58 21 68h10Q22 86 11 98q20 13 41 1 23 12 41-1Q82 86 73 68h10Q74 58 64 42h7Q62 34 52 14Z" fill="#407d71" stroke="#9dc7ae" stroke-width="1.2"/>' +
    '<path d="M52 16Q40 38 35 42h8Q26 65 24 68h10Q22 91 14 98q16 8 38 0Z" fill="#83b79c" opacity=".49"/>' +
    '<path d="M37 46q15 9 30-2M29 69q23 10 47-3M19 93q33 11 67-4" fill="none" stroke="#e1c4a4" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="1.7 2.6"/>' +
    '<path d="M52 4l2.4 5.2 5.7.7-4.2 4 1 5.7-4.9-2.7-5 2.7 1-5.7-4.1-4 5.7-.7Z" fill="#f6d69d" stroke="#f8eed3" stroke-width=".8"/>' +
    colors.slice(0, positions.length).map((suffix, index) => {
      const [x,y] = positions[index];
      return diamond(suffix, x - 7, y - 7, 14,
        'class="tree-ornament' + (marked && index === colors.length - 1 ? ' new' : '') + '"',index);
    }).join(''), attributes);

  function setIcons(enabled) {
    for (const [original,replacement] of iconPairs) {
      if (enabled) original.replaceWith(replacement);
      else replacement.replaceWith(original);
    }
  }
  function updateTree(card, colors, marked, open) {
    const button = document.createElement('button');
    button.className = 'tree-button';
    button.type = 'button';
    button.setAttribute('aria-label','Рассмотреть ёлку');
    button.innerHTML = tree(colors,marked);
    button.onclick = open;
    card.append(button);
  }
  function showTree(colors,openSheet) {
    const swatches = colors.map((suffix,index) =>
      '<button class="tree-swatch" type="button" aria-pressed="false" aria-label="Украшение ' + (index + 1) + '">' +
      svg('0 0 24 24',diamond(suffix,0,0,24,"",index)) + '</button>').join('');
    openSheet('<h2>Ёлка из стразиков</h2>' + tree(colors,false,'class="tree-sheet"') +
      (colors.length ? '<div class="tree-swatches">' + swatches + '</div><p class="tree-detail small muted">Выбери украшение</p>' :
        '<p class="tree-detail small muted">Здесь появятся стразики за привычки и тренировки.</p>') +
      '<button class="btn block" data-act="sheet-close">Закрыть</button>');
    const sheet = find('#sheet');
    all('.tree-swatch',sheet).forEach((button,index) => button.onclick = () => {
      all('.tree-swatch',sheet).forEach(item => item.setAttribute('aria-pressed',item === button));
      const detail=find('.tree-detail',sheet),label=document.createElement('span'),icon=find('svg',button).cloneNode(true);
      const c=colors[index];
      label.textContent=window.PorciaJewel.label(c,index)+(c==='-present'?'':'\n'+(colorNames[c]||'Розовый')+' стразик');
      detail.replaceChildren(icon,label);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)icon.animate([{transform:'scale(.72) rotate(-8deg)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});
    });
    find('.tree-swatch',sheet)?.click();
  }
  window.PorciaVisual = {glassArt,setIcons,updateTree,showTree};
})();
