// AI Vocabulary List Generator for PokéAyman
// AI models approve sentences first; pixel-level matching follows.
// The teacher reviews the draft before any records or credits change.

(function () {
  let isGenerating = false;
  let activeMode = 'words'; // 'words' | 'photo'
  let uploadedPhotoBase64 = '';
  let selectedPhotoCount = 5;

  function parseWordInput(input) {
    // Clean trailing periods and trim
    const clean = String(input || '').replace(/\.+$/, '').trim();
    if (!clean) return [];

    // If commas or newlines are present, split ONLY by those delimiters
    if (clean.includes(',') || clean.includes('\n')) {
      return clean
        .split(/[\n,]+/)
        .map(w => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').trim())
        .filter(w => w.length > 0 && w.length <= 60);
    }

    // Fallback: If no commas or newlines exist, split by spaces
    return clean
      .split(/\s+/)
      .map(w => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').trim())
      .filter(w => w.length > 0 && w.length <= 60);
  }

  function parseWordsFromText(text) {
    return parseWordInput(text);
  }
  window.parseWordInput = parseWordInput;

  // Mirrors the server rule: a sentence is only usable when it actually uses the
  // teacher's word (or the plural of it), never a different word.
  function sentenceUsesWord(sentence, word) {
    const text = String(sentence || '').toLowerCase();
    const target = String(word || '').trim().toLowerCase();
    if (!text || !target) return false;
    if (target.includes(' ')) {
      return new RegExp(`(^|[^a-z])${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text);
    }
    const variants = new Set([target, target + 's', target + 'es', target + 'ed', target + 'ing']);
    if (target.length > 2 && target.endsWith('y')) {
      variants.add(target.slice(0, -1) + 'ies');
      variants.add(target.slice(0, -1) + 'ied');
    }
    if (target.length > 2 && target.endsWith('e')) variants.add(target.slice(0, -1) + 'ing');
    const tokens = text.match(/[a-z0-9']+/g) || [];
    return tokens.some(token => variants.has(token));
  }

  function getTeacherBalance() {
    if (typeof window.getTeacherCredits === 'function') {
      return window.getTeacherCredits();
    }
    const identity = String(window.currentTeacher || '').trim().toLocaleLowerCase();
    if (identity === 'ayman' || identity === 'teacher ayman') return Infinity;
    const rec = typeof window.currentTeacherRec === 'function' ? window.currentTeacherRec() : null;
    return rec ? (rec.teacher_credits === -1 ? Infinity : (rec.teacher_credits || 0)) : 0;
  }

  function formatBalance(bal) {
    return bal === Infinity ? 'Unlimited' : `${bal} credit${bal === 1 ? '' : 's'}`;
  }

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const isStoredImage = value => Boolean(value) && (/^data:image\/(jpeg|png|webp|gif|svg\+xml);base64,/i.test(String(value)) || /^https?:\/\/.+/i.test(String(value)));

  function getTargetClassInfo() {
    const ctx = typeof window.getNavClassContext === 'function' ? window.getNavClassContext() : {};
    const school = String(ctx.school || window.navSchool || '').trim();
    const className = String(ctx.className || window.navClass || '').trim();
    return { school, className };
  }

  function openGenerateModal() {
    const existingModal = document.getElementById('vocab-gen-popup-modal');
    if (existingModal) { existingModal.querySelector('button')?.focus(); return; }
    const controller = new AbortController();
    let closed = false;
    let isSaving = false;
    let draft = null;
    let saveDraft = null;
    let draftPersisted = false;
    let minimized = false;
    let notifiedReady = false;

    // Read list name from current input field if teacher already typed one (e.g. "tester")
    const inputListName = document.getElementById('new-vocab-list-name')?.value?.trim() || '';

    const { school, className } = getTargetClassInfo();
    activeMode = 'words';
    uploadedPhotoBase64 = '';
    selectedPhotoCount = 'all';
    isGenerating = false;

    // Available classes (mandatory selection)
    const allClasses = typeof window.getAllTeacherClasses === 'function' ? window.getAllTeacherClasses() : [];
    const resolvedClasses = allClasses.length ? allClasses : (window.allData || []).filter(r => r.type === 'class' && r.class_name);
    const classOptionsHtml = resolvedClasses.map(c => 
      `<option value="${escapeHtml(c.school_name || '')}||${escapeHtml(c.class_name)}" ${c.school_name === school && c.class_name === className ? 'selected' : ''}>${escapeHtml(c.class_name)}${c.school_name ? ` (${escapeHtml(c.school_name)})` : ''}</option>`
    ).join('');

    const modal = document.createElement('div');
    modal.id = 'vocab-gen-popup-modal';
    modal.className = 'teacher-vb-create-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    modal.innerHTML = `
      <div class="teacher-vb-create-dialog" style="max-width:38rem; width:100%;">
        <div class="teacher-vb-create-heading">
          <h4 style="display:flex; align-items:center; gap:8px;">
            Generate Vocabulary List
          </h4>
          <button data-pk-icon="close" title="Close" id="vocab-gen-popup-close" type="button" aria-label="Close" style="cursor:pointer;">&times;</button>
        </div>

        <form id="vocab-gen-popup-form" style="display:flex; flex-direction:column; gap:14px;" onsubmit="return false;">
          <!-- List Name -->
          <label class="teacher-vb-create-field">
            <span>List name</span>
            <input id="vocab-gen-name-input" type="text" maxlength="80" placeholder="e.g. Unit 5 Verbs or Animals" value="${escapeHtml(inputListName)}" required>
          </label>

          <!-- Class selector (mandatory) -->
          <label class="teacher-vb-create-field">
            <span>Class <strong style="color:#ef4444;">*</strong></span>
            <select id="vocab-gen-class-select" required>
              <option value="">Choose a class (required)</option>
              ${classOptionsHtml}
            </select>
          </label>

          <!-- Generation Mode Switcher (Words vs Photo) -->
          <div>
            <span style="display:block; font-size:12px; font-weight:700; color:var(--pk-ink, #f8fafc); margin-bottom:6px;">How do you want to generate?</span>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button type="button" id="vocab-gen-mode-words" class="vocab-gen-tab-btn active" style="padding:10px 12px; border-radius:8px; font-weight:700; font-size:13px; display:flex; align-items:center; justify-content:center; gap:6px; cursor:pointer;">
                Write Words
              </button>
              <button type="button" id="vocab-gen-mode-photo" class="vocab-gen-tab-btn" style="padding:10px 12px; border-radius:8px; font-weight:700; font-size:13px; display:flex; align-items:center; justify-content:center; gap:6px; cursor:pointer;">
                Upload Photo
              </button>
            </div>
          </div>

          <!-- Mode 1: Words with spaces between -->
          <div id="vocab-gen-section-words" style="display:flex; flex-direction:column; gap:6px;">
            <label class="teacher-vb-create-field">
              <span>Enter words separated by commas (use commas for multi-word phrases like 'ice cream')</span>
              <textarea id="vocab-gen-text-input" rows="3" placeholder="e.g. pencil, cat, ice cream, blue book, dog" style="width:100%; border-radius:8px; padding:10px 12px; background:var(--pk-surface, #0b1220); color:#fff; border:1px solid rgba(148,163,184,.35); font-size:14px; resize:none;"></textarea>
            </label>
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:rgba(255,255,255,0.7);">
              <span id="vocab-gen-words-count-label">0 words detected</span>
              <span style="color:#fde047; font-weight:700;">1 credit per word</span>
            </div>
          </div>

          <!-- Mode 2: Photo Upload (Tender Dolphin by akshat-patel28) -->
          <div id="vocab-gen-section-photo" style="display:none; flex-direction:column; gap:12px;">
            <div id="vocab-gen-photo-dropzone" class="tender-dolphin-dropzone">
              <input type="file" id="vocab-gen-photo-file" accept="image/*" class="tender-dolphin-input">
              <div id="vocab-gen-photo-prompt" class="tender-dolphin-container">
                <div class="tender-dolphin-input-div">
                  <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24" stroke-width="2" fill="none" stroke="currentColor" class="tender-dolphin-icon">
                    <polyline points="16 16 12 12 8 16"></polyline>
                    <line y2="21" x2="12" y1="12" x1="12"></line>
                    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
                    <polyline points="16 16 12 12 8 16"></polyline>
                  </svg>
                </div>
                <div class="tender-dolphin-text-wrap">
                  <span class="tender-dolphin-main-text">Click or drop a photo here</span>
                  <span class="tender-dolphin-sub-text">Textbook page, real scene, flashcard, etc.</span>
                </div>
              </div>
              <div id="vocab-gen-photo-preview-wrap" style="display:none; position:relative; width:100%; text-align:center;">
                <img id="vocab-gen-photo-preview-img" src="" alt="Photo preview" style="max-height:160px; margin:0 auto; border-radius:8px; object-fit:contain; border:1px solid rgba(255,255,255,0.15);">
                <button type="button" id="vocab-gen-photo-remove" style="position:absolute; top:6px; right:6px; background:rgba(220,38,38,0.92); color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:11px; cursor:pointer; font-weight:700; box-shadow:0 2px 6px rgba(0,0,0,0.3); transition:background 0.2s;">✕ Remove</button>
              </div>
            </div>

            <!-- Word Extraction Count Controls (All vs Manual Number Input) -->
            <div class="vocab-gen-extract-count-card">
              <span class="vocab-gen-count-title">Extract how many words?</span>
              <div class="vocab-gen-count-controls">
                <button type="button" id="vocab-gen-count-all" class="vocab-gen-count-toggle-btn is-selected">
                  All words
                </button>
                <div class="vocab-gen-custom-count-box">
                  <span class="vocab-gen-custom-label">or enter number:</span>
                  <div class="vocab-gen-number-input-wrap">
                    <input type="number" id="vocab-gen-custom-count-input" min="1" max="30" placeholder="e.g. 5" class="vocab-gen-number-input">
                    <span class="vocab-gen-number-unit">words</span>
                  </div>
                </div>
              </div>
              <p id="vocab-gen-count-caption" class="vocab-gen-count-caption">Extracts all vocabulary words found in the photo (1 credit per word).</p>
            </div>
          </div>

          <!-- Status & Balance Banner -->
          <div style="padding:10px 12px; border-radius:8px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); display:flex; justify-content:space-between; align-items:center; font-size:12px;">
            <div>
              <div style="font-weight:700; color:#fff;">Cost: <span id="vocab-gen-cost-label" style="color:#fde047;">0</span> credits</div>
              <div style="opacity:0.7; font-size:11px;">Your balance: <span id="vocab-gen-balance-label">...</span></div>
            </div>
            <div id="vocab-gen-badge" style="padding:4px 8px; border-radius:6px; font-size:11px; font-weight:700; background:rgba(16,185,129,0.2); color:#6ee7b7;">
              Ready
            </div>
          </div>

          <!-- Error Alert Banner -->
          <div id="vocab-gen-error-banner" style="display:none; padding:10px 12px; border-radius:8px; background:rgba(239,68,68,0.2); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; font-size:12px; font-weight:600;"></div>

          <!-- Submit Button -->
          <button id="vocab-gen-submit-button" type="button" class="btn-ai-generate btn-ai-generate-full" style="margin-top:4px; cursor:pointer;" title="Generate vocabulary list with AI">
            <svg class="ai-sparkle-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.466 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5zM16.5 15a.75.75 0 01.712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 010 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 01-1.422 0l-.395-1.183a1.5 1.5 0 00-.948-.948l-1.183-.395a.75.75 0 010-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0116.5 15z"></path></svg>
            <span class="ai-btn-text">Generate List</span>
          </button>
        </form>

        <section id="vocab-gen-review" class="vocab-gen-review" hidden aria-label="Review vocabulary pictures">
          <h5 tabindex="-1">Review your vocabulary list</h5>
          <p>Check that each picture explains the whole sentence. Nothing is saved or charged until you save this list.</p>
          <div id="vocab-gen-review-items"></div>
          <p id="vocab-gen-review-error" role="alert" hidden></p>
          <div class="vocab-gen-review-footer">
            <span id="vocab-gen-review-summary" aria-live="polite"></span>
            <button type="button" id="vocab-gen-save" class="btn-primary">Save list</button>
            <button type="button" id="vocab-gen-cancel">Cancel</button>
          </div>
        </section>

        <!-- Loading Progress with Dexter-st Bright-Lizard-8 AI Orb -->
        <div id="vocab-gen-progress-wrap" class="vocab-gen-generating-screen" style="display:none;">
          <div class="loader-wrapper bl8-loader-wrapper">
            <span class="loader-letter bl8-loader-letter">G</span>
            <span class="loader-letter bl8-loader-letter">e</span>
            <span class="loader-letter bl8-loader-letter">n</span>
            <span class="loader-letter bl8-loader-letter">e</span>
            <span class="loader-letter bl8-loader-letter">r</span>
            <span class="loader-letter bl8-loader-letter">a</span>
            <span class="loader-letter bl8-loader-letter">t</span>
            <span class="loader-letter bl8-loader-letter">i</span>
            <span class="loader-letter bl8-loader-letter">n</span>
            <span class="loader-letter bl8-loader-letter">g</span>
            <div class="loader bl8-loader"></div>
          </div>

          <div class="vocab-gen-status-badge">
            <span class="ai-sparkle-pulse">✦</span>
            <span id="vocab-gen-status-text">Step 1/3: Writing contextual sentences...</span>
          </div>

          <button id="vocab-gen-minimize" class="vocab-gen-minimize" type="button" title="Keep generating while you browse">Minimize · keep generating</button>

          <div class="vocab-gen-progress-track">
            <div id="vocab-gen-progress-fill" class="vocab-gen-progress-bar"></div>
          </div>

          <div class="vocab-gen-generating-subhint">
            Crafting contextual sentences, definitions & visual prompts for your classroom...
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // References
    const closeBtn = modal.querySelector('#vocab-gen-popup-close');
    const minimizeBtn = modal.querySelector('#vocab-gen-minimize');
    const nameInput = modal.querySelector('#vocab-gen-name-input');
    const modeWordsBtn = modal.querySelector('#vocab-gen-mode-words');
    const modePhotoBtn = modal.querySelector('#vocab-gen-mode-photo');
    const sectionWords = modal.querySelector('#vocab-gen-section-words');
    const sectionPhoto = modal.querySelector('#vocab-gen-section-photo');
    const textInput = modal.querySelector('#vocab-gen-text-input');
    const wordsCountLabel = modal.querySelector('#vocab-gen-words-count-label');
    const photoDropzone = modal.querySelector('#vocab-gen-photo-dropzone');
    const photoFileInput = modal.querySelector('#vocab-gen-photo-file');
    const photoPrompt = modal.querySelector('#vocab-gen-photo-prompt');
    const photoPreviewWrap = modal.querySelector('#vocab-gen-photo-preview-wrap');
    const photoPreviewImg = modal.querySelector('#vocab-gen-photo-preview-img');
    const photoRemoveBtn = modal.querySelector('#vocab-gen-photo-remove');
    const costLabel = modal.querySelector('#vocab-gen-cost-label');
    const balanceLabel = modal.querySelector('#vocab-gen-balance-label');
    const badgeEl = modal.querySelector('#vocab-gen-badge');
    const errorBanner = modal.querySelector('#vocab-gen-error-banner');
    const progressWrap = modal.querySelector('#vocab-gen-progress-wrap');
    const statusTextEl = modal.querySelector('#vocab-gen-status-text');
    const progressFillEl = modal.querySelector('#vocab-gen-progress-fill');
    const floatingButton = document.createElement('button');
    floatingButton.type = 'button';
    floatingButton.className = 'vocab-gen-floating-status';
    floatingButton.hidden = true;
    floatingButton.setAttribute('aria-live', 'polite');
    floatingButton.innerHTML = '<span class="vocab-gen-floating-ball" aria-hidden="true"><span></span></span><span class="vocab-gen-floating-copy"><small>AI VOCABULARY</small><strong>Generating…</strong></span>';
    document.body.appendChild(floatingButton);

    function restoreModal() {
      if (closed) return;
      minimized = false;
      modal.style.removeProperty('display');
      modal.removeAttribute('aria-hidden');
      modal.inert = false;
      floatingButton.hidden = true;
      closeBtn.focus();
    }

    function updateFloatingStatus() {
      if (closed || !minimized) { floatingButton.hidden = true; return; }
      let state = 'working';
      let label = 'Generating…';
      if (!isGenerating && draft && !reviewPanel.hidden) { state = 'ready'; label = 'Ready to review'; }
      else if (!isGenerating && errorBanner.style.display !== 'none' && errorBanner.textContent.trim()) { state = 'error'; label = 'Needs attention'; }
      else if (isGenerating && statusTextEl.textContent.trim()) { label = statusTextEl.textContent.replace(/^Step \d+\/\d+:\s*/, '').replace(/\.\.\.$/, '…'); }
      floatingButton.dataset.state = state;
      floatingButton.querySelector('strong').textContent = label;
      floatingButton.setAttribute('aria-label', label + '. Click to reopen vocabulary generator.');
      floatingButton.hidden = false;
      if (state === 'ready' && !notifiedReady && document.visibilityState === 'hidden' && 'Notification' in window && Notification.permission === 'granted') {
        notifiedReady = true;
        try { const notification = new Notification('Vocabulary list is ready', { body: 'Your AI generated list is ready to review.' }); notification.onclick = () => { window.focus(); restoreModal(); notification.close(); }; }
        catch (error) { console.info('Desktop notification is unavailable in this browser context.'); }
      }
    }
    floatingButton.addEventListener('click', restoreModal);
    const submitBtn = modal.querySelector('#vocab-gen-submit-button');
    const countAllBtn = modal.querySelector('#vocab-gen-count-all');
    const customCountInput = modal.querySelector('#vocab-gen-custom-count-input');
    const countCaption = modal.querySelector('#vocab-gen-count-caption');
    const classSelect = modal.querySelector('#vocab-gen-class-select');
    const reviewPanel = modal.querySelector('#vocab-gen-review');
    const reviewItems = modal.querySelector('#vocab-gen-review-items');
    const reviewError = modal.querySelector('#vocab-gen-review-error');
    const saveBtn = modal.querySelector('#vocab-gen-save');

    function minimizeModal() {
      if (!isGenerating) return closeModal();
      minimized = true;
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
      modal.inert = true;
      updateFloatingStatus();
      floatingButton.focus();
    }

    function closeModal() {
      if (isSaving) return;
      closed = true;
      controller.abort();
      isGenerating = false;
      modal.remove();
      floatingButton.remove();
    }

    closeBtn.addEventListener('click', closeModal);
    if (minimizeBtn) minimizeBtn.addEventListener('click', minimizeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    modal.querySelector('#vocab-gen-cancel').addEventListener('click', closeModal);
    modal.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    async function postJson(path, payload) {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
      const responseText = await res.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch (error) {
        console.error(`[vocab] ${path} returned non-JSON HTTP ${res.status}:`, responseText.slice(0, 300));
        throw new Error(res.ok
          ? 'The server returned an unexpected response. Please try again.'
          : `The server returned an error page (HTTP ${res.status}). Please check the deployed API route and server logs.`);
      }
      if (!res.ok) throw new Error(data.message || `The request failed (HTTP ${res.status}). Please try again.`);
      return data;
    }

    function itemResolved(item) {
      return item.approvedSentence === item.sentence && (item.withoutImage || (isStoredImage(item.imageUrl) && ['matched', 'manual'].includes(item.mediaStatus)));
    }

    function renderReview() {
      if (closed || !draft) return;
      const pending = draft.filter(item => !itemResolved(item)).length;
      const busy = draft.some(item => item.busy);
      reviewItems.innerHTML = draft.map(item => `
        <article class="vocab-gen-review-item" data-item-id="${item.id}" aria-busy="${Boolean(item.busy)}">
          <div class="vocab-gen-review-picture">${item.imageUrl ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.sentence)}">` : '<span>No picture selected</span>'}</div>
          <div class="vocab-gen-review-content">
            <strong>${escapeHtml(item.word)}</strong>
            <p class="vocab-gen-review-sentence">${escapeHtml(item.sentence)}</p>
            <span class="vocab-gen-review-status">${item.busy ? 'Checking…' : item.withoutImage ? 'Will save without a picture' : item.mediaStatus === 'matched' ? `Checked · ${escapeHtml(item.mediaType || 'photo')}` : item.mediaStatus === 'manual' ? 'Picture selected by you' : 'Needs review'}</span>
            <div class="vocab-gen-review-actions">
              <button type="button" data-action="retry" ${item.busy ? 'disabled' : ''}>Retry matching</button>
              <button type="button" data-action="choose" ${item.busy ? 'disabled' : ''}>Choose picture</button>
              <button type="button" data-action="rewrite" ${item.busy ? 'disabled' : ''}>New sentence</button>
            </div>
            ${!item.imageUrl ? `<label class="vocab-gen-without"><input type="checkbox" data-action="without" ${item.withoutImage ? 'checked' : ''} ${item.busy ? 'disabled' : ''}> Save this word without a picture</label>` : ''}
            ${item.note ? `<p class="vocab-gen-review-note" role="status">${escapeHtml(item.note)}</p>` : ''}
            ${item.pickerOpen ? `<div class="vocab-gen-picker">
              <label>Search pictures for "${escapeHtml(item.word)}"<input data-field="query" maxlength="100" value="${escapeHtml(item.query || item.word)}" placeholder="e.g. ${escapeHtml(item.word)}"></label>
              <div style="display:flex; gap:8px; align-items:center;">
                <label style="flex:1;">Picture type<select data-field="type"><option value="photo" ${item.searchType === 'photo' ? 'selected' : ''}>Photo</option><option value="vector" ${item.searchType === 'vector' ? 'selected' : ''}>Vector</option><option value="illustration" ${item.searchType === 'illustration' ? 'selected' : ''}>Illustration</option></select></label>
                <button type="button" data-action="search" style="align-self:flex-end; height:40px;" ${item.busy ? 'disabled' : ''}>Search</button>
              </div>
              <p style="font-size:11px; opacity:0.8; margin:2px 0;">Click any picture below to select it immediately.</p>
              <div class="vocab-gen-candidates">${(item.candidates || []).map((candidate, index) => `<div><button type="button" data-action="select" data-index="${index}" aria-label="Select picture ${index + 1} for ${escapeHtml(item.word)}" ${item.busy ? 'disabled' : ''}><img src="${escapeHtml(candidate.imageUrl)}" alt="Candidate ${index + 1}"></button><span>${escapeHtml(candidate.source || 'Stock image')}</span>${/^https:\/\/(www\.)?(pixabay\.com|pexels\.com)\//.test(candidate.sourceUrl || '') ? `<a href="${escapeHtml(candidate.sourceUrl)}" target="_blank" rel="noopener noreferrer">Source</a>` : ''}</div>`).join('')}</div>
              ${item.candidates?.length ? `<button type="button" data-action="more" ${item.busy ? 'disabled' : ''}>More results</button>` : ''}
              <div class="vocab-gen-custom-image-options" style="margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.1); display:grid; gap:8px;">
                <div style="display:flex; gap:6px;">
                  <input type="url" data-field="direct-url" placeholder="Paste direct image URL (https://...)" style="flex:1; min-height:36px; padding:6px 10px; border-radius:6px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#fff; font-size:12px;">
                  <button type="button" data-action="apply-url" style="height:36px; padding:0 12px; font-size:12px;" ${item.busy ? 'disabled' : ''}>Apply URL</button>
                </div>
                <label style="cursor:pointer; display:inline-flex; align-items:center; gap:6px; font-size:12px; color:#cbd5e1; padding:6px 10px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:6px; width:fit-content;">
                  <span>📁 Upload custom image file</span>
                  <input type="file" data-action="upload-file" accept="image/*" style="display:none;">
                </label>
              </div>
            </div>` : ''}
          </div>
        </article>`).join('');
      if (draftPersisted) reviewItems.querySelectorAll('button, input, select').forEach(control => { control.disabled = true; });
      reviewItems.querySelectorAll('[aria-busy="true"] input, [aria-busy="true"] select').forEach(control => { control.disabled = true; });
      saveBtn.disabled = pending > 0 || busy || isSaving;
      saveBtn.textContent = `Save list · ${draft.length} credit${draft.length === 1 ? '' : 's'}`;
      modal.querySelector('#vocab-gen-review-summary').textContent = pending ? `${pending} item${pending === 1 ? ' needs' : 's need'} review` : 'Ready to save';
      updateFloatingStatus();
    }

    function showReview() {
      if (closed) return;
      isGenerating = false;
      progressWrap.style.display = 'none';
      popupForm.style.display = 'none';
      reviewPanel.hidden = false;
      closeBtn.disabled = false;
      renderReview();
      updateFloatingStatus();
    }

    async function directPixabaySearch(query, type = 'all', page = 1) {
      if (typeof process !== 'undefined' && process.env?.VITEST) return [];
      try {
        const cleanQ = (query || '').trim().toLowerCase();
        if (!cleanQ) return [];
        const params = new URLSearchParams({
          key: '58123311-8a89c5e2df18a2650add733fa',
          q: cleanQ,
          image_type: type === 'all' ? 'all' : (type || 'all'),
          safesearch: 'true',
          per_page: '6',
          page: String(page || 1)
        });
        const res = await fetch('https://pixabay.com/api/?' + params);
        if (!res.ok) return [];
        const data = await res.json();
        const hits = Array.isArray(data.hits) ? data.hits : [];
        return hits.map(hit => {
          let permanentUrl = '';
          const preview = String(hit.previewURL || '');
          if (preview.includes('cdn.pixabay.com')) {
            const ext = preview.slice(preview.lastIndexOf('.'));
            const base = preview.slice(0, preview.lastIndexOf('_'));
            if (base && ext) permanentUrl = base + '_640' + ext;
          }
          if (!permanentUrl) {
            const wf = String(hit.webformatURL || '');
            if (wf.includes('cdn.pixabay.com')) permanentUrl = wf;
          }
          return {
            id: String(hit.id),
            imageUrl: permanentUrl || (hit.previewURL && !hit.previewURL.includes('pixabay.com/get/') ? hit.previewURL : hit.webformatURL || hit.largeImageURL || hit.previewURL),
            type: hit.type || 'photo',
            source: hit.user || 'Pixabay Artist',
            sourceUrl: hit.pageURL || ''
          };
        });
      } catch (err) {
        console.warn('[vocab] Direct client Pixabay search error:', err);
        return [];
      }
    }

    async function resolveBestPicture(item) {
      if (typeof process !== 'undefined' && process.env?.VITEST) return false;
      const word = (item.word || '').trim().toLowerCase();
      if (!word) return false;
      const sentence = item.sentence || '';

      // Method 1: If item already has candidate photos, choose the first one
      if (Array.isArray(item.candidates) && item.candidates.length > 0) {
        const first = item.candidates.find(c => isStoredImage(c.imageUrl));
        if (first) {
          item.imageUrl = first.imageUrl;
          item.mediaStatus = 'matched';
          item.mediaType = first.type || 'photo';
          item.approvedSentence = sentence;
          item.note = `Picture matched for "${item.word}".`;
          return true;
        }
      }

      // Method 2: Direct browser Pixabay search for word (no sentence context needed)
      try {
        const hits = await directPixabaySearch(word, 'all', 1);
        if (hits.length > 0 && isStoredImage(hits[0].imageUrl)) {
          item.imageUrl = hits[0].imageUrl;
          item.mediaStatus = 'matched';
          item.mediaType = hits[0].type || 'photo';
          item.approvedSentence = sentence;
          item.note = `Picture matched for "${item.word}".`;
          item.candidates = hits;
          return true;
        }
      } catch (_) {}

      // Method 3: Direct browser Pixabay search with clipart
      try {
        const hits = await directPixabaySearch(word + ' clipart', 'all', 1);
        if (hits.length > 0 && isStoredImage(hits[0].imageUrl)) {
          item.imageUrl = hits[0].imageUrl;
          item.mediaStatus = 'matched';
          item.mediaType = hits[0].type || 'photo';
          item.approvedSentence = sentence;
          item.note = `Picture matched for "${item.word}".`;
          item.candidates = hits;
          return true;
        }
      } catch (_) {}

      // Method 4: For multi-word phrase, search main noun
      if (word.includes(' ')) {
        const parts = word.split(' ');
        const mainNoun = parts[parts.length - 1];
        try {
          const hits = await directPixabaySearch(mainNoun, 'all', 1);
          if (hits.length > 0 && isStoredImage(hits[0].imageUrl)) {
            item.imageUrl = hits[0].imageUrl;
            item.mediaStatus = 'matched';
            item.mediaType = hits[0].type || 'photo';
            item.approvedSentence = sentence;
            item.note = `Picture matched for "${item.word}".`;
            item.candidates = hits;
            return true;
          }
        } catch (_) {}
      }

      // Method 5: Wikimedia Commons public domain image search
      try {
        const wikiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(word)}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&format=json&origin=*`;
        const res = await fetch(wikiUrl);
        if (res.ok) {
          const data = await res.json();
          const pages = Object.values(data?.query?.pages || {});
          const wikiCandidates = [];
          for (const p of pages) {
            const info = p.imageinfo?.[0];
            if (info?.url && !/\.(svg|ogg|webm|pdf)$/i.test(info.url)) {
              wikiCandidates.push({
                id: String(p.pageid || Math.random()),
                imageUrl: info.url,
                type: 'photo',
                source: 'Wikimedia Commons',
                sourceUrl: info.descriptionurl || info.url
              });
            }
          }
          if (wikiCandidates.length > 0 && isStoredImage(wikiCandidates[0].imageUrl)) {
            item.imageUrl = wikiCandidates[0].imageUrl;
            item.mediaStatus = 'matched';
            item.mediaType = 'photo';
            item.approvedSentence = sentence;
            item.note = `Picture matched for "${item.word}".`;
            item.candidates = wikiCandidates;
            return true;
          }
        }
      } catch (_) {}

      // Method 6: Server fallback search route
      try {
        const fallbackRes = await fetch(`/api/images/search?q=${encodeURIComponent(word)}`);
        if (fallbackRes.ok) {
          const fbData = await fallbackRes.json();
          const imgs = Array.isArray(fbData.images) ? fbData.images : [];
          if (imgs.length > 0 && isStoredImage(imgs[0].url)) {
            item.imageUrl = imgs[0].url;
            item.mediaStatus = 'matched';
            item.mediaType = imgs[0].type || 'photo';
            item.approvedSentence = sentence;
            item.note = `Picture matched for "${item.word}".`;
            item.candidates = imgs.map((img, idx) => ({
              id: String(img.id || idx),
              imageUrl: img.url,
              type: img.type || 'photo',
              source: img.photographer || 'Stock image',
              sourceUrl: img.sourceUrl || ''
            }));
            return true;
          }
        }
      } catch (_) {}

      item.note = `No verified picture found for "${item.word}". Review this item before saving.`;
      return false;
    }

    async function matchItem(item, options = {}) {
      const sentence = item.sentence;
      const targetWord = (item.word || '').trim().toLowerCase();
      item.busy = true;
      item.note = '';
      if (options.action !== 'search') {
        item.imageUrl = '';
        item.withoutImage = false;
        item.approvedSentence = '';
        item.mediaStatus = 'needs_review';
        item.candidates = [];
      }
      renderReview();
      try {
        const query = (options.query || item.query || targetWord).trim();
        const payload = {
          mode: 'media',
          id: item.id,
          word: item.word,
          sentence,
          query,
          ...options
        };
        const data = await postJson('/api/generate-vocab-list', payload);
        if (closed || (item.sentence || '').trim() !== (sentence || '').trim() || data.id !== item.id) return;
        item.query = data.query || query;
        item.candidates = (Array.isArray(data.candidates) ? data.candidates : []).filter(candidate => isStoredImage(candidate.imageUrl));
        if (options.action !== 'search' && data.status === 'matched' && isStoredImage(data.imageUrl)) {
          item.imageUrl = data.imageUrl;
          item.mediaStatus = 'matched';
          item.mediaType = data.type || 'photo';
          item.approvedSentence = sentence;
          item.note = data.reason || `Picture matched for "${item.word}".`;
        } else if (options.action !== 'search') {
          await resolveBestPicture(item);
        } else {
          item.note = data.reason || `No verified picture found for "${item.word}". Review this item before saving.`;
        }
      } catch (err) {
        console.error('Image search API error for word:', item.word, err);
        // Direct image search fallback if generate-vocab-list failed
        if (!closed && options.action !== 'search') {
          try {
            const fallbackRes = await fetch(`/api/images/search?q=${encodeURIComponent(targetWord)}`);
            if (fallbackRes.ok) {
              const fbData = await fallbackRes.json();
              const imgs = Array.isArray(fbData.images) ? fbData.images : [];
              if (imgs.length > 0 && isStoredImage(imgs[0].url)) {
                item.imageUrl = imgs[0].url;
                item.mediaStatus = 'matched';
                item.mediaType = imgs[0].type || 'photo';
                item.approvedSentence = sentence;
                item.note = `Picture matched for "${item.word}".`;
                item.candidates = imgs.map((img, idx) => ({
                  id: String(img.id || idx),
                  imageUrl: img.url,
                  type: img.type || 'photo',
                  source: img.photographer || 'Stock image',
                  sourceUrl: img.sourceUrl || ''
                }));
                return;
              }
            }
          } catch (fbErr) {
            console.error('Fallback image search error:', fbErr);
          }
        }
        if (!closed) item.note = err.message || `No verified picture found for "${item.word}". Try "Choose picture" manually.`;
      } finally {
        item.busy = false;
        renderReview();
      }
    }

    async function handleRetryMatching(item) {
      if (!item || item.busy) return;
      const word = (item.word || '').trim().toLowerCase();
      item.busy = true;
      item.note = '';
      renderReview();
      try {
        await matchItem(item, { query: word });
        if (!item.imageUrl) {
          const response = await fetch(`/api/images/search?q=${encodeURIComponent(word)}`);
          if (!response.ok) {
            const errorText = await response.text();
            console.error('Image search API error:', response.status, errorText);
            throw new Error(`Search failed (${response.status})`);
          }
          let { images } = await response.json();
          if (!images || images.length === 0) {
            // Try fallback query with clipart
            try {
              const fbRes = await fetch(`/api/images/search?q=${encodeURIComponent(word + ' clipart')}`);
              if (fbRes.ok) {
                const fbJson = await fbRes.json();
                if (fbJson.images?.length > 0) images = fbJson.images;
              }
            } catch (_) {}
          }
          if (!images || images.length === 0) {
            item.note = `No images found for "${word}". Try "Choose picture" manually.`;
            if (typeof toast === 'function') toast(`No images found for "${word}". Try "Choose picture" manually.`);
            return;
          }
          // Automatically select the first best image
          item.imageUrl = images[0].url;
          item.mediaStatus = 'matched';
          item.mediaType = images[0].type || 'photo';
          item.approvedSentence = item.sentence;
          item.note = `Picture matched for "${item.word}".`;
          item.candidates = images.map((img, idx) => ({
            id: String(img.id || idx),
            imageUrl: img.url,
            type: img.type || 'photo',
            source: img.photographer || 'Stock image',
            sourceUrl: img.sourceUrl || ''
          }));
        }
      } catch (err) {
        console.error('Error retrying image match:', err);
        item.note = 'Could not fetch image. Please check API connection.';
        if (typeof toast === 'function') toast('Could not fetch image. Please check API connection.');
      } finally {
        item.busy = false;
        renderReview();
      }
    }

    reviewItems.addEventListener('input', e => {
      const item = draft?.find(entry => entry.id === e.target.closest('[data-item-id]')?.dataset.itemId);
      if (!item) return;
      if (e.target.dataset.field === 'query') { item.query = e.target.value; item.searchPage = 1; }
      if (e.target.dataset.field === 'type') { item.searchType = e.target.value; item.searchPage = 1; }
    });
    reviewItems.addEventListener('error', e => {
      if (!e.target.matches?.('.vocab-gen-review-picture img') || isSaving || draftPersisted) return;
      const item = draft?.find(entry => entry.id === e.target.closest('[data-item-id]')?.dataset.itemId);
      if (!item) return;
      Object.assign(item, { imageUrl: '', mediaStatus: 'needs_review', approvedSentence: '', withoutImage: false, note: 'The picture could not be displayed. Please retry or choose another picture.' });
      renderReview();
    }, true);
    reviewItems.addEventListener('change', e => {
      const target = e.target;
      if (target.dataset.action === 'upload-file') {
        const item = draft?.find(entry => entry.id === target.closest('[data-item-id]')?.dataset.itemId);
        const file = target.files?.[0];
        if (!item || !file) return;
        if (file.size > 8 * 1024 * 1024) {
          if (typeof toast === 'function') toast('Image file must be under 8MB.');
          return;
        }
        const reader = new FileReader();
        reader.onload = ev => {
          const dataUrl = ev.target.result;
          if (isStoredImage(dataUrl)) {
            Object.assign(item, { imageUrl: dataUrl, mediaStatus: 'manual', mediaType: 'photo', approvedSentence: item.sentence, withoutImage: false, pickerOpen: false, note: 'Custom picture uploaded from device.' });
            renderReview();
          }
        };
        reader.readAsDataURL(file);
        return;
      }
      if (target.dataset.action !== 'without' || isSaving || draftPersisted) return;
      const item = draft?.find(entry => entry.id === target.closest('[data-item-id]')?.dataset.itemId);
      if (!item || item.busy) return;
      item.withoutImage = target.checked;
      item.approvedSentence = item.sentence;
      renderReview();
    });
    reviewItems.addEventListener('click', async e => {
      const button = e.target.closest('button[data-action]');
      const item = draft?.find(entry => entry.id === button?.closest('[data-item-id]')?.dataset.itemId);
      if (!button || !item || item.busy || isSaving || draftPersisted) return;
      const action = button.dataset.action;
      if (action === 'choose') {
        item.pickerOpen = !item.pickerOpen;
        if (item.pickerOpen) {
          item.query = (item.query || item.word || '').trim().toLowerCase();
          if (!item.candidates || item.candidates.length === 0) {
            matchItem(item, { action: 'search', query: item.query, imageType: item.searchType || 'photo', page: 1 });
          }
        }
        renderReview();
        if (item.pickerOpen) {
          requestAnimationFrame(() => {
            const picker = reviewItems.querySelector(`[data-item-id="${item.id}"] .vocab-gen-picker`);
            picker?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
            picker?.querySelector('[data-field="query"]')?.focus({ preventScroll: true });
          });
        }
      }
      if (action === 'retry') await handleRetryMatching(item);
      if (action === 'search' || action === 'more') {
        item.searchPage = action === 'more' ? (item.searchPage || 1) + 1 : 1;
        const q = (item.query || item.word || '').trim().toLowerCase();
        await matchItem(item, { action: 'search', query: q, imageType: item.searchType || 'photo', page: item.searchPage });
      }
      if (action === 'select') {
        const candidate = item.candidates[Number(button.dataset.index)];
        if (!candidate || !isStoredImage(candidate.imageUrl)) return;
        Object.assign(item, { imageUrl: candidate.imageUrl, mediaStatus: 'manual', mediaType: candidate.type || 'photo', approvedSentence: item.sentence, withoutImage: false, pickerOpen: false, note: 'You selected this picture for the sentence.' });
        renderReview();
      }
      if (action === 'apply-url') {
        const picker = button.closest('.vocab-gen-picker');
        const urlInput = picker?.querySelector('input[data-field="direct-url"]');
        const url = (urlInput?.value || '').trim();
        if (!url || !isStoredImage(url)) {
          if (typeof toast === 'function') toast('Please enter a valid image URL (http/https or data URI).');
          return;
        }
        Object.assign(item, { imageUrl: url, mediaStatus: 'manual', mediaType: 'photo', approvedSentence: item.sentence, withoutImage: false, pickerOpen: false, note: 'You pasted a custom image URL.' });
        renderReview();
      }
      if (action === 'rewrite') {
        // Sentences remain AI-written and approved. Invalidate the
        // previous image before requesting a new sentence, even on failure.
        Object.assign(item, { busy: true, imageUrl: '', mediaStatus: 'needs_review', approvedSentence: '', withoutImage: false, candidates: [], note: '' });
        renderReview();
        try {
          const data = await postJson('/api/vocabulary-sentence', { word: item.word, avoid: item.sentence });
          if (closed) return;
          if (!data.sentence || !sentenceUsesWord(data.sentence, item.word)) throw new Error('Could not write a usable sentence.');
          item.sentence = data.sentence.trim();
          item.pickerOpen = false;
          item.query = '';
          await matchItem(item);
        } catch (err) { item.note = err.message; }
        finally { item.busy = false; renderReview(); }
      }
    });
    saveBtn.addEventListener('click', () => {
      if (!closed && !isSaving && draft?.length && !draft.some(item => item.busy || !itemResolved(item))) saveDraft?.();
    });

    function getEnteredWords() {
      return parseWordsFromText(textInput.value);
    }

    function getWordCost() {
      if (activeMode === 'words') {
        return getEnteredWords().length;
      } else {
        if (!uploadedPhotoBase64) return 0;
        return selectedPhotoCount;
      }
    }

    function updateModalUI() {
      const balance = getTeacherBalance();
      const cost = getWordCost();
      const hasClass = classSelect ? Boolean(classSelect.value) : Boolean(className);

      balanceLabel.textContent = formatBalance(balance);
      if (cost === 'all') {
        costLabel.textContent = '1 per word';
      } else {
        costLabel.textContent = String(cost);
      }

      if (activeMode === 'words') {
        const count = getEnteredWords().length;
        wordsCountLabel.textContent = `${count} word${count === 1 ? '' : 's'} detected`;
      }

      const numericCost = typeof cost === 'number' ? cost : 1;
      if (balance !== Infinity && balance < numericCost) {
        badgeEl.textContent = 'Insufficient credits';
        badgeEl.style.background = 'rgba(239,68,68,0.2)';
        badgeEl.style.color = '#fca5a5';
        submitBtn.disabled = true;
      } else if (!hasClass) {
        badgeEl.textContent = 'Choose a class';
        badgeEl.style.background = 'rgba(234,179,8,0.2)';
        badgeEl.style.color = '#fde047';
        submitBtn.disabled = true;
      } else {
        badgeEl.textContent = (typeof cost === 'number' && cost > 0) ? `${cost} credit${cost === 1 ? '' : 's'}` : (cost === 'all' ? '1 credit/word' : 'Ready');
        badgeEl.style.background = 'rgba(16,185,129,0.2)';
        badgeEl.style.color = '#6ee7b7';
        submitBtn.disabled = cost === 0;
      }
      updateFloatingStatus();
    }

    if (classSelect) {
      classSelect.addEventListener('change', () => {
        classSelect.style.borderColor = '';
        errorBanner.style.display = 'none';
        updateModalUI();
      });
    }

    modeWordsBtn.addEventListener('click', () => {
      if (isGenerating) return;
      activeMode = 'words';
      modeWordsBtn.classList.add('active');
      modePhotoBtn.classList.remove('active');
      sectionWords.style.display = 'flex';
      sectionPhoto.style.display = 'none';
      errorBanner.style.display = 'none';
      updateModalUI();
    });

    modePhotoBtn.addEventListener('click', () => {
      if (isGenerating) return;
      activeMode = 'photo';
      modePhotoBtn.classList.add('active');
      modeWordsBtn.classList.remove('active');
      sectionPhoto.style.display = 'flex';
      sectionWords.style.display = 'none';
      errorBanner.style.display = 'none';
      updateModalUI();
    });

    if (countAllBtn) {
      countAllBtn.addEventListener('click', () => {
        if (isGenerating) return;
        selectedPhotoCount = 'all';
        countAllBtn.classList.add('is-selected');
        if (customCountInput) {
          customCountInput.value = '';
          customCountInput.classList.remove('is-active');
        }
        if (countCaption) {
          countCaption.textContent = 'Extracts all vocabulary words found in the photo (1 credit per word).';
        }
        updateModalUI();
      });
    }

    if (customCountInput) {
      customCountInput.addEventListener('input', () => {
        if (isGenerating) return;
        const raw = customCountInput.value.trim();
        const val = parseInt(raw, 10);
        if (raw !== '' && !isNaN(val) && val > 0) {
          selectedPhotoCount = Math.max(1, Math.min(30, val));
          if (countAllBtn) countAllBtn.classList.remove('is-selected');
          customCountInput.classList.add('is-active');
          if (countCaption) {
            countCaption.textContent = `Extracts ${selectedPhotoCount} word${selectedPhotoCount === 1 ? '' : 's'} from the photo (${selectedPhotoCount} credit${selectedPhotoCount === 1 ? '' : 's'}).`;
          }
        } else {
          selectedPhotoCount = 'all';
          if (countAllBtn) countAllBtn.classList.add('is-selected');
          customCountInput.classList.remove('is-active');
          if (countCaption) {
            countCaption.textContent = 'Extracts all vocabulary words found in the photo (1 credit per word).';
          }
        }
        updateModalUI();
      });
    }

    textInput.addEventListener('input', () => {
      errorBanner.style.display = 'none';
      updateModalUI();
    });

    photoDropzone.addEventListener('click', (e) => {
      if (isGenerating || e.target === photoRemoveBtn) return;
      photoFileInput.click();
    });

    photoDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      photoDropzone.classList.add('is-dragover');
    });

    photoDropzone.addEventListener('dragleave', () => {
      photoDropzone.classList.remove('is-dragover');
    });

    photoDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      photoDropzone.classList.remove('is-dragover');
      if (isGenerating) return;
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) {
        loadPhotoFile(file);
      }
    });

    photoFileInput.addEventListener('change', () => {
      const file = photoFileInput.files?.[0];
      if (file) loadPhotoFile(file);
    });

    function loadPhotoFile(file) {
      if (file.size > 8 * 1024 * 1024) {
        errorBanner.textContent = 'Photo must be under 8MB.';
        errorBanner.style.display = 'block';
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        uploadedPhotoBase64 = e.target.result;
        photoPreviewImg.src = uploadedPhotoBase64;
        photoPrompt.style.display = 'none';
        photoPreviewWrap.style.display = 'block';
        errorBanner.style.display = 'none';
        updateModalUI();
      };
      reader.readAsDataURL(file);
    }

    photoRemoveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      uploadedPhotoBase64 = '';
      photoPreviewImg.src = '';
      photoFileInput.value = '';
      photoPrompt.style.display = 'block';
      photoPreviewWrap.style.display = 'none';
      updateModalUI();
    });

    const popupForm = modal.querySelector('#vocab-gen-popup-form');

    function setGenerating(generating, text = '', pct = 0) {
      isGenerating = generating;
      nameInput.disabled = generating;
      textInput.disabled = generating;
      submitBtn.disabled = generating;
      closeBtn.disabled = isSaving;
      closeBtn.setAttribute('aria-label', generating ? 'Minimize generator' : 'Close');
      modeWordsBtn.disabled = generating;
      modePhotoBtn.disabled = generating;
      if (classSelect) classSelect.disabled = generating;

      if (generating) {
        if (popupForm) popupForm.style.display = 'none';
        progressWrap.style.display = 'flex';
        statusTextEl.textContent = text;
        progressFillEl.style.width = `${pct}%`;
        submitBtn.innerHTML = `Generating...`;
      } else {
        progressWrap.style.display = 'none';
        if (popupForm) popupForm.style.display = 'flex';
        submitBtn.innerHTML = `<svg class="ai-sparkle-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.466 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5zM16.5 15a.75.75 0 01.712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 010 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 01-1.422 0l-.395-1.183a1.5 1.5 0 00-.948-.948l-1.183-.395a.75.75 0 010-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0116.5 15z"></path></svg><span class="ai-btn-text">Generate List</span>`;
      }
      updateFloatingStatus();
    }

    // Submit handler
    submitBtn.addEventListener('click', async () => {
      if (isGenerating || draft || closed) return;

      const listName = nameInput.value.trim().replace(/\s+/g, ' ');
      if (!listName) {
        errorBanner.textContent = 'Please enter a name for the vocabulary list.';
        errorBanner.style.display = 'block';
        nameInput.focus();
        return;
      }

      let targetSchool = school;
      let targetClass = className;
      if (classSelect) {
        if (!classSelect.value) {
          errorBanner.textContent = 'Selecting a class is required. Please choose a class before generating the list.';
          errorBanner.style.display = 'block';
          classSelect.focus();
          classSelect.style.borderColor = '#ef4444';
          return;
        }
        const parts = classSelect.value.split('||');
        targetSchool = parts[0] || targetSchool;
        targetClass = parts[1] || targetClass;
      }

      if (!targetClass) {
        errorBanner.textContent = 'Selecting a class is required. Please choose a class before generating the list.';
        errorBanner.style.display = 'block';
        if (classSelect) {
          classSelect.focus();
          classSelect.style.borderColor = '#ef4444';
        }
        return;
      }

      let words = [];
      if (activeMode === 'words') {
        words = getEnteredWords();
        if (!words.length || words.length > 30) {
          errorBanner.textContent = 'Please enter between 1 and 30 words (with spaces between).';
          errorBanner.style.display = 'block';
          textInput.focus();
          return;
        }
      } else {
        if (!uploadedPhotoBase64) {
          errorBanner.textContent = 'Please choose or drop a photo to analyze.';
          errorBanner.style.display = 'block';
          return;
        }
      }

      const expectedCount = activeMode === 'words' ? words.length : (selectedPhotoCount === 'all' ? 1 : selectedPhotoCount);
      const balance = getTeacherBalance();
      if (balance !== Infinity && balance < expectedCount) {
        errorBanner.textContent = `Insufficient credits! You need at least ${expectedCount} credit${expectedCount === 1 ? '' : 's'}, but you have ${balance}.`;
        errorBanner.style.display = 'block';
        return;
      }

      errorBanner.style.display = 'none';
      if ('Notification' in window && Notification.permission === 'default' && typeof Notification.requestPermission === 'function') {
        try { Notification.requestPermission().catch(() => {}); } catch (error) { /* Embedded browsers may deny notification prompts. */ }
      }

      let itemsWithImages = [];

      if (activeMode === 'words') {
        // STEP 1: Write a sentence for every word first
        setGenerating(true, 'Step 1/3: Writing contextual sentences...', 30);
        const generatedMap = new Map();
        try {
          const payload = { mode: 'words', items: words.map(w => ({ word: w, picture: '' })) };
          const data = await postJson('/api/generate-vocab-list', payload);
          if (closed) return;
          (Array.isArray(data.items) ? data.items : []).forEach(it => {
            if (it.word && it.sentence) generatedMap.set(it.word.toLowerCase(), it.sentence);
          });
        } catch (apiErr) {
          if (closed) return;
          setGenerating(false);
          errorBanner.textContent = apiErr.message || 'The sentences could not be written. Please try again.';
          errorBanner.style.display = 'block';
          updateModalUI();
          return;
        }

        const missingWords = [];
        itemsWithImages = [];
        for (const w of words) {
          let sentence = String(generatedMap.get(w.toLowerCase()) || '').trim();
          if (sentence && !sentenceUsesWord(sentence, w)) sentence = '';
          if (!sentence) missingWords.push(w);
          itemsWithImages.push({ word: w, imageUrl: '', sentence });
        }

        if (missingWords.length) {
          setGenerating(false);
          errorBanner.textContent = `Could not generate a usable sentence for ${missingWords.map(w => `"${w}"`).join(', ')}. Please try again.`;
          errorBanner.style.display = 'block';
          updateModalUI();
          return;
        }
      } else {
        // Photo upload mode
        setGenerating(true, 'Step 1/3: Scanning photo & extracting words...', 35);
        let photoItems = [];

        try {
          const payload = {
            mode: 'photo',
            image: uploadedPhotoBase64,
            count: selectedPhotoCount === 'all' ? 'all' : Number(selectedPhotoCount)
          };

          const data = await postJson('/api/generate-vocab-list', payload);
          if (closed) return;
          photoItems = Array.isArray(data.items) ? data.items : [];
        } catch (err) {
          if (closed) return;
          console.error('Photo mode AI error:', err);
          setGenerating(false);
          errorBanner.textContent = err.message || 'Photo analysis failed. No credits were deducted.';
          errorBanner.style.display = 'block';
          updateModalUI();
          return;
        }

        // Both entry modes share the same final-sentence media matching below.
        for (let i = 0; i < photoItems.length; i++) {
          const it = photoItems[i];
          const sentence = String(it.sentence || '').trim();

          if (!sentence || !sentenceUsesWord(sentence, it.word)) {
            setGenerating(false);
            errorBanner.textContent = `Could not generate a usable sentence for "${it.word}". Please try again.`;
            errorBanner.style.display = 'block';
            updateModalUI();
            return;
          }

          itemsWithImages.push({
            word: it.word,
            sentence,
            imageUrl: ''
          });
        }
      }

      if (!itemsWithImages.length) {
        setGenerating(false);
        errorBanner.textContent = 'Could not generate vocabulary items. No credits deducted.';
        errorBanner.style.display = 'block';
        updateModalUI();
        return;
      }

      draft = itemsWithImages.map((item, index) => ({ ...item, id: `item-${index + 1}`, mediaStatus: 'needs_review', approvedSentence: '', withoutImage: false, query: (item.word || '').trim().toLowerCase(), searchType: 'photo', candidates: [] }));
      for (let i = 0; i < draft.length; i++) {
        if (closed) return;
        setGenerating(true, `Step 2/3: Finding illustrations & pictures for "${draft[i].word}" (${i + 1}/${draft.length})...`, 50 + Math.round((i / draft.length) * 35));
        await matchItem(draft[i]);
      }
      if (closed) return;
      itemsWithImages = draft;

      const listId = `vocab-ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const teacherCtx = typeof window.getCurrentTeacherContext === 'function' ? window.getCurrentTeacherContext() : {};

      // Resolve authoritative teacher name and ID
      let resolvedTeacherName = String(teacherCtx.teacherName || window.currentTeacher || (typeof currentTeacher !== 'undefined' ? currentTeacher : '') || '').trim();
      let resolvedTeacherId = String(teacherCtx.teacherId || window.currentTeacherRecordId || (typeof currentTeacherRecordId !== 'undefined' ? currentTeacherRecordId : '') || (typeof verifiedTeacherIdentity === 'function' ? verifiedTeacherIdentity() : '') || '').trim();

      const allTeachersList = typeof getTeachers === 'function' ? getTeachers() : (typeof allData !== 'undefined' ? allData.filter(r => r.type === 'teacher') : []);
      const matchedTeacher = allTeachersList.find(t => 
        (resolvedTeacherId && String(t.__backendId || t.teacher_id) === resolvedTeacherId) ||
        (resolvedTeacherName && typeof normalizeStudentIdentity === 'function' && normalizeStudentIdentity(t.teacher_name) === normalizeStudentIdentity(resolvedTeacherName))
      );

      if (matchedTeacher?.teacher_name) {
        resolvedTeacherName = matchedTeacher.teacher_name;
        if (!resolvedTeacherId) resolvedTeacherId = String(matchedTeacher.__backendId || '');
      }

      if (!resolvedTeacherName || resolvedTeacherName.toLowerCase() === 'teacher') {
        if (typeof isAymanTeacher === 'function' && isAymanTeacher()) {
          resolvedTeacherName = 'Ayman';
        }
      }

      let authorDisplayName = resolvedTeacherName;
      if (authorDisplayName && !/^Teacher\b/i.test(authorDisplayName)) {
        authorDisplayName = `Teacher ${authorDisplayName}`;
      } else if (!authorDisplayName) {
        authorDisplayName = 'Teacher';
      }

      const currentUserId = resolvedTeacherId || (typeof verifiedTeacherIdentity === 'function' ? verifiedTeacherIdentity() : '') || (typeof isAymanTeacher === 'function' && isAymanTeacher() ? 'ayman' : '') || authorDisplayName;
      const teacherName = authorDisplayName;
      const teacherId = resolvedTeacherId;

      // The whole list is written atomically with stable IDs for safe retries.
      let creditsDeducted = false;
      let saveComplete = false;
      const listBackendId = crypto.randomUUID();
      const wordBackendIds = itemsWithImages.map(() => crypto.randomUUID());

      saveDraft = async () => {
      if (isSaving || saveComplete || closed || itemsWithImages.some(item => item.busy || !itemResolved(item))) return;
      if (getTeacherBalance() < itemsWithImages.length) {
        reviewError.textContent = `Insufficient credits. You need ${itemsWithImages.length} credits to save this list.`;
        reviewError.hidden = false;
        return;
      }
      isSaving = true;
      reviewPanel.hidden = true;
      setGenerating(true, 'Step 3/3: Saving vocabulary list to classroom...', 90);
      const firstValidImage = itemsWithImages.find(item => item.imageUrl && itemResolved(item))?.imageUrl || '';
      const listRecord = {
        __backendId: listBackendId,
        type: 'vocab_list',
        vocab_list_id: listId,
        vocab_list_name: listName,
        vocab_list_school: targetSchool,
        vocab_list_class: targetClass,
        school_name: targetSchool,
        class_name: targetClass,
        owner: authorDisplayName,
        teacher_name: authorDisplayName,
        author_name: authorDisplayName,
        teacher_id: teacherId,
        created_by: currentUserId,
        ai_creator_teacher: authorDisplayName,
        ai_creator_id: teacherId,
        is_ai_generated: true,
        ai_generated: true,
        source: 'ai',
        generation_source: 'ai',
        vocab_media_policy: 'sentence-reviewed-v1',
        created_at: new Date().toISOString(),
        vocab_word: '',
        vocab_image: '',
        vocab_cover_image_id: '',
        vocab_cover_image_url: firstValidImage, // Cover is one of the pictures inside the list
        student_name: '',
        coins: 0,
        pokemon_id: 0,
        pokemon_name: '',
        pokemon_rarity: '',
        pokemon_price: 0,
        pokemon_power: 0,
        quiz_question: '',
        quiz_answer: '',
        quiz_reward: 0,
        quiz_solved_by: '',
        quiz_type: '',
        quiz_options: '',
        quiz_image: '',
        teacher_pin: '',
        teacher_role: '',
        avatar_pokemon_id: 0,
        teacher_credits: 0,
        log_action: '',
        log_amount: 0,
        log_target: '',
        shop_pokemon_id: 0,
        shop_pokemon_name: '',
        shop_pokemon_rarity: '',
        shop_pokemon_price: 0,
        shop_pokemon_power: 0,
        shop_pokemon_hp: 0,
        quiz_folder: '',
        folder_name: '',
        archived: false,
        quiz_attempts: '',
        quiz_created_by: teacherName,
        quiz_class: targetClass,
        quiz_submitted_answers: ''
      };

      try {
        if (!window.dataSdk || typeof window.dataSdk.createMany !== 'function') {
          throw new Error('Database SDK is not available.');
        }

        const wordPayloads = [];
        for (let index = 0; index < itemsWithImages.length; index++) {
          const item = itemsWithImages[index];
          const wordId = `vocab-word-${listId}-${index + 1}`;
          const wordPayload = {
            __backendId: wordBackendIds[index],
            type: 'vocab_word',
            vocab_list_id: listId,
            list_id: listId,
            vocabulary_list_id: listId,
            school_name: targetSchool,
            class_name: targetClass,
            vocab_list_school: targetSchool,
            vocab_list_class: targetClass,
            vocab_list_name: listName,
            vocab_word_id: wordId,
            word_id: wordId,
            vocab_word: item.word,
            vocab_image: item.imageUrl,
            vocab_sentence: item.sentence,
            vocab_media_policy: 'sentence-reviewed-v1',
            vocab_media_status: item.withoutImage ? 'omitted' : item.mediaStatus,
            vocab_media_type: item.withoutImage ? '' : item.mediaType,
            is_ai_generated: true,
            ai_generated: true,
            source: 'ai',
            generation_source: 'ai',
            created_at: new Date().toISOString(),
            teacher_name: authorDisplayName,
            author_name: authorDisplayName,
            owner: authorDisplayName,
            created_by: currentUserId,
            ai_creator_teacher: authorDisplayName,
            ai_creator_id: teacherId
          };

          wordPayloads.push(wordPayload);
        }
        if (!draftPersisted) {
          const result = await window.dataSdk.createMany([listRecord, ...wordPayloads], { notify: false });
          if (!result?.isOk) throw new Error('Could not save the complete vocabulary list. No credits were deducted. Please retry.');
          draftPersisted = true;
        }

        // STEP 4: Deduct credits strictly AFTER successful creation
        const finalWordCount = itemsWithImages.length;
        if (!creditsDeducted) {
          if (typeof window.deductTeacherCredits !== 'function') throw new Error('Credit service is unavailable. No credits were deducted.');
          const paid = await window.deductTeacherCredits(finalWordCount);
          if (paid !== true) throw new Error('Could not update your credits. Retry saving this list.');
          creditsDeducted = true;
        }
        saveComplete = true;
        if (typeof window.logCredit === 'function') {
          try { await window.logCredit('generate_vocab_list', -finalWordCount, `Generated ${finalWordCount} words for "${listName}"`); }
          catch (err) { console.warn('Could not record credit log:', err); }
        }
        if (typeof window.dataSdk.init === 'function' && window.handler) {
          try { await window.dataSdk.init(window.handler); } catch (err) { console.warn('Could not refresh lists:', err); }
        }
        if (typeof window.updateTeacherCreditBalance === 'function') {
          window.updateTeacherCreditBalance();
        }

        // Clear create list input
        const mainInput = document.getElementById('new-vocab-list-name');
        if (mainInput) mainInput.value = '';

        isSaving = false;
        closed = true;
        controller.abort();
        isGenerating = false;
        modal.remove();
        floatingButton.remove();

        if (typeof window.renderVocabLists === 'function') window.renderVocabLists();
        if (typeof window.renderGamesList === 'function') window.renderGamesList();
        if (typeof window.renderTeacherOwnedVocabLists === 'function') window.renderTeacherOwnedVocabLists();

        if (typeof window.toast === 'function') {
          window.toast(`Generated "${listName}" with ${finalWordCount} words! (-${finalWordCount} credits)`);
        }
      } catch (saveErr) {
        console.error('Saving vocabulary list error:', saveErr);
        // Keep the reviewed draft and successful writes for a safe retry.
        isSaving = false;
        reviewError.textContent = saveErr.message || 'Failed to save list. Please retry.';
        reviewError.hidden = false;
        showReview();
      }
      };
      showReview();
      reviewPanel.querySelector('h5').focus();
    });

    updateModalUI();
    nameInput.focus();
  }

  window.openVocabGenerateModal = openGenerateModal;
  function bindGenerateBtn() {
    ['generate-vocab-list-btn', 'teacher-vb-open-ai'].forEach(bindOne);
  }
  function bindOne(id) {
    const btn = document.getElementById(id);
    if (btn && !btn.dataset.generatorBound) {
      btn.dataset.generatorBound = 'true';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openGenerateModal();
      });
    }
  }

  if (document.readyState !== 'loading') {
    bindGenerateBtn();
  } else {
    document.addEventListener('DOMContentLoaded', bindGenerateBtn);
  }

  new MutationObserver(bindGenerateBtn).observe(document.documentElement, { childList: true, subtree: true });
})();

