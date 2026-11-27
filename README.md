# bouleon — the world of pétanque, ranked
Independent, unofficial pétanque ranking site (HTML/CSS/vanilla JS + Node.js). **All data is fictional demo data** until you connect a real, authorized API.

## A. What do I need? (all free)
- A Mac, a code editor ([VS Code](https://code.visualstudio.com): click *Download for Mac*), [Node.js](https://nodejs.org) (click the **LTS** button, open the installer), a free [GitHub](https://github.com) account.

## B. Run it on your Mac
1. Unzip `bouleon.zip` (double-click it) and put the `bouleon` folder on your Desktop.
2. Open VS Code → *File ▸ Open Folder…* → choose `bouleon`.
3. In VS Code: *Terminal ▸ New Terminal*. A panel opens at the bottom, already inside the project folder.
4. Type `npm run build` and press Enter. It creates demo data and calculates rankings. Success looks like: `Demo data: 600 athletes…` then `Rankings OK: 600 athletes…`.
5. Type `npm start` and press Enter. You will see `bouleon running: open http://localhost:8080`.
6. Open **http://localhost:8080** in your browser. Press `Ctrl+C` in the terminal to stop.
(Don't double-click `index.html`: browsers block data loading from files.)

## C. Publish on GitHub Pages
1. On github.com click **+ ▸ New repository**. Name it `bouleon`, choose **Public**, click **Create repository**.
2. Click **uploading an existing file**, drag in *everything inside* the bouleon folder (including `.github`, `data`, `timeline`; if `.github` is hidden press `Cmd+Shift+.` in Finder), then **Commit changes**.
3. Go to **Settings ▸ Pages**. Under *Build and deployment*, Source = **Deploy from a branch**; Branch = **main**, folder **/ (root)**; click **Save**.
4. Wait 1–2 minutes, refresh the Pages screen: your URL (`https://YOUR-NAME.github.io/bouleon/`) appears at the top.

## D. GitHub Actions (hourly updates)
- Click the **Actions** tab. If asked, click **I understand my workflows, enable them**. Select **pulse** in the left list.
- Run now: **Run workflow ▸ Run workflow** (green button). Click the run to see logs; a green ✔ means success, a red ✖ means failure (click the failed step to read the error).
- The schedule is in `.github/workflows/pulse.yml` (`cron: '17 * * * *'` = minute 17 of every hour). To edit: open the file on GitHub, click the ✏ pencil, change it, click **Commit changes**. GitHub may delay scheduled runs, so exact timing is not guaranteed.
- With no API configured it just recalculates from existing data and never invents results.

## E. Updating data
Files in `data/`: `athletes.json`, `matches.json`, `tournaments.json` (read by the engine); `rankings.json` and `timeline/` are generated. Add an athlete `{"id":"A9999","name":"…","cc":"FR"}`, a tournament (with `results`: placings), or a match `{"id":"M999999","t":"T001","d":"2026-10-20","a":"A0001","b":"A0002","sa":13,"sb":7,"r":"Final"}` (new IDs only), then run `npm run generate`. Bad records are flagged in the terminal and ignored. Any number of athletes works; the top 500 are shown in World rankings. `npm run demo` **overwrites** all demo data.

## F. Connecting a real API later
No API is selected. `engine/ingestion.js` assumes a placeholder response `{results:[…],next:URL}` and a `since` parameter — adapt it to the real API's documentation. Put the URL and key in GitHub: **Settings ▸ Secrets and variables ▸ Actions ▸ New repository secret** → `BOULEON_API_URL` and `BOULEON_API_KEY`. Never put keys in JSON files or commit `config/config.json`.

## G. Changing the ranking formula
Edit the `CONFIG` weights at the top of `engine/rating.js` (or replace `compute`). Test locally with `npm run generate` and look at the site; to undo, restore the file from GitHub's history. Use a copy of the project folder to experiment safely.

## H. Troubleshooting
- *Page says "Could not load data"*: use `npm start`, and run `npm run build` first.
- *Pages 404*: re-check Settings ▸ Pages (main, /root); files must be at the repo's top level.
- *No CSS/JS*: the `css/` and `js/` folders must be uploaded with exact lowercase names.
- *Flags show as grey codes*: the FlagsAPI image failed to load; the code fallback is intentional.
- *Actions fails*: open the failed step's log. *Ranking not updating*: Actions only changes things when data changes.
- *Invalid JSON*: paste the file into jsonlint.com.

## I. FAQ
Mac must stay on? No. Costs? GitHub Pages and Actions are free for public repos. Works without API? Yes, entirely.

## J. Structure
`*.html` pages · `css/style.css` · `js/main.js` (all page logic) · `engine/rating.js` (formula), `validation.js`, `ingestion.js`, `generate.js` · `scripts/` demo-data generator & local server · `data/` · `timeline/` ranking snapshots · `config/` · `.github/workflows/pulse.yml`.
