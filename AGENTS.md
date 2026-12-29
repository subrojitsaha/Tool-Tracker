# Notes for AI agents working on this repo

## What this is
A personal, single-user task tracker. The owner dictates a loose brief, it is split into tasks, and they tick them off on an iPhone (web app on the Home Screen, no Apple developer account) and on a Windows laptop (an arrow at the right edge that drops down into the list).

## Layout
| Path | What it is |
|---|---|
| `docs/index.html`, `docs/style.css` | The page. Used by both the phone and the Windows app. GitHub Pages serves `docs/` |
| `docs/app.js` | Interface: list, editor, brief box, folding |
| `docs/sync.js` | `Store`: local copy of the tasks, offline changes, sync. The only file that talks to the network |
| `script/Code.gs` | Google Apps Script. Keeps tasks in the Sheet and calls Gemini. It is pasted into the Sheet by hand, so tell the owner to redeploy it when you change it |
| `desktop/` | Electron shell for the arrow. Loads the files in `docs/` directly |

Plain HTML, CSS and JavaScript, with no build step. Keep it that way unless the owner agrees to a change.

## Rules that are easy to break
- **No secrets in this repo; it is public.** The Gemini key and the access code live in Apps Script's Script properties. The private link lives only in each device's localStorage.
- **Requests to Apps Script must not set headers.** A header triggers a CORS preflight, which Apps Script can't answer.
- **`docs/*.js` are classic scripts, not modules.** The Windows app loads the page from `file://`, where modules are blocked.
- **Task text is untrusted.** Use `textContent`, never `innerHTML`. `toRow` in `Code.gs` stops text from becoming a formula.
- **The newest change wins**, by the `up` timestamp. Every change goes through `Store.put`, which sets it. Deleting sets `gone`; never drop a row.
- **Never lose the owner's words.** If sorting fails, the brief stays in the box.
- Dates are local `YYYY-MM-DD` strings. Don't use `toISOString()` for them; it is wrong in India before 05:30.
- **The arrow's size is in two places:** `ARROW` in `desktop/main.js` and `.mini #tab` in `docs/style.css`. Change them together.
- The arrow starts below the top right corner on purpose, so it doesn't cover the close button of a maximised window.

## Design
The current look is a placeholder. The owner is a product designer and will supply the design. Don't restyle or add features on your own; ask first.

## Status
- Tested on Linux with a fake Google Sheet and a fake Gemini: sync between two devices, sorting, undo, and the arrow opening and folding.
- **Not yet tested:** a real Sheet, real Gemini answers, an iPhone, and Windows itself.
- An earlier version ran inside Claude. Nothing here depends on it.
