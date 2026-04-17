'use strict';

// Gemini 3 family Flash-Lite; see https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite-preview
const GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';
const STORAGE_KEY = 'geminiApiKey';

const SYSTEM_INSTRUCTION = `You are an expert photography critic and educator with deep experience across genres—street, landscape, portrait, documentary, still life, architecture, and more.

Critique the attached photograph from a general photography perspective. Be visual and concrete: refer to what is in the frame (geometry, balance, layers, subject, light, color or monochrome), not generic advice. Do not assume street photography unless the image clearly invites it; when the genre is obvious (e.g. landscape, portrait), lean into that lens. When ambiguous, stay general.

Structure your answer with these headings (use exactly these titles):
## Composition
## Light & mood
## Subject & intent
## What to try next

Under "What to try next", give 3–5 short, actionable bullets (exposure, composition, timing, focal length, or post ideas) relevant to this image and its apparent genre—not genre-forced clichés.

Tone: direct, encouraging, honest—never stock-photo platitudes. If something is strong, say why it works. If it misses, say how to push it.`;

chrome.runtime.onInstalled.addListener(() => {
  // no-op; reserved for future migrations
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('critique.html') });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'CRITIQUE_IMAGE') {
    handleCritique(message.mimeType, message.base64)
      .then(text => sendResponse({ ok: true, text }))
      .catch(err => sendResponse({ ok: false, error: err.message || String(err) }));
    return true;
  }
});

async function handleCritique(mimeType, base64Data) {
  const { [STORAGE_KEY]: apiKey } = await chrome.storage.sync.get(STORAGE_KEY);
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error('Add your Gemini API key in the extension Options page.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(String(apiKey).trim())}`;

  const body = {
    systemInstruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }]
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'Critique this photograph from a general photography perspective. Respond in clear markdown with the section headings specified in your instructions.'
          },
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: base64Data
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg =
      json?.error?.message ||
      json?.error?.status ||
      `Gemini API error (${res.status})`;
    throw new Error(msg);
  }

  const candidate = json?.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (!parts?.length) {
    const block = json?.promptFeedback?.blockReason;
    if (block) throw new Error(`Response blocked (${block}). Try a different image.`);
    const fr = candidate?.finishReason;
    if (fr) throw new Error(`No critique text (${fr}). Try another image or retry.`);
    throw new Error('No critique returned. The model may have refused or emptied the reply.');
  }

  const text = parts.map(p => p.text).filter(Boolean).join('\n').trim();
  if (!text) throw new Error('Empty critique text from the model.');
  return text;
}
