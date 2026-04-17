'use strict';

const STORAGE_KEY = 'geminiApiKey';

const apiKeyInput = document.getElementById('apiKey');
const saveBtn = document.getElementById('save');
const showBtn = document.getElementById('show');
const statusEl = document.getElementById('status');

chrome.storage.sync.get(STORAGE_KEY, data => {
  if (data[STORAGE_KEY]) apiKeyInput.value = data[STORAGE_KEY];
});

saveBtn.addEventListener('click', async () => {
  statusEl.textContent = '';
  statusEl.classList.remove('ok');
  const key = apiKeyInput.value.trim();
  await chrome.storage.sync.set({ [STORAGE_KEY]: key });
  statusEl.textContent = key ? 'Saved.' : 'Cleared saved key.';
  statusEl.classList.add('ok');
});

let showing = false;
showBtn.addEventListener('click', () => {
  showing = !showing;
  apiKeyInput.type = showing ? 'text' : 'password';
  showBtn.textContent = showing ? 'Hide' : 'Show';
});
