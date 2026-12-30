/* Teacher 3-column shell: left sidebar + right utility rail. Drives the existing tabs/forms only. */
(function () {
  let startupOverlay = null;
  let startupTimeout = null;
  function showTeacherStartup() {
    if (startupOverlay?.isConnected) return;
    if (startupTimeout) { clearTimeout(startupTimeout); startupTimeout = null; }
    startupOverlay = document.createElement('div');
    startupOverlay.className = 'ts-startup-overlay';
    startupOverlay.setAttribute('role', 'status');
    startupOverlay.setAttribute('aria-live', 'polite');
    startupOverlay.innerHTML = '<section class="ts-startup-card"><span class="ts-startup-ball" aria-hidden="true"><i></i></span><p class="ts-startup-kicker">TEACHER PORTAL</p><h1>Getting your classroom ready</h1><p class="ts-startup-copy">Loading classes, students, and your dashboard…</p><span class="ts-startup-progress" aria-hidden="true"><i></i></span></section>';
    document.body.appendChild(startupOverlay);
    // Hard fallback timeout: overlay NEVER stays stuck for more than 3.5 seconds
    startupTimeout = setTimeout(() => hideTeacherStartup(), 3500);
  }
  function hideTeacherStartup() {
    if (startupTimeout) { clearTimeout(startupTimeout); startupTimeout = null; }
    if (!startupOverlay?.isConnected) return;
    const overlay = startupOverlay;
    startupOverlay = null;
    overlay.classList.add('is-leaving');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    window.setTimeout(() => overlay.remove(), 280);
  }
  window.pokeaymanShowTeacherStartup = showTeacherStartup;
  window.pokeaymanHideTeacherStartup = hideTeacherStartup;

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const g = (fn, fb) => { try { return fn(); } catch (e) { return fb; } };
  let bright = g(() => localStorage.getItem('pokeayman-teacher-theme') === 'bright', false);
  let collapsed = g(() => localStorage.getItem('pokeayman-sidebar-collapsed') === '1', false);
  let railCollapsed = g(() => {
    const v = localStorage.getItem('pokeayman-rail-collapsed');
    return v === null ? true : v === '1'; // Default right rail closed
  }, true);

  // Mutually exclusive: if both were stored as open, enforce Left open and Right closed
  if (!collapsed && !railCollapsed) {
    railCollapsed = true;
  }
  let failedAvatarSrc = '';

  const CHEVRON_LEFT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  const CHEVRON_RIGHT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';

  function isDesktopView() {
    // Browser zoom narrows the CSS viewport. Keep the desktop sidebars usable
    // on a mouse/keyboard desktop; touch tablets and phones keep their dock.
    const desktopInput = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    return window.matchMedia('(min-width: 1025px)').matches
      || (desktopInput && window.innerWidth >= 640);
  }

  function updateContentOffsets() {
    if (!isDesktopView() || !document.body.classList.contains('ts-on')) {
      document.body.style.removeProperty('--ts-content-left');
      document.body.style.removeProperty('--ts-content-right');
      return;
    }
    const isLeftCollapsed = document.body.classList.contains('ts-collapsed');
    const hasRail = document.body.classList.contains('ts-rail-on');
    const isRailCollapsed = document.body.classList.contains('ts-rail-collapsed');

    const leftOffset = isLeftCollapsed ? '82px' : '280px';
    const rightOffset = hasRail ? (isRailCollapsed ? '38px' : '320px') : '0px';

    document.body.style.setProperty('--ts-content-left', leftOffset);
    document.body.style.setProperty('--ts-content-right', rightOffset);
  }

  function applySidebar() {
    const isDesktop = isDesktopView();
    // Only apply ts-collapsed on desktop view
    document.body.classList.toggle('ts-collapsed', isDesktop && collapsed);
    const control = $('ts-sidebar-toggle');
    if (control) {
      control.innerHTML = collapsed ? CHEVRON_RIGHT_SVG : CHEVRON_LEFT_SVG;
      control.setAttribute('aria-expanded', String(!collapsed));
      control.setAttribute('aria-label', collapsed ? 'Open sidebar' : 'Collapse sidebar');
      control.title = control.getAttribute('aria-label');
    }
    const side = $('ts-sidebar');
    if (side) {
      side.inert = false;
      const compact = isDesktop && collapsed;
      const sectionIds = ['ts-class-content', 'ts-zone-content', 'ts-admin-content'];
      if (compact && !side.dataset.compactSections) {
        side.dataset.compactSections = '1';
        sectionIds.forEach((id) => { const section = $(id); if (section) section.hidden = true; });
        side.querySelectorAll('[data-ts-toggle]').forEach((toggle) => toggle.setAttribute('aria-expanded', 'false'));
      } else if (!compact && side.dataset.compactSections) {
        delete side.dataset.compactSections;
        lastSidebarMainTab = null;
      }
    }
    updateContentOffsets();
  }

  function applyRail() {
    const isDesktop = isDesktopView();
    // Only apply ts-rail-collapsed on desktop view
    document.body.classList.toggle('ts-rail-collapsed', isDesktop && railCollapsed);
    const control = $('ts-rail-toggle');
    if (control) {
      control.innerHTML = railCollapsed ? CHEVRON_LEFT_SVG : CHEVRON_RIGHT_SVG;
      control.setAttribute('aria-expanded', String(!railCollapsed));
      control.setAttribute('aria-label', railCollapsed ? 'Open class tools' : 'Collapse class tools');
      control.title = control.getAttribute('aria-label');
    }
    const rail = $('ts-rail');
    if (rail) rail.inert = isDesktop && railCollapsed;
    updateContentOffsets();
  }

  function toggleSidebar(forceOpen) {
    if (!isDesktopView()) return; // Sidebars only collapse/toggle on desktop view
    const nextOpen = forceOpen !== undefined ? forceOpen : collapsed;
    collapsed = !nextOpen;
    if (!collapsed) {
      // Mutually exclusive: opening Left forces Right to close
      if (!railCollapsed) {
        railCollapsed = true;
        g(() => localStorage.setItem('pokeayman-rail-collapsed', '1'));
        applyRail();
      }
    }
    g(() => localStorage.setItem('pokeayman-sidebar-collapsed', collapsed ? '1' : '0'));
    applySidebar();
  }

  function toggleRail(forceOpen) {
    if (!isDesktopView()) return; // Sidebars only collapse/toggle on desktop view
    const nextOpen = forceOpen !== undefined ? forceOpen : railCollapsed;
    railCollapsed = !nextOpen;
    if (!railCollapsed) {
      // Mutually exclusive: opening Right forces Left to close
      if (!collapsed) {
        collapsed = true;
        g(() => localStorage.setItem('pokeayman-sidebar-collapsed', '1'));
        applySidebar();
      }
    }
    g(() => localStorage.setItem('pokeayman-rail-collapsed', railCollapsed ? '1' : '0'));
    applyRail();
  }
  window.pokeaymanToggleSidebar = toggleSidebar;
  window.pokeaymanToggleRail = toggleRail;
  function applyTheme() {
    document.body.classList.toggle('ts-bright', bright);
    document.documentElement.setAttribute('data-theme', bright ? 'light' : 'dark');
    const toggle = $('ts-theme-toggle');
    if (toggle) {
      toggle.setAttribute('aria-checked', String(bright));
      toggle.setAttribute('aria-label', bright ? 'Switch to dark mode' : 'Switch to bright mode');
      toggle.title = bright ? 'Switch to dark mode' : 'Switch to bright mode';
      const chk = toggle.querySelector('input[type="checkbox"]');
      if (chk) chk.checked = bright;
      const ic = toggle.querySelector('.ts-theme-icon');
      if (ic) ic.textContent = bright ? '☀' : '☾';
    }
    const mobileToggle = document.querySelector('#ts-bottom [data-tsb="theme"]');
    if (mobileToggle) {
      mobileToggle.setAttribute('aria-checked', String(bright));
      mobileToggle.setAttribute('aria-label', bright ? 'Switch to dark mode' : 'Switch to bright mode');
      mobileToggle.title = bright ? 'Switch to dark mode' : 'Switch to bright mode';
      mobileToggle.querySelector('.tsb-ic').textContent = bright ? '☀' : '☾';
      mobileToggle.querySelector('.tsb-l').textContent = bright ? 'Dark' : 'Bright';
    }
    const studentToggle = $('student-theme-toggle');
    if (studentToggle) {
      studentToggle.setAttribute('aria-checked', String(bright));
      studentToggle.setAttribute('aria-label', bright ? 'Switch to dark mode' : 'Switch to bright mode');
      studentToggle.title = bright ? 'Switch to dark mode' : 'Switch to bright mode';
      const chk = studentToggle.querySelector('input[type="checkbox"]');
      if (chk) chk.checked = bright;
      const ic = studentToggle.querySelector('.student-theme-icon');
      if (ic) ic.textContent = bright ? '☀' : '☾';
      const lbl = studentToggle.querySelector('.student-theme-label');
      if (lbl) lbl.textContent = bright ? 'Bright mode' : 'Dark mode';
    }
  }
  applyTheme();
  function setThemeMode(nextBright) {
    bright = Boolean(nextBright);
    g(() => localStorage.setItem('pokeayman-teacher-theme', bright ? 'bright' : 'dark'));
    applyTheme();
  }
  window.setPokeaymanThemeMode = setThemeMode;

  const STREAK_DISMISSED_KEY = 'pokeayman-streak-dismissed';

  function isStreakDismissed() {
    try {
      const teacher = g(() => currentTeacher, '') || '';
      if (teacher) {
        if (sessionStorage.getItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`) === '1' ||
            localStorage.getItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`) === '1') {
          return true;
        }
      }
      return sessionStorage.getItem(STREAK_DISMISSED_KEY) === '1' ||
             sessionStorage.getItem('pokeayman-streak-dismissed-session') === '1' ||
             localStorage.getItem(STREAK_DISMISSED_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setStreakDismissed(dismissed) {
    try {
      const teacher = g(() => currentTeacher, '') || '';
      if (dismissed) {
        sessionStorage.setItem(STREAK_DISMISSED_KEY, '1');
        sessionStorage.setItem('pokeayman-streak-dismissed-session', '1');
        try { localStorage.setItem(STREAK_DISMISSED_KEY, '1'); } catch (_) {}
        if (teacher) {
          sessionStorage.setItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`, '1');
          try { localStorage.setItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`, '1'); } catch (_) {}
        }
      } else {
        sessionStorage.removeItem(STREAK_DISMISSED_KEY);
        sessionStorage.removeItem('pokeayman-streak-dismissed-session');
        try { localStorage.removeItem(STREAK_DISMISSED_KEY); } catch (_) {}
        if (teacher) {
          sessionStorage.removeItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`);
          try { localStorage.removeItem(`${STREAK_DISMISSED_KEY}:${encodeURIComponent(teacher)}`); } catch (_) {}
        }
      }
    } catch (_) {}
  }

  function clearStreakSession() {
    try {
      sessionStorage.removeItem(STREAK_DISMISSED_KEY);
      sessionStorage.removeItem('pokeayman-streak-dismissed-session');
      sessionStorage.removeItem('pokeayman-login-session-id');
      Object.keys(sessionStorage).forEach((k) => {
        if (k.startsWith(STREAK_DISMISSED_KEY) || k.includes('streak-dismissed') || k.includes('session-id')) {
          sessionStorage.removeItem(k);
        }
      });
    } catch (_) {}
  }

  window.pokeaymanSetStreakDismissed = setStreakDismissed;
  window.pokeaymanClearStreakSession = clearStreakSession;
  window.pokeaymanIsStreakDismissed = isStreakDismissed;

  const NAV_ICONS = {
    classroom: '<path d="M2 9 12 4l10 5-10 5z" fill="currentColor" fill-opacity=".16"/><path d="M6 11v5q6 5 12 0v-5M22 9v7"/>',
    teacher: '<rect x="3" y="3" width="18" height="13" rx="2" fill="currentColor" fill-opacity=".12"/><path d="M12 16v3m-4 2 4-2 4 2M7 12l3-3 3 2 4-5"/>',
    admin: '<path d="M12 2 3.5 5.5V11Q4 18 12 22q8-4 8.5-11V5.5z" fill="currentColor" fill-opacity=".14"/><path d="m8 12 3 3 5-6"/>',
    students: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.2"/><path d="M5.5 17a3.5 3.5 0 0 1 7 0m2-7h3m-3 4h3"/>',
    quiz: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h5m-5 4 1.5 1.5L17 12"/>',
    vocab: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v13A2.5 2.5 0 0 1 6.5 16H20"/>',
    grammar: '<path d="m12 3 2.1 5.4L20 10.5l-5.9 2.1L12 18l-2.1-5.4L4 10.5l5.9-2.1zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    games: '<path d="M6 8h12a4 4 0 0 1 3.8 5l-1 3.4a2.5 2.5 0 0 1-4.2 1.1L15 16H9l-1.6 1.5a2.5 2.5 0 0 1-4.2-1.1L2.2 13A4 4 0 0 1 6 8zM7 11v4m-2-2h4m7-1h.01M18 14h.01"/>',
    schedule: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3m-3 3h7"/>',
    financial: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4m5-2h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2z"/>',
    'vb-lists': '<path d="M6 4h14v16H6a3 3 0 0 1 0-6h14M6 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3"/><path d="M10 8h6m-6 3h6"/>',
    'grammar-decks': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v13A2.5 2.5 0 0 1 6.5 16H20"/><path d="M9 7h6m-6 3h4"/>',
    'battle-claims': '<path d="m12 3 7 3v5c0 5-3.2 8-7 10-3.8-2-7-5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  };
  const navIcon = (key) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICONS[key] || ''}</svg>`;
  const CLASS_ITEMS = [
    ['students', 'Class Roster'], ['quiz', 'Quizzes'], ['vocab', 'Vocabulary'],
    ['grammar', 'Grammar'], ['games', 'Games'],
  ];
  const ZONE_ITEMS = [
    ['schedule', 'Schedule'], ['financial', 'Financial'],
    ['vb-lists', 'Word Bank'], ['grammar-decks', 'Grammar Bank'], ['battle-claims', 'Battle Claims'],
  ];

  function build() {
    if ($('ts-sidebar')) return;
    const side = document.createElement('aside');
    side.id = 'ts-sidebar';
    side.setAttribute('aria-label', 'Teacher navigation');
    side.innerHTML = `
      <div class="ts-me"><button type="button" class="ts-me-main" data-ts-zone="profile" title="Open teacher profile"><span class="ts-avatar-wrap"><span id="ts-avatar" class="ts-avatar"><span class="ts-avatar-fallback" role="img" aria-label="Teacher avatar loading">🎓</span></span><span id="ts-account-badge" class="ts-account-badge" hidden></span></span><span class="ts-me-info"><strong id="ts-name"></strong><small id="ts-role"></small></span></button></div>
      <div class="ts-switch-wrap"><button type="button" class="ts-switch" data-ts="switch" aria-haspopup="dialog" aria-expanded="false"><span class="ts-switch-label" id="ts-current-school">Schools &amp; classes</span><strong id="ts-current">Choose a class</strong><span aria-hidden="true">⇄</span></button></div>
      <nav class="ts-nav" aria-label="Classroom and teacher navigation">
        <div id="ts-class"><button type="button" class="ts-section-toggle" data-ts-toggle="class" aria-label="Classroom" title="Classroom" aria-expanded="true" aria-controls="ts-class-content"><span class="ts-section-icon" aria-hidden="true">${navIcon('classroom')}</span><b>Classroom</b><span class="ts-chevron" aria-hidden="true">›</span></button><div id="ts-class-content">
        ${CLASS_ITEMS.map(([k, l]) => `<button type="button" class="ts-item" data-ts-class="${k}" aria-label="${l}" title="${l}"><span aria-hidden="true">${navIcon(k)}</span><b>${l}</b></button>`).join('')}</div></div>
        <div id="ts-zone"><button type="button" class="ts-section-toggle" data-ts-toggle="zone" aria-label="Teacher Zone" title="Teacher Zone" aria-expanded="false" aria-controls="ts-zone-content"><span class="ts-section-icon" aria-hidden="true">${navIcon('teacher')}</span><b>Teacher Zone</b><span class="ts-chevron" aria-hidden="true">›</span></button><div id="ts-zone-content" hidden>
        ${ZONE_ITEMS.map(([k, l]) => `<button type="button" class="ts-item" data-ts-zone="${k}" aria-label="${l}" title="${l}"><span aria-hidden="true">${navIcon(k)}</span><b>${l}</b></button>`).join('')}</div></div>
        <div id="ts-admin" hidden><button type="button" class="ts-section-toggle" data-ts-toggle="admin" aria-label="Admin Hub" title="Admin Hub" aria-expanded="false" aria-controls="ts-admin-content"><span class="ts-section-icon" aria-hidden="true">${navIcon('admin')}</span><b>Admin Hub</b><span class="ts-chevron" aria-hidden="true">›</span></button><div id="ts-admin-content" hidden>
        <button type="button" class="ts-item" data-ts="admin-users" aria-label="Users" title="Users"><span aria-hidden="true">${navIcon('students')}</span><b>Users</b></button><button type="button" class="ts-item" data-ts="admin-controls" aria-label="Controls" title="Controls"><span aria-hidden="true">${navIcon('grammar')}</span><b>Controls</b></button><button type="button" class="ts-item" data-ts="admin-analytics" aria-label="Analytics" title="Analytics"><span aria-hidden="true">${navIcon('financial')}</span><b>Analytics</b></button></div></div>
      </nav>
      <button type="button" class="ts-logout" data-ts="logout" title="Log out" aria-label="Log out"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 5H4v14h5M14 8l4 4-4 4M8 12h12"/></svg><span>Log out</span></button>
`;
    const rail = document.createElement('aside');
    rail.id = 'ts-rail';
    rail.setAttribute('aria-label', 'Class tools');
    rail.innerHTML = `
      <button type="button" class="ts-award-go ts-rail-add" id="ts-rail-add">＋ Add student</button>
      <section class="ts-card"><h3>Quick Award</h3><p>Give coins to a student instantly</p>
        <label class="sr-only" for="ts-award-student">Student</label><select id="ts-award-student"></select>
        <div class="ts-amounts">${[10, 50, 100].map((n) => `<button type="button" data-amt="${n}"${n === 10 ? ' class="on"' : ''}>+${n}</button>`).join('')}</div>
        <button type="button" class="ts-award-go" id="ts-award-go">Award coins</button></section>
      <section class="ts-card"><h3>🏆 Top 3 Students</h3><ol id="ts-top3" class="ts-top3"></ol></section>
`;
    document.body.append(side, rail);
    rail.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-ts-streak-close]');
      if (closeBtn) {
        e.preventDefault();
        e.stopPropagation();
        setStreakDismissed(true);
        const streakCards = document.querySelectorAll('.ts-streak, #ts-rail .ts-streak');
        streakCards.forEach(streakCard => {
          streakCard.hidden = true;
          streakCard.setAttribute('hidden', '');
          streakCard.classList.add('hidden');
          streakCard.style.setProperty('display', 'none', 'important');
        });
      }
    });
    // Global fallback listener in case click event bubbles outside rail
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest?.('[data-ts-streak-close]');
      if (closeBtn) {
        e.preventDefault();
        e.stopPropagation();
        setStreakDismissed(true);
        const streakCards = document.querySelectorAll('.ts-streak, #ts-rail .ts-streak');
        streakCards.forEach(streakCard => {
          streakCard.hidden = true;
          streakCard.setAttribute('hidden', '');
          streakCard.classList.add('hidden');
          streakCard.style.setProperty('display', 'none', 'important');
        });
      }
    }, true);
    const sidebarToggle = document.createElement('button');
    sidebarToggle.id = 'ts-sidebar-toggle'; sidebarToggle.type = 'button'; sidebarToggle.setAttribute('aria-controls', 'ts-sidebar');
    sidebarToggle.addEventListener('click', () => toggleSidebar());
    document.body.appendChild(sidebarToggle); applySidebar();

    const railToggle = document.createElement('button');
    railToggle.id = 'ts-rail-toggle'; railToggle.type = 'button'; railToggle.setAttribute('aria-controls', 'ts-rail');
    railToggle.addEventListener('click', () => toggleRail());
    document.body.appendChild(railToggle); applyRail();
    const theme = document.createElement('label');
    theme.id = 'ts-theme-toggle';
    theme.className = 'ts-theme-fireant uiverse-fireant-switch';
    theme.setAttribute('for', 'ts-theme-checkbox');
    theme.setAttribute('role', 'switch');
    theme.setAttribute('aria-checked', String(bright));
    theme.setAttribute('aria-label', bright ? 'Switch to dark mode' : 'Switch to bright mode');
    theme.title = bright ? 'Switch to dark mode' : 'Switch to bright mode';
    theme.innerHTML = '<input id="ts-theme-checkbox" type="checkbox"' + (bright ? ' checked' : '') + ' /><span class="slider"></span><span class="decoration"></span><span class="ts-theme-icon sr-only" aria-hidden="true">' + (bright ? '☀' : '☾') + '</span>';
    const tools = document.createElement('div');
    tools.id = 'ts-sidebar-tools'; tools.className = 'ts-sidebar-tools';
    const notifications = document.createElement('button');
    notifications.type = 'button'; notifications.id = 'ts-notifications-toggle';
    notifications.className = 'ts-notification-button'; notifications.dataset.ts = 'notifications';
    notifications.setAttribute('aria-label', 'Open notifications'); notifications.title = 'Notifications';
    notifications.setAttribute('aria-haspopup', 'dialog'); notifications.setAttribute('aria-expanded', 'false');
    notifications.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><strong id="ts-notification-count" class="ts-notification-count" aria-live="polite" hidden>0</strong>';
    tools.append(theme, notifications);
    side.insertBefore(tools, side.querySelector('.ts-switch-wrap'));
    theme.addEventListener('click', (e) => {
      e.preventDefault();
      setThemeMode(!bright);
    });
    theme.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setThemeMode(!bright);
      }
    });
    applyTheme();
    const chooser = document.createElement('dialog');
    chooser.id = 'ts-chooser';
    chooser.setAttribute('aria-labelledby', 'ts-chooser-title');
    chooser.innerHTML = `<header class="sc-head">
      <h2 id="ts-chooser-title">Schools &amp; classes</h2>
      <button id="fin-top10-btn" type="button" aria-haspopup="dialog" aria-label="Top 10 Players">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/></svg>Top 10
      </button>
      <button type="button" data-ts-close aria-label="Close class chooser">&times;</button>
    </header>
    <div class="sc-tools">
      <select id="sc-school" aria-label="Choose school"></select>
      <label class="sc-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input id="ts-class-search" type="search" aria-label="Search schools or classes" placeholder="Search schools or classes..." autocomplete="off"></label>
    </div>
    <div class="sc-context"><strong id="sc-caption" aria-live="polite"></strong><button id="sc-open" type="button">Open school &#8599;</button></div>
    <div id="ts-class-results"></div>
    <div class="sc-foot"><button type="button" data-ts="schools">Manage schools &amp; classes &#8594;</button></div>`;
    chooser.querySelector('#sc-school').addEventListener('change', e => {
      activeChooserSchool = e.target.value;
      $('ts-class-search').value = '';
      renderClassChoices();
    });
    document.body.appendChild(chooser);
    chooser.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b?.hasAttribute('data-ts-close') || e.target === chooser) return closePop();
      if (b?.id === 'fin-top10-btn') return $('global-leaderboard-trigger').click();
      if (b?.dataset.pickSchool) {
        activeChooserSchool = b.dataset.pickSchool;
        choosingSchool = false;
        renderClassChoices();
        $('ts-class-search').focus();
        return;
      }
      if (b?.dataset.tsGo) { goToClass(b.dataset.tsGo); return; }
      if (b?.dataset.tsSchool) { closePop(); showMainTab('dashboard'); navigateTo('classes', b.dataset.tsSchool); sync(); return; }
      if (b?.dataset.ts === 'schools') { closePop(); showMainTab('dashboard'); navigateTo('schools'); sync(); return; }
    });
    chooser.addEventListener('close', () => document.querySelector('.ts-switch')?.setAttribute('aria-expanded', 'false'));
    $('ts-class-search').addEventListener('input', renderClassChoices);

    side.addEventListener('click', onNav);
    rail.addEventListener('click', onRail);

    ensureDesktopControls();
  }

  function getDesktopBridge() {
    if (window.pokeaymanDesktop) return window.pokeaymanDesktop;
    try {
      if (window.parent && window.parent.pokeaymanDesktop) return window.parent.pokeaymanDesktop;
    } catch (_) {}
    try {
      if (window.top && window.top.pokeaymanDesktop) return window.top.pokeaymanDesktop;
    } catch (_) {}
    return null;
  }

  function isDesktopApp() {
    if (getDesktopBridge()) return true;
    if (typeof navigator !== 'undefined' && navigator.userAgent && navigator.userAgent.includes('PokeAymanApp')) return true;
    try {
      if (new URLSearchParams(window.location.search).get('platform') === 'desktop') return true;
      if (window.parent && new URLSearchParams(window.parent.location.search).get('platform') === 'desktop') return true;
    } catch (_) {}
    return false;
  }

  function ensureDesktopControls() {
    if (!isDesktopApp()) return;

    const isTopLevel = (function() {
      try { return window.top === window; } catch (_) { return false; }
    })();

    // 1. Mount Desktop Windowed Header Bar ONLY if running top-level (top frame handles draggable header if in iframe)
    if (isTopLevel) {
      if (!document.getElementById('ts-desktop-header-bar')) {
        const headerBar = document.createElement('header');
        headerBar.id = 'ts-desktop-header-bar';
        headerBar.className = 'ts-desktop-header-bar';
        headerBar.setAttribute('role', 'banner');
        headerBar.setAttribute('aria-label', 'Window header');
        headerBar.innerHTML = `
          <div class="ts-dh-drag-area">
            <div class="ts-dh-brand">
              <span class="ts-dh-brand-icon">⚡</span>
              <span class="ts-dh-brand-text">PokéAyman</span>
            </div>
          </div>
          <div class="ts-dh-actions">
            <button type="button" class="ts-dh-btn ts-dh-min" id="ts-dh-min" title="Minimize" aria-label="Minimize">
              <span class="ts-dh-btn-symbol">─</span>
            </button>
            <button type="button" class="ts-dh-btn ts-dh-max" id="ts-dh-max" title="Maximize or Restore" aria-label="Maximize or Restore">
              <span class="ts-dh-btn-symbol ts-dh-square-symbol" id="ts-dh-square-icon">🗖</span>
            </button>
            <button data-pk-icon="close" type="button" class="ts-dh-btn ts-dh-close" id="ts-dh-close" title="Close" aria-label="Close">
              <span class="ts-dh-btn-symbol">✕</span>
            </button>
          </div>
        `;
        document.body.prepend(headerBar);

        const minBtn = headerBar.querySelector('#ts-dh-min');
        const maxBtn = headerBar.querySelector('#ts-dh-max');
        const closeBtn = headerBar.querySelector('#ts-dh-close');

        minBtn?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const activeBridge = getDesktopBridge();
          if (activeBridge && typeof activeBridge.minimize === 'function') {
            activeBridge.minimize();
          }
          try { window.postMessage({ type: 'pokeayman:minimize' }, '*'); } catch (_) {}
          try { window.parent?.postMessage({ type: 'pokeayman:minimize' }, '*'); } catch (_) {}
          try { window.top?.postMessage({ type: 'pokeayman:minimize' }, '*'); } catch (_) {}
        });

        maxBtn?.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          const activeBridge = getDesktopBridge();
          if (activeBridge && typeof activeBridge.toggleMaximize === 'function') {
            try {
              const isMax = await activeBridge.toggleMaximize();
              syncMaximizeIcon(isMax);
              return;
            } catch (_) {}
          }
          if (activeBridge && typeof activeBridge.toggleFullscreen === 'function') {
            try {
              const nextFs = await activeBridge.toggleFullscreen();
              syncAllFsState(nextFs);
              return;
            } catch (_) {}
          }
          try {
            window.parent?.postMessage({ type: 'pokeayman:toggle-maximize' }, '*');
          } catch (_) {}
        });

        closeBtn?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const activeBridge = getDesktopBridge();
          if (activeBridge && typeof activeBridge.close === 'function') {
            activeBridge.close();
            return;
          }
          if (activeBridge && typeof activeBridge.quitApp === 'function') {
            activeBridge.quitApp();
            return;
          }
          try {
            window.parent?.postMessage({ type: 'pokeayman:close' }, '*');
          } catch (_) {}
        });
      }
    } else {
      const existingBar = document.getElementById('ts-desktop-header-bar');
      if (existingBar) existingBar.remove();
    }

    // 2. Mount sidebar controls if sidebar is present
    const side = $('ts-sidebar');
    if (!side) return;
    const nav = side.querySelector('.ts-nav');
    if (!nav) return;
    if (document.getElementById('ts-desktop-controls')) return;

    const desktopControls = document.createElement('div');
    desktopControls.id = 'ts-desktop-controls';
    desktopControls.className = 'ts-desktop-controls';
    desktopControls.innerHTML = `
      <button type="button" class="ts-item ts-desktop-fs-btn" id="ts-desktop-fs-btn" title="Toggle Fullscreen (F11)">
        <span aria-hidden="true" class="ts-desktop-fs-icon">🗗</span>
        <span class="ts-desktop-fs-text">Exit Fullscreen</span>
      </button>
      <button type="button" class="ts-item ts-desktop-quit-btn" id="ts-desktop-quit-btn" title="Exit PokéAyman Program">
        <span aria-hidden="true" style="color: #ef4444; font-size: 15px;">⏻</span>
        <span>Exit PokéAyman</span>
      </button>
    `;

    const adminEl = nav.querySelector('#ts-admin');
    if (adminEl && adminEl.nextSibling) {
      nav.insertBefore(desktopControls, adminEl.nextSibling);
    } else {
      nav.appendChild(desktopControls);
    }

    const fsBtn = desktopControls.querySelector('#ts-desktop-fs-btn');
    const quitBtn = desktopControls.querySelector('#ts-desktop-quit-btn');

    function syncMaximizeIcon(isMax) {
      const sq = document.getElementById('ts-dh-square-icon');
      if (sq) {
        sq.textContent = isMax ? '🗗' : '🗖';
      }
    }

    function syncAllFsState(isFs) {
      const fsText = document.querySelector('.ts-desktop-fs-text');
      const fsIcons = document.querySelectorAll('.ts-desktop-fs-icon');
      if (fsText) fsText.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen Mode';
      fsIcons.forEach(ic => {
        ic.textContent = isFs ? '🗗' : '🗖';
      });

      const headerBar = document.getElementById('ts-desktop-header-bar');
      if (headerBar) {
        headerBar.style.display = isFs ? 'none' : 'flex';
      }
      if (isFs) {
        document.body.classList.add('ts-is-fullscreen');
        document.body.classList.remove('ts-is-windowed');
      } else {
        document.body.classList.add('ts-is-windowed');
        document.body.classList.remove('ts-is-fullscreen');
      }
    }

    const bridge = getDesktopBridge();
    if (bridge && typeof bridge.isFullscreen === 'function') {
      bridge.isFullscreen().then(syncAllFsState).catch(() => {});
    }
    if (bridge && typeof bridge.isMaximized === 'function') {
      bridge.isMaximized().then(syncMaximizeIcon).catch(() => {});
    }
    if (bridge && typeof bridge.onFullscreenChange === 'function') {
      bridge.onFullscreenChange(syncAllFsState);
    }
    if (bridge && typeof bridge.onMaximizedChange === 'function') {
      bridge.onMaximizedChange(syncMaximizeIcon);
    }

    window.addEventListener('message', (ev) => {
      if (ev.data?.type === 'pokeayman:fullscreen-status') {
        syncAllFsState(Boolean(ev.data.isFullscreen));
      } else if (ev.data?.type === 'pokeayman:maximized-status') {
        syncMaximizeIcon(Boolean(ev.data.isMaximized));
      }
    });

    try {
      window.parent?.postMessage({ type: 'pokeayman:get-fullscreen' }, '*');
      window.parent?.postMessage({ type: 'pokeayman:get-maximized' }, '*');
    } catch (_) {}

    fsBtn?.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      const activeBridge = getDesktopBridge();
      if (activeBridge && typeof activeBridge.toggleFullscreen === 'function') {
        try {
          const nextFs = await activeBridge.toggleFullscreen();
          syncAllFsState(nextFs);
          return;
        } catch (_) {}
      }
      try {
        window.parent?.postMessage({ type: 'pokeayman:toggle-fullscreen' }, '*');
      } catch (_) {}
    });

    quitBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const activeBridge = getDesktopBridge();
      if (activeBridge && typeof activeBridge.quitApp === 'function') {
        activeBridge.quitApp();
        return;
      }
      try {
        window.parent?.postMessage({ type: 'pokeayman:quit-app' }, '*');
      } catch (_) {}
    });
  }

  function needClass() {
    if (g(() => navClass, null)) return false;
    g(() => showMainTab('dashboard'));
    g(() => toast('Pick a class first'));
    return true;
  }

  function onNav(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tsToggle) {
      const panel = $(b.getAttribute('aria-controls'));
      const open = panel.hidden;
      document.querySelectorAll('#ts-sidebar [data-ts-toggle]').forEach((t) => { const p = $(t.getAttribute('aria-controls')); if (p) p.hidden = true; t.setAttribute('aria-expanded', 'false'); });
      panel.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      document.querySelectorAll('#ts-sidebar .ts-nav [id$="-content"]').forEach((item) => {
        item.style.removeProperty('left');
        item.style.removeProperty('top');
      });
      return;
    }
    const cls = b.dataset.tsClass, zone = b.dataset.tsZone, act = b.dataset.ts;
    if (act === 'switch') return togglePop();
    if (act === 'notifications') { g(() => window.openTeacherNotificationCenter?.(b)); return; }
    if (act === 'admin-users' || act === 'admin-controls' || act === 'admin-analytics') {
      if (!g(() => canAccessAdmin(), false)) return;
      g(() => showMainTab('admin'));
      const sub = act === 'admin-users' ? 'users' : act === 'admin-controls' ? 'controls' : 'analytics';
      document.querySelector(`.admin-sub-tab[data-subtab="${sub}"]`)?.click();
      if (sub === 'analytics') g(() => window.selectAnalyticsSubtab?.());
    }
    if (cls) {
      if (needClass()) return;
      if (cls !== 'students' && !g(() => canManageClass(navSchool, navClass) || canOpenClass(navSchool, navClass), false)) {
        g(() => toast('View only: You do not have access to manage this class.'));
        return;
      }
      if (g(() => activeMainTab) !== 'dashboard') { const s = navSchool, c = navClass; showMainTab('dashboard'); navigateTo('students', s, c); }
      if ($('view-students')?.classList.contains('hidden')) navigateTo('students', navSchool, navClass);
      document.querySelector(`#class-tabs-container [data-classtab="${cls}"]`)?.click();
    } else if (zone === 'leaders') {
      g(() => showMainTab('teacher-zone'));
      $('global-leaderboard-trigger')?.click();
    } else if (zone) {
      const isVocabLists = zone === 'vb-lists';
      if (isVocabLists) window.vbListsMode = 'mine';
      const isGrammarDecks = zone === 'grammar-decks';
      if (isGrammarDecks) window.grammarDecksMode = 'mine';
      g(() => showMainTab('teacher-zone'));
      $(`teacher-zone-${zone}-tab`)?.click();
      if (isVocabLists) g(() => renderTeacherOwnedVocabLists());
      if (isGrammarDecks) g(() => window.renderTeacherOwnedGrammarDecks?.());
    } else if (act === 'schools') { g(() => showMainTab('dashboard')); }
    else if (act === 'admin') { g(() => showMainTab('admin')); }
    else if (act === 'leaders') { $('global-leaderboard-trigger')?.click(); }
    else if (act === 'logout') { clearStreakSession(); ($('header-logout') || $('logout-btn'))?.click(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(sync, 50);
  }

  function formatReadingLevel(rawLevel) {
    if (typeof window.formatReadingLevel === 'function') return window.formatReadingLevel(rawLevel);
    const val = String(rawLevel || '').trim().toLowerCase();
    if (val === 'confident' || val === 'p6' || val === 'advanced') return 'Confident';
    if (val === 'good' || val === 'p5' || val === 'intermediate') return 'Good';
    if (val === 'beginner' || val === 'p4' || val === 'p3' || val === 'p2' || val === 'p1' || val === 'starter') return 'Beginner';
    if (val && /^[a-z]+$/i.test(val)) return val.charAt(0).toUpperCase() + val.slice(1);
    return 'Beginner';
  }

  function myClasses() {
    const all = g(() => allData.filter((r) => r.type === 'class'), []);
    if (g(() => canAccessAdmin(), false)) return all;
    const me = g(() => currentTeacher, '');
    const ac = g(() => getAssignedClasses(me), []), as = g(() => getAssignedSchools(me), []).map((a) => a.assigned_school || a.school_name);
    return all.filter((c) => as.includes(c.school_name) || ac.some((a) => (a.assigned_school || a.school_name) === c.school_name && (a.assigned_class || a.class_name) === c.class_name) || [c.created_by, c.teacher_name, c.assigned_teacher].includes(me) || (typeof window.canOpenClass === 'function' && window.canOpenClass(c.school_name, c.class_name)) || (typeof window.canManageClass === 'function' && window.canManageClass(c.school_name, c.class_name)));
  }
  let activeChooserSchool = '';
  let choosingSchool = false;
  let lastRoster = '', previousRoster = '', rosterOwner = '';
  const rosterMarkup = new WeakMap();
  const classId = c => JSON.stringify([c.school_name, c.class_name]);
  const pinKey = () => 'pokeayman-class-pins:' + g(() => currentTeacher, '');
  function pinnedClasses() {
    const values = g(() => JSON.parse(localStorage.getItem(pinKey())), []);
    return new Set(Array.isArray(values) ? values : []);
  }

  function goToClass(key) {
    const target = myClasses().find(c => classId(c) === key);
    if (!target) {
      if ($('ts-chooser').open) renderClassChoices();
      g(() => toast('Class unavailable'));
      return;
    }
    if ($('ts-chooser').open) closePop();
    switchClass(target.school_name, target.class_name);
    sync();
  }

  function renderRosterNav(hero) {
    const current = JSON.stringify([navSchool, navClass]);
    const owner = pinKey();
    if (owner !== rosterOwner) {
      rosterOwner = owner;
      lastRoster = previousRoster = '';
    }
    if (current !== lastRoster) {
      previousRoster = lastRoster;
      lastRoster = current;
    }
    const classes = new Map(myClasses().map(c => [classId(c), c]));
    const pins = pinnedClasses();
    const previous = classes.get(previousRoster);
    const here = [...classes.values()].filter(c => c.school_name === navSchool)
      .sort((a,b) => a.class_name.localeCompare(b.class_name, undefined, {numeric:true}));
    const multi = [...classes.values()].some(c => c.school_name !== navSchool);
    let bar = $('roster-nav');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'roster-nav';
      bar.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.tsGo) {
          if (button.getAttribute('aria-current') === 'true') return;
          goToClass(button.dataset.tsGo);
          $('roster-nav')?.querySelector('[aria-current="true"]')?.focus({preventScroll:true});
        } else if (button.dataset.action === 'pin') {
          const key = JSON.stringify([navSchool, navClass]);
          const saved = pinnedClasses();
          if (saved.has(key)) saved.delete(key); else saved.add(key);
          try { localStorage.setItem(pinKey(), JSON.stringify([...saved])); }
          catch { g(() => toast('Could not save pinned classes')); return; }
          renderRosterNav($('ts-hero'));
          bar.querySelector('[data-action="pin"]').focus({preventScroll:true});
        } else if (button.dataset.action === 'top') $('global-leaderboard-trigger').click();
        else togglePop(button.dataset.action === 'school');
      });
    }
    if (hero.firstElementChild !== bar) hero.prepend(bar);
    const star = '<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z"/>';
    const icon = (path, filled=false) => `<svg viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const school = icon('<path d="M2 21h20M4 21V9l8-6 8 6v12M9 21v-6h6v6M12 8v3M10.5 9.5h3"/>') + '<span>' + esc(navSchool) + '</span>';
    const html = `<div class="rn-tools">
      ${multi ? '<button type="button" data-action="school" aria-haspopup="dialog">'+school+icon('<path d="m6 9 6 6 6-6"/>')+'</button>' : '<strong>'+school+'</strong>'}
      <button type="button" data-action="find" aria-label="Find class" aria-haspopup="dialog">${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')}<span>Find class</span></button>
      <button type="button" data-action="top" aria-haspopup="dialog">${icon('<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/>')}Top 10</button>
    </div>
    <div class="rn-tabs" role="group" aria-label="Classes in ${esc(navSchool)}">${here.map(c => {
      const key = classId(c);
      return `<button type="button" data-ts-go="${esc(key)}" aria-current="${key===current}">${pins.has(key)?icon(star,true):''}${esc(c.class_name)}</button>`;
    }).join('')}</div>
    <div class="rn-shortcuts">
      ${previous ? `<button type="button" data-ts-go="${esc(previousRoster)}">${icon('<path d="M3 8h17l-4-4M21 16H4l4 4"/>')}Back to ${previous.school_name===navSchool?'':esc(previous.school_name)+' / '}${esc(previous.class_name)}</button>` : ''}
      <button type="button" data-action="pin" aria-pressed="${pins.has(current)}">${icon(star,pins.has(current))}${pins.has(current)?'Pinned':'Pin class'}</button>
    </div>`;
    if (rosterMarkup.get(bar) === html) return;
    rosterMarkup.set(bar, html);
    bar.innerHTML = html;
    const tabs = bar.querySelector('.rn-tabs');
    const active = tabs.querySelector('[aria-current="true"]');
    if (active) tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
  }

  function togglePop(schoolsOnly = false) {
    choosingSchool = schoolsOnly;
    const pop = $('ts-chooser'), btn = document.querySelector('.ts-switch');
    if (pop.open) return closePop();
    $('ts-class-search').value = '';
    const classes = myClasses();
    const allSchools = [...new Set(classes.map((c) => c.school_name))].sort();
    const curSchool = g(() => navSchool, '');
    activeChooserSchool = (allSchools.includes(curSchool) ? curSchool : allSchools[0]) || '';
    renderClassChoices();
    pop.showModal();
    btn?.setAttribute('aria-expanded', 'true');
    if (choosingSchool) $('ts-class-results').querySelector('[data-pick-school]')?.focus();
    else $('ts-class-search').focus();
  }

  function renderClassChoices() {
    const query = $('ts-class-search').value.trim().toLocaleLowerCase();
    const seen = new Set();
    const classes = myClasses().filter((c) => {
      const key = JSON.stringify([c.school_name, c.class_name]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const allSchools = [...new Set(classes.map((c) => c.school_name))].sort();
    if (!activeChooserSchool || !allSchools.includes(activeChooserSchool)) {
      activeChooserSchool = allSchools[0] || '';
    }

    const picker = $('sc-school');
    $('ts-chooser-title').textContent = choosingSchool && !query ? 'Choose school' : 'Schools & classes';
    if (choosingSchool && !query) {
      picker.hidden = true;
      $('sc-open').hidden = true;
      $('sc-caption').textContent = 'Schools';
      $('ts-class-results').innerHTML = allSchools.map(sc => {
        const n = classes.filter(c => c.school_name === sc).length;
        return `<button type="button" class="sc-row" data-pick-school="${esc(sc)}" aria-current="${sc===activeChooserSchool}"><span class="sc-name">${esc(sc)}</span><span class="sc-size">${n} ${n===1?'class':'classes'}</span><span class="sc-arrow">&#8250;</span></button>`;
      }).join('');
      return;
    }
    picker.hidden = allSchools.length < 2;
    if (!picker.hidden && !query) {
      picker.replaceChildren(...allSchools.map(name => new Option(name, name, false, name === activeChooserSchool)));
    }
    const visible = classes.filter(c => query
      ? (c.school_name + ' ' + c.class_name).toLocaleLowerCase().includes(query)
      : c.school_name === activeChooserSchool
    ).sort((a,b) => a.class_name.localeCompare(b.class_name, undefined, {numeric:true}));
    const count = visible.length;
    $('sc-caption').textContent = query ? count + (count === 1 ? ' result' : ' results')
      : (activeChooserSchool || 'Schools') + ' \u00b7 ' + count + (count === 1 ? ' class' : ' classes');
    $('sc-open').hidden = !!query || !activeChooserSchool;
    $('sc-open').dataset.tsSchool = activeChooserSchool;
    const results = $('ts-class-results');
    const pins = pinnedClasses();
    results.replaceChildren();
    if (!query && pins.size) {
      const shortcuts = document.createElement('div');
      shortcuts.className = 'rn-pins';
      for (const c of classes.filter(c => pins.has(classId(c)))) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.tsGo = classId(c);
        b.textContent = '★ ' + (c.school_name === activeChooserSchool ? '' : c.school_name + ' / ') + c.class_name;
        shortcuts.append(b);
      }
      if (shortcuts.childElementCount) results.append(shortcuts);
    }
    results.insertAdjacentHTML('beforeend', visible.map(c => {
      const n = g(() => getStudents(c.school_name, c.class_name).length, 0);
      const current = c.school_name === g(() => navSchool, '') && c.class_name === g(() => navClass, '');
      const level = formatReadingLevel(c.class_level || c.reading_level);
      return `<button type="button" class="sc-row" data-ts-go="${esc(JSON.stringify([c.school_name, c.class_name]))}" aria-current="${current}">
        <span class="sc-name">${esc(c.class_name)}${query ? '<small>' + esc(c.school_name) + '</small>' : ''}</span>
        <span class="sc-level">${esc(level)}</span>
        <span class="sc-size">${n} ${n === 1 ? 'student' : 'students'}</span>
        <span class="sc-arrow" aria-hidden="true">${current ? '&#10003;' : '&#8250;'}</span>
      </button>`;
    }).join('') || '<p class="sc-empty">' + (query ? 'No matching schools or classes.' : 'No classes available yet.') + '</p>');
    results.scrollTop = 0;
  }
  function closePop() { $('ts-chooser')?.close(); document.querySelector('.ts-switch')?.setAttribute('aria-expanded', 'false'); }
  function switchClass(sc, cl) {
    const keep = document.querySelector('#class-tabs-container .class-view-tab[class*="-active"]:not([class*="inactive"])')?.dataset.classtab || 'students';
    if (g(() => activeMainTab) !== 'dashboard') g(() => showMainTab('dashboard'));
    g(() => navigateTo('students', sc, cl));
    document.querySelector(`#class-tabs-container [data-classtab="${keep}"]`)?.click();
  }

  /* ---- Unified class stage: hero banner + quick +/-10 on cards ---- */
  function hero(list = g(() => getStudents(navSchool, navClass), [])) {
    const sub = $('class-subtab-students'); if (!sub) return;
    let h = $('ts-hero');
    if (!h) {
      h = document.createElement('section'); h.id = 'ts-hero'; h.className = 'ts-hero';
      h.innerHTML = `<div class="ts-hero-text"><h2 id="ts-hero-title"></h2><p id="ts-hero-school"></p>
        <div class="ts-chips"><span class="ts-chip"><b id="ts-hero-count">0</b><small>Students</small></span><span class="ts-chip"><b id="ts-hero-coins">0</b><small>Total coins</small></span><span class="ts-chip" id="ts-hero-teacher-chip" hidden><b id="ts-hero-teacher"></b><small>Teachers</small></span></div></div>
        <div class="ts-hero-actions"><button type="button" class="ts-btn ghost" data-hero="gift">Gift whole class</button><button type="button" class="ts-btn" data-hero="add">＋ Add student</button></div>`;
      sub.prepend(h);
      h.querySelectorAll('[data-hero]').forEach(button => button.addEventListener('click', onHero));
    }
    renderRosterNav(h);
    const set = (id, v) => { const el = $(id); if (el.textContent !== v) el.textContent = v; };
    set('ts-hero-title', g(() => navClass, '') || ''); set('ts-hero-school', g(() => navSchool, '') || '');
    set('ts-hero-count', String(list.length));
    {
      const names = g(() => window.getClassTeacherNames(navSchool, navClass), []) || [];
      const chip = $('ts-hero-teacher-chip');
      const canManageAssignments = g(() => window.canManageSchool?.(navSchool) || window.isAymanTeacher?.(), false);
      if (chip) {
        chip.hidden = !names.length;
        chip.classList.toggle('ts-chip-clickable', canManageAssignments);
        chip.title = canManageAssignments ? 'Click to assign teachers to this class' : 'Class teachers';
        chip.onclick = canManageAssignments ? () => g(() => window.openAssignClassTeachersModal?.(navSchool, navClass)) : null;
        const html = names.map(n => {
          const src = g(() => window.classTeacherAvatarFor(n), '');
          return (src ? `<img class="class-teacher-avatar" src="${esc(src)}" alt="">` : '🎓 ') + 'TR. ' + esc(n);
        }).join(', ');
        const el = $('ts-hero-teacher');
        if (el.innerHTML !== html) el.innerHTML = html + (canManageAssignments ? ' <span class="ts-chip-edit-icon" style="font-size:10px;opacity:.7">✎</span>' : '');
      }
    }
    set('ts-hero-coins', list.reduce((a, s) => a + (Number(s.coins) || 0), 0).toLocaleString());
  }
  function onHero(e) {
    const b = e.target.closest('[data-hero],[data-ts-add-student]'); if (!b) return;
    if (!g(() => canManageClass(navSchool, navClass) || canOpenClass(navSchool, navClass), false)) {
      e.preventDefault();
      g(() => toast('View only: You do not have access to manage this class.'));
      return;
    }
    if (b.dataset.tsAddStudent !== undefined) { e.preventDefault(); return openHeroActionDialog('add', b); }
    e.preventDefault();
    openHeroActionDialog(b.dataset.hero, b);
  }
  function openHeroActionDialog(action, trigger) {
    if (!g(() => canManageClass(navSchool, navClass) || canOpenClass(navSchool, navClass), false)) {
      g(() => toast('View only: You do not have access to manage this class.'));
      return;
    }
    let dialog = $('ts-hero-action-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ts-hero-action-dialog';
      dialog.className = 'ts-action-dialog';
      document.body.appendChild(dialog);
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
      dialog.addEventListener('close', () => dialog._trigger?.focus({ preventScroll:true }));
      dialog.addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.target;
        const source = form.elements.namedItem('value');
        if (form.dataset.action === 'gift') {
          const val = Number(source?.value);
          if (isNaN(val) || val < 1 || val > 1000) {
            form.reportValidity();
            return;
          }
        } else if (!form.reportValidity()) {
          return;
        }
        const targetId = form.dataset.action === 'add' ? 'add-student-form' : 'gift-all-form';
        const target = $(form.dataset.action === 'add' ? 'new-student-name' : 'gift-all-amount');
        if (!target || !source) return;
        target.value = source.value.trim();
        dialog.close();
        submit($(targetId));
      });
    }
    const add = action === 'add';
    dialog._trigger = trigger;
    dialog.innerHTML = `<form class="ts-action-dialog-form" data-action="${add ? 'add' : 'gift'}">
      <header><div><p class="ts-action-kicker">${add ? 'CLASS ROSTER' : 'CLASS REWARD'}</p><h2>${add ? 'Add a student' : 'Gift the whole class'}</h2></div><button data-pk-icon="close" title="Close" class="ts-action-close" type="button" aria-label="Close">×</button></header>
      <p class="ts-action-copy">${add ? 'Add a student to the currently selected class.' : 'Give the same number of coins to every student in this class.'}</p>
      <label for="ts-action-value">${add ? 'Student name' : 'Coins per student'}</label>
      <input id="ts-action-value" name="value" type="${add ? 'text' : 'number'}" ${add ? 'maxlength="80" autocomplete="off" placeholder="Student name" required' : 'min="0" max="1000" step="5" value="10" required'}>
      <footer><button type="button" class="ts-action-cancel">Cancel</button><button type="submit" class="ts-action-confirm">${add ? 'Add student' : 'Gift coins'}</button></footer>
    </form>`;
    dialog.querySelector('.ts-action-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('.ts-action-cancel').addEventListener('click', () => dialog.close());
    if (!dialog.open) dialog.showModal();
    const valInput = dialog.querySelector('[name="value"]');
    if (!add && valInput) {
      valInput.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const delta = e.key === 'ArrowUp' ? 5 : -5;
          const raw = valInput.value.trim();
          let current = (raw === '' || isNaN(Number(raw))) ? (delta > 0 ? 5 : 0) : Number(raw);
          let next = Math.max(0, Math.min(1000, current + delta));
          valInput.value = next;
          valInput.dispatchEvent(new Event('input', { bubbles: true }));
          valInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
    valInput?.focus();
  }
  const submit = (f) => f && (f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })));
  function cardButtons() {
    document.querySelectorAll('#students-list > .trainer-student-card').forEach((card) => {
      if (card.querySelector('.ts-quick') || !card.querySelector('.student-roster-edit')) return;
      const q = document.createElement('div'); q.className = 'ts-quick';
      q.innerHTML = `<button type="button" class="minus" data-q="-10" aria-label="Take 10 coins">−10</button><button type="button" class="plus" data-q="10" aria-label="Give 10 coins">+10</button>`;
      card.appendChild(q);
    });
  }
  let busy = false;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.ts-quick button'); if (!b) return;
    e.stopPropagation(); if (busy) return;
    const card = b.closest('.trainer-student-card'), name = card.dataset.studentName && card.querySelector('.student-roster-name')?.textContent;
    busy = true;
    try {
      if (b.dataset.q === '10') {
        const sel = $('award-student'); sel.value = name; $('award-amount').value = 10; submit($('award-form'));
      } else {
        const latest = g(() => getStudentRecordByStableId(card.dataset.studentId), null); if (!latest) return;
        const optimistic = { ...latest, coins: Math.max(0, (Number(latest.coins) || 0) - 10) };
        allData = allData.map((r) => r.__backendId === latest.__backendId ? optimistic : r);
        g(() => renderStudentDashboard());
        g(() => playTransactionSound('deduction')); g(() => showStudentAwardCelebration(optimistic, -10));
        persistCanonicalStudentPatch(latest.__backendId, { coins: optimistic.coins }, 'Could not save.').then((saved) => {
          if (!saved) { allData = allData.map((r) => r.__backendId === latest.__backendId ? latest : r); g(() => renderStudentDashboard()); g(() => toast('Could not save the deduction.')); return; }
          logCredit('-10 coins', -10, saved.student_name);
        });
      }
    } finally { setTimeout(() => { busy = false; }, 400); }
  }, true);

  let amount = 10;
  function onRail(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.amt) { amount = +b.dataset.amt; b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.tsClass) return onNav(e);
    if (b.id === 'ts-rail-add') {
      if (!g(() => canManageClass(navSchool, navClass) || canOpenClass(navSchool, navClass), false)) {
        g(() => toast('View only: You do not have access to manage this class.'));
        return;
      }
      openHeroActionDialog('add', b);
      return;
    }
    if (b.id === 'ts-box-open') { g(() => window.openTeacherSurpriseBox()); return; }
    if (b.id === 'ts-award-go') {
      const sel = $('award-student'), amt = $('award-amount'), form = $('award-form');
      const pick = $('ts-award-student').value;
      if (!g(() => canManageClass(navSchool, navClass), false)) { g(() => toast('Quick Award is available only for classes you manage.')); return; }
      if (!sel || !amt || !form || !pick) { g(() => toast('Pick a student first')); return; }
      if (![...sel.options].some(option => option.value === pick)) sel.add(new Option(pick, pick));
      sel.value = pick; amt.value = amount;
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  }

  window.pokeaymanOpenAddStudent = (t) => openHeroActionDialog('add', t);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ts-add-student]'); if (b) { e.preventDefault(); openHeroActionDialog('add', b); } });
  let lastOpts = '', lastTop = '', lastClassKey = '';
  let lastClassData = null;
  let lastSidebarMainTab = null;
  function sync() {
    const app = $('app-screen');
    const on = !!app && !app.classList.contains('hidden') && g(() => currentRole) === 'teacher';
    document.body.classList.toggle('ts-on', on);
    if (!on) return;
    build();
    const tab = g(() => activeMainTab, 'dashboard');
    const inClass = tab === 'dashboard' && [...document.querySelectorAll('[id="view-students"]')].some(v => !v.classList.contains('hidden') && v.getClientRects().length) && g(() => navClass, null);
    const isClassViewOnly = !!inClass && !g(() => canManageClass(navSchool, navClass) || canOpenClass(navSchool, navClass), false);
    document.body.classList.toggle('ts-rail-on', !!inClass);
    // In the expanded sidebar, keep the current main section open. In compact
    // mode, the user opens one main section at a time and its icons sit below it.
    if (isDesktopView() && !collapsed && lastSidebarMainTab !== tab) {
      const activeSection = tab === 'teacher-zone' ? 'zone' : tab === 'admin' ? 'admin' : 'class';
      ['class', 'zone', 'admin'].forEach((section) => {
        const toggle = document.querySelector(`[data-ts-toggle="${section}"]`);
        const panel = $(toggle?.getAttribute('aria-controls'));
        const open = section === activeSection && !(section === 'zone' && $('ts-zone')?.hidden) && !(section === 'admin' && $('ts-admin')?.hidden);
        if (panel) panel.hidden = !open;
        if (toggle) toggle.setAttribute('aria-expanded', String(open));
      });
      lastSidebarMainTab = tab;
    }
    applySidebar();
    applyRail();
    $('ts-current').textContent = g(() => navClass, null) || 'Choose a class';
    $('ts-current-school').textContent = g(() => navSchool, null) || 'Schools & classes';

    const activeClassTab = document.querySelector('#class-tabs-container .class-view-tab[class*="-active"]:not([class*="inactive"])')?.dataset.classtab;
    const zoneTab = document.querySelector('.teacher-zone-tab[aria-selected="true"]')?.id?.replace(/^teacher-zone-|-tab$/g, '');
    document.querySelectorAll('#ts-sidebar .ts-item, #ts-sidebar .ts-switch').forEach((b) => {
      let a = false;
      if (b.dataset.tsClass) {
        a = !!inClass && activeClassTab === b.dataset.tsClass;
        b.style.display = (isClassViewOnly && b.dataset.tsClass !== 'students') ? 'none' : '';
      }
      else if (b.dataset.tsZone === 'vb-lists') a = tab === 'teacher-zone' && zoneTab === 'vb-lists';
      else if (b.dataset.tsZone) a = tab === 'teacher-zone' && zoneTab === b.dataset.tsZone;
      else if (b.dataset.ts === 'admin-users') a = tab === 'admin' && document.querySelector('.admin-sub-tab[data-subtab="users"]')?.classList.contains('admin-sub-tab-active');
      else if (b.dataset.ts === 'admin-controls') a = tab === 'admin' && document.querySelector('.admin-sub-tab[data-subtab="controls"]')?.classList.contains('admin-sub-tab-active');
      else if (b.dataset.ts === 'admin-analytics') a = tab === 'admin' && document.querySelector('.admin-sub-tab[data-subtab="analytics"]')?.classList.contains('admin-sub-tab-active');
      else if (b.dataset.ts === 'admin') a = tab === 'admin';
      else if (b.dataset.ts === 'schools') a = tab === 'dashboard' && !inClass;
      b.classList.toggle('active', a);
      if (b.dataset.tsClass) b.classList.toggle('dim', !g(() => navClass, null));
    });
    $('ts-zone').hidden = !g(() => canAccessTeacherZone(), false);
    $('ts-admin').hidden = !g(() => canAccessAdmin(), false);
    document.querySelector('[data-ts-toggle="zone"]').classList.toggle('current', tab === 'teacher-zone');
    document.querySelector('[data-ts-toggle="admin"]').classList.toggle('current', tab === 'admin');
    ['financial'].forEach((k) => {
      const src = $(`teacher-zone-${k}-tab`);
      const hide = !src || src.classList.contains('hidden') || src.style.display === 'none';
      const el = document.querySelector(`[data-ts-zone="${k}"]`);
      if (el) el.hidden = hide;
    });

    const activeName = g(() => currentTeacher, '') || $('logged-in-name-nav')?.textContent || 'Teacher';
    $('ts-name').textContent = activeName;
    $('ts-name').title = activeName;
    const accountBadge = $('ts-account-badge');
    const role = g(() => window.getEffectiveTeacherRole?.(), 'teacher');
    const roleTitle = g(() => window.getEffectiveTeacherRoleTitle?.(), 'Teacher');
    const isAdmin = role === 'admin';
    const isSchoolManager = role === 'school_manager';
    const streakCards = document.querySelectorAll('.ts-streak, #ts-rail .ts-streak');
    streakCards.forEach(streakCard => { streakCard.hidden = true; streakCard.setAttribute('hidden', ''); streakCard.classList.add('hidden'); streakCard.style.setProperty('display', 'none', 'important'); });
    const streakCard = null;
    if (streakCard) {
      const shouldHide = isAdmin || isStreakDismissed();
      streakCard.hidden = shouldHide;
      if (shouldHide) {
        streakCard.setAttribute('hidden', '');
        streakCard.classList.add('hidden');
        streakCard.style.setProperty('display', 'none', 'important');
      } else {
        streakCard.removeAttribute('hidden');
        streakCard.classList.remove('hidden');
        streakCard.style.removeProperty('display');
      }
    }
    const isPro = g(() => findMyTeacherRecord()?.teacher_pro === true, false);
    accountBadge.textContent = isAdmin ? 'ADMIN' : (isSchoolManager ? 'MANAGER' : (isPro ? 'PRO' : 'TEACHER'));
    accountBadge.hidden = !isAdmin && !isSchoolManager && !isPro;
    accountBadge.classList.toggle('is-admin', isAdmin);
    accountBadge.classList.toggle('is-school-manager', isSchoolManager);
    const credits = $('credit-balance-nav')?.textContent?.trim();
    // The avatar badge already shows the account role, so the line under the
    // name only carries the credit balance instead of repeating "Admin"/"Teacher".
    const tsRoleEl = $('ts-role');
    tsRoleEl.textContent = credits ? `${credits} credits` : '';
    tsRoleEl.hidden = !tsRoleEl.textContent;
    const unread = g(() => window.teacherUnreadNotificationCount?.(), 0) || 0;
    $('ts-notification-count').textContent = unread > 99 ? '99+' : String(unread);
    $('ts-notification-count').hidden = unread === 0;
    document.querySelector('[data-ts="notifications"]')?.setAttribute('aria-label', unread ? `Open notifications, ${unread} unread` : 'Open notifications');
      const st = g(() => window.teacherStreakState(), null);
      if (st && $('ts-streak-dots')) {
        const dots = Array.from({ length: 7 }, (_, i) => `<span class="${i < st.count ? 'on' : ''}">${i + 1}</span>`).join('');
        if ($('ts-streak-dots').innerHTML !== dots) $('ts-streak-dots').innerHTML = dots;
        const txt = st.boxes > 0 ? `You have ${st.boxes} Streak Box${st.boxes > 1 ? 'es' : ''} to open!` : `${7 - st.count} more day${7 - st.count === 1 ? '' : 's'} to unlock a Streak Box`;
        if ($('ts-streak-text') && $('ts-streak-text').textContent !== txt) $('ts-streak-text').textContent = txt;
        if ($('ts-box-open')) {
          $('ts-box-open').textContent = st.boxes > 0 ? `🎁 Open Streak Box${st.boxes > 1 ? ` (${st.boxes})` : ''}` : 'No Streak Boxes Ready';
          $('ts-box-open').disabled = st.boxes < 1;
          $('ts-box-open').classList.toggle('ready', st.boxes > 0);
        }
      }
    if (inClass) {
      document.querySelectorAll('#students-list .ts-quick').forEach((q) => q.remove());
      const classKey = JSON.stringify([pinKey(), navSchool, navClass]);
      const students = g(() => getStudents(navSchool, navClass), []) || [];
      const rosterStudents = students.length ? students : [...document.querySelectorAll('#students-list > .trainer-student-card[data-student-id]')]
        .map(card => g(() => allData.find(row => row.__backendId === card.dataset.studentId), null) || { student_name: card.dataset.studentName, coins: Number(card.querySelector('[class*="coin"]')?.textContent.replace(/\D/g, '')) || 0 })
        .filter(Boolean);
      if (allData !== lastClassData || classKey !== lastClassKey || !$('ts-hero')?.isConnected || $('ts-hero')?.parentElement !== $('class-subtab-students')) {
        hero(students);
        lastClassData = allData;
        lastClassKey = classKey;
      }
      const heroActions = document.querySelector('#ts-hero .ts-hero-actions');
      if (heroActions) heroActions.style.display = isClassViewOnly ? 'none' : '';
      const railAdd = $('ts-rail-add');
      if (railAdd) railAdd.style.display = isClassViewOnly ? 'none' : '';
      const quickAwardSection = $('ts-award-go')?.closest('section');
      if (quickAwardSection) quickAwardSection.style.display = isClassViewOnly ? 'none' : '';
      const list = rosterStudents.slice().sort((a, b) => (Number(b.coins) || 0) - (Number(a.coins) || 0) || String(a.student_name || '').localeCompare(String(b.student_name || ''))).slice(0, 3);
      const topHtml = list.map((s, i) => `<li class="m${i + 1}"><span class="ts-medal">${i + 1}</span><span><strong>${esc(s.student_name)}</strong><small>🪙 ${Number(s.coins || 0).toLocaleString()} coins</small></span></li>`).join('') || '<li class="ts-empty">No students yet</li>';
      if (topHtml !== lastTop) { $('ts-top3').innerHTML = topHtml; lastTop = topHtml; }
      const optionsHtml = '<option value="">Choose a student</option>' + rosterStudents.map(student => `<option value="${esc(student.student_name)}">${esc(student.student_name)}</option>`).join('');
      const sidebarSelect = $('ts-award-student');
      if (optionsHtml !== lastOpts || !sidebarSelect.options.length) {
        const keep = sidebarSelect.value;
        sidebarSelect.innerHTML = optionsHtml;
        if (keep && [...sidebarSelect.options].some(option => option.value === keep)) sidebarSelect.value = keep;
        lastOpts = optionsHtml;
      }
      const canAward = g(() => canManageClass(navSchool, navClass), false);
      sidebarSelect.disabled = !canAward || !rosterStudents.length;
      document.querySelectorAll('#ts-rail .ts-amounts button').forEach(button => { button.disabled = !canAward; });
      $('ts-award-go').disabled = !canAward || !rosterStudents.length;
    } else {
      document.querySelectorAll('#ts-sidebar [data-ts-class]').forEach((b) => { b.style.display = ''; });
      const railAdd = $('ts-rail-add');
      if (railAdd) railAdd.style.display = '';
      const quickAwardSection = $('ts-award-go')?.closest('section');
      if (quickAwardSection) quickAwardSection.style.display = '';
    }

    ensureDesktopControls();
  }

  // Tablet/phone: bottom tab bar; the sidebar shows the current section's tools as a strip above it.
  const mq = window.matchMedia('(max-width: 1024px)');
  let meOpen = false;
  function syncAvatar() {
    const host = $('ts-avatar'); if (!host) return;
    const sourceAvatar = $('teacher-account-avatar')?.querySelector('img');
    const avatarRecord = g(() => isAymanTeacher() ? getAdminTeacherRecord() : findMyTeacherRecord(), null) || g(() => findMyTeacherRecord(), null);
    const avatarValue = avatarRecord?.teacher_avatar || (Number(avatarRecord?.avatar_pokemon_id) > 0 ? avatarRecord.avatar_pokemon_id : '');
    const avatarSrc = g(() => teacherAvatarSrc(avatarValue), '') || sourceAvatar?.currentSrc || sourceAvatar?.src || '';
    const avatarUrl = avatarSrc ? g(() => new URL(avatarSrc, document.baseURI).href, '') : '';
    const avatarAlt = avatarRecord?.teacher_name ? `${avatarRecord.teacher_name}'s avatar` : (sourceAvatar?.alt || 'Teacher avatar');
    if (avatarUrl && avatarUrl !== failedAvatarSrc) {
      const currentAvatar = host.querySelector('img');
      if (currentAvatar?.src !== avatarUrl) {
        failedAvatarSrc = '';
        host.innerHTML = `<img src="${esc(avatarUrl)}" alt="${esc(avatarAlt)}">`;
        host.querySelector('img')?.addEventListener('error', () => { failedAvatarSrc = avatarUrl; syncAvatar(); }, { once: true });
      }
    } else if (!host.querySelector('.ts-avatar-fallback')) {
      host.innerHTML = '<span class="ts-avatar-fallback" role="img" aria-label="Teacher avatar unavailable">🎓</span>';
    }
  }
  function closeSheet() { meOpen = false; syncBottom(); }
  function buildBottom() {
    if ($('ts-bottom') || !$('ts-sidebar')) return;
    const bar = document.createElement('nav');
    bar.id = 'ts-bottom'; bar.setAttribute('aria-label', 'Teacher navigation');
    const icons = {
      class: '<svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
      switch: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 7m1 2a6 6 0 0 1 4.5 6"/></svg>',
      zone: '<svg viewBox="0 0 24 24"><path d="M4 21V5l8-3 8 3v16M2 21h20M9 8h2m2 0h2m-6 4h2m2 0h2m-6 4h2m2 0h2"/></svg>',
      admin: '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></svg>',
      theme: bright ? '<svg viewBox="0 0 24 24"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13z"/></svg>' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
    };
    bar.innerHTML = [['class', icons.class, 'Home'], ['switch', icons.switch, 'Classes'], ['zone', icons.zone, 'Zone'], ['admin', icons.admin, 'Admin'], ['me', '', 'Me']]
      .map(([k, i, l]) => `<button type="button" data-tsb="${k}"><span class="tsb-ic" aria-hidden="true">${i}</span><span class="tsb-l">${l}</span></button>`).join('') +
      `<button type="button" data-tsb="theme" role="switch" aria-checked="${bright}" aria-label="${bright ? 'Switch to dark mode' : 'Switch to bright mode'}" title="${bright ? 'Switch to dark mode' : 'Switch to bright mode'}"><span class="tsb-ic" aria-hidden="true">${icons.theme}</span><span class="tsb-l">${bright ? 'Dark' : 'Bright'}</span></button>`;
    const scrim = document.createElement('div'); scrim.id = 'ts-sheet-scrim';
    document.body.append(scrim, bar);
    scrim.addEventListener('click', closeSheet);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tsb]'); if (!b) return;
      const k = b.dataset.tsb;
      if (k === 'theme') {
        setThemeMode(!bright);
        return;
      }
      meOpen = k === 'me' ? !meOpen : false;
      if (k === 'switch') togglePop();
      else if (k === 'class') { if (!needClass()) { const s = navSchool, c = navClass; g(() => showMainTab('dashboard')); g(() => navigateTo('students', s, c)); } }
      else if (k === 'zone') { g(() => showMainTab('teacher-zone')); }
      else if (k === 'admin') { g(() => showMainTab('admin')); }
      syncBottom();
    });
    $('ts-sidebar').addEventListener('click', (e) => { if (mq.matches && e.target.closest('.ts-logout')) meOpen = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && meOpen) closeSheet(); });
  }
  function syncBottom() {
    if (document.body.classList.contains('ts-on') && !$('ts-sidebar')) build();
    buildBottom();
    const bar = $('ts-bottom'); if (!bar) return;
    bar.querySelector('[data-tsb="admin"]').hidden = !g(() => canAccessAdmin(), false);
    bar.querySelector('[data-tsb="zone"]').hidden = !g(() => canAccessTeacherZone(), false);
    const visibleItems = [...bar.querySelectorAll('[data-tsb]')].filter((button) => !button.hidden).length;
    bar.style.gridTemplateColumns = `repeat(${visibleItems}, minmax(0, 1fr))`;
    const tab = g(() => activeMainTab, 'dashboard');
    const sec = meOpen ? 'me' : ({ dashboard: 'class', 'teacher-zone': 'zone', admin: 'admin' }[tab] || 'class');
    if (document.body.dataset.tsSheet !== sec) document.body.dataset.tsSheet = sec;
    bar.querySelectorAll('[data-tsb]').forEach((b) => { const on = b.dataset.tsb === sec; b.classList.toggle('current', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    const av = $('ts-avatar')?.innerHTML;
    const me = bar.querySelector('[data-tsb="me"] .tsb-ic');
    if (av && me.innerHTML !== av) me.innerHTML = av;
    if (mq.matches && meOpen) document.body.style.setProperty('--ts-me-height', `${$('ts-sidebar').getBoundingClientRect().height}px`);
  }

  function refreshShell() {
    try { sync(); } catch (error) { console.error('Teacher sidebar refresh failed:', error); }
    try { syncAvatar(); } catch (error) { console.error('Teacher avatar refresh failed:', error); }
    try { syncBottom(); } catch (error) { console.error('Teacher navigation refresh failed:', error); }
  }
  window.pokeaymanRefreshTeacherShell = refreshShell;
  function start() {
    const studentToggle = $('student-theme-toggle');
    studentToggle?.addEventListener('click', (e) => {
      e.preventDefault();
      setThemeMode(!bright);
    });
    studentToggle?.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setThemeMode(!bright);
      }
    });
    refreshShell(); setInterval(refreshShell, 700); window.addEventListener('resize', refreshShell, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
