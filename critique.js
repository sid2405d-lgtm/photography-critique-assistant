'use strict';

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const RAW_EXT = new Set([
  'dng',
  'nef',
  'cr2',
  'cr3',
  'arw',
  'raf',
  'orf',
  'rw2',
  'pef',
  'srw',
  '3fr',
  'erf',
  'mef',
  'mrw',
  'nrw',
  'raw'
]);

const fileInput = document.getElementById('fileInput');
const dropzone = document.getElementById('dropzone');
const critiqueBtn = document.getElementById('critiqueBtn');
const clearBtn = document.getElementById('clearBtn');
const fileNameEl = document.getElementById('fileName');
const previewPanel = document.getElementById('previewPanel');
const previewImg = document.getElementById('preview');
const resultPanel = document.getElementById('resultPanel');
const critiqueOut = document.getElementById('critiqueOut');
const errorBanner = document.getElementById('errorBanner');
const keyBanner = document.getElementById('keyBanner');
const optionsLink = document.getElementById('optionsLink');

/** @type {File | null} */
let currentFile = null;

optionsLink.addEventListener('click', e => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
}

function hideError() {
  errorBanner.classList.add('hidden');
}

function showKeyBanner(msg) {
  keyBanner.textContent = msg;
  keyBanner.classList.remove('hidden');
}

function hideKeyBanner() {
  keyBanner.classList.add('hidden');
}

function extOf(name) {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

function validateFile(file) {
  if (!file) return 'No file selected.';
  if (file.size > MAX_BYTES) {
    return `File is too large (max ${(MAX_BYTES / (1024 * 1024)).toFixed(0)} MB). Try a smaller export.`;
  }
  const ext = extOf(file.name);
  if (RAW_EXT.has(ext)) {
    return 'RAW files are not supported. Export to JPEG or PNG from Lightroom, Capture One, or Ricoh Image Sync, then upload.';
  }
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    return 'Please use JPEG, PNG, or WebP.';
  }
  return null;
}

function setFile(file) {
  hideError();
  critiqueOut.textContent = '';
  resultPanel.classList.add('hidden');

  const err = validateFile(file);
  if (err) {
    currentFile = null;
    fileInput.value = '';
    fileNameEl.textContent = '';
    previewPanel.classList.add('hidden');
    critiqueBtn.disabled = true;
    clearBtn.disabled = true;
    showError(err);
    return;
  }

  currentFile = file;
  fileNameEl.textContent = file.name;
  critiqueBtn.disabled = false;
  clearBtn.disabled = false;

  const url = URL.createObjectURL(file);
  previewImg.onload = () => URL.revokeObjectURL(url);
  previewImg.src = url;
  previewPanel.classList.remove('hidden');
}

fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) setFile(f);
});

['dragenter', 'dragover'].forEach(ev => {
  dropzone.addEventListener(ev, e => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.add('dragover');
  });
});

['dragleave', 'drop'].forEach(ev => {
  dropzone.addEventListener(ev, e => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove('dragover');
  });
});

dropzone.addEventListener('drop', e => {
  const f = e.dataTransfer?.files?.[0];
  if (f) {
    // Sync input not required for processing; set file directly
    setFile(f);
  }
});

clearBtn.addEventListener('click', () => {
  currentFile = null;
  fileInput.value = '';
  fileNameEl.textContent = '';
  previewPanel.classList.add('hidden');
  previewImg.removeAttribute('src');
  resultPanel.classList.add('hidden');
  critiqueOut.textContent = '';
  critiqueBtn.disabled = true;
  clearBtn.disabled = true;
  hideError();
});

function fileToBase64Parts(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read file.'));
        return;
      }
      const comma = result.indexOf(',');
      if (comma === -1) {
        reject(new Error('Invalid file data.'));
        return;
      }
      const header = result.slice(0, comma);
      const base64 = result.slice(comma + 1);
      const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
      const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : file.type;
      resolve({ mimeType, base64 });
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

critiqueBtn.addEventListener('click', async () => {
  if (!currentFile) return;

  const keyState = await chrome.storage.sync.get('geminiApiKey');
  if (!keyState.geminiApiKey || !String(keyState.geminiApiKey).trim()) {
    showKeyBanner('Add your Gemini API key in Extension options (link below), then try again.');
    return;
  }
  hideKeyBanner();

  hideError();
  critiqueBtn.disabled = true;
  critiqueBtn.textContent = 'Working…';

  try {
    const { mimeType, base64 } = await fileToBase64Parts(currentFile);
    const response = await chrome.runtime.sendMessage({
      type: 'CRITIQUE_IMAGE',
      mimeType,
      base64
    });

    if (!response) {
      throw new Error('No response from the extension background.');
    }
    if (!response.ok) {
      throw new Error(response.error || 'Request failed.');
    }

    critiqueOut.textContent = response.text;
    resultPanel.classList.remove('hidden');
    resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    showError(e.message || String(e));
  } finally {
    critiqueBtn.disabled = false;
    critiqueBtn.textContent = 'Get critique';
  }
});

async function checkApiKey() {
  const { geminiApiKey } = await chrome.storage.sync.get('geminiApiKey');
  if (!geminiApiKey || !String(geminiApiKey).trim()) {
    showKeyBanner(
      'Set your Gemini API key in Extension options to use critiques. Your key stays in Chrome storage only.'
    );
  } else {
    hideKeyBanner();
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.geminiApiKey) {
    checkApiKey();
  }
});

checkApiKey();
