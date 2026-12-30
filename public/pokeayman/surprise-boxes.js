/* Surprise Boxes (Baamboozle-style) game module: setup modal and board gameplay */
(function () {
  const baamboozlePowerUps = ['Star','Steal','Rocket','Bomb','Swap','Gift','Trap'];
  window.baamboozlePowerUps = baamboozlePowerUps;

  const formatBaamScoreDelta = (text) => String(text || '')
    .replace(/(\+\d+)/g, '<span class="baam-num-plus">$1</span>')
    .replace(/([−-]\d+)/g, '<span class="baam-num-minus">$1</span>');
  window.formatBaamScoreDelta = formatBaamScoreDelta;

  const BAAM_POWER_INFO = {
    Star:   { name: 'Star Boost',   emoji: '⭐', desc: '+25 points for you!' },
    Steal:  { name: 'Zap Steal',    emoji: '⚡', desc: 'Take up to 15 points from the top opponent.' },
    Rocket: { name: 'Rocket Blast', emoji: '🚀', desc: 'Move 5 points ahead of the highest score.' },
    Bomb:   { name: 'Mega Bomb',    emoji: '💣', desc: 'Lose up to 20 points.' },
    Swap:   { name: 'Score Swap',   emoji: '🔄', desc: 'Trade scores with the top opponent.' },
    Gift:   { name: 'Mystery Gift', emoji: '🎁', desc: 'Each opponent gets 10 points.' },
    Trap:   { name: 'Sticky Trap',  emoji: '🕸️', desc: 'Trapped! No points this turn.' }
  };
  window.BAAM_POWER_INFO = BAAM_POWER_INFO;

  // Silhouettes share a beveled finish, with a separate color for each effect.
  const powerArt = {
    Star: ['#ffce52', '<path d="M50 5 64 33 96 38 73 60 79 92 50 77 21 92 27 60 4 38 36 33Z"/><path fill="#fff9" d="M50 5V51L4 38 36 33Z"/>'],
    Steal: ['#ffcf53', '<path d="M49 5H85L59 40H83L21 96 39 55H16Z"/><path fill="#fff9" d="M49 5H85L44 46 16 55Z"/><path fill="#ed790c" d="M44 46 83 40 21 96Z"/>'],
    Rocket: ['#61dbff','<path d="M27 50Q7 51 6 75L32 68 25 94Q49 93 50 73M23 56Q42 7 93 7 93 58 44 77Z"/><circle cx="63" cy="37" r="11" fill="#142242" stroke="white" stroke-width="4"/><path fill="#ffbd44" d="M21 67 33 79 7 93Z"/>'],
    Bomb: ['#ff787a','<path d="M55 29Q53 6 79 17" stroke="#ffc978" stroke-width="6" fill="none"/><circle cx="44" cy="60" r="35"/><path fill="#451526" d="M35 42 45 52 55 42 62 50 52 60 62 70 55 78 45 68 35 78 28 70 38 60 28 50Z"/><path fill="#ffe185" d="M82 1 86 12 99 14 87 20 85 33 78 22 67 23 74 14Z"/>'],
    Swap: ['#aa93ff','<path d="M6 44V32Q6 18 22 18H62V3L94 28 62 53V38H25Q10 38 6 44Z"/><path fill="#63e3cd" d="M94 56V68Q94 82 78 82H38V97L6 72 38 47V62H75Q90 62 94 56Z"/>'],
    Gift: ['#ff87cb','<path d="M50 34C-7 31 29-23 50 34 71-23 107 31 50 34" fill="none" stroke="#ffcf69" stroke-width="8"/><path d="M12 52H88V93H12ZM6 32H94V49H6Z"/><path fill="#ffda84" d="M42 32H58V93H42Z"/>'],
    Trap: ['#bfa7ff','<g stroke="currentColor" stroke-width="4" fill="none"><path d="M50 2V98M2 50H98M16 16L84 84M16 84L84 16"/><path id="sb-web" d="M50 8Q56 24 80 20 76 44 92 50 76 56 80 80 56 76 50 92 44 76 20 80 24 56 8 50 24 44 20 20 44 24 50 8Z"/><use href="#sb-web" transform="translate(21 21) scale(.58)"/></g>']
  };
  function powerIllustration(power) {
    const [, shape] = powerArt[power];
    return `<svg class="sb-art" viewBox="0 0 160 130" aria-hidden="true">
      <defs><linearGradient id="sb-shine" x2="0" y2="1"><stop stop-color="white"/><stop offset=".43" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".68"/></linearGradient></defs>
      <path fill="currentColor" d="M15 40l3 9 9 3-9 3-3 9-3-9-9-3 9-3zm123-26 3 10 10 3-10 3-3 10-3-10-10-3 10-3zm-4 69 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
      <g transform="translate(30 15)" fill="url(#sb-shine)">${shape}</g></svg>`;
  }


  function chooseBaamboozlePowerUps(listName) {
    if (typeof chooseGamePlayers === 'function') {
      chooseGamePlayers(listName, chooseBaamboozlePowerUps);
      return;
    }
    const availableWords = getGameWords(listName).filter(w => w.vocab_word);
    if (!availableWords.length) { toast('Add vocabulary words first'); return; }
    const maxCards = 16;
    const modal = document.createElement('div');
    modal.className = 'surprise-boxes-setup game-inline-view game-setup-panel mx-auto my-4';
    modal.innerHTML = `<div class="game-setup-panel">
      <h2 class="heading-font text-2xl font-bold text-gray-800 text-center mb-1">🎁 Surprise Boxes</h2>
      <p class="text-sm text-gray-500 text-center mb-3">Choose how many cards to play with.</p>
      <label for="baam-card-count" class="sr-only">Number of cards</label>
      <div class="grid grid-cols-3 gap-2 mb-4" role="group" aria-label="Number of cards">
        ${[8, 18, 24].map(n => `<button type="button" class="baam-card-count rounded-lg border-2 border-orange-200 bg-orange-50 px-3 py-3 text-sm font-bold text-gray-700 transition hover:border-orange-400 ${n === Math.min(24, Math.max(8, availableWords.length)) ? 'border-orange-500 bg-orange-100 ring-2 ring-orange-300' : ''}" data-count="${n}">${n} cards</button>`).join('')}
      </div>
      <p class="text-sm text-gray-500 text-center mb-3">Power-ups for this round</p>
      <button type="button" id="baam-power-toggle" class="w-full btn-primary mb-2">All power-ups enabled</button>
      <p id="baam-powerup-status" class="text-xs text-orange-600 text-center">All power-ups enabled</p>
      <div class="flex gap-2 mt-5"><button type="button" id="baam-start" class="flex-1 btn-success">Start game</button><button type="button" id="baam-cancel" class="flex-1 btn-outline">Cancel</button></div>
    </div>`;
    document.body.appendChild(modal);
    let selectedCardCount = Math.min(16, Math.max(8, availableWords.length));
    let powerUpsEnabled = true;
    const status = modal.querySelector('#baam-powerup-status');
    modal.querySelectorAll('.baam-card-count').forEach(button => button.addEventListener('click', () => {
      selectedCardCount = Number(button.dataset.count);
      modal.querySelectorAll('.baam-card-count').forEach(card => card.classList.remove('border-orange-500', 'bg-orange-100', 'ring-2', 'ring-orange-300'));
      button.classList.add('border-orange-500', 'bg-orange-100', 'ring-2', 'ring-orange-300');
    }));
    modal.querySelector('#baam-power-toggle').addEventListener('click', () => {
      powerUpsEnabled = !powerUpsEnabled;
      const label = powerUpsEnabled ? 'All power-ups enabled' : 'All power-ups disabled';
      modal.querySelector('#baam-power-toggle').textContent = label;
      status.textContent = label;
    });
    modal.querySelector('#baam-cancel').addEventListener('click', () => modal.remove());
    modal.querySelector('#baam-start').addEventListener('click', () => { const enabled = powerUpsEnabled ? baamboozlePowerUps : []; modal.remove(); openBaamboozle(listName, enabled, selectedCardCount); });
    modal.addEventListener('click', e => { /* Outside clicks intentionally do not close the setup. */ });
  }
  window.chooseBaamboozlePowerUps = chooseBaamboozlePowerUps;

  function openBaamboozle(listName, enabledPowerUps = [], cardCount = 16, timerSeconds = 0) {
    setGameReplay(() => { resetGameTurnState(); openBaamboozle(listName, enabledPowerUps, cardCount, timerSeconds); });
    const normalizedTimerSeconds = Number.isFinite(Number(timerSeconds)) && Number(timerSeconds) > 0 ? Number(timerSeconds) : 0;
    const words = getGameWords(listName).filter(w => w && w.vocab_word);
    if (!words.length) { toast(selectedGameSource === 'my_lists' ? 'My lists launch failed: no valid words were loaded.' : 'Add vocabulary words first'); return; }

    // 1. Deduplicate words by normalized word text so NO word can ever repeat
    const seenNorm = new Set();
    const uniqueWords = [];
    for (const w of words) {
      const norm = String(w?.vocab_word || '').trim().toLowerCase();
      if (norm && !seenNorm.has(norm)) {
        seenNorm.add(norm);
        uniqueWords.push(w);
      }
    }
    if (!uniqueWords.length) {
      toast(selectedGameSource === 'my_lists' ? 'My lists launch failed: no valid words were loaded.' : 'Add vocabulary words first');
      return;
    }

    const shuffledWords = uniqueWords.slice().sort(() => Math.random() - 0.5);
    const roundSize = Number(cardCount) || 8;
    const isPowerupsExplicitlyEnabled = Array.isArray(enabledPowerUps) && enabledPowerUps.length > 0;
    const powerUpPool = isPowerupsExplicitlyEnabled
      ? enabledPowerUps
      : (Array.isArray(baamboozlePowerUps) && baamboozlePowerUps.length > 0 ? baamboozlePowerUps : ['Star','Steal','Rocket','Bomb','Swap','Gift','Trap']);

    let selectedWords = [];
    let neededPowerUps = 0;

    if (shuffledWords.length < roundSize) {
      // If list words are not enough for the cards (e.g. 5 words for 8 cards),
      // use each unique word exactly once, and complete the rest with power-ups by default!
      selectedWords = shuffledWords.slice();
      neededPowerUps = roundSize - selectedWords.length;
    } else if (isPowerupsExplicitlyEnabled) {
      // Words are sufficient and power-ups are enabled: mix of unique words and surprise power-ups
      const targetPowerUps = Math.max(1, Math.min(Math.round(roundSize * 0.25), roundSize - 1));
      const targetWords = roundSize - targetPowerUps;
      selectedWords = shuffledWords.slice(0, targetWords);
      neededPowerUps = roundSize - selectedWords.length;
    } else {
      // Words are sufficient and power-ups are disabled: all unique vocabulary cards
      selectedWords = shuffledWords.slice(0, roundSize);
      neededPowerUps = 0;
    }

    const selectedPowerUps = [];
    if (neededPowerUps > 0 && powerUpPool.length > 0) {
      const shuffledPool = powerUpPool.slice().sort(() => Math.random() - 0.5);
      for (let i = 0; i < neededPowerUps; i++) {
        const pType = shuffledPool[i % shuffledPool.length];
        selectedPowerUps.push({ powerUp: pType, vocab_word: '' });
      }
    }

    const selectedCards = [...selectedWords, ...selectedPowerUps];
    const deck = selectedCards.sort(() => Math.random() - 0.5);
    let index = 0;
    let roundEnded = false;
    // Track every tile chosen at least once; completion is based only on this set.
    const chosenCards = new Set();
    const modal = document.createElement('div'); modal.className = 'game-popup-modal fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
    const tileCount = deck.length;
    const tileNumbers = Array.from({length: tileCount}, (_, i) => i + 1);
    const blankTiles = new Set();
    modal.innerHTML = `<div class="surprise-boxes-game bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden">
      <div class="surprise-boxes-header bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 px-3 sm:px-5 py-3 flex items-center gap-2 sm:gap-4 border-b-4 border-white relative">
        <h2 class="game-title-bright heading-font text-xl sm:text-3xl font-bold text-slate-800 text-center flex-1 min-w-0 truncate">🎁 Surprise boxes</h2>
        <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0 relative z-10">
          <div class="flex items-center gap-1 rounded-xl border-2 border-amber-700/40 bg-white/35 p-1 shadow-lg backdrop-blur-md">
            <button type="button" id="baam-size-decrease" class="text-slate-900 hover:bg-white/60 hover:text-amber-900 text-base font-black w-9 h-9 rounded-lg bg-white/45 transition-all duration-200 shadow-inner" aria-label="Show fewer boxes per row" title="Fewer boxes">−</button>
            <button type="button" id="baam-size-increase" class="text-slate-900 hover:bg-white/60 hover:text-amber-900 text-base font-black w-9 h-9 rounded-lg bg-white/45 transition-all duration-200 shadow-inner" aria-label="Show more boxes per row" title="More boxes">+</button>
          </div>
          <button type="button" id="baam-close" class="text-slate-900 hover:bg-white/60 hover:text-amber-900 text-2xl font-black w-10 h-9 rounded-lg bg-white/45 border-2 border-amber-700/40 transition-all shadow-lg" aria-label="Close game" title="Close">×</button>
        </div>
      </div>
      <div class="surprise-boxes-body p-3 sm:p-5 bg-slate-50"><div id="baam-player-hud" class="game-player-hud justify-center mt-0 mb-4 max-w-[900px]"></div><div id="baam-board" class="grid grid-cols-4 gap-1.5 sm:gap-2"></div>
        <div id="baam-reveal" class="hidden baam-reveal-overlay"><div class="baam-reveal-panel baam-question-card" role="dialog" aria-modal="true" aria-labelledby="baam-question-title"><header class="baam-question-header"><h3 id="baam-question-title" class="baam-box-number" aria-label="Box 01">01</h3><div id="baam-question-player" class="baam-question-player"></div><button type="button" id="baam-reveal-close" class="btn-outline baam-question-close" aria-label="Close question" title="Close question">×</button></header><div id="baam-picture" class="baam-question-picture"></div><p id="baam-word" class="hidden"></p><div id="baam-answer-controls" class="baam-question-actions"></div><p id="baam-answer-status" aria-live="polite" hidden></p></div></div>
      </div></div>`;
    document.body.appendChild(modal);
    // Surprise Boxes stays inside the normal page view; other games retain fullscreen behavior.
    // Preserve the exact 2–4 students chosen in the pre-game chooser.
    const baamPlayers = (activeGamePlayers || []).slice(0, 4);
    if (baamPlayers.length === 1) {
      baamPlayers.push(window.createRobotPlayer?.(window.selectedBotDifficulty || 'medium') || {
        student_name: 'Robot',
        avatar_pokemon_id: 137,
        __backendId: 'bot-robot',
        isBot: true,
        botDifficulty: window.selectedBotDifficulty || 'medium'
      });
    }
    const baamQ = sel => modal.querySelector(sel) || document.querySelector('.baam-stage-portal ' + sel);
    if (baamPlayers.length < 2) { toast('Select at least two students for Surprise Boxes'); modal.remove(); return; }
    activeGamePlayers = baamPlayers;
    if (typeof window !== 'undefined' && typeof window._chosenFirstPlayerIndex === 'number' && window._chosenFirstPlayerIndex >= 0 && window._chosenFirstPlayerIndex < baamPlayers.length) {
      activeGamePlayerIndex = window._chosenFirstPlayerIndex;
      window._chosenFirstPlayerIndex = null;
    } else if (typeof activeGamePlayerIndex !== 'number' || activeGamePlayerIndex < 0 || activeGamePlayerIndex >= baamPlayers.length) {
      activeGamePlayerIndex = 0;
    }
    activeGameScores = baamPlayers.map(() => 0);
    const playerHud = modal.querySelector('#baam-player-hud');
    playerHud.innerHTML = baamPlayers.map((player, index) => {
      const avatar = player.avatar_pokemon_id || 25;
      return `<div class="game-player-card ${index === activeGamePlayerIndex ? 'is-active' : ''}" data-player-index="${index}">
        <div class="game-player-avatar-wrap">${gameStudentAvatarMarkup(player, 'game-player-avatar baam-player-avatar')}</div>
        <p class="game-player-name font-bold text-xs text-slate-700 baam-player-name">${player.student_name}</p>
        <p class="game-player-turn text-[11px] font-black" aria-hidden="true"></p>
        <div class="game-turn-timer hidden" role="timer" aria-label="Remaining turn time"><span class="game-turn-timer-track"><span class="game-turn-timer-fill"></span></span><span class="game-turn-timer-number">⏱ 0s</span></div>
        <p class="game-player-score" aria-label="Player score"><strong class="baam-player-score-value">0</strong></p>
      </div>`;
    }).join('');
    playerHud.style.gridTemplateColumns = `repeat(${baamPlayers.length}, minmax(0, 1fr))`;
    if (normalizedTimerSeconds > 0) startPlayerTurnTimer(modal, normalizedTimerSeconds);
    else { modal.dataset.timerSeconds = ''; updateGamePlayerHud(modal, 0, activeGamePlayerIndex); }
    const board = modal.querySelector('#baam-board');
    const baamGridConfig = deck.length <= 8 ? { columns: 4, rows: Math.max(2, Math.ceil(deck.length / 4)) } : deck.length <= 12 ? { columns: 4, rows: 3 } : deck.length <= 18 ? { columns: 6, rows: 3 } : { columns: 6, rows: 4 };
    let baamGridColumns = baamGridConfig.columns;
    let baamGridRows = baamGridConfig.rows;
    const fitBaamBoard = () => {
      const body = modal.querySelector('.surprise-boxes-body');
      if (!body || !board) return;
      const bodyStyle = window.getComputedStyle(body);
      const boardStyle = window.getComputedStyle(board);
      const bodyPadX = (parseFloat(bodyStyle.paddingLeft) || 0) + (parseFloat(bodyStyle.paddingRight) || 0);
      const bodyPadY = (parseFloat(bodyStyle.paddingTop) || 0) + (parseFloat(bodyStyle.paddingBottom) || 0);
      const boardPadX = (parseFloat(boardStyle.paddingLeft) || 0) + (parseFloat(boardStyle.paddingRight) || 0);
      const boardPadY = (parseFloat(boardStyle.paddingTop) || 0) + (parseFloat(boardStyle.paddingBottom) || 0);
      const boardBorderX = (parseFloat(boardStyle.borderLeftWidth) || 0) + (parseFloat(boardStyle.borderRightWidth) || 0);
      const boardBorderY = (parseFloat(boardStyle.borderTopWidth) || 0) + (parseFloat(boardStyle.borderBottomWidth) || 0);
      const hud = playerHud?.offsetHeight || 0;
      const rawBoardInnerW = board.clientWidth > 0
        ? (board.clientWidth - boardPadX)
        : (body.clientWidth - bodyPadX - boardPadX - boardBorderX);
      const rawBoardInnerH = (body.clientHeight - hud - bodyPadY - boardPadY - boardBorderY);
      const availableWidth = Math.max(1, rawBoardInnerW - 16);
      const availableHeight = Math.max(1, rawBoardInnerH - 16);
      const gap = Math.max(8, Math.min(16, Math.floor(Math.min(availableWidth / baamGridColumns, availableHeight / baamGridRows) * .075)));
      const boxRatio = 1.25; // Locked gift box aspect ratio: width = height * 1.25
      const maxBoxWidth = (availableWidth - gap * (baamGridColumns - 1)) / baamGridColumns;
      const maxBoxHeight = (availableHeight - gap * (baamGridRows - 1)) / baamGridRows;
      const boxWidth = Math.max(54, Math.min(maxBoxWidth, maxBoxHeight * boxRatio));
      const boxHeight = boxWidth / boxRatio;
      board.style.gridTemplateColumns = `repeat(${baamGridColumns}, ${Math.floor(boxWidth)}px)`;
      board.style.gridTemplateRows = `repeat(${baamGridRows}, ${Math.floor(boxHeight)}px)`;
      board.style.gap = `${gap}px`;
      board.style.justifyContent = 'center';
      board.style.alignContent = 'center';
    };
    const updateBaamGridDensity = () => { baamGridColumns = baamGridConfig.columns; baamGridRows = baamGridConfig.rows; fitBaamBoard(); requestAnimationFrame(fitBaamBoard); };
    let baamDensityStep = 1;
    const baamDensityLimits = { min: 0, max: 2 };
    const updateBaamDensityControls = () => {
      const decrease = modal.querySelector('#baam-size-decrease');
      const increase = modal.querySelector('#baam-size-increase');
      decrease.disabled = baamDensityStep <= baamDensityLimits.min;
      increase.disabled = baamDensityStep >= baamDensityLimits.max;
      decrease.setAttribute('aria-disabled', String(decrease.disabled));
      increase.setAttribute('aria-disabled', String(increase.disabled));
    };
    const adjustBaamDensity = direction => {
      const next = Math.max(baamDensityLimits.min, Math.min(baamDensityLimits.max, baamDensityStep + direction));
      if (next === baamDensityStep) return;
      baamDensityStep = next;
      // The controls adjust the board layout only; the selected deck and game state stay intact.
      const columns = Math.max(4, Math.min(8, baamGridConfig.columns + (baamDensityStep - 1) * 2));
      const rows = Math.ceil(tileCount / columns);
      baamGridColumns = columns;
      baamGridRows = rows;
      updateBaamDensityControls();
      fitBaamBoard();
    };
    modal.querySelector('#baam-size-decrease').addEventListener('click', () => adjustBaamDensity(-1));
    modal.querySelector('#baam-size-increase').addEventListener('click', () => adjustBaamDensity(1));
    updateBaamDensityControls();
    window.addEventListener('resize', fitBaamBoard);
    window.visualViewport?.addEventListener('resize', fitBaamBoard);
    const activeBaamThemeId = modal.dataset.gaTheme || (typeof window.gaGetTheme === 'function' ? window.gaGetTheme() : (document.body.dataset.gaActiveTheme || 'classic'));
    modal.dataset.gaTheme = activeBaamThemeId;
    const getThemeBallSrc = (themeId) => {
      if (themeId === 'jungle') return '/pokeayman/assets/balls/6.png';
      if (themeId === 'toybox') return '/pokeayman/assets/balls/11.png';
      if (themeId === 'halloween') return '/pokeayman/assets/balls/4.png';
      return '/pokeayman/assets/balls/1.png';
    };
    const baamBallSrc = getThemeBallSrc(activeBaamThemeId);
    board.innerHTML = tileNumbers.map(n => blankTiles.has(n) ? `<button type="button" class="aspect-[1.25] rounded-lg bg-slate-50 text-slate-300 text-3xl font-black shadow-sm" disabled>×</button>` : `<button type="button" class="baam-tile baam-giftbox" data-tile="${n}" aria-label="Open box ${n}" style="--d:${(n % 8) * 0.18}s"><span class="baam-box-lid" aria-hidden="true"></span><span class="baam-box-body" aria-hidden="true"><span class="baam-box-seal"><img class="baam-seal-ball" src="${baamBallSrc}" alt="Poké Ball" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('is-fallback')"></span></span><span class="baam-box-num">${n}</span></button>`).join('');
    updateBaamGridDensity();
    let selectedCard = null;
    const updateTeamScores = () => {
      modal.querySelectorAll('.game-player-card').forEach((card, index) => {
        const score = card.querySelector('.baam-player-score-value');
        if (score) {
          const previousValue = score.dataset.scoreValue;
          const nextValue = String(activeGameScores[index] || 0);
          score.dataset.scoreValue = nextValue;
          score.textContent = nextValue;
          if (previousValue !== undefined && previousValue !== nextValue) {
            score.classList.remove('game-player-score-number-change');
            void score.offsetWidth;
            score.classList.add('game-player-score-number-change');
          }
        }
      });
    };
    const showQuestionScoreImpact = (playerIndex, amount) => {
      const player = baamPlayers[playerIndex];
      const panel = baamQ('#baam-reveal .baam-reveal-panel');
      const pictureEl = baamQ('#baam-picture');
      if (!player || !panel || !pictureEl) return;
      panel.querySelector('.baam-impact-stack')?.remove();
      const stack = document.createElement('div');
      stack.className = 'baam-impact-stack';
      stack.setAttribute('aria-hidden', 'true');
      const chip = document.createElement('div');
      chip.className = 'baam-impact-chip is-plus';
      chip.innerHTML = `${gameStudentAvatarMarkup(player, 'baam-impact-avatar')}<span class="baam-impact-name"></span><strong class="baam-impact-value is-plus">+${Math.abs(amount)}</strong>`;
      chip.querySelector('.baam-impact-name').textContent = player.student_name || `Player ${playerIndex + 1}`;
      stack.appendChild(chip);
      pictureEl.insertAdjacentElement('afterend', stack);
    };
    const applyPowerUp = (power) => {
      const current = activeGamePlayerIndex;
      const opponents = activeGameScores.map((_, index) => index).filter(index => index !== current);
      const before = [...activeGameScores];
      const leader = opponents.slice().sort((a, b) => activeGameScores[b] - activeGameScores[a])[0];
      if (power === 'Star') {
        try { window.pokeSfx?.play?.('star'); } catch (e) {}
        activeGameScores[current] += 25;
      } else if (power === 'Steal' && leader !== undefined) {
        try { window.pokeSfx?.play?.('whoosh'); } catch (e) {}
        const taken = Math.min(15, Math.max(0, activeGameScores[leader]));
        activeGameScores[leader] -= taken; activeGameScores[current] += taken;
      } else if (power === 'Rocket') {
        try { window.pokeSfx?.play?.('rocket'); } catch (e) {}
        activeGameScores[current] = Math.max(...activeGameScores) + 5;
      } else if (power === 'Bomb') {
        try { window.pokeSfx?.play?.('boom'); } catch (e) {}
        activeGameScores[current] = Math.max(0, activeGameScores[current] - 20);
      } else if (power === 'Swap' && leader !== undefined) {
        try { window.pokeSfx?.play?.('whoosh'); } catch (e) {}
        [activeGameScores[current], activeGameScores[leader]] = [activeGameScores[leader], activeGameScores[current]];
      } else if (power === 'Gift') {
        try { window.pokeSfx?.play?.('plus'); } catch (e) {}
        opponents.forEach(index => { activeGameScores[index] += 10; });
      } else if (power === 'Trap') {
        try { window.pokeSfx?.play?.('wrong'); } catch (e) {}
      }
      const impacts = activeGameScores.map((score, index) => score - before[index]);
      updateTeamScores();
      // Show every student the power-up changed, not just the current player:
      // one staggered chip per score change, laid out in the panel's own flow
      // after the card so it can never cover the player pill, and used instead of
      // repeating the same numbers as plain text in the status line.
      const changedEntries = impacts.map((impact, index) => ({ impact, index })).filter(entry => entry.impact);
      const scoreStage = baamQ('#baam-reveal .baam-reveal-panel');
      scoreStage?.querySelector('.baam-impact-stack')?.remove();
      if (changedEntries.length && scoreStage) {
        const impactStack = document.createElement('div');
        impactStack.className = 'baam-impact-stack';
        impactStack.setAttribute('role', 'status');
        changedEntries.forEach((entry, order) => {
          const impactPlayer = baamPlayers[entry.index];
          const chip = document.createElement('div');
          const isScorePlus = entry.impact > 0;
          chip.className = `baam-impact-chip ${isScorePlus ? 'is-plus' : 'is-minus'}`;
          chip.style.setProperty('--baam-impact-order', String(order));
          chip.innerHTML = `${impactPlayer ? gameStudentAvatarMarkup(impactPlayer, 'baam-impact-avatar') : ''}<span class="baam-impact-name"></span><span class="sb-total">${before[entry.index]} → ${activeGameScores[entry.index]}</span><strong class="baam-impact-value ${isScorePlus ? 'is-plus' : 'is-minus'}">${isScorePlus ? '+' : '−'}${Math.abs(entry.impact)}</strong>`;
          chip.querySelector('.baam-impact-name').textContent = impactPlayer?.student_name || `Player ${entry.index + 1}`;
          impactStack.appendChild(chip);
        });
        const pictureEl = baamQ('#baam-picture');
        if (pictureEl && pictureEl.parentElement === scoreStage) {
          pictureEl.insertAdjacentElement('afterend', impactStack);
        } else {
          const statusEl = baamQ('#baam-answer-status');
          scoreStage.insertBefore(impactStack, statusEl && statusEl.parentElement === scoreStage ? statusEl : null);
        }
      }
      if (power === 'Bomb') { const shakeEl = modal.querySelector('#baam-board'); shakeEl?.classList.remove('baam-shake'); void modal.offsetWidth; shakeEl?.classList.add('baam-shake'); }
      advanceGameTurn();
      updateGamePlayerHud(modal, 0, activeGamePlayerIndex);
      if (power === 'Trap') return 'Trapped! No points this turn.';
      // The chips above already show who gained or lost what; repeating it here
      // would print the same numbers twice.
      return changedEntries.length ? '' : 'No score change';
    };
    const endBaamboozle = async () => {
      if (roundEnded || chosenCards.size < deck.length) return;
      roundEnded = true;
      const winnerIndex = activeGameScores[0] === activeGameScores[1] ? -1 : (activeGameScores[0] > activeGameScores[1] ? 0 : 1);
      const winnerName = winnerIndex >= 0 ? (baamPlayers[winnerIndex]?.student_name || `Player ${winnerIndex + 1}`) : '';
      const winner = winnerIndex < 0 ? "It's a tie!" : `${winnerName} wins!`;
      const winnerNames = `${baamPlayers[0]?.student_name || 'Player 1'} ${activeGameScores[0]} · ${baamPlayers[1]?.student_name || 'Player 2'} ${activeGameScores[1]}`;
      const winnerPlayer = winnerIndex >= 0 ? baamPlayers[winnerIndex] : null;
      const winnerAvatar = winnerPlayer?.avatar_pokemon_id || 25;
      const winnerAvatarAlt = winnerPlayer ? `${winnerPlayer.student_name}'s avatar Pokémon` : 'Pokémon game tie';
      const isBotWinner = Boolean(winnerPlayer?.isBot || winnerPlayer?.student_name === 'Robot');
      const baamConfiguredPrize = Math.max(0, Math.floor(Number(activeGameReward) || 0));
      let baamAwardedPrize = 0;
      if (winnerPlayer && !isBotWinner && baamConfiguredPrize > 0 && !activeGameRewardClaimed) {
        activeGameRewardClaimed = true;
        const winnerRecord = getAllStudents().find(student => student.__backendId === winnerPlayer.__backendId) || getAllStudents().find(student => student.student_name === winnerName);
        if (winnerRecord) {
          const awardResult = await window.dataSdk.update({ ...winnerRecord, coins: (Number(winnerRecord.coins) || 0) + baamConfiguredPrize, claimed_via_battle: true });
          if (awardResult?.isOk) {
            baamAwardedPrize = baamConfiguredPrize;
            toast(`${winnerName} was awarded ${baamAwardedPrize} coins!`);
          } else {
            activeGameRewardClaimed = false;
            toast('Could not award the Surprise Boxes prize. Please try again.');
          }
        } else {
          activeGameRewardClaimed = false;
        }
      } else if ((!winnerPlayer || isBotWinner) && baamConfiguredPrize > 0 && !activeGameRewardClaimed) {
        activeGameRewardClaimed = true;
        const teacher = typeof currentTeacher !== 'undefined' ? currentTeacher : '';
        if (typeof refundTeacherCredits === 'function' && teacher) {
          refundTeacherCredits(baamConfiguredPrize, teacher);
          if (isBotWinner) toast(`Game reward (${baamConfiguredPrize} coins) returned to teacher because Robot won.`);
        }
      }
      const baamPrizeNotice = (!isBotWinner && baamAwardedPrize > 0) ? `<p class="relative z-10 mt-3 rounded-xl border-2 border-yellow-300 bg-slate-950 px-4 py-2 text-lg font-black text-yellow-200 shadow-lg" aria-live="polite">Prize: ${baamAwardedPrize} coins</p>` : '';
      baamQ('#baam-reveal')?.classList.add('hidden');
      modal.querySelectorAll('.baam-tile').forEach(tile => { tile.disabled = true; });
      const overlay = document.createElement('div');
      overlay.className = 'game-celebration-overlay baam-final-overlay';
      overlay.innerHTML = `<div class="game-celebration-card" role="dialog" aria-modal="true" aria-labelledby="baam-final-title" tabindex="-1"><img class="game-celebration-pikachu battle-winner-celebrate" src="https://cdn.jsdelivr.net/gh/PokeAPI/sprites@2.0.0/sprites/pokemon/other/official-artwork/${winnerAvatar}.png" alt="${winnerAvatarAlt}"><div class="text-4xl mb-1 relative z-10" aria-hidden="true">🏆</div><h2 id="baam-final-title" class="heading-font text-3xl font-black text-amber-700 relative z-10">${winner}</h2><p class="mt-1 text-base font-bold text-slate-700 relative z-10">${winnerNames}</p>${baamPrizeNotice}<div class="flex gap-3 mt-5 relative z-10"><button type="button" id="baam-final-replay" class="btn-primary flex-1">Play again</button><button type="button" id="baam-final-close" class="btn-outline flex-1">Close</button></div></div>`;
      mountGameCelebrationOverlay(modal, overlay);
      const closeResult = () => {
        overlay.remove();
        modal.remove();
        if (typeof window.gaExitSetupToArcade === 'function') {
          window.gaExitSetupToArcade();
        } else {
          returnToGamesTab();
        }
      };
      overlay.querySelector('#baam-final-close').addEventListener('click', closeResult);
      overlay.querySelector('#baam-final-replay').addEventListener('click', () => { overlay.remove(); modal.remove(); resetGameTurnState(); openBaamboozle(listName, enabledPowerUps, cardCount, timerSeconds); });
      overlay.addEventListener('click', event => { /* Result popup closes only through its Replay/Close buttons. */ });
      overlay.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); closeResult(); } });
      overlay.querySelector('.game-celebration-card').focus();
    };
    let answerProgressionTimer = null;
    const clearAnswerTimer = () => {
      if (answerProgressionTimer) {
        clearTimeout(answerProgressionTimer);
        answerProgressionTimer = null;
      }
    };
    let baamBotTimer = null;
    const clearBaamBot = () => {
      if (baamBotTimer) {
        if (typeof window.clearWaitForGameWordAloud === 'function') {
          window.clearWaitForGameWordAloud(baamBotTimer);
        }
        clearTimeout(baamBotTimer);
        baamBotTimer = null;
      }
    };
    const checkBaamBotTurn = () => {
      clearBaamBot();
      if (!document.body.contains(modal)) return;
      const curPlayer = baamPlayers[activeGamePlayerIndex];
      if (!curPlayer?.isBot) return;

      const diff = curPlayer.botDifficulty || window.selectedBotDifficulty || 'normal';
      const revealPanel = baamQ('#baam-reveal');
      const isQuestionOpen = revealPanel && !revealPanel.classList.contains('hidden');
      const scheduleFn = typeof window.waitForGameWordAloud === 'function' ? window.waitForGameWordAloud : setTimeout;

      if (isQuestionOpen) {
        const continueBtn = revealPanel.querySelector('.baam-power-continue-btn');
        if (continueBtn) {
          // Give students plenty of time (3.2s total, ~2.5s after score delta applies) to see the score change!
          baamBotTimer = setTimeout(() => {
            baamBotTimer = null;
            if (!revealPanel.classList.contains('hidden')) {
              continueBtn.click();
            }
          }, 3200);
          return;
        }

        const choiceBtns = Array.from(revealPanel.querySelectorAll('.baam-choice-btn:not([disabled])'));
        if (!choiceBtns.length) return;
        const thinkDelay = diff === 'hard' ? 700 : ((diff === 'normal' || diff === 'medium') ? 1000 : 1300);
        baamBotTimer = scheduleFn(() => {
          baamBotTimer = null;
          if (revealPanel.classList.contains('hidden')) return;
          const targetWord = String(selectedCard?.vocab_word || '').trim().toLowerCase();
          const correctBtn = choiceBtns.find(b => String(b.dataset.choice || '').trim().toLowerCase() === targetWord);
          const wrongBtns = choiceBtns.filter(b => b !== correctBtn);

          const acc = diff === 'hard' ? 0.95 : ((diff === 'normal' || diff === 'medium') ? 0.75 : 0.50);
          const pickCorrect = Math.random() < acc && correctBtn;
          const chosen = (pickCorrect ? correctBtn : (wrongBtns[0] || correctBtn));
          chosen?.click();
        }, thinkDelay);
      } else {
        const thinkDelay = diff === 'hard' ? 700 : ((diff === 'normal' || diff === 'medium') ? 1000 : 1300);
        baamBotTimer = scheduleFn(() => {
          baamBotTimer = null;
          if (!document.body.contains(modal)) return;
          if (baamPlayers[activeGamePlayerIndex] !== curPlayer) return;
          const unrevealedTiles = Array.from(modal.querySelectorAll('.baam-tile:not([disabled])'));
          if (!unrevealedTiles.length) return;
          const randomTile = unrevealedTiles[Math.floor(Math.random() * unrevealedTiles.length)];
          randomTile?.click();
        }, thinkDelay);
      }
    };
    const reveal = () => {
      clearAnswerTimer();
      const w = deck[index % deck.length];
      selectedCard = w;
      if (selectedCard) {
        selectedCard._scoreAwarded = false;
        selectedCard._isCorrect = false;
      }
      const revealPanel = baamQ('#baam-reveal');
      const picture = baamQ('#baam-picture');
      const word = baamQ('#baam-word');
      const status = baamQ('#baam-answer-status');
      const answerControls = baamQ('#baam-answer-controls');
      const boxNumber = String(index + 1).padStart(2, '0');
      const titleEl = baamQ('#baam-question-title');
      titleEl.textContent = boxNumber;
      titleEl.setAttribute('aria-label', `Box ${boxNumber}`);
      const playerChip = baamQ('#baam-question-player');
      const questionPlayer = baamPlayers[activeGamePlayerIndex];
      playerChip.replaceChildren();
      if (questionPlayer) {
        playerChip.innerHTML = gameStudentAvatarMarkup(questionPlayer, 'baam-question-avatar');
        const playerName = document.createElement('span');
        playerName.textContent = questionPlayer.student_name;
        playerChip.appendChild(playerName);
      }
      revealPanel.style.removeProperty('display');
      revealPanel.classList.remove('hidden');
      word.classList.add('hidden');
      word.style.cursor = '';
      word.title = '';
      word.onclick = null;
      status.textContent = '';
      status.className = '';
      revealPanel.querySelector('.baam-impact-stack')?.remove();
      revealPanel.querySelector('.baam-post-answer-actions')?.remove();
      const questionCard = baamQ('#baam-reveal .baam-question-card') || baamQ('#baam-reveal .baam-reveal-panel');
      const allPowerClasses = ['baam-powerup-reveal', 'baam-powerup-star', 'baam-powerup-rocket', 'baam-powerup-steal', 'baam-powerup-bomb', 'baam-powerup-swap', 'baam-powerup-gift', 'baam-powerup-trap'];
      revealPanel.classList.remove(...allPowerClasses);
      questionCard?.classList.remove(...allPowerClasses);
      if (w.powerUp) {
        const info = BAAM_POWER_INFO[w.powerUp] || { name: w.powerUp, emoji: '✨', desc: '' };
        questionCard.style.setProperty('--effect', powerArt[w.powerUp][0]);
        picture.innerHTML = `<div class="sb-effect">
          ${powerIllustration(w.powerUp)}
          <h3>${info.name}</h3>
          <p>${info.desc}</p>
        </div>`;
        const pKey = w.powerUp.toLowerCase();
        revealPanel.classList.add('baam-powerup-reveal', `baam-powerup-${pKey}`);
        questionCard?.classList.add('baam-powerup-reveal', `baam-powerup-${pKey}`);
        status.textContent = '';
        try { window.pokeSfx?.play('pop'); setTimeout(() => window.pokeSfx?.play(({ Star: 'star', Bomb: 'boom', Steal: 'whoosh', Rocket: 'rocket', Swap: 'whoosh', Gift: 'coin', Trap: 'wrong' })[w.powerUp] || 'star'), 500); } catch (e) {}
        if (answerControls) {
          answerControls.replaceChildren();
          const continueBtn = document.createElement('button');
          continueBtn.type = 'button';
          continueBtn.className = 'baam-power-continue-btn';
          continueBtn.textContent = 'Continue →';
          continueBtn.addEventListener('click', () => {
            clearBaamBot();
            closeBaamRevealAsWrong();
          });
          answerControls.appendChild(continueBtn);
          answerControls.classList.remove('hidden');
          checkBaamBotTurn();
        }
        // Resolve before Continue or Close can dismiss the result.
        const result = applyPowerUp(w.powerUp);
        if (result) picture.querySelector('.sb-effect p').textContent = result;
        selectedCard = null; return;
      }
      picture.innerHTML = w.vocab_image ? `<img src="${w.vocab_image}" class="w-80 h-56 max-w-full rounded-lg object-contain mx-auto" alt="Picture prompt for ${w.vocab_word}" onerror="this.style.display='none'">` : `<div class="w-80 h-56 max-w-full rounded-lg bg-white border border-amber-200 flex items-center justify-center text-sm text-slate-400">No picture available</div>`;

      // Four answer options from selected vocabulary list: 1 correct + up to 3 unique distractors
      const targetWord = String(w.vocab_word || '').trim();
      const normalizedTarget = targetWord.toLowerCase();
      const seenWords = new Set([normalizedTarget]);
      const distractorPool = [];
      const shuffledSource = words.slice().sort(() => Math.random() - 0.5);
      for (const item of shuffledSource) {
        const candidate = String(item?.vocab_word || '').trim();
        const candKey = candidate.toLowerCase();
        if (!candKey || seenWords.has(candKey)) continue;
        seenWords.add(candKey);
        distractorPool.push(candidate);
        if (distractorPool.length >= 3) break;
      }
      const choices = [targetWord, ...distractorPool].sort(() => Math.random() - 0.5);

      if (answerControls) {
        answerControls.replaceChildren();
        let choiceLocked = false;
        choices.forEach((choiceText, choiceIdx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'baam-choice-btn';
          btn.dataset.choice = choiceText;
          btn.dataset.sfx = 'none';

          if (choices.length % 2 === 1 && choiceIdx === choices.length - 1) {
            btn.classList.add('baam-choice-btn-full');
          }

          const badge = document.createElement('span');
          badge.className = 'baam-choice-badge';
          badge.setAttribute('aria-hidden', 'true');
          badge.textContent = ['A', 'B', 'C', 'D'][choiceIdx] || String(choiceIdx + 1);

          const label = document.createElement('span');
          label.className = 'baam-choice-text';
          label.textContent = choiceText;

          btn.appendChild(badge);
          btn.appendChild(label);

          btn.addEventListener('click', (e) => {
            const curPlayer = baamPlayers[activeGamePlayerIndex];
            if (curPlayer?.isBot && e.isTrusted) return;
            if (choiceLocked) return;
            choiceLocked = true;
            clearAnswerTimer();

            const isCorrect = choiceText.trim().toLowerCase() === normalizedTarget;

            // Lock all choices and highlight the correct one
            answerControls.querySelectorAll('.baam-choice-btn').forEach(b => {
              b.disabled = true;
              if (String(b.dataset.choice || '').trim().toLowerCase() === normalizedTarget) {
                b.classList.add('is-revealed-correct');
              }
            });

            if (isCorrect) {
              btn.classList.add('is-correct');
              status.textContent = '';
              status.className = '';
              try { window.pokeSfx?.play('correct'); } catch (e) {}

              // Award score immediately to the answering player & update HUD right away
              const currentPlayer = activeGamePlayerIndex;
              if (selectedCard && !selectedCard._scoreAwarded) {
                selectedCard._scoreAwarded = true;
                selectedCard._isCorrect = true;
                activeGameScores[currentPlayer] = (activeGameScores[currentPlayer] || 0) + 10;
                updateTeamScores();
                updateGamePlayerHud(modal, 0, currentPlayer);
                showCorrectAnswerCelebration(modal, currentPlayer);
                showQuestionScoreImpact(currentPlayer, 10);
              }

              if (typeof window.readGameWordAloud === 'function') {
                window.readGameWordAloud(targetWord);
              }

              word.textContent = targetWord;
              word.classList.remove('hidden');
              word.style.cursor = 'pointer';
              word.title = 'Click to hear word again';
              word.onclick = () => {
                if (typeof window.readGameWordAloud === 'function') {
                  window.readGameWordAloud(targetWord);
                }
              };

            } else {
              btn.classList.add('is-wrong');
              status.textContent = '';
              status.className = '';
              try { window.pokeSfx?.play('wrong'); } catch (e) {}
              if (typeof window.readGameWordAloud === 'function') {
                window.readGameWordAloud(targetWord, 350);
              }
              word.textContent = targetWord;
              word.classList.remove('hidden');
            }

            const actionRow = document.createElement('div');
            actionRow.className = 'baam-post-answer-actions';
            const hearAgainBtn = document.createElement('button');
            hearAgainBtn.type = 'button';
            hearAgainBtn.className = 'baam-hear-again-btn';
            hearAgainBtn.id = 'baam-hear-again';
            hearAgainBtn.setAttribute('aria-label', `Hear "${targetWord}" again`);
            hearAgainBtn.title = 'Hear word again';
            hearAgainBtn.innerHTML = `<svg class="baam-hear-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg><span>Hear Again</span>`;
            const continueBtn = document.createElement('button');
            continueBtn.type = 'button';
            continueBtn.className = 'baam-hear-continue-btn';
            continueBtn.id = 'baam-hear-continue';
            continueBtn.innerHTML = `<span>Continue →</span>`;
            hearAgainBtn.addEventListener('click', ev => {
              ev.stopPropagation();
              if (typeof window.readGameWordAloud === 'function') window.readGameWordAloud(targetWord);
              hearAgainBtn.classList.remove('is-speaking');
              void hearAgainBtn.offsetWidth;
              hearAgainBtn.classList.add('is-speaking');
              setTimeout(() => hearAgainBtn.classList.remove('is-speaking'), 1200);
              if (!curPlayer?.isBot) {
                clearAnswerTimer();
                answerProgressionTimer = setTimeout(() => { answerProgressionTimer = null; markAnswer(isCorrect, true); }, 5000);
              }
            });
            continueBtn.addEventListener('click', ev => {
              ev.stopPropagation();
              clearAnswerTimer();
              hideBaamRevealOverlay();
              markAnswer(isCorrect, true);
            });
            actionRow.append(hearAgainBtn, continueBtn);
            revealPanel.querySelector('.baam-post-answer-actions')?.remove();
            word.insertAdjacentElement('afterend', actionRow);

            const isBotAnswering = !!curPlayer?.isBot;
            answerProgressionTimer = setTimeout(() => {
              answerProgressionTimer = null;
              markAnswer(isCorrect, true);
            }, isBotAnswering ? 1800 : 6000);
          });

          answerControls.appendChild(btn);
        });
        answerControls.classList.remove('hidden');
        checkBaamBotTurn();
      }
    };
    const hideBaamRevealOverlay = () => {
      const revealPanel = baamQ('#baam-reveal');
      if (!revealPanel) return null;
      revealPanel.classList.add('hidden');
      revealPanel.style.setProperty('display', 'none', 'important');
      revealPanel.querySelector('.baam-post-answer-actions')?.remove();
      return revealPanel;
    };
    const closeBaamRevealAsWrong = () => {
      clearAnswerTimer();
      clearBaamBot();
      // Always dismiss the reveal overlay, including after a power-up resolves.
      const revealPanel = hideBaamRevealOverlay();
      if (!revealPanel) return;
      if (selectedCard && !selectedCard.powerUp) {
        advanceGameTurn();
        updateGamePlayerHud(modal, 0, activeGamePlayerIndex);
      }
      selectedCard = null;
      if (chosenCards.size >= deck.length) endBaamboozle();
      else checkBaamBotTurn();
    };
    const markAnswer = (isCorrect, wasAnsweredFromChoices = false) => {
      clearAnswerTimer();
      if (!selectedCard) { hideBaamRevealOverlay(); return; }
      if (selectedCard.powerUp) return;
      const revealPanel = hideBaamRevealOverlay();
      const word = baamQ('#baam-word');
      const currentPlayer = activeGamePlayerIndex;
      if (isCorrect) {
        try { window.pokeSfx?.play?.('correct'); } catch (e) {}
        if (!selectedCard._scoreAwarded) {
          selectedCard._scoreAwarded = true;
          selectedCard._isCorrect = true;
          activeGameScores[currentPlayer] = (activeGameScores[currentPlayer] || 0) + 10;
          updateTeamScores();
          updateGamePlayerHud(modal, 0, currentPlayer);
          showCorrectAnswerCelebration(modal, currentPlayer);
        }
        word.textContent = selectedCard.vocab_word;
        word.classList.remove('hidden');
        advanceGameTurn();
        updateGamePlayerHud(modal, 0, activeGamePlayerIndex);
      } else {
        try { window.pokeSfx?.play?.('wrong'); } catch (e) {}
        if (!wasAnsweredFromChoices && typeof window.readGameWordAloud === 'function') {
          window.readGameWordAloud(selectedCard.vocab_word, 350);
        }
        showWrongAnswerCelebration(modal, currentPlayer);
        advanceGameTurn();
        updateGamePlayerHud(modal, 0, activeGamePlayerIndex);
      }
      selectedCard = null;
      revealPanel?.classList.add('hidden');
      if (chosenCards.size >= deck.length) endBaamboozle();
      else checkBaamBotTurn();
    };
    const baamPortal = document.createElement('div');
    baamPortal.className = 'baam-stage-portal';
    baamPortal.appendChild(modal.querySelector('#baam-reveal'));
    document.body.appendChild(baamPortal);
    const baamPortalWatch = setInterval(() => { if (!modal.isConnected) { clearAnswerTimer(); baamPortal.remove(); clearInterval(baamPortalWatch); } }, 1000);
    baamQ('#baam-reveal-close')?.addEventListener('click', closeBaamRevealAsWrong);
    baamQ('#baam-reveal')?.addEventListener('click', event => {
      /* Clicks outside the question card intentionally do not dismiss or mark it wrong. */
    });
    baamQ('#baam-correct')?.addEventListener('click', () => markAnswer(true));
    baamQ('#baam-wrong')?.addEventListener('click', () => markAnswer(false));

    if (!document.getElementById('baam-surprise-css')) { const l = document.createElement('link'); l.id = 'baam-surprise-css'; l.rel = 'stylesheet'; l.href = 'surprise-boxes.css?v=reveal-2'; document.head.appendChild(l); }
    board.querySelectorAll('.baam-tile').forEach(tile => tile.addEventListener('click', (e) => {
      const curPlayer = baamPlayers[activeGamePlayerIndex];
      if (curPlayer?.isBot && e.isTrusted) return;
      try { window.pokeSfx?.play?.('pop'); } catch (e) {}
      // A card counts as chosen immediately, but completion waits for resolution.
      index = Number(tile.dataset.tile) - 1;
      chosenCards.add(index);
      reveal();
      tile.disabled = true;
      tile.classList.add('is-opened');
    }));
    modal.querySelector('#baam-close')?.addEventListener('click', () => { clearAnswerTimer(); clearBaamBot(); stopGameFinishedActivity(modal); modal.remove(); returnToGamesTab(); }); modal.addEventListener('click', e => { /* Outside clicks intentionally do not close the game. */ });
    checkBaamBotTurn();
  }
  window.openBaamboozle = openBaamboozle;
})();
