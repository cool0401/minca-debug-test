# MincaAI — Async Pressure Debugging Assessment

> ⚠️ **Important:** Upon submission, you are required to delete all files related to this test from your machine and any cloud storage. See the honesty clause in `SUBMISSION.md`.

You're being asked to debug a production bug in a small extract of the MincaAI codebase. The bug is described in `BUG_REPORT.md`. **Read that first.**

This is an async, self-paced exercise. You start when you're ready. The full experience should take about **60 minutes** including setup.

---

## What you need

- **Python 3.11–3.14** on PATH — run `python --version` to confirm. Python 3.11 or 3.12 is recommended for the smoothest setup; 3.13 and 3.14 are best-effort and may need `pip install --pre pydantic` if a wheel is missing.
- **Node 18+ and npm 9+** on PATH (`node --version`, `npm --version`)
- A modern browser (Chrome, Firefox, Safari, Edge)
- A screen recording tool (Loom, OBS, QuickTime — your call)
- An AI coding assistant (Cursor, Claude Code, Copilot, Cody, Continue, etc.)

No Docker, no databases, no cloud accounts. Everything runs locally.

---

## Setup (≤10 minutes)

1. **Start your screen recording.** Record the whole session — we will watch the first 5 minutes and spot-check the rest.

2. From the project root, run:

   ```
   python start.py
   ```

   This installs Python and Node dependencies (only on first run), then boots:
   - FastAPI backend on `http://127.0.0.1:8000`
   - Vite dev server (frontend) on `http://127.0.0.1:5173`

   First run takes 1–3 minutes (npm install). Subsequent runs are <5 seconds.

3. Wait for these lines in the output:

   ```
   api | INFO:     Uvicorn running on http://127.0.0.1:8000
   ui  |   ➜  Local:   http://127.0.0.1:5173/
   ```

4. Open **http://127.0.0.1:5173**. You should see the *Claveteo* (codification review) screen with 6 vehicles loaded.

5. Open `BUG_REPORT.md` and read it.

6. **Start your 60-minute clock now.**

The frontend hot-reloads on file save. The backend hot-reloads via `uvicorn --reload`. You can edit any file in the package and see changes immediately.

If `python start.py` fails on your system, the two services can be started manually in separate terminals. **Note:** `requirements.txt` lives at `services/vehicle-codifier/requirements.txt`, not at the project root — make sure to `cd` into that directory first.

```
# terminal 1 (backend)
cd services/vehicle-codifier
pip install -r requirements.txt
PYTHONPATH=src python -m uvicorn vehicle_codifier.main:app --port 8000 --reload --reload-dir src

# terminal 2 (frontend)
cd ui/client
npm install
npm run dev
```

---

## What's allowed

- Any AI coding assistant — single-prompt, agentic, autocomplete, anything.
- Any documentation, Stack Overflow, library reference.
- Any IDE or editor.
- Any debugging technique — DevTools, breakpoints, console logs, new unit tests.

## What's not allowed

- Help from another human (pair, friend, mentor, anyone).
- Searching for the original source repository this extract was taken from. We have removed `.git` and any direct identifiers; please don't go hunting.
- Editing the screen recording to remove sections.

---

## What you submit

Fill in `SUBMISSION.md` and send it to your recruiter contact.

Required:

1. **The fix** — diff, PR-style description, or both.
2. **Root cause analysis** — 3–5 sentences.
3. **Why the fix is correct** — 3–5 sentences.
4. **What you would do differently with more time** — 1–3 sentences.
5. **AI tool usage log** — every prompt you sent in chronological order, with a one-line note on what you did with each response. Detailed logs help you; sparse logs are a red flag.
6. **Screen recording link** — Loom or equivalent, viewable (not download-only).
7. **Self-reported timing** — start, stop, did you go over.
8. **Honesty clause signature** — confirming no human help and the AI log is complete.

---

## Grading signals

We are reading the recording and the writeup for:

- **Pressure response.** What you did in the first 5 minutes. Did you read the bug report and the code, or start typing?
- **Cross-stack reasoning.** Did you trace the bug across files, or patch only what you immediately saw?
- **AI tool sophistication.** Multi-file reasoning vs. autocomplete-and-pray.
- **Code judgment.** Clean fix vs. hack-with-a-TODO.
- **Communication.** Can you explain the root cause in writing.

The recording is the strongest signal. Don't narrate — just record. Even editing reveals choices.

---

## Tips

- Read `BUG_REPORT.md` carefully *before* touching code.
- Reproduce the bug in the running UI before attempting a fix. If you can't reproduce, you can't verify.
- Test your fix on more than the one scenario in the bug report.
- Save 5 minutes at the end for the writeup. We grade communication.
- If you're stuck for >10 minutes on one path, change tactics. The clock is the adversary.

Good luck.
