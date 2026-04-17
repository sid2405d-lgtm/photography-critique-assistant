# Photography Critique Assistant

Chrome extension (Manifest V3) that **uploads a photo from your disk** and returns **written feedback** from **Google Gemini Flash Lite** in the **Gemini 3** line. The API model id is **`gemini-3.1-flash-lite-preview`**.

Critiques are framed as **general photography** feedback: the assistant behaves like an expert critic across **street, landscape, portrait, documentary, still life, architecture**, and other genres—without defaulting to street-only advice unless the image suggests it.

This is **upload-only**: there is no right-click on web images and no fetching of arbitrary URLs. That keeps permissions narrow and fits a workflow where you critique **exports or SOOC JPEGs** from any camera.

## Demo video

- **YouTube:** [Watch on YouTube](https://youtu.be/Onxi32Rwnhg)

## Install (load unpacked)

1. Clone or download this folder.
2. Open Chrome → **Extensions** (`chrome://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the `street-photo-critique-extension` directory (the folder that contains `manifest.json`).

## API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and create an API key.
2. In Chrome, open the extension’s **Options** (Extensions page → **Details** → **Extension options**, or from the critique screen link).
3. Paste the key and click **Save**.  
   The key is stored only in **`chrome.storage.sync`** on your machine. It is **not** hardcoded in this repo—do not commit keys into git.

## How to use

1. Click the extension’s toolbar icon. A tab opens to the critique page (full-page UI works better with file upload than a small popup).
2. **Drop** a JPEG, PNG, or WebP onto the drop zone, or **click** to choose a file.
3. Click **Get critique**. The image and prompt are sent to the Gemini API; the reply appears below.

**RAW files** are not supported. Export to JPEG or PNG first (Lightroom, Capture One, your camera manufacturer’s software, etc.).

**Size limit:** about **12 MB** per file (enforced in the UI before sending).

## Model

Requests use the Gemini API model **`gemini-3.1-flash-lite-preview`** against:

`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent`

Billing and quotas follow your Google AI Studio / Cloud project settings.

## Permissions

| Permission / host        | Why |
|--------------------------|-----|
| `storage`                | Save your API key and optional preferences. |
| `tabs`                   | Open the critique tab when you click the toolbar icon. |
| `generativelanguage.googleapis.com` | Call Gemini only when you request a critique. |

No broad `<all_urls>` access and no `contextMenus`.

## Troubleshooting

- **401 / API key errors** — Regenerate or re-paste the key in Options; ensure no leading/trailing spaces.
- **Response blocked / SAFETY** — Try another image or a less ambiguous export if the model refuses.
- **Payload / size errors** — Use a smaller JPEG or lower export resolution.
- **Empty reply** — Network or model edge case; retry once. Check the browser service worker console under **Extensions → service worker → Inspect**.

## Disclaimer

Critique text is **subjective** and model-generated. It complements practice; it does not replace learning exposure, composition, and the ethics of photographing people and places.

## Publishing to GitHub

Use this folder as the **root of a new repository** (recommended), or place it inside a larger monorepo.

```bash
cd street-photo-critique-extension
git init
git add .
git commit -m "Initial commit: Photography Critique Assistant"
```

On GitHub: **New repository** → copy the remote URL, then:

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git branch -M main
git push -u origin main
```

Before the first push, confirm there is **no API key** in any tracked file (search for `AIza` or your key string). Keys belong only in Chrome Options after install.

## License

No license file is included by default; add one (e.g. MIT) if you want explicit terms for reuse.
