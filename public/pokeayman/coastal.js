// Coastal Glass uses the existing bright-mode switch. Preferences are local to this browser.
(() => {
  const main = document.querySelector('#app-screen > main');
  if (!main || document.getElementById('coastal-tools')) return;
  const key = 'pokeayman-coastal-v1';
  const scene = document.createElement('div');
  scene.id = 'coastal-scene';
  scene.setAttribute('aria-hidden', 'true');
  const tools = document.createElement('div');
  tools.id = 'coastal-tools';
  tools.innerHTML = `<span id="coastal-location"></span>
    <button type="button" aria-label="Appearance" aria-haspopup="dialog">
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/>
      </svg><span>Appearance</span>
    </button>`;
  const dialog = document.createElement('dialog');
  dialog.id = 'coastal-settings';
  dialog.setAttribute('aria-labelledby','coastal-name');
  dialog.innerHTML = `<form method="dialog">
    <div><strong id="coastal-name">Appearance</strong><button aria-label="Close">×</button></div>
    <label>Scene blur <output for="coastal-blur"></output><input type="range" min="0" max="12" step="0.5" value="1" id="coastal-blur"></label>
    <label>Panel opacity <output for="coastal-opacity"></output><input type="range" min="55" max="94" value="78" id="coastal-opacity"></label>
    <div><button type="button">Reset</button><button class="btn-primary">Done</button></div>
  </form>`;
  document.body.prepend(scene);
  main.prepend(tools);
  document.body.append(dialog);
  const [blur, opacity] = dialog.querySelectorAll('input');
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isFinite(saved?.blur)) blur.value = saved.blur;
    if (Number.isFinite(saved?.opacity)) opacity.value = saved.opacity;
  } catch { /* Storage may be disabled. */ }
  function apply() {
    document.body.style.setProperty('--coast-blur', blur.value + 'px');
    document.body.style.setProperty('--coast-opacity', opacity.value + '%');
    blur.previousElementSibling.value = blur.value + ' px';
    opacity.previousElementSibling.value = opacity.value + '%';
  }
  apply();
  const form = dialog.querySelector('form');
  const panel = document.createElement('section');
  panel.id = 'coastal-inline';
  panel.setAttribute('aria-labelledby', 'coastal-name');
  panel.inert = true;
  const clip = document.createElement('div');
  panel.append(clip);
  form.addEventListener('input', apply);
  dialog.addEventListener('click', e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  });
  dialog.querySelector('[type=button]').onclick = () => {
    blur.value = blur.defaultValue;
    opacity.value = opacity.defaultValue;
    apply();
  };
  const appearance = tools.querySelector('button');
  appearance.title = 'Appearance';
  appearance.id = 'coastal-appearance';
  function save() {
    try { localStorage.setItem(key, JSON.stringify({ blur: +blur.value, opacity: +opacity.value })); } catch {}
  }
  dialog.addEventListener('close', save);
  function setExpanded(open, restoreFocus = false) {
    appearance.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
    panel.classList.toggle('expanded', open);
    if (!open) save();
    if (restoreFocus) appearance.focus({ preventScroll: true });
  }
  appearance.onclick = () => {
    if (!panel.isConnected) return dialog.showModal();
    if (document.body.classList.contains('ts-collapsed')) window.pokeaymanToggleSidebar?.(true);
    setExpanded(panel.inert);
  };
  form.addEventListener('submit', event => {
    if (!panel.isConnected) return;
    event.preventDefault();
    setExpanded(false, true);
  });
  document.addEventListener('click', event => {
    if (!panel.inert && !panel.contains(event.target) && !appearance.contains(event.target)) setExpanded(false);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.inert) {
      event.preventDefault();
      setExpanded(false, true);
    }
  });
  const location = tools.firstElementChild;
  function refresh() {
    const sidebarTools = document.getElementById('ts-sidebar-tools');
    const parent = sidebarTools && document.body.classList.contains('ts-on') ? sidebarTools : tools;
    if (appearance.parentElement !== parent) parent.insertBefore(appearance, parent.querySelector('#ts-theme-toggle'));
    if (parent === sidebarTools) {
      if (panel.parentElement !== sidebarTools) {
        if (dialog.open) dialog.close();
        clip.append(form);
        sidebarTools.append(panel);
        appearance.removeAttribute('aria-haspopup');
        appearance.setAttribute('aria-controls', panel.id);
        appearance.setAttribute('aria-expanded', 'false');
      }
      if (!panel.inert && (document.body.classList.contains('ts-collapsed') || !appearance.getClientRects().length)) setExpanded(false);
      return;
    }
    if (panel.isConnected) {
      if (!panel.inert) setExpanded(false);
      panel.remove();
      dialog.append(form);
      appearance.removeAttribute('aria-controls');
      appearance.removeAttribute('aria-expanded');
      appearance.setAttribute('aria-haspopup', 'dialog');
    }
    const active = document.querySelector('#ts-sidebar .ts-item.active');
    const title = active?.getAttribute('aria-label') || (document.body.classList.contains('ts-on') ? 'Dashboard' : 'PokéAyman');
    if (location.textContent !== title) location.textContent = title;
  }
  refresh();
  const changes = new MutationObserver(refresh);
  changes.observe(document.body, {attributes:true, attributeFilter:['class','data-ts-sheet']});
  function watchNavigation() {
    const nav = document.querySelector('#ts-sidebar .ts-nav');
    if (!nav) return;
    changes.observe(nav, {subtree:true, attributes:true, attributeFilter:['class']});
    waiting.disconnect();
    refresh();
  }
  const waiting = new MutationObserver(watchNavigation);
  waiting.observe(document.body, {childList:true});
  watchNavigation();

  const lists = document.getElementById('vocab-lists-container');
  if (!lists) return;
  const toolbar = document.createElement('div');
  toolbar.id = 'coastal-library';
  toolbar.innerHTML = `<input type="search" aria-label="Search lists" placeholder="Search lists…">
    <button type="button" aria-pressed="true">All lists</button><button type="button" aria-pressed="false">In games</button>
    <button type="button" aria-label="List view" title="List view" aria-pressed="false">
    <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/></svg></button>`;
  const empty = document.createElement('p');
  empty.id = 'coastal-empty';
  empty.textContent = 'No matching lists';
  lists.before(toolbar);
  const [all, games, layout] = toolbar.querySelectorAll('button');
  const search = toolbar.querySelector('input');
  function filter() {
    const term = search.value.trim().toLowerCase();
    const cards = lists.querySelectorAll('.vocab-list-card');
    let shown = 0;
    for (const card of cards) {
      const match = card.querySelector('.vocab-list-name')?.textContent.toLowerCase().includes(term);
      const visible = match && (all.ariaPressed === 'true' || card.querySelector('.vocab-game-pill.is-active'));
      card.toggleAttribute('data-coast-filtered', !visible);
      if (visible) shown++;
    }
    empty.hidden = !cards.length || !!shown;
  }
  lists.after(empty);
  search.oninput = filter;
  for (const button of [all, games]) button.onclick = () => {
    all.ariaPressed = String(button === all);
    games.ariaPressed = String(button === games);
    filter();
  };
  layout.onclick = () => { layout.ariaPressed = String(lists.classList.toggle('coastal-list')); };
  new MutationObserver(filter).observe(lists, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
  filter();
})();
