# hakkeyoi — sumo wrestler leaderboard
Independent, unofficial sumo leaderboard site (HTML/CSS/vanilla JS + Node.js). **All data is fictional demo data** until you connect a real, authorized API.

## A. What do I need? (all free)
- A Mac, a code editor ([VS Code](https://code.visualstudio.com): click *Download for Mac*), [Node.js](https://nodejs.org) (click the **LTS** button, open the installer), a free [GitHub](https://github.com) account.

## B. Run it on your Mac
1. Unzip `hakkeyoi.zip` (double-click it) and put the `hakkeyoi` folder on your Desktop.
2. Open VS Code → *File ▸ Open Folder…* → choose `hakkeyoi`.
3. In VS Code: *Terminal ▸ New Terminal*. A panel opens at the bottom, already inside the project folder.
4. Type `npm run import` and press Enter (needs internet; a few minutes the first time). It downloads real results from Sumo-API.com. Then type `npm run generate`. Success looks like `[import] done: …` then `Rankings OK: …`.
5. Type `npm start` and press Enter. You will see `hakkeyoi running: open http://localhost:8080`.
6. Open **http://localhost:8080** in your browser. Press `Ctrl+C` in the terminal to stop.
(Don't double-click `index.html`: browsers block data loading from files.)

## C. Publish on GitHub Pages
1. On github.com click **+ ▸ New repository**. Name it `hakkeyoi`, choose **Public**, click **Create repository**.
2. Click **uploading an existing file**, drag in *everything inside* the hakkeyoi folder (including `.github`, `data`, `timeline`; if `.github` is hidden press `Cmd+Shift+.` in Finder), then **Commit changes**.
3. Go to **Settings ▸ Pages**. Under *Build and deployment*, Source = **Deploy from a branch**; Branch = **main**, folder **/ (root)**; click **Save**.
4. Wait 1–2 minutes, refresh the Pages screen: your URL (`https://YOUR-NAME.github.io/hakkeyoi/`) appears at the top.

## D. GitHub Actions (hourly updates)
- Click the **Actions** tab. If asked, click **I understand my workflows, enable them**. Select **pulse** in the left list.
- Run now: **Run workflow ▸ Run workflow** (green button). Click the run to see logs; a green ✔ means success, a red ✖ means failure (click the failed step to read the error).
- The schedule is in `.github/workflows/pulse.yml` (`cron: '17 * * * *'` = minute 17 of every hour). To edit: open the file on GitHub, click the ✏ pencil, change it, click **Commit changes**. GitHub may delay scheduled runs, so exact timing is not guaranteed.
- With the Sumo-API importer, each hourly run downloads any new bouts, recalculates, and commits the changed data files. If nothing changed, nothing is committed. Outside tournament periods (six 15-day tournaments a year) there is usually nothing new.
- If `pulse` is missing in Actions, the hidden `.github` folder was skipped by the upload: on the repo's **Code** tab click **Add file ▸ Create new file**, type `.github/workflows/pulse.yml` as the name, paste the contents of that file from the project, and click **Commit changes**.

## E. Updating data
Nothing to do by hand: the hourly job (or `npm run import`) fetches results from Sumo-API.com. First run: Actions ▸ pulse ▸ Run workflow (replaces the demo data with the last 6 tournaments of Makuuchi and Juryo). Change `BACKFILL_BASHO` in `engine/ingestion.js` or the workflow to fetch more history. Don't edit `data/` files by hand.

## F. Data source
Real data comes from [Sumo-API.com](https://www.sumo-api.com) (free, no key; credit is shown in the footer as their usage page requires). Nationality is guessed from each wrestler's birthplace and defaults to JP. If the first import fails with `Unexpected response`, the message shows what the API returned; send it to me and the field names in `engine/ingestion.js` can be adjusted.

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
