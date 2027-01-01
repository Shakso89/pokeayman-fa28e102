import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Edit Vocab Word Modal', () => {
  const indexHtmlPath = path.resolve(__dirname, '../../public/pokeayman/index.html');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');

  beforeEach(() => {
    vi.stubGlobal('PokeGiphy', { mark: '', setup: '', idFor: () => null });
    const start = indexHtml.indexOf('window.validWordImage = function');
    new Function(indexHtml.slice(start, indexHtml.indexOf('window.pexelsFetch =', start)))();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('contains the redesigned editVocabWord function with modern 2-column grid and save & close logic', () => {
    expect(indexHtml).toContain('function editVocabWord(wordId, currentWord, currentImage)');
    // 2-column grid structure
    expect(indexHtml).toContain('grid grid-cols-1 md:grid-cols-2 gap-5');
    // Elements & IDs
    expect(indexHtml).toContain('id="edit-word-text"');
    expect(indexHtml).toContain('id="edit-word-sentence"');
    expect(indexHtml).toContain('id="selected-image-preview-container"');
    expect(indexHtml).toContain('id="selected-image-badge"');
    expect(indexHtml).toContain('id="vocab-image-search"');
    expect(indexHtml).toContain('id="vocab-image-search-btn"');
    expect(indexHtml).toContain('id="vocab-image-results"');
    expect(indexHtml).toContain('id="edit-word-delete"');
    expect(indexHtml).toContain('id="edit-word-cancel"');
    expect(indexHtml).toContain('id="edit-word-save"');
    // Modal removal on save
    expect(indexHtml).toContain('modal.remove();');
    expect(indexHtml).toContain("toast('Word updated successfully!');");
  });

  it('executes save and closes the popup modal cleanly in simulated DOM', async () => {
    // Setup minimal DOM
    document.body.innerHTML = '<div id="test-root"></div>';
    
    const toastMock = vi.fn();
    (window as any).toast = toastMock;
    
    const updateMock = vi.fn().mockResolvedValue({ isOk: true });
    (window as any).dataSdk = {
      update: updateMock,
      refresh: vi.fn().mockResolvedValue([]),
    };
    (window as any).normalizeVocabId = (id: any) => String(id || '');

    const mockWord = {
      __backendId: 'rec_123',
      vocab_word_id: 'word_123',
      vocab_list_id: 'list_abc',
      type: 'vocab_word',
      vocab_word: 'apple',
      vocab_sentence: 'I love apples.',
      vocab_image: 'https://example.com/apple.jpg'
    };
    (window as any).allData = [mockWord];

    // Extract editVocabWord function from indexHtml and evaluate it
    const fnStart = indexHtml.indexOf('function editVocabWord(');
    const fnEnd = indexHtml.indexOf('async function deleteVocabWord(', fnStart);
    const fnSource = indexHtml.substring(fnStart, fnEnd).trim();

    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction('allData', 'wordId', 'currentWord', 'currentImage', `
      let window = globalThis;
      let toast = window.toast;
      let normalizeVocabId = window.normalizeVocabId;
      let renderVocabLists = () => {};
      let renderTeacherOwnedVocabLists = () => {};
      ${fnSource}
      editVocabWord(wordId, currentWord, currentImage);
    `);

    // Run editVocabWord
    await fn((window as any).allData, 'rec_123', 'apple', 'https://example.com/apple.jpg');

    const modal = document.querySelector('.vocab-word-edit-card');
    expect(modal).not.toBeNull();

    const wordInput = document.getElementById('edit-word-text') as HTMLInputElement;
    const sentenceInput = document.getElementById('edit-word-sentence') as HTMLInputElement;
    const saveBtn = document.getElementById('edit-word-save') as HTMLButtonElement;

    expect(wordInput.value).toBe('apple');
    expect(sentenceInput.value).toBe('I love apples.');

    // Edit fields
    wordInput.value = 'green apple';
    sentenceInput.value = 'A juicy green apple.';

    // Click Save
    saveBtn.click();

    // Wait for promise tick
    await new Promise(r => setTimeout(r, 50));

    // Verify update was called
    expect(updateMock).toHaveBeenCalled();
    const payload = updateMock.mock.calls[0][0];
    expect(payload.vocab_word).toBe('green apple');
    expect(payload.vocab_sentence).toBe('A juicy green apple.');

    // Verify modal was closed and removed from DOM
    expect(document.querySelector('.vocab-word-edit-card')).toBeNull();
    expect(toastMock).toHaveBeenCalledWith('Word updated successfully!');
  });

  it('updates all image fields and invokes onSaved callback upon saving a selected image', async () => {
    document.body.innerHTML = '<div class="ve-workspace"></div>';
    
    const toastMock = vi.fn();
    (window as any).toast = toastMock;
    
    const updateMock = vi.fn().mockResolvedValue({ isOk: true });
    (window as any).dataSdk = {
      update: updateMock,
      refresh: vi.fn().mockResolvedValue([]),
    };
    (window as any).normalizeVocabId = (id: any) => String(id || '');
    (window as any).PERMANENT_VOCAB_WORDS = {};

    const mockWord = {
      __backendId: 'rec_pencil_1',
      vocab_word_id: 'word_pencil_1',
      vocab_list_id: 'list_stationery',
      type: 'vocab_word',
      vocab_word: 'pencil',
      vocab_sentence: 'Sharpen your pencil.',
      vocab_image: 'https://example.com/old_pencil.jpg'
    };
    (window as any).allData = [mockWord];

    const fnStart = indexHtml.indexOf('function editVocabWord(');
    const fnEnd = indexHtml.indexOf('async function deleteVocabWord(', fnStart);
    const fnSource = indexHtml.substring(fnStart, fnEnd).trim();

    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction('allData', 'wordId', 'currentWord', 'currentImage', 'options', `
      let window = globalThis;
      let toast = window.toast;
      let normalizeVocabId = window.normalizeVocabId;
      let renderVocabLists = () => {};
      let renderTeacherOwnedVocabLists = () => {};
      ${fnSource}
      editVocabWord(wordId, currentWord, currentImage, options);
    `);

    const onSavedMock = vi.fn();
    await fn((window as any).allData, 'rec_pencil_1', 'pencil', 'https://example.com/old_pencil.jpg', {
      listId: 'list_stationery',
      onSaved: onSavedMock,
      wordRecord: mockWord
    });

    const imageInput = document.getElementById('edit-word-image') as HTMLInputElement;
    const saveBtn = document.getElementById('edit-word-save') as HTMLButtonElement;

    expect(imageInput).not.toBeNull();
    imageInput.value = 'https://cdn.pixabay.com/photo/new_pencil.png';
    imageInput.dispatchEvent(new Event('input'));

    saveBtn.click();
    await new Promise(r => setTimeout(r, 50));

    expect(updateMock).toHaveBeenCalled();
    const payload = updateMock.mock.calls[0][0];
    expect(payload.vocab_image).toBe('https://cdn.pixabay.com/photo/new_pencil.png');
    expect(payload.image_url).toBe('https://cdn.pixabay.com/photo/new_pencil.png');
    expect(payload.image).toBe('https://cdn.pixabay.com/photo/new_pencil.png');
    expect(payload.vocab_media_policy).toBe('sentence-reviewed-v1');
    expect(onSavedMock).toHaveBeenCalledTimes(1);
    expect((window as any).PERMANENT_VOCAB_WORDS['pencil']).toBe('https://cdn.pixabay.com/photo/new_pencil.png');
  });

  it('verifies bright-fixes.css contains non-collapsing grid rules for vocab-word-edit-results and cards', () => {
    const cssPath = path.resolve(__dirname, '../../public/pokeayman/bright-fixes.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');
    expect(cssContent).toContain('.vocab-word-edit-results');
    expect(cssContent).toContain('grid-auto-rows: minmax(72px, auto)');
    expect(cssContent).toContain('.vocab-word-edit-photo-card');
    expect(cssContent).toContain('min-height: 72px !important;');
  });
});
