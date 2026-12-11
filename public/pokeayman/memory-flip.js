/* Memory Flip game module: setup modal and card matching gameplay */
// Memory Game word-count chooser
function chooseMemoryDifficulty(listName) {
  const available = getVocabWords(listName, navSchool, navClass).filter(word => word && String(word.vocab_word || '').trim());
  chooseGamePlayers(listName, chooseMemoryDifficulty);
  return;
  const levels = { easy: { pairs: 5, label: 'Easy · 10 cards' }, medium: { pairs: 9, label: 'Medium · 18 cards' }, hard: { pairs: 15, label: 'Hard · 30 cards' } };
  const modal = document.createElement('div');
  modal.className = 'game-inline-view game-setup-panel mx-auto my-4';
  modal.innerHTML = `<div class="game-setup-panel text-center">
    <h2 class="heading-font text-2xl font-bold text-amber-100 mb-2">🧠 Memory Game</h2>
    <p class="text-sm text-indigo-100 mb-4">Choose a difficulty level.</p>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4" role="group" aria-label="Memory difficulty level">
      ${Object.entries(levels).map(([level, config], index) => `<button type="button" class="memory-level-option rounded-lg border-2 px-3 py-3 text-sm font-bold transition ${index === 0 ? 'is-selected border-lime-300 bg-indigo-700 text-amber-100 ring-2 ring-lime-300' : 'border-indigo-300 bg-slate-900 text-indigo-100 hover:border-indigo-200 hover:bg-slate-800'}" data-level="${level}" aria-pressed="${index === 0}">${config.label}</button>`).join('')}
    </div>
    <div class="rounded-lg border border-indigo-200/25 bg-slate-800/80 p-3 mb-4 text-left">
      <label class="flex items-center gap-2 text-sm font-semibold text-indigo-50"><input id="memory-timer-enabled" type="checkbox" class="accent-teal-400"> Enable per-player timer</label>
      <div id="memory-timer-settings" class="hidden mt-2"><span class="text-xs font-medium text-amber-100">Time for each player</span><div class="grid grid-cols-4 gap-2 mt-1" role="group" aria-label="Memory timer duration"><input type="hidden" id="memory-timer-seconds" value="300"><button type="button" class="memory-timer-option rounded-lg border border-indigo-300 bg-slate-900 px-2 py-2 text-xs font-semibold text-indigo-100 transition hover:border-indigo-200 hover:bg-slate-800" data-seconds="60">1 min</button><button type="button" class="memory-timer-option rounded-lg border border-indigo-200/35 bg-slate-700 px-2 py-2 text-xs font-semibold text-indigo-50 transition hover:border-indigo-300 hover:bg-indigo-600" data-seconds="180">3 min</button><button type="button" class="memory-timer-option rounded-lg border-2 border-lime-300 bg-indigo-700 px-2 py-2 text-xs font-semibold text-amber-100 ring-2 ring-lime-300" data-seconds="300">5 min</button><button type="button" class="memory-timer-option rounded-lg border border-indigo-200/35 bg-slate-700 px-2 py-2 text-xs font-semibold text-indigo-50 transition hover:border-indigo-300 hover:bg-indigo-600" data-seconds="600">10 min</button></div></div>
    </div>
    <div class="flex gap-2"><button type="button" id="memory-level-start" class="flex-1 btn-primary">Start Game</button><button type="button" id="memory-level-cancel" class="flex-1 btn-outline">Cancel</button></div>
  </div>`;
  document.body.appendChild(modal);
  const memoryTimerToggle = modal.querySelector('#memory-timer-enabled');
  memoryTimerToggle.addEventListener('change', () => modal.querySelector('#memory-timer-settings').classList.toggle('hidden', !memoryTimerToggle.checked));
  modal.querySelectorAll('.memory-timer-option').forEach(option => option.addEventListener('click', () => { modal.querySelector('#memory-timer-seconds').value = option.dataset.seconds; modal.querySelectorAll('.memory-timer-option').forEach(button => button.classList.remove('border-lime-300', 'bg-indigo-700', 'ring-2', 'ring-lime-300', 'is-selected')); option.classList.add('border-lime-300', 'bg-indigo-700', 'ring-2', 'ring-lime-300', 'is-selected'); }));
  let selectedLevel = 'easy';
  let memoryStarting = false;
  const startMemoryButton = modal.querySelector('#memory-level-start');
  const memoryError = document.createElement('p');
  memoryError.id = 'memory-setup-error'; memoryError.className = 'hidden text-sm font-semibold text-rose-300 mb-3'; memoryError.setAttribute('role', 'alert');
  startMemoryButton.parentElement.before(memoryError);
  modal.querySelectorAll('.memory-level-option').forEach(option => option.addEventListener('click', () => { selectedLevel = levels[option.dataset.level] ? option.dataset.level : 'easy'; modal.querySelectorAll('.memory-level-option').forEach(button => { const active = button === option; button.classList.toggle('is-selected', active); button.classList.toggle('border-lime-300', active); button.classList.toggle('bg-indigo-700', active); button.classList.toggle('text-amber-100', active); button.classList.toggle('ring-2', active); button.classList.toggle('ring-lime-300', active); button.classList.toggle('border-indigo-300', !active); button.classList.toggle('bg-slate-900', !active); button.classList.toggle('text-indigo-100', !active); button.setAttribute('aria-pressed', String(active)); }); }));
  startMemoryButton.addEventListener('click', () => {
    if (memoryStarting) return;
    const config = levels[selectedLevel] || levels.easy;
    const players = Array.isArray(activeGamePlayers) ? activeGamePlayers.filter(player => player && player.student_name) : [];
    const timerValue = modal.querySelector('#memory-timer-seconds')?.value;
    const timerSeconds = memoryTimerToggle.checked ? (Number(timerValue) || 300) : 0;
    const currentWords = getVocabWords(listName, navSchool, navClass).filter(word => word && String(word.vocab_word || '').trim());
    if (currentWords.length < config.pairs || players.length < 1) {
      memoryError.textContent = currentWords.length < config.pairs ? `This list needs at least ${config.pairs} words for ${selectedLevel}.` : 'Select at least one player before starting.';
      memoryError.classList.remove('hidden');
      return;
    }
    memoryStarting = true; startMemoryButton.disabled = true; startMemoryButton.setAttribute('aria-busy', 'true'); memoryError.classList.add('hidden');
    try {
      activeGamePlayers = players.slice(0, 4);
      pendingGamePlayers = activeGamePlayers.length;
      activeGameReward = Math.max(0, Math.floor(Number(pendingGameReward) || 0));
      activeGameRewardClaimed = false;
      resetGameTurnState();
      modal.remove();
      openGameMemory(listName, selectedLevel, timerSeconds);
    } catch (error) {
      memoryStarting = false; startMemoryButton.disabled = false; startMemoryButton.removeAttribute('aria-busy');
      memoryError.textContent = 'Memory could not start. Check the vocabulary list and try again.'; memoryError.classList.remove('hidden');
    }
  });
  modal.querySelector('#memory-level-cancel').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
}
window.chooseMemoryDifficulty = chooseMemoryDifficulty;

// Responsive Auto-Scaling Typography
const getDynamicTextClass = (word, totalCards = 10) => {
  const len = (word || '').trim().length;

  // For large grids (18 or 30 cards) where each card is physically smaller:
  if (totalCards > 12) {
    if (len <= 4) return 'text-sm sm:text-base font-extrabold';
    if (len <= 7) return 'text-xs sm:text-sm font-bold';
    return 'text-[11px] sm:text-xs font-bold';
  }

  // For small grids (Easy 10 cards) where cards are physically larger:
  if (len <= 4) return 'text-xl sm:text-2xl font-extrabold';
  if (len <= 7) return 'text-base sm:text-lg font-bold';
  return 'text-sm sm:text-base font-bold';
};
window.getDynamicTextClass = getDynamicTextClass;
const getWordFontSize = (word, totalCards = 10) => getDynamicTextClass(word, totalCards);
window.getWordFontSize = getWordFontSize;

function getMemoryPowerupIcon(kind, suffix = 'card', className = 'memory-powerup-art') {
  const id = `memory-${String(kind).replace(/[^a-z0-9-]/gi, '')}-${suffix}`;
  const icons = {
    bomb: `<svg class="${className}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><radialGradient id="${id}-core" cx="35%" cy="28%"><stop stop-color="#fff5bb"/><stop offset=".28" stop-color="#fb923c"/><stop offset=".72" stop-color="#e11d48"/><stop offset="1" stop-color="#4c1d95"/></radialGradient><linearGradient id="${id}-metal" x1="34" y1="22" x2="76" y2="94"><stop stop-color="#fff1a8"/><stop offset=".42" stop-color="#fb923c"/><stop offset="1" stop-color="#be123c"/></linearGradient></defs>
      <circle cx="60" cy="64" r="45" stroke="#fb7185" stroke-opacity=".3" stroke-width="2" stroke-dasharray="3 7"/>
      <path d="M60 24c1-12 14-12 15-22" stroke="url(#${id}-metal)" stroke-width="8" stroke-linecap="round"/><path d="m75 2 5 7 9 2-7 5-1 9-6-7-9-1 7-6z" fill="#fff7ad" stroke="#f97316" stroke-width="2"/>
      <path d="m60 6 3 10 10 3-10 3-3 10-3-10-10-3 10-3zM105 36l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM15 38l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#fef08a"/>
      <circle cx="60" cy="69" r="38" fill="url(#${id}-core)" stroke="#3b164e" stroke-width="5"/><ellipse cx="47" cy="53" rx="13" ry="7" transform="rotate(-30 47 53)" fill="#fff" fill-opacity=".72"/><path d="M33 84c12 10 35 12 51-1" stroke="#fff7d6" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
      <path d="m93 77 12 12m-7-19 17 2m-27 27 2 12" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
    magnet: `<svg class="${className}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="${id}-arch" x1="25" y1="24" x2="92" y2="88"><stop stop-color="#fb7185"/><stop offset=".48" stop-color="#e11d48"/><stop offset=".52" stop-color="#38bdf8"/><stop offset="1" stop-color="#2563eb"/></linearGradient><linearGradient id="${id}-steel" x1="34" y1="30" x2="80" y2="92"><stop stop-color="#fff"/><stop offset=".45" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></linearGradient></defs>
      <circle cx="60" cy="61" r="49" stroke="#67e8f9" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 7"/><path d="M24 47V64a36 36 0 0 0 72 0V47" stroke="url(#${id}-arch)" stroke-width="23" stroke-linecap="round"/><path d="M24 48V35h24v26H24zm48 0V35h24v26H72z" fill="url(#${id}-steel)" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/><path d="M29 39h14m34 0h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M38 24c10-9 34-12 46-1M13 69c-1-13 3-24 11-33m72 0c9 11 12 22 11 33" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 7"/><path d="m58 8 3 7 7 2-7 2-3 7-2-7-7-2 7-2zM107 75l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM15 84l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fde68a"/>
    </svg>`,
    shuffle: `<svg class="${className}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="${id}-portal" x1="28" y1="22" x2="91" y2="99"><stop stop-color="#67e8f9"/><stop offset=".48" stop-color="#6366f1"/><stop offset="1" stop-color="#e879f9"/></linearGradient><linearGradient id="${id}-card" x1="27" y1="34" x2="73" y2="92"><stop stop-color="#fff"/><stop offset="1" stop-color="#bfdbfe"/></linearGradient></defs>
      <circle cx="60" cy="61" r="47" stroke="url(#${id}-portal)" stroke-width="4" stroke-dasharray="5 6"/><path d="M28 79c-8-21 2-46 22-54 15-6 32-2 42 10" stroke="#67e8f9" stroke-width="5" stroke-linecap="round"/><path d="m84 28 10 7 2-12" stroke="#67e8f9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 43c8 21-2 46-22 54-15 6-32 2-42-10" stroke="#e879f9" stroke-width="5" stroke-linecap="round"/><path d="m36 94-10-7-2 12" stroke="#e879f9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="rotate(-13 49 60)"><rect x="30" y="34" width="37" height="51" rx="7" fill="url(#${id}-card)" stroke="#312e81" stroke-width="4"/><path d="M38 45h20M38 52h12" stroke="#60a5fa" stroke-width="3" stroke-linecap="round"/><circle cx="49" cy="67" r="9" fill="#818cf8"/><circle cx="49" cy="67" r="4" fill="#fef08a"/></g><g transform="rotate(14 75 59)"><rect x="58" y="39" width="31" height="43" rx="6" fill="#312e81" stroke="#c4b5fd" stroke-width="3"/><path d="M66 50h15m-15 7h11" stroke="#c4b5fd" stroke-width="2.5" stroke-linecap="round"/><path d="m74 62 2.4 4.8 5.3.8-3.8 3.7.9 5.2-4.8-2.5-4.8 2.5.9-5.2-3.8-3.7 5.3-.8z" fill="#fde68a"/></g>
    </svg>`
  };
  return icons[kind] || icons.bomb;
}

function getMemoryPowerupStatus(kind, message) {
  const visualKind = kind === 'radar' ? 'magnet' : (kind === 'ditto' ? 'shuffle' : kind);
  return `<span class="memory-powerup-message memory-powerup-message--${visualKind}">${getMemoryPowerupIcon(visualKind, 'status', 'memory-powerup-status-icon')}<span>${message}</span></span>`;
}

// Power-Up Deck Generation with Strict 2-Card Per Type Cap & Zero-Text Roster
function generateMemoryDeck(vocabWords, difficulty = 'easy', isTimerActive = false) {
  const levels = { easy: 5, medium: 9, hard: 15 };
  const totalPairs = typeof difficulty === 'number' ? difficulty : (levels[difficulty] || 5);
  const totalGridCards = totalPairs * 2;

  const validWords = (Array.isArray(vocabWords) ? vocabWords : []).filter(w => w && String(w.vocab_word || '').trim());
  const chosenWords = validWords.slice().sort(() => Math.random() - 0.5).slice(0, totalPairs);
  const neededMysteryPairs = Math.max(0, totalPairs - chosenWords.length);

  const cards = [];
  chosenWords.forEach((word, pairIndex) => {
    const cleanWord = String(word.vocab_word).trim().toLowerCase().replace(/[^a-z0-9]/g, '-');
    const pairId = `memory-pair-${pairIndex}-${cleanWord}`;
    cards.push({
      pairId,
      cardId: `${pairId}-word`,
      type: 'word',
      word
    });
    cards.push({
      pairId,
      cardId: `${pairId}-image`,
      type: 'image',
      word
    });
  });

  if (neededMysteryPairs > 0) {
    // Strict 2-Card Cap Per Power-Up Type: maximum 2 bombs, 2 magnets, 2 shuffles per match (1 pair each)
    const MAX_PER_TYPE = 2;
    const availableTypes = ['bomb', 'magnet', 'shuffle'];

    // Select distinct power-up types (at most 1 pair = 2 cards each)
    const shuffledTypes = availableTypes.slice().sort(() => Math.random() - 0.5);
    const selectedTypes = shuffledTypes.slice(0, Math.min(neededMysteryPairs, availableTypes.length));

    selectedTypes.forEach((type, m) => {
      const pairId = `memory-powerup-${m}-${type}-${Math.random().toString(36).slice(2, 6)}`;
      cards.push({
        pairId,
        cardId: `${pairId}-a`,
        type: 'powerup',
        powerup: type,
        mystery: { kind: type, title: type },
        word: { vocab_word: type }
      });
      cards.push({
        pairId,
        cardId: `${pairId}-b`,
        type: 'powerup',
        powerup: type,
        mystery: { kind: type, title: type },
        word: { vocab_word: type }
      });
    });

    // If still more pairs needed (e.g. extremely short vocabulary lists), fill with repeated vocabulary pairs
    const remainingNeededPairs = neededMysteryPairs - selectedTypes.length;
    if (remainingNeededPairs > 0 && validWords.length > 0) {
      for (let r = 0; r < remainingNeededPairs; r++) {
        const word = validWords[r % validWords.length];
        const cleanWord = String(word.vocab_word).trim().toLowerCase().replace(/[^a-z0-9]/g, '-');
        const pairId = `memory-pair-extra-${r}-${cleanWord}`;
        cards.push({
          pairId,
          cardId: `${pairId}-word`,
          type: 'word',
          word
        });
        cards.push({
          pairId,
          cardId: `${pairId}-image`,
          type: 'image',
          word
        });
      }
    } else if (remainingNeededPairs > 0) {
      // Fallback placeholder pairs if no vocabulary words are present at all
      for (let r = 0; r < remainingNeededPairs; r++) {
        const placeholderWord = { vocab_word: `Word ${r + 1}`, vocab_image: '' };
        const pairId = `memory-pair-placeholder-${r}`;
        cards.push({
          pairId,
          cardId: `${pairId}-word`,
          type: 'word',
          word: placeholderWord
        });
        cards.push({
          pairId,
          cardId: `${pairId}-image`,
          type: 'image',
          word: placeholderWord
        });
      }
    }
  }

  const shuffledCards = cards.sort(() => Math.random() - 0.5);
  return {
    cards: shuffledCards,
    vocabWords: chosenWords,
    neededMysteryPairs,
    totalPairs,
    totalGridCards
  };
}
window.generateMemoryDeck = generateMemoryDeck;

// Memory Game - One card shows word, other shows image
function openGameMemory(listName, difficulty = 'easy', timerSeconds = 0, studentWordCount = null) {
  window.ensureMasterCardBackDefs?.();
  const memoryLevels = { easy: { pairs: 5, columns: 5, rows: 2 }, medium: { pairs: 9, columns: 6, rows: 3 }, hard: { pairs: 15, columns: 10, rows: 3 } };
  const selectedDifficulty = memoryLevels[difficulty] ? difficulty : 'easy';
  const levelConfig = currentRole === 'student' && [5, 10, 15].includes(studentWordCount) ? { pairs: studentWordCount, columns: studentWordCount === 15 ? 10 : 5, rows: studentWordCount === 5 ? 2 : studentWordCount === 10 ? 4 : 3 } : memoryLevels[selectedDifficulty] || memoryLevels.easy;
  setGameReplay(() => { resetGameTurnState(); openGameMemory(listName, selectedDifficulty, timerSeconds, studentWordCount); });
  const words = getGameWords(listName).filter(word => word && String(word.vocab_word || '').trim());
  if (!words.length || !Array.isArray(activeGamePlayers) || !activeGamePlayers.some(player => player && player.student_name)) {
    toast('Memory needs at least one valid vocabulary word and at least one selected player.');
    return;
  }
  if (activeGamePlayers.length === 1) {
    activeGamePlayers.push(window.createRobotPlayer?.(window.selectedBotDifficulty || 'normal') || {
      student_name: 'Robot',
      avatar_pokemon_id: 137,
      __backendId: 'bot-robot',
      isBot: true,
      botDifficulty: window.selectedBotDifficulty || 'normal'
    });
    pendingGamePlayers = 2;
  }
  if (typeof window !== 'undefined' && typeof window._chosenFirstPlayerIndex === 'number' && window._chosenFirstPlayerIndex >= 0 && window._chosenFirstPlayerIndex < activeGamePlayers.length) {
    activeGamePlayerIndex = window._chosenFirstPlayerIndex;
    window._chosenFirstPlayerIndex = null;
  }
  
  // Build deck with dynamic mystery filler cards
  const isTimerActive = Number.isFinite(Number(timerSeconds)) && Number(timerSeconds) > 0;
  const deckData = generateMemoryDeck(words, selectedDifficulty, isTimerActive);
  const pairs = deckData.cards;
  const selectedWords = deckData.vocabWords;
  
  let flipped = [];
  let matched = new Set();
  let mismatchLocked = false;
  let checkTimer = null;
  let mismatchTimer = null;
  const botMemory = new Map();
  let memoryBotTimer = null;
  const clearMemoryBot = () => {
    if (memoryBotTimer) {
      if (typeof window.clearWaitForGameWordAloud === 'function') {
        window.clearWaitForGameWordAloud(memoryBotTimer);
      }
      clearTimeout(memoryBotTimer);
      memoryBotTimer = null;
    }
  };

  const checkMemoryBotTurn = () => {
    clearMemoryBot();
    if (!document.body.contains(modal) || matched.size >= pairs.length) return;
    const curPlayer = activeGamePlayers[activeGamePlayerIndex];
    if (!curPlayer?.isBot) return;

    const diff = curPlayer.botDifficulty || window.selectedBotDifficulty || 'normal';
    const thinkDelay = diff === 'hard' ? 650 : ((diff === 'normal' || diff === 'medium') ? 900 : 1200);
    const scheduleFn = typeof window.waitForGameWordAloud === 'function' ? window.waitForGameWordAloud : setTimeout;

    memoryBotTimer = scheduleFn(() => {
      memoryBotTimer = null;
      if (!document.body.contains(modal) || activeGamePlayers[activeGamePlayerIndex] !== curPlayer) return;
      if (mismatchLocked || flipped.length >= 2) return;

      const availableCards = Array.from(grid.querySelectorAll('.memory-card')).filter(c => {
        const idx = Number(c.dataset.index);
        return !matched.has(idx) && !flipped.includes(idx);
      });
      if (!availableCards.length) return;

      const memoryProb = diff === 'hard' ? 0.90 : ((diff === 'normal' || diff === 'medium') ? 0.60 : 0.25);
      let knownPair = null;

      if (Math.random() < memoryProb) {
        const pairMap = new Map();
        for (const c of availableCards) {
          const idx = Number(c.dataset.index);
          const pId = botMemory.get(idx);
          if (pId) {
            if (pairMap.has(pId)) {
              knownPair = [pairMap.get(pId), c];
              break;
            } else {
              pairMap.set(pId, c);
            }
          }
        }
      }

      if (knownPair) {
        knownPair[0].click();
        setTimeout(() => {
          if (!document.body.contains(modal) || activeGamePlayers[activeGamePlayerIndex] !== curPlayer) return;
          knownPair[1].click();
        }, 750);
      } else {
        const c1 = availableCards[Math.floor(Math.random() * availableCards.length)];
        c1.click();
        setTimeout(() => {
          if (!document.body.contains(modal) || activeGamePlayers[activeGamePlayerIndex] !== curPlayer) return;
          const idx1 = Number(c1.dataset.index);
          const p1Id = pairs[idx1]?.pairId;
          let matchingCard = null;
          if (Math.random() < memoryProb && p1Id) {
            const rem = availableCards.filter(c => c !== c1);
            matchingCard = rem.find(c => botMemory.get(Number(c.dataset.index)) === p1Id);
          }
          if (matchingCard) {
            matchingCard.click();
          } else {
            const rem = availableCards.filter(c => c !== c1 && !flipped.includes(Number(c.dataset.index)));
            if (rem.length) {
              const c2 = rem[Math.floor(Math.random() * rem.length)];
              c2.click();
            }
          }
        }, 800);
      }
    }, 1100);
  };
  let roundToken = `${Date.now()}-${Math.random()}`;
  const clearMemoryRoundTimers = () => {
    if (checkTimer) { clearTimeout(checkTimer); checkTimer = null; }
    if (mismatchTimer) { clearTimeout(mismatchTimer); mismatchTimer = null; }
  };
  const invalidateMemoryRound = () => { clearMemoryRoundTimers(); roundToken = `${Date.now()}-${Math.random()}`; };

  // Single source of truth for flipped card faces. Prevents any card from ever getting stuck face-up.
  const syncCardFaces = () => {
    grid.querySelectorAll('.memory-card').forEach(c => {
      const i = Number(c.dataset.index);
      const inner = c.querySelector('.memory-card-inner');
      if (!inner) return;
      const shouldBeFlipped = matched.has(i) || flipped.includes(i);
      if (inner.classList.contains('flipped') !== shouldBeFlipped) {
        inner.classList.toggle('flipped', shouldBeFlipped);
      }
      c.classList.toggle('is-flipped', shouldBeFlipped);
      c.classList.toggle('flipped', shouldBeFlipped);
      c.setAttribute('aria-pressed', String(shouldBeFlipped));
      if (!flipped.includes(i)) {
        c.classList.remove('memory-card-mismatch');
      }
    });
  };

  const resetMismatchState = () => {
    if (mismatchTimer) {
      clearTimeout(mismatchTimer);
      mismatchTimer = null;
    }
    grid.querySelectorAll('.memory-card.memory-card-mismatch').forEach(c => {
      c.classList.remove('memory-card-mismatch');
    });
    flipped = [];
    mismatchLocked = false;
    grid._memoryLockAt = 0;
    syncCardFaces();
    checkMemoryBotTurn();
  };
  
  const modal = document.createElement('div');
  modal.dataset.memoryInline = 'true';
  modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
  modal.innerHTML = `<div class="memory-game-shell bg-white rounded-2xl shadow-2xl">
    <div class="memory-game-header bg-gradient-to-r from-purple-500 to-purple-600 p-4 flex items-center justify-between rounded-t-2xl">
      <h2 class="heading-font text-2xl font-bold text-white text-center flex-1">🧠 Memory Game</h2>
      <div class="flex items-center gap-2 flex-wrap justify-end">${gameSoundControls()}<button id="game-close" class="text-white hover:bg-white/20 hover:text-yellow-200 text-2xl font-bold w-10 h-9 rounded-xl bg-white/10 border border-white/10 transition-all duration-200 shadow-lg shadow-purple-950/10" aria-label="Close game" title="Close">×</button></div>
    </div>
    <div class="memory-game-body">
      <div class="game-player-hud-slot memory-game-hud flex justify-center w-full"></div>
      <div id="memory-grid" class="memory-game-grid" style="perspective: 1000px; container-type: size;"></div>
      <div class="memory-game-status text-center">
        <p id="memory-status" class="text-lg font-bold text-gray-700"></p>
      </div>
    </div>
  </div>`;

  const memoryGamesArea = document.getElementById(currentRole === 'student' ? 'student-tab-games' : 'class-subtab-games');
  const memoryGamesHub = memoryGamesArea?.querySelector(':scope > .glass-container');
  if (memoryGamesArea && memoryGamesHub) {
    memoryGamesArea.querySelectorAll(':scope > .game-inline-view, :scope > .game-popup-modal').forEach(view => view.remove());
    const inlineMemoryView = document.createElement('div');
    inlineMemoryView.className = 'game-inline-view';
    inlineMemoryView.dataset.inGamesHub = 'true';
    inlineMemoryView.appendChild(modal);
    memoryGamesArea.appendChild(inlineMemoryView);
    memoryGamesHub.hidden = true;
    modal.classList.remove('fixed', 'inset-0', 'bg-black/50', 'z-50', 'p-4');
  } else {
    document.body.appendChild(modal);
  }
  modal._cleanupMemoryRound = invalidateMemoryRound;
  window._activeMemoryModal = modal;
  attachGameSoundControls(modal);
  attachGameFullscreen(modal);
  renderGamePlayerHud(modal, selectedWords.length, 0);
  startPlayerTurnTimer(modal, timerSeconds);
  
  const style = document.createElement('style');
  style.textContent = `
    @keyframes cardHoloSweep {
      0% { transform: translateX(-140%) rotate(25deg); opacity: 0; }
      20% { opacity: 0.95; }
      80% { opacity: 0.8; }
      100% { transform: translateX(140%) rotate(25deg); opacity: 0; }
    }
    @keyframes cardMatchBurst {
      0% { transform: scale(1.02); filter: brightness(1); }
      40% { transform: scale(1.12) translateY(-4px); filter: brightness(1.3) drop-shadow(0 0 20px rgba(74, 222, 128, 0.95)); }
      100% { transform: scale(1.05) translateY(-2px); filter: brightness(1.2) drop-shadow(0 0 14px rgba(74, 222, 128, 0.85)); }
    }
    @keyframes memoryBombDetonate {
      0%, 18% { transform: scale(1); opacity: 1; filter: brightness(1); }
      42% { transform: scale(1.12) rotate(-5deg); opacity: 1; filter: brightness(1.8) drop-shadow(0 0 18px #fb923c); }
      68% { transform: scale(1.28) rotate(8deg); opacity: 1; filter: brightness(2.4) drop-shadow(0 0 32px #fb7185); }
      82% { transform: scale(1.38) rotate(-4deg); opacity: 1; filter: brightness(3.3) drop-shadow(0 0 42px #fde68a); }
      100% { transform: scale(0.12) rotate(150deg); opacity: 0; filter: brightness(2.2) blur(8px); }
    }
    @keyframes memoryBombFlash {
      0%, 38% { opacity: 0; transform: scale(0.1); }
      58% { opacity: 0.95; transform: scale(0.72); }
      100% { opacity: 0; transform: scale(1.8); }
    }
    @keyframes memoryBombRipple {
      0%, 100% { transform: translate(0, 0) scale(1); filter: brightness(1); }
      24% { transform: translate(-3px, -4px) scale(0.97); filter: brightness(1.15); }
      48% { transform: translate(3px, 2px) scale(1.035); filter: brightness(1.32); }
      74% { transform: translate(-1px, 1px) scale(0.99); filter: brightness(1.1); }
    }
    @keyframes memoryMagnetActivate {
      0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(56, 189, 248, 0)); }
      24% { transform: scale(1.06) rotate(-4deg); filter: drop-shadow(0 0 16px rgba(56, 189, 248, 0.8)); }
      48% { transform: scale(1.14) rotate(5deg); filter: drop-shadow(0 0 28px rgba(56, 189, 248, 1)); }
      74% { transform: scale(0.96) rotate(-2deg); filter: drop-shadow(0 0 24px rgba(192, 132, 252, 1)); }
    }
    @keyframes memoryMagnetPull {
      0%, 12% { transform: translate3d(0, 0, 0) scale(1) rotate(0); filter: drop-shadow(0 0 0 rgba(56, 189, 248, 0)); }
      34% { transform: translate3d(var(--memory-pull-x-early), var(--memory-pull-y-early), 0) scale(1.04) rotate(8deg); filter: drop-shadow(0 0 22px rgba(56, 189, 248, 0.9)); }
      62% { transform: translate3d(var(--memory-pull-x-middle), var(--memory-pull-y-middle), 0) scale(0.82) rotate(-10deg); filter: drop-shadow(0 0 34px rgba(56, 189, 248, 1)); }
      86%, 100% { transform: translate3d(var(--memory-pull-x), var(--memory-pull-y), 0) scale(0.55) rotate(360deg); filter: drop-shadow(0 0 36px rgba(192, 132, 252, 1)); }
    }
    @keyframes memoryShuffleBurst {
      0%, 16% { transform: scale(1) rotate(0); filter: drop-shadow(0 0 0 rgba(129, 140, 248, 0)); }
      46% { transform: scale(1.1) rotate(70deg); filter: drop-shadow(0 0 22px rgba(129, 140, 248, 0.95)); }
      76% { transform: scale(1.02) rotate(220deg); filter: drop-shadow(0 0 28px rgba(232, 121, 249, 0.95)); }
      100% { transform: scale(0.18) rotate(540deg); opacity: 0; filter: blur(5px); }
    }
    @keyframes cardVanishFade {
      0% { transform: scale(1.05); opacity: 1; filter: brightness(1.3) drop-shadow(0 0 15px rgba(74, 222, 128, 0.9)); }
      100% { transform: scale(0); opacity: 0; filter: brightness(2) blur(4px); }
    }
    @keyframes cardMismatchWobble {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-6px); }
      40% { transform: translateX(6px); }
      60% { transform: translateX(-3px); }
      80% { transform: translateX(3px); }
    }
    @keyframes gaBoardShake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-6px) rotate(-0.5deg); }
      40%, 80% { transform: translateX(6px) rotate(0.5deg); }
    }
    .ga-board-shake {
      animation: gaBoardShake 1.45s cubic-bezier(0.36, 0.07, 0.19, 0.97) both !important;
    }
    @keyframes gaDittoWobble {
      0% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(0.85) rotate(180deg); }
      100% { transform: scale(1) rotate(360deg); }
    }
    .ga-ditto-wobble {
      animation: gaDittoWobble 0.4s ease-in-out both !important;
    }
    
    .memory-card {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
      cursor: pointer;
      position: relative;
      border-radius: 14px;
      overflow: visible !important;
      perspective: 1000px;
      -webkit-perspective: 1000px;
      aspect-ratio: 1 / 1;
      width: 100%;
      height: 100%;
      transition: transform 0.12s ease-out;
    }
    .memory-card:active:not(.memory-card-matched):not(.memory-card-disappeared) {
      transform: scale(0.96);
    }
    .memory-card:not(.is-flipped):not(.flipped):not(.memory-card-matched):hover {
      transform: translateY(-2px);
    }
    .memory-card.memory-card-mismatch {
      animation: cardMismatchWobble 0.35s ease forwards;
    }
    .memory-card.memory-card-matched {
      animation: cardMatchBurst 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      pointer-events: none !important;
    }
    .memory-card.memory-card-powerup-bomb.memory-card-matched {
      z-index: 15;
      animation: memoryBombDetonate 3.2s cubic-bezier(0.18, 0.72, 0.16, 1) forwards !important;
    }
    .memory-card.memory-card-powerup-bomb::after {
      content: '';
      position: absolute;
      z-index: 20;
      inset: -34%;
      border: 3px solid rgba(255, 226, 153, 0.95);
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 246, 190, 0.9) 0 7%, rgba(251, 146, 60, 0.78) 10% 18%, rgba(244, 63, 94, 0.35) 30%, transparent 70%);
      opacity: 0;
      pointer-events: none;
    }
    .memory-card.memory-card-powerup-bomb.memory-card-matched::after {
      animation: memoryBombFlash 3s ease-out forwards;
    }
    .memory-grid-bomb-shockwave .memory-card:not(.memory-card-matched):not(.memory-card-disappeared) {
      animation: memoryBombRipple 2.4s ease-out both;
    }
    .memory-grid-bomb-shockwave .memory-card:nth-child(3n + 1):not(.memory-card-matched) { animation-delay: 0.02s; }
    .memory-grid-bomb-shockwave .memory-card:nth-child(3n + 2):not(.memory-card-matched) { animation-delay: 0.07s; }
    .memory-grid-bomb-shockwave .memory-card:nth-child(3n):not(.memory-card-matched) { animation-delay: 0.12s; }
    .memory-card.memory-card-powerup-magnet.memory-card-matched {
      animation: memoryMagnetActivate 3.15s ease-in-out both !important;
    }
    .memory-card.memory-card-magnet-pull {
      z-index: 18;
      animation: memoryMagnetPull 2.75s cubic-bezier(0.2, 0.75, 0.18, 1) forwards !important;
      pointer-events: none !important;
    }
    .memory-card.memory-card-powerup-shuffle.memory-card-matched {
      animation: memoryShuffleBurst 3.15s cubic-bezier(0.25, 0.8, 0.18, 1) forwards !important;
    }
    .memory-card.memory-card-shuffle-flight {
      z-index: 10;
      transform: translate3d(var(--memory-shuffle-x), var(--memory-shuffle-y), 0) scale(0.86) rotate(-12deg) !important;
      transition: none !important;
    }
    .memory-card.memory-card-shuffle-flight.is-shuffling {
      transform: translate3d(0, 0, 0) scale(1) rotate(360deg) !important;
      transition: transform 2.35s cubic-bezier(0.2, 0.78, 0.18, 1) !important;
    }
    .memory-powerup-art { width: 68%; height: 68%; overflow: visible; filter: drop-shadow(0 8px 8px rgba(15, 23, 42, 0.45)); }
    .memory-powerup-status-icon { width: 2.4rem; height: 2.4rem; flex: 0 0 auto; overflow: visible; filter: drop-shadow(0 3px 5px rgba(15, 23, 42, 0.45)); }
    .memory-powerup-message { display: inline-flex; align-items: center; gap: 0.65rem; }
    .memory-powerup-art--bomb { animation: memoryNovaIdle 2.6s ease-in-out infinite; }
    .memory-powerup-art--magnet { animation: memoryMagnetIdle 2.8s ease-in-out infinite; }
    .memory-powerup-art--shuffle { animation: memoryPortalIdle 3s ease-in-out infinite; }
    .memory-card-powerup-bomb.memory-card-matched .memory-powerup-art--bomb { animation: memoryNovaCharge 3.1s ease-in-out both; }
    .memory-card-powerup-magnet.memory-card-matched .memory-powerup-art--magnet { animation: memoryMagnetCharge 3.1s ease-in-out both; }
    .memory-card-powerup-shuffle.memory-card-matched .memory-powerup-art--shuffle { animation: memoryPortalCharge 3.1s ease-in-out both; }
    .memory-card.memory-card-magnet-pull::after {
      content: ''; position: absolute; inset: -12%; border: 2px solid rgba(103, 232, 249, .85); border-radius: 24%;
      background: radial-gradient(ellipse, rgba(103, 232, 249, .2), transparent 68%); pointer-events: none;
      animation: memoryMagneticHalo 2.75s ease-in-out both;
    }
    @keyframes memoryNovaIdle { 50% { transform: translateY(-4px) rotate(5deg) scale(1.04); } }
    @keyframes memoryMagnetIdle { 50% { transform: translateY(-3px) rotate(-5deg) scale(1.04); } }
    @keyframes memoryPortalIdle { 50% { transform: translateY(-4px) rotate(8deg) scale(1.05); } }
    @keyframes memoryNovaCharge { 0%, 15% { transform: scale(.85); filter: brightness(.85) drop-shadow(0 0 0 #fb7185); } 65% { transform: scale(1.22); filter: brightness(1.7) drop-shadow(0 0 24px #fb7185); } 84% { transform: scale(1.34); filter: brightness(2.2) drop-shadow(0 0 34px #fde68a); } 100% { transform: scale(.3); opacity: .2; } }
    @keyframes memoryMagnetCharge { 0%, 15% { transform: scale(.8) rotate(-10deg); filter: drop-shadow(0 0 0 #38bdf8); } 48% { transform: scale(1.14) rotate(12deg); filter: drop-shadow(0 0 22px #38bdf8); } 78% { transform: scale(1.22) rotate(-8deg); filter: drop-shadow(0 0 32px #c084fc); } 100% { transform: scale(.55); opacity: .3; } }
    @keyframes memoryPortalCharge { 0%, 15% { transform: scale(.82) rotate(-18deg); } 52% { transform: scale(1.18) rotate(150deg); filter: drop-shadow(0 0 20px #818cf8); } 82% { transform: scale(1.25) rotate(310deg); filter: drop-shadow(0 0 34px #e879f9); } 100% { transform: scale(.45) rotate(540deg); opacity: .25; } }
    @keyframes memoryMagneticHalo { 0%, 100% { opacity: 0; transform: scale(.65) rotate(0); } 38% { opacity: .85; transform: scale(1.08) rotate(110deg); } 72% { opacity: .95; transform: scale(.92) rotate(250deg); } }
    .memory-card.memory-card-disappearing {
      animation: cardVanishFade 0.32s ease-in forwards !important;
      pointer-events: none !important;
    }
    .memory-card.memory-card-disappeared,
    .memory-card.memory-card-disappeared *,
    .memory-card.memory-card-disappeared .memory-card-inner,
    .memory-card.memory-card-disappeared .memory-card-front,
    .memory-card.memory-card-disappeared .memory-card-back {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
      transform: scale(0) !important;
    }
    
    .memory-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      transform-style: preserve-3d;
      -webkit-transform-style: preserve-3d;
      transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      will-change: transform;
    }
    .memory-card-inner.flipped,
    .memory-card.is-flipped .memory-card-inner,
    .memory-card.flipped .memory-card-inner {
      transform: rotateY(180deg) !important;
    }
    
    .memory-card-front, .memory-card-back {
      position: absolute !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      border-radius: inherit !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      backface-visibility: hidden !important;
      -webkit-backface-visibility: hidden !important;
      pointer-events: none !important;
      transform-style: preserve-3d;
      -webkit-transform-style: preserve-3d;
    }
    .memory-card-front {
      transform: rotateY(0deg) translateZ(1px) !important;
      -webkit-transform: rotateY(0deg) translateZ(1px) !important;
      background: #ffffff;
    }
    .memory-card-back {
      transform: rotateY(180deg) translateZ(1px) !important;
      -webkit-transform: rotateY(180deg) translateZ(1px) !important;
      background: #ffffff !important;
    }
    .memory-card-inner.flipped .memory-card-back,
    .memory-card.is-flipped .memory-card-back,
    .memory-card.flipped .memory-card-back {
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.8), 0 8px 24px rgba(56, 189, 248, 0.35);
    }
    
    .memory-card:focus,
    .memory-card:focus-visible,
    .memory-card-inner:focus,
    .memory-card-inner:focus-visible {
      outline: none !important;
      box-shadow: none !important;
    }
    .memory-card:not(.is-flipped):not(.flipped) .memory-card-back {
      visibility: hidden !important;
      pointer-events: none !important;
    }
    .memory-card.is-flipped .memory-card-front,
    .memory-card.flipped .memory-card-front {
      visibility: hidden !important;
      pointer-events: none !important;
    }
    .memory-card-back::after {
      content: '';
      position: absolute;
      inset: -60%;
      background: linear-gradient(
        115deg,
        transparent 0%,
        rgba(255, 255, 255, 0) 36%,
        rgba(255, 255, 255, 0.35) 44%,
        rgba(147, 197, 253, 0.85) 49%,
        rgba(255, 255, 255, 0.95) 51%,
        rgba(255, 255, 255, 0.35) 56%,
        rgba(255, 255, 255, 0) 64%,
        transparent 100%
      );
      transform: translateX(-140%) rotate(25deg);
      pointer-events: none;
      z-index: 10;
      opacity: 0;
    }
    .memory-card-inner.flipped .memory-card-back::after {
      animation: cardHoloSweep 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) 0.08s forwards;
    }
    html:has(.ga-stage), body.ga-playing { overflow: hidden !important; box-sizing: border-box; }
    *, *::before, *::after { box-sizing: border-box; }
    .memory-game-shell { position: relative; inset: auto; width: 100%; max-width: 100%; height: auto; min-height: 0; max-height: 92vh; overflow: hidden; display: flex; flex-direction: column; margin: 0; padding: 0; transform: none; box-sizing: border-box; }
    .game-fullscreen-active .memory-game-shell { position: relative; inset: auto; width: 100%; max-width: none; height: 100%; min-height: 0; max-height: none; overflow: hidden; }
    .game-inline-view .memory-game-shell { position: relative; inset: auto; width: 100%; height: 100%; min-height: 0; max-height: 85vh; overflow: hidden; display: flex; flex-direction: column; }
    .game-inline-view .memory-game-shell .memory-game-header { flex: 0 0 auto; }
    .game-inline-view .memory-game-shell .memory-game-body { flex: 1 1 0%; min-height: 0; height: 100%; overflow: hidden; }
    .game-inline-view .memory-game-shell .memory-game-grid { flex: 1 1 0%; min-height: 0; height: 100%; align-content: center; justify-content: center; overflow: hidden; }
    .game-inline-view .memory-game-shell .game-player-hud-slot { flex: 0 0 auto; min-height: 0; }
    @media (max-width: 640px) {
      .game-inline-view .memory-game-shell { height: 100%; min-height: 0; max-height: 85vh; overflow: hidden; }
      .game-inline-view .memory-game-shell .memory-game-body { min-height: 0; height: 100%; overflow: hidden; }
      .game-inline-view .memory-game-shell .memory-game-grid { height: 100%; min-height: 0; overflow: hidden; }
    }
    .memory-game-header, .memory-game-body, .memory-game-hud, .memory-game-status, .memory-game-grid { min-height: 0; }
    .memory-game-body { flex: 1 1 0%; min-height: 0; max-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(4px, 1vh, 10px); padding: clamp(6px, 1vh, 12px); overflow: hidden; }
    html body > .ga-stage .memory-game-body, html body > .ga-stage .ga-stage-shell > .memory-game-body { width: 100% !important; max-width: none !important; padding-left: clamp(0.75rem, 2vw, 2.5rem) !important; padding-right: clamp(0.75rem, 2vw, 2.5rem) !important; }
    .memory-game-grid { width: 100%; height: 100%; flex: 1 1 0%; min-width: 0; min-height: 0; max-height: 100%; display: grid; align-content: center; justify-content: center; align-items: center; justify-items: center; gap: var(--memory-gap, 8px); grid-template-columns: repeat(var(--memory-cols, 4), minmax(0, 1fr)); grid-template-rows: repeat(var(--memory-rows, 4), minmax(0, 1fr)); overflow: hidden; box-sizing: border-box; background: transparent !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; }
    html body > .ga-stage[data-ga-theme] .memory-game-grid, html body > .ga-stage:not([data-ga-theme]) .memory-game-grid { background: transparent !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; }
    .memory-game-grid .memory-card { width: 100%; height: 100%; min-width: 0; min-height: 0; max-width: 100%; max-height: 100%; aspect-ratio: 1 / 1; box-sizing: border-box; overflow: visible; position: relative; margin: 0; }
    .memory-game-status { flex: 0 0 auto; min-height: 1.25rem; line-height: 1.1; }
    @media (prefers-reduced-motion: reduce) {
      .memory-card-powerup-bomb.memory-card-matched,
      .memory-card-powerup-bomb.memory-card-matched::after,
      .memory-grid-bomb-shockwave .memory-card,
      .memory-card-powerup-magnet.memory-card-matched,
      .memory-card-magnet-pull,
      .memory-card-powerup-shuffle.memory-card-matched,
      .memory-card-shuffle-flight,
      .memory-card-shuffle-flight.is-shuffling {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
  `;
  document.head.appendChild(style);
  
  const cardBackUrl = document.querySelector('[data-template-id="memory-card-back"]')?.src || '';
  const frozenThemeId = modal.dataset.frozenTheme || modal.dataset.gaTheme || (typeof window.gaGetTheme === 'function' ? window.gaGetTheme() : 'classroom');
  modal.dataset.frozenTheme = frozenThemeId;
  const activeMemoryTheme = (window.gaThemes || []).find(t => t.id === frozenThemeId) || (window.gaThemes || [])[0];
  const grid = modal.querySelector('#memory-grid');
  let memoryGridColumns = levelConfig.columns;
  const updateMemoryGridDensity = () => { delete grid.dataset.fitKey; requestAnimationFrame(fitMemoryBoard); };
  modal.querySelector('#memory-size-decrease')?.addEventListener('click', () => { updateMemoryGridDensity(); });
  modal.querySelector('#memory-size-increase')?.addEventListener('click', () => { updateMemoryGridDensity(); });
  
  grid.innerHTML = pairs.map((p, idx) => {
    const isMatched = matched.has(idx);
    const wordText = String(p.word?.vocab_word || '').trim();
    const imgSrc = (p.word?.vocab_image || '').trim() || 'https://via.placeholder.com/160?text=Image+Not+Found';
    const totalGridCards = pairs.length;
    let revealedContent = '';
    
    if (p.type === 'word') {
      revealedContent = `
        <div class="w-full h-full p-2 flex items-center justify-center overflow-hidden">
          <div class="w-full h-full max-h-[82%] px-2.5 py-1.5 rounded-2xl bg-amber-100 border-2 border-slate-900 flex items-center justify-center text-center shadow-inner">
            <span class="text-slate-950 leading-tight select-none break-words line-clamp-2 max-w-full ${getDynamicTextClass(wordText, totalGridCards)}">
              ${wordText}
            </span>
          </div>
        </div>
      `;
    } else if (p.type === 'image') {
      revealedContent = `
        <div class="w-full h-full p-2 flex items-center justify-center overflow-hidden">
          <div class="w-full h-full max-h-[82%] p-1.5 rounded-2xl bg-white border-2 border-slate-900 flex items-center justify-center shadow-inner overflow-hidden select-none">
            <img src="${imgSrc}" class="w-full h-full object-contain rounded-lg" alt="${wordText}" onerror="this.src='https://via.placeholder.com/160?text=Image+Not+Found'; this.style.backgroundColor='#e9d5ff';">
          </div>
        </div>
      `;
    } else if (p.type === 'powerup' || p.type === 'mystery') {
      const type = p.powerup || p.mystery?.kind || 'bomb';
      let svg = '';
      if (type === 'bomb') {
        svg = `<svg class="w-3/5 h-3/5 text-amber-500 drop-shadow select-none" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="50" cy="88" rx="26" ry="6" fill="rgba(0,0,0,0.25)"/>
          <path d="M50 36 C50 20 64 24 66 14" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round" fill="none"/>
          <circle cx="66" cy="14" r="5" fill="#f59e0b"/>
          <path d="M66 6 L69 12 L75 14 L69 16 L66 22 L63 16 L57 14 L63 12 Z" fill="#ef4444"/>
          <circle cx="66" cy="14" r="2.5" fill="#fef08a"/>
          <rect x="42" y="32" width="16" height="7" rx="3" fill="#475569" stroke="#0f172a" stroke-width="2"/>
          <circle cx="50" cy="62" r="28" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
          <ellipse cx="40" cy="52" rx="9" ry="4.5" transform="rotate(-35 40 52)" fill="rgba(255,255,255,0.4)"/>
        </svg>`;
      } else if (type === 'magnet' || type === 'radar') {
        svg = `<svg class="w-3/5 h-3/5 text-red-500 drop-shadow select-none" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M22 18 C18 10 32 6 36 12" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 3"/>
          <path d="M78 18 C82 10 68 6 64 12" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 3"/>
          <path d="M50 8 L52 13 L57 15 L52 17 L50 22 L48 17 L43 15 L48 13 Z" fill="#fbbf24"/>
          <path d="M25 8 L26 11 L29 12 L26 13 L25 16 L24 13 L21 12 L24 11 Z" fill="#38bdf8"/>
          <path d="M75 8 L76 11 L79 12 L76 13 L75 16 L74 13 L71 12 L74 11 Z" fill="#38bdf8"/>
          <path d="M22 28 V58 C22 74 34 86 50 86 C66 86 78 74 78 58 V28 H62 V56 C62 63 57 68 50 68 C43 68 38 63 38 56 V28 H22 Z" fill="#dc2626" stroke="#991b1b" stroke-width="3"/>
          <rect x="22" y="20" width="16" height="12" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
          <rect x="62" y="20" width="16" height="12" rx="2" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
          <path d="M26 34 V56 C26 68 36 78 48 80" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        </svg>`;
      } else if (type === 'shuffle' || type === 'ditto') {
        svg = `<svg class="w-3/5 h-3/5 text-blue-400 drop-shadow select-none" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50" cy="50" r="38" stroke="rgba(96, 165, 250, 0.15)" stroke-width="8"/>
          <path d="M30 32 C35 24 44 20 54 20 C68 20 80 30 82 44" stroke="#60a5fa" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M74 46 L82 46 L86 38" fill="#60a5fa" stroke="#3b82f6" stroke-width="2" stroke-linejoin="round"/>
          <path d="M70 68 C65 76 56 80 46 80 C32 80 20 70 18 56" stroke="#38bdf8" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M26 54 L18 54 L14 62" fill="#38bdf8" stroke="#0284c7" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="50" cy="50" r="5" fill="#93c5fd"/>
        </svg>`;
      }
      const visualKind = type === 'radar' ? 'magnet' : (type === 'ditto' ? 'shuffle' : type);
      svg = getMemoryPowerupIcon(visualKind, `card-${idx}`, `memory-powerup-art memory-powerup-art--${visualKind}`);
      revealedContent = `
        <div class="w-full h-full p-2 sm:p-2.5 flex items-center justify-center">
          <div class="w-full h-full rounded-2xl flex items-center justify-center border-2 border-slate-900/80 shadow-inner bg-slate-800/40">
            ${svg}
          </div>
        </div>
      `;
    }
    
    const cardBackHtml = activeMemoryTheme?.cardBackSvg ? `<div class="ga-card-back-art w-full h-full flex items-center justify-center p-2" data-theme-id="${frozenThemeId}" aria-hidden="true">${activeMemoryTheme.cardBackSvg}</div>` : '';
    return isMatched ? `<div class="memory-card memory-card-placeholder" aria-hidden="true" data-index="${idx}" data-card-id="${p.cardId}" data-pair-id="${p.pairId}" style="visibility:hidden; pointer-events:none;"></div>` : `<div class="memory-card relative rounded-xl shadow-xl cursor-pointer" data-index="${idx}" data-card-id="${p.cardId}" data-pair-id="${p.pairId}" data-type="${p.type}" data-word="${wordText}" aria-label="${p.type === 'word' ? 'Word card' : p.type === 'image' ? 'Picture card' : 'Mystery card'}" aria-pressed="${flipped.includes(idx)}" tabindex="0" role="button" style="container-type: size;">
      <div class="memory-card-inner w-full h-full">
        <div class="memory-card-front bg-white bg-cover bg-center" style="${cardBackUrl ? `background-image: url('${cardBackUrl}');` : ''}">
          ${cardBackHtml}
        </div>
        <div class="memory-card-back bg-white p-1">
          ${revealedContent}
        </div>
      </div>
    </div>`;
  }).join('');

  const fitMemoryBoard = () => {
    const shell = modal.querySelector('.memory-game-shell');
    const header = modal.querySelector('.memory-game-header');
    const body = modal.querySelector('.memory-game-body');
    const hud = modal.querySelector('.memory-game-hud');
    const status = modal.querySelector('.memory-game-status');
    if (!shell || !body || !grid) return;
    const count = Math.max(1, pairs.length);
    const bodyStyle = getComputedStyle(body);
    const gridStyle = getComputedStyle(grid);
    const bodyPadX = (parseFloat(bodyStyle.paddingLeft) || 0) + (parseFloat(bodyStyle.paddingRight) || 0);
    const bodyPadY = (parseFloat(bodyStyle.paddingTop) || 0) + (parseFloat(bodyStyle.paddingBottom) || 0);
    const gridPadX = (parseFloat(gridStyle.paddingLeft) || 0) + (parseFloat(gridStyle.paddingRight) || 0);
    const gridPadY = (parseFloat(gridStyle.paddingTop) || 0) + (parseFloat(gridStyle.paddingBottom) || 0);
    const gridBorderX = (parseFloat(gridStyle.borderLeftWidth) || 0) + (parseFloat(gridStyle.borderRightWidth) || 0);
    const gridBorderY = (parseFloat(gridStyle.borderTopWidth) || 0) + (parseFloat(gridStyle.borderBottomWidth) || 0);

    // CRITICAL: Measure container width from the parent container (body), NEVER grid.clientWidth.
    // grid.style.maxWidth is set by this function, so reading grid.clientWidth causes recursive collapsing ratchet.
    const containerW = Math.max(0, (body.clientWidth || shell.clientWidth || modal.clientWidth || window.innerWidth) - bodyPadX);
    const availableWidth = Math.max(1, containerW - gridPadX - gridBorderX - 8);

    const inlineMode = !modal.classList.contains('game-fullscreen-active') && !document.fullscreenElement;
    const measuredBodyHeight = body.clientHeight || (inlineMode ? Math.min(680, Math.max(380, availableWidth * .75)) : (window.innerHeight - 80));
    const hudHeight = hud?.offsetHeight || 0;
    const statusHeight = status?.offsetHeight || 0;
    const containerH = Math.max(0, measuredBodyHeight - bodyPadY - hudHeight - statusHeight);
    const availableHeight = Math.max(1, containerH - gridPadY - gridBorderY - 8);
    
    // Select layout that maximizes card size while preferring fully-packed rectangular grids (no orphan cards)
    let best = { size: 0, cols: 4, rows: Math.ceil(count / 4), gap: 8, score: 0 };

    for (let cols = 2; cols <= Math.min(count, 10); cols++) {
      const rows = Math.ceil(count / cols);
      const gap = availableWidth < 600 || availableHeight < 500 ? 6 : Math.max(6, Math.min(12, Math.floor(Math.min(availableWidth / cols, availableHeight / rows) * 0.08)));
      const sizeW = (availableWidth - gap * (cols - 1)) / cols;
      const sizeH = (availableHeight - gap * (rows - 1)) / rows;
      const size = Math.min(sizeW, sizeH);

      // Prefer clean rectangular packing (e.g. 10x3, 6x5, 6x3, 5x2) over layouts with leftover orphan cards
      const isEvenDivision = count % cols === 0;
      const score = isEvenDivision ? size * 1.15 : size;

      if (score > best.score + 0.5) {
        best = { size, cols, rows, gap, score };
      }
    }

    const maxFitSizeW = Math.floor((availableWidth - best.gap * (best.cols - 1)) / best.cols);
    const maxFitSizeH = Math.floor((availableHeight - best.gap * (best.rows - 1)) / best.rows);
    const clampedSize = Math.max(36, Math.min(180, Math.floor(best.size), maxFitSizeW, maxFitSizeH));
    const targetCardW = Math.floor(best.cols * clampedSize + best.gap * (best.cols - 1));
    const targetCardH = Math.floor(best.rows * clampedSize + best.gap * (best.rows - 1));
    const targetGridW = targetCardW + gridPadX + gridBorderX;
    const targetGridH = targetCardH + gridPadY + gridBorderY;

    if (grid.dataset.fitKey === `${best.cols}|${best.rows}|${clampedSize}|${best.gap}|${targetGridW}|${targetGridH}`) return;
    grid.dataset.fitKey = `${best.cols}|${best.rows}|${clampedSize}|${best.gap}|${targetGridW}|${targetGridH}`;
    grid.style.setProperty('--memory-cols', best.cols);
    grid.style.setProperty('--memory-rows', best.rows);
    grid.style.setProperty('--memory-gap', `${best.gap}px`);
    grid.style.setProperty('--memory-card-size', `${clampedSize}px`);
    grid.style.maxWidth = `${targetGridW}px`;
    grid.style.maxHeight = `${targetGridH}px`;
    grid.style.width = '100%';
    grid.style.height = '100%';
    grid.style.gridTemplateColumns = `repeat(${best.cols}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${best.rows}, 1fr)`;
  };
  const scheduleMemoryFit = () => requestAnimationFrame(() => requestAnimationFrame(fitMemoryBoard));
  scheduleMemoryFit();
  window.addEventListener('resize', scheduleMemoryFit);
  window.addEventListener('orientationchange', scheduleMemoryFit);
  document.addEventListener('fullscreenchange', scheduleMemoryFit);
  window.visualViewport?.addEventListener('resize', scheduleMemoryFit);
  const memoryResizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleMemoryFit) : null;
  memoryResizeObserver?.observe(modal.querySelector('.memory-game-shell'));
  memoryResizeObserver?.observe(modal.querySelector('.memory-game-body'));
  modal._cleanupMemoryFit = () => { window.removeEventListener('resize', scheduleMemoryFit); window.removeEventListener('orientationchange', scheduleMemoryFit); document.removeEventListener('fullscreenchange', scheduleMemoryFit); window.visualViewport?.removeEventListener('resize', scheduleMemoryFit); memoryResizeObserver?.disconnect(); };

  function runMemoryCheck() {
    checkTimer = null;
    try {
      checkMatch();
    } catch (error) {
      console.error('Memory check failed', error);
      clearMemoryRoundTimers();
      resetMismatchState();
    }
  }

  function checkMatch() {
    if (flipped.length !== 2) {
      clearMemoryRoundTimers();
      resetMismatchState();
      return;
    }
    const [idx1, idx2] = flipped;
    const firstCard = pairs[idx1];
    const secondCard = pairs[idx2];
    if (!firstCard || !secondCard || idx1 === idx2) {
      clearMemoryRoundTimers();
      resetMismatchState();
      return;
    }
    
    const card1 = grid.querySelector('.memory-card[data-index="' + idx1 + '"]');
    const card2 = grid.querySelector('.memory-card[data-index="' + idx2 + '"]');
    let powerupMatchDuration = 420;
    const powerupMatchedCards = [];

    const isSamePair = firstCard.pairId === secondCard.pairId && firstCard.cardId !== secondCard.cardId;
    const normWord = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isMatchingVocabPair = firstCard.cardId !== secondCard.cardId &&
      firstCard.type !== secondCard.type &&
      (firstCard.type === 'word' || firstCard.type === 'image') &&
      (secondCard.type === 'word' || secondCard.type === 'image') &&
      normWord(firstCard.word?.vocab_word) === normWord(secondCard.word?.vocab_word);

    if (isSamePair || isMatchingVocabPair) {
      // Correct match!
      clearMemoryRoundTimers();
      matched.add(idx1);
      matched.add(idx2);
      flipped = [];
      mismatchLocked = false;
      grid._memoryLockAt = 0;

      // Handle Power-Up pair effects vs standard vocabulary pair
      if (firstCard.type === 'powerup' || firstCard.type === 'mystery') {
        const kind = firstCard.powerup || firstCard.mystery?.kind || 'bomb';
        if (kind === 'bomb') {
          // 💣 Bomb: Deducts 1 point from active player and ends the turn. (Updated: in multiplayer, deducts 1 point from other player(s); active player keeps turn to play again)
          try { window.pokeSfx?.play?.('boom'); } catch (e) {}
          playTransactionSound('deduction');
          const shell = modal.querySelector('.memory-game-shell') || grid;
          shell.classList.remove('ga-board-shake');
          void shell.offsetWidth;
          shell.classList.add('ga-board-shake');
          powerupMatchDuration = 3200;
          [card1, card2].forEach(card => card?.classList.add('memory-card-powerup-bomb'));
          grid.style.pointerEvents = 'none';
          grid.classList.remove('memory-grid-bomb-shockwave');
          void grid.offsetWidth;
          grid.classList.add('memory-grid-bomb-shockwave');
          setTimeout(() => {
            shell.classList.remove('ga-board-shake');
            grid.classList.remove('memory-grid-bomb-shockwave');
          }, powerupMatchDuration);

          if (activeGamePlayers.length > 1) {
            activeGamePlayers.forEach((p, idx) => {
              if (idx !== activeGamePlayerIndex) {
                activeGameScores[idx] = Math.max(0, (activeGameScores[idx] || 0) - 1);
              }
            });
            updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
          } else if (activeGamePlayers.length === 1) {
            activeGameScores[0] = Math.max(0, (activeGameScores[0] || 0) - 1);
            updateGamePlayerHud(modal, selectedWords.length, 0);
          }

          const status = modal.querySelector('#memory-status');
          if (status) {
            if (activeGamePlayers.length === 2) {
              const otherIdx = activeGamePlayerIndex === 0 ? 1 : 0;
              const otherName = activeGamePlayers[otherIdx]?.student_name || 'Opponent';
              status.innerHTML = getMemoryPowerupStatus('bomb', `Nova burst! -1 point to ${escapeHtml(otherName)}. Play again!`);
            } else if (activeGamePlayers.length > 2) {
              status.innerHTML = getMemoryPowerupStatus('bomb', 'Nova burst! -1 point to each other player. Play again!');
            } else {
              status.innerHTML = getMemoryPowerupStatus('bomb', 'Nova burst! -1 point. Play again!');
            }
          }
          // Active player matched a pair, so they keep their turn and play again
          updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
        } else if (kind === 'magnet' || kind === 'radar') {
          // 🧲 Magnet: Auto-reveals and matches one hidden vocabulary pair on board, awarding points to the active player.
          try { window.pokeSfx?.play?.('star'); } catch (e) {}
          playGameSound('success');
          powerupMatchDuration = 3400;
          grid.style.pointerEvents = 'none';
          [card1, card2].forEach(card => card?.classList.add('memory-card-powerup-magnet'));
          if (activeGamePlayers.length) {
            activeGameScores[activeGamePlayerIndex] = (activeGameScores[activeGamePlayerIndex] || 0) + 1;
            updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
            showCorrectAnswerCelebration(modal, activeGamePlayerIndex);
          }
          let targetIndices = [];
          let magnetWord = '';
          for (let i = 0; i < pairs.length; i++) {
            const candidate = pairs[i];
            if (!candidate || (candidate.type !== 'word' && candidate.type !== 'image')) continue;
            const indices = [];
            pairs.forEach((entry, index) => {
              if (entry.pairId === candidate.pairId) indices.push(index);
            });
            if (indices.length !== 2 || indices.some(index => matched.has(index))) continue;
            const cards = indices.map(index => grid.querySelector('.memory-card[data-index="' + index + '"]'));
            if (cards.some(card => !card)) continue;
            targetIndices = indices;
            magnetWord = candidate.word?.vocab_word || '';
            break;
          }
          const magnetCards = targetIndices.map(index => grid.querySelector('.memory-card[data-index="' + index + '"]'));
          if (targetIndices.length === 2 && magnetCards.every(Boolean)) {
            targetIndices.forEach(index => matched.add(index));
            powerupMatchedCards.push(...magnetCards);
            const magnetRects = [card1, card2].filter(Boolean).map(card => card.getBoundingClientRect());
            const magnetX = magnetRects.reduce((sum, rect) => sum + rect.left + rect.width / 2, 0) / Math.max(1, magnetRects.length);
            const magnetY = magnetRects.reduce((sum, rect) => sum + rect.top + rect.height / 2, 0) / Math.max(1, magnetRects.length);
            magnetCards.forEach(card => {
              const rect = card.getBoundingClientRect();
              card.style.pointerEvents = 'none';
              const pullX = magnetX - (rect.left + rect.width / 2);
              const pullY = magnetY - (rect.top + rect.height / 2);
              card.style.setProperty('--memory-pull-x', String(pullX) + 'px');
              card.style.setProperty('--memory-pull-y', String(pullY) + 'px');
              card.style.setProperty('--memory-pull-x-early', String(pullX * 0.18) + 'px');
              card.style.setProperty('--memory-pull-y-early', String(pullY * 0.18) + 'px');
              card.style.setProperty('--memory-pull-x-middle', String(pullX * 0.6) + 'px');
              card.style.setProperty('--memory-pull-y-middle', String(pullY * 0.6) + 'px');
              card.classList.add('memory-card-magnet-pull');
            });
            setTimeout(() => {
              magnetCards.forEach(card => {
                card.classList.add('is-flipped', 'flipped', 'memory-card-matched');
                card.querySelector('.memory-card-inner')?.classList.add('flipped');
                card.setAttribute('aria-pressed', 'true');
              });
            }, 2750);
          }
          const status = modal.querySelector('#memory-status');
          if (status) {
            status.innerHTML = getMemoryPowerupStatus('magnet', `Magnet pull! ${escapeHtml(magnetWord || 'A matching pair')} collected. +1 point!`);
          }
          if (magnetWord && typeof window.readGameWordAloud === 'function') {
            window.readGameWordAloud(magnetWord);
          }
        } else if (kind === 'shuffle' || kind === 'ditto') {
          // Send the remaining cards through a slow, luminous shuffle portal.
          try { window.pokeSfx?.play?.('whoosh'); } catch (e) {}
          playGameSound('select');
          powerupMatchDuration = 3200;
          grid.style.pointerEvents = 'none';
          [card1, card2].forEach(card => card?.classList.add('memory-card-powerup-shuffle'));
          if (activeGamePlayers.length) {
            activeGameScores[activeGamePlayerIndex] = (activeGameScores[activeGamePlayerIndex] || 0) + 1;
            updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
          }
          const status = modal.querySelector('#memory-status');
          if (status) {
            status.innerHTML = getMemoryPowerupStatus('shuffle', 'Portal shift! The remaining cards are moving.');
          }
          setTimeout(() => {
            const remainingCards = [...grid.querySelectorAll('.memory-card')].filter(c => {
              const i = Number(c.dataset.index);
              return !matched.has(i) && !c.classList.contains('memory-card-disappeared');
            });
            if (remainingCards.length > 1) {
              const startingRects = new Map(remainingCards.map(card => [card, card.getBoundingClientRect()]));
              const shuffledNodes = remainingCards.slice().sort(() => Math.random() - 0.5);
              shuffledNodes.forEach(node => grid.appendChild(node));
              remainingCards.forEach(card => {
                const from = startingRects.get(card);
                const to = card.getBoundingClientRect();
                if (!from || !to) return;
                card.style.setProperty('--memory-shuffle-x', `${from.left - to.left}px`);
                card.style.setProperty('--memory-shuffle-y', `${from.top - to.top}px`);
                card.classList.add('memory-card-shuffle-flight');
              });
              void grid.offsetWidth;
              requestAnimationFrame(() => remainingCards.forEach(card => card.classList.add('is-shuffling')));
              setTimeout(() => {
                remainingCards.forEach(card => {
                  card.classList.remove('memory-card-shuffle-flight', 'is-shuffling');
                  card.style.removeProperty('--memory-shuffle-x');
                  card.style.removeProperty('--memory-shuffle-y');
                });
                syncCardFaces();
              }, 2600);
            } else {
              syncCardFaces();
            }
          }, 500);
        }
      } else {
        // Standard vocab match
        playGameSound('success');
        const matchedWord = String(
          firstCard?.word?.vocab_word ||
          (typeof firstCard?.word === 'string' ? firstCard.word : '') ||
          secondCard?.word?.vocab_word ||
          (typeof secondCard?.word === 'string' ? secondCard.word : '') ||
          firstCard?.wordObj?.vocab_word ||
          ''
        ).trim();
        if (matchedWord && typeof window.readGameWordAloud === 'function') {
          window.readGameWordAloud(matchedWord);
        }
        if (activeGamePlayers.length) activeGameScores[activeGamePlayerIndex] += 1;
        updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
        showCorrectAnswerCelebration(modal, activeGamePlayerIndex);
      }

      [card1, card2].forEach(c => {
        if (!c) return;
        c.classList.add('memory-card-matched');
        if (firstCard.type === 'powerup' || firstCard.type === 'mystery') {
          c.classList.add(`memory-card-powerup-${firstCard.powerup || firstCard.mystery?.kind || 'bomb'}`);
        }
        c.setAttribute('aria-pressed', 'true');
        c.style.pointerEvents = 'none';
      });

      // Resolve and remove the entire matched set only after the full power-up animation.
      setTimeout(() => {
        if (!document.body.contains(modal)) return;
        [card1, card2, ...powerupMatchedCards].filter(Boolean).forEach(c => {
          c.classList.remove('memory-card-matched', 'memory-card-magnet-pull', 'memory-card-powerup-bomb', 'memory-card-powerup-magnet', 'memory-card-powerup-shuffle');
          c.style.removeProperty('--memory-pull-x');
          c.style.removeProperty('--memory-pull-y');
          c.style.removeProperty('--memory-pull-x-early');
          c.style.removeProperty('--memory-pull-y-early');
          c.style.removeProperty('--memory-pull-x-middle');
          c.style.removeProperty('--memory-pull-y-middle');
          c.classList.add('memory-card-disappeared');
          c.style.setProperty('visibility', 'hidden', 'important');
          c.style.setProperty('opacity', '0', 'important');
          c.style.setProperty('pointer-events', 'none', 'important');
          c.querySelectorAll('*').forEach(child => {
            child.style.setProperty('visibility', 'hidden', 'important');
            child.style.setProperty('opacity', '0', 'important');
            child.style.setProperty('pointer-events', 'none', 'important');
          });
        });
        grid.style.pointerEvents = '';
        syncCardFaces();
        if (matched.size >= pairs.length) {
          playGameSound('complete');
          const status = modal.querySelector('#memory-status');
          if (status) {
            status.textContent = 'Perfect! All pairs matched!';
            status.style.fontSize = '24px';
            status.style.color = '#7c3aed';
          }
          setTimeout(() => showGameCelebration(modal, 'Memory master!'), 650);
        } else {
          checkMemoryBotTurn();
        }
      }, powerupMatchDuration);

      setTimeout(() => {
        const status = modal.querySelector('#memory-status');
        if (status && !status.textContent.includes('Perfect!')) status.textContent = '';
      }, powerupMatchDuration + 700);
    } else {
      // Wrong match - pass turn and flip back cleanly
      playGameSound('wrong');
      const prevTurnIndex = activeGamePlayerIndex;
      advanceGameTurn();
      updateGamePlayerHud(modal, selectedWords.length, activeGamePlayerIndex);
      showWrongAnswerCelebration(modal, prevTurnIndex);

      if (card1) card1.classList.add('memory-card-mismatch');
      if (card2) card2.classList.add('memory-card-mismatch');

      const status = modal.querySelector('#memory-status');
      if (status) status.textContent = '';

      clearMemoryRoundTimers();
      mismatchLocked = true;
      grid._memoryLockAt = Date.now();
      mismatchTimer = setTimeout(() => {
        resetMismatchState();
      }, 500);
    }
  }
  
  grid.querySelectorAll('.memory-card').forEach(card => {
    card.addEventListener('click', (e) => {
      e.preventDefault();
      // Block human clicks when it is the Robot's turn
      const curPlayer = activeGamePlayers[activeGamePlayerIndex];
      if (curPlayer?.isBot && e.isTrusted) return;

      const idx = parseInt(card.dataset.index, 10);
      if (isNaN(idx) || !pairs[idx] || matched.has(idx)) return;

      // If cards are currently in a mismatch state:
      // When clicking a new unrevealed card, instantly resolve previous mismatch
      // so the game feels immediate, smooth, and never stuck!
      if (mismatchLocked || flipped.length >= 2) {
        if (flipped.includes(idx)) return; // clicking one of the current mismatch pair does nothing
        clearMemoryRoundTimers();
        resetMismatchState();
      }

      // Cannot click a card that is already selected
      if (flipped.includes(idx)) return;

      // Flip the card and sync DOM
      flipped.push(idx);
      botMemory.set(idx, pairs[idx]?.pairId);
      syncCardFaces();
      unlockGameSound();
      playGameSound('select');

      if (flipped.length === 2) {
        mismatchLocked = true;
        grid._memoryLockAt = Date.now();
        clearMemoryRoundTimers();
        checkTimer = setTimeout(runMemoryCheck, 300);
      }
    });
  });
  
  modal.querySelectorAll('.memory-card').forEach(card => card.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); card.click(); }
  }));
  checkMemoryBotTurn();
  modal.querySelector('#game-close').addEventListener('click', () => { clearMemoryRoundTimers(); clearMemoryBot(); roundToken = `${Date.now()}-${Math.random()}`; modal.remove(); });
  modal.addEventListener('remove', () => { clearMemoryRoundTimers(); clearMemoryBot(); roundToken = `${Date.now()}-${Math.random()}`; });
  modal.addEventListener('click', e => { /* Outside clicks intentionally do not close the game. */ });
}
window.openGameMemory = openGameMemory;
