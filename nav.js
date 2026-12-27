// Top bar: the two tabs with menus open on a click (and on hover with a mouse); Menu opens the list on a phone.
(() => {
  const bar = document.querySelector('.topnav');
  if (!bar) return;
  const opens = [...bar.querySelectorAll('button.tab')];
  const menu = bar.querySelector('.menu');
  const shut = (except) => opens.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  const wide = matchMedia('(min-width: 861px) and (hover: hover)');

  opens.forEach(b => {
    b.addEventListener('click', () => { const open = b.getAttribute('aria-expanded') !== 'true'; shut(b); b.setAttribute('aria-expanded', open); });
    const li = b.parentElement; let t;
    li.addEventListener('pointerenter', () => { if (!wide.matches) return; clearTimeout(t); shut(b); b.setAttribute('aria-expanded', 'true'); });
    li.addEventListener('pointerleave', () => { if (!wide.matches) return; t = setTimeout(() => b.setAttribute('aria-expanded', 'false'), 180); });
  });
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', open); menu.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    if (!open) shut();
  });
  document.addEventListener('click', e => { if (!bar.contains(e.target)) { shut(); menu.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = opens.find(b => b.getAttribute('aria-expanded') === 'true');
    if (open) { shut(); open.focus(); } else if (menu.getAttribute('aria-expanded') === 'true') { menu.setAttribute('aria-expanded', 'false'); menu.focus(); }
  });
  // Following a link to a part of this page closes the phone panel.
  bar.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => { shut(); menu.setAttribute('aria-expanded', 'false'); }));
})();
