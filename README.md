# hakkeyoi

An independent leaderboard for professional sumo wrestlers (rikishi). It takes real bout results, runs them through an open, adjustable rating formula, and publishes a static website that updates itself every hour.

> **Unofficial.** hakkeyoi is not affiliated with the Japan Sumo Association. Bout data is provided by [Sumo-API.com](https://www.sumo-api.com/). The rating formula is **provisional** and is not an official ranking (the official ranking is the *banzuke*).

**What you get:** a top-1000 leaderboard (25 per page) of professional wrestlers from all six divisions with search, sorting and nationality filters · a rikishi directory · profile pages with recent bouts, records and rating history · a rank-over-time chart on every profile · † for retired and 🚼 for new rikishi · tournament pages with bout-by-bout results · an archive of historical leaderboards · a **winning-technique (kimarite) pie chart** on every profile and match page · the rikishi's **heya (stable)** on profiles, match pages and the leaderboard · **sanshō** (special prizes) on profiles · **gyoji (referee), bout duration and bout videos** on match pages · a **Live bouts** page for tournament days · an English / 日本語 language switch.

Want to run or publish your own copy? Jump to the [beginner setup guide](#set-it-up-yourself-beginner-guide).

---

## The big picture

```mermaid
flowchart LR
  A["Sumo-API.com<br/>real bout results"] -->|"every hour<br/>(GitHub Actions)"| B["Importer<br/>engine/ingestion.js"]
  B --> C["Validation<br/>engine/validation.js"]
  C --> D[("data/*.json<br/>athletes, matches,<br/>tournaments")]
  D --> E["Ranking engine<br/>engine/rating.js<br/>engine/generate.js"]
  E --> F[("data/rankings.json<br/>timeline/ snapshots")]
  F --> G["Static website<br/>GitHub Pages"]
```

There is no server and no database. Everything is JSON files in this repository, recalculated by a scheduled GitHub Action and served by GitHub Pages.

---

## How results are received

The workflow in `.github/workflows/pulse.yml` runs at minute 17 of every hour (GitHub may delay scheduled runs by a few minutes). Each run does this:

```mermaid
flowchart TD
  S["Hourly run starts"] --> T["Pick the last 6 tournaments<br/>(basho) that have started"]
  T --> L["For each basho, division<br/>(all six divisions) and day 1-15"]
  L --> Q{"Day already<br/>complete?"}
  Q -->|yes| SK["Skip it"]
  Q -->|no| F["Request that day's bouts<br/>from Sumo-API"]
  F --> W{"Every bout<br/>has a winner?"}
  W -->|yes| M["Mark day complete"]
  W -->|no| R["Keep only decided bouts,<br/>retry next hour"]
  M --> V["Validate and de-duplicate"]
  R --> V
  V --> O["Save data, recalculate rankings,<br/>commit only if something changed"]
```

1. **Which tournaments.** Grand sumo has six 15-day tournaments a year (Jan, Mar, May, Jul, Sep, Nov). The importer works out each one's start date and how many days have been held, so it never asks for days that have not happened.
2. **Incremental.** `data/sync.json` remembers which days are complete. Finished days are never requested again, so a normal run makes very few requests, and none when no tournament is running.
3. **Wrestlers.** The first time a rikishi appears, their details are fetched once to get their name and birthplace. The flag is derived from the birthplace (all ISO countries plus common aliases and the 47 Japanese prefectures, in `engine/countries.js`; whole-word match, and when a birthplace names several countries the first one wins, so "China, Inner Mongolia" is CN; the UK is `GB`) and defaults to Japan when it isn't recognised, so some flags may be wrong. If you add countries to the table, raise `a.cv` (the country-detection version) in `engine/ingestion.js` so every rikishi is checked again on the next run.
4. **Validation.** Records with unknown wrestlers, duplicate IDs, invalid dates or invalid scores are rejected and logged, never silently dropped.
5. **Safe failures.** Files are written atomically at the end. If the API is down or returns something unexpected, the run fails visibly and the previous data stays untouched.
6. **Stable IDs.** Wrestlers are `R<Sumo-API id>` and bouts are `<basho>-<division>-<day>-<match number>`, so profiles and links survive ranking changes.

| File | Contents |
|---|---|
| `data/athletes.json` | Wrestler ID, name, Japanese name (`jp`), country code, `heya` (stable), `ht` (height, cm), `wt` (weight, kg), `retired` flag |
| `data/matches.json` | One record per decided bout |
| `data/tournaments.json` | Each basho and division, with final standings once day 15 is complete |
| `data/prizes.json` | Sanshō (shukun / kanto / gino) per basho and rikishi |
| `data/extras/<basho>.json`, `data/gyoji.json` | Per-bout gyoji, duration and video links from SumoStats, and the gyoji names |
| `data/rankings.json` | Current leaderboard with movement and per-snapshot history |
| `timeline/` | One leaderboard snapshot per tournament date (the archive) |
| `data/sync.json` | Which days are already imported, and the last sync time |

---

## How the ranking works

The rating is calculated from bout and tournament records, not typed in by hand. It is deliberately **not Elo**: a wrestler's rating does not depend on their opponent's rating, only on results, how important the tournament is, and how recent the results are.

```mermaid
flowchart LR
  B["Every decided bout"] --> P["Win: +20<br/>Loss: -12"]
  P --> I["x tournament importance<br/>Makuuchi 3 down to Jonokuchi 0.5"]
  I --> D["x time decay<br/>halves every 365 days"]
  D --> SUM(("Sum"))
  TR["Tournament finish<br/>1st/2nd/3rd best record<br/>+150 / +90 / +50"] --> I2["x importance x decay"] --> SUM
  CB["Consistency bonus<br/>up to +60 for win rate"] --> SUM
  BASE["Starting rating 1000"] --> SUM
  SUM --> R["Rating, then sorted into the leaderboard"]
```

In one line:

```
rating = 1000 + sum(bout points x importance x decay)
              + sum(tournament placing bonus x importance x decay)
              + 60 x win rate x min(1, bouts / 10)
```

**Worked examples** (before decay):

| Event | Points |
|---|---|
| Win a Makuuchi bout | 20 x 3 = **+60** |
| Lose a Makuuchi bout | -12 x 3 = **-36** |
| Win a Juryo bout | 20 x 2 = **+40** |
| Best record in a Makuuchi tournament | 150 x 3 = **+450** |

**Time decay.** A result's weight halves every 365 days: 100% when fresh, 50% after one year, 25% after two. This keeps the leaderboard about current form while still counting history.

**Placings** use win-loss record only, and ties share a place. They are awarded only after day 15, so an unfinished tournament cannot hand out title bonuses early.

**Movement and archive.** After each tournament date the engine stores a leaderboard snapshot. The "Move" column compares the current rank with the previous snapshot, and the Archives page lets you open any past snapshot and see the changes.

**It is meant to be changed.** Every weight lives in `CONFIG` at the top of [`engine/rating.js`](engine/rating.js), and the scoring code is isolated in that one file so the formula can be replaced entirely. Run `npm run generate` to recalculate after editing.

---

## Rank chart, † / 🚼 symbols and Japanese

- **Rank chart.** Each profile page draws the rikishi's leaderboard rank at every snapshot (rank 1 at the top). It starts at the rikishi's first bout; for a retired rikishi it stops at their last bout. It is plain SVG built in `js/main.js` (`rankChart`), with no libraries.
- **† retired.** `engine/ingestion.js` stores `retired: true` when Sumo-API reports a retirement date (`intai`). Rikishi imported earlier, or without that field, fall back to a rule in `engine/generate.js`: no bouts in any of the last 6 basho (only applied once at least 8 basho are loaded). Demo data uses the explicit `retired` flag only.
- **🚼 new.** A rikishi whose first recorded bout is in the most recent basho (needs at least 2 basho loaded). If older tournaments have not been backfilled yet, some established rikishi can show 🚼 until the history is complete.
- **Trophies.** The best record in a tournament earns a trophy (ties share it). There are nine designs that grow with importance: Exhibition (smallest), Jonokuchi, Jonidan, Sandanme, Makushita, Jungyo, Juryo, Honbasho, Makuuchi (biggest). They are inline SVG in `js/main.js` (`TD`/`trophy`), so nothing needs to load. They appear on each profile and on `trophies.html`, which also has a guide and a "most trophies" list.
- **Matches.** `matches.html` lists every bout with search and a tournament filter (50 per page). Each bout has its own page (`match.html?id=…`) with both rikishi side by side (rank, rating, records), the head-to-head record and all their meetings. The importer keeps the winning technique (`k`, from Sumo-API's `kimarite` field) on every bout, and the match page shows it next to a **Win tactics** panel: one pie chart per rikishi of how they have won their bouts, with the technique used in this bout pulled out of the winner's pie.
- **Win tactics (kimarite).** Each profile has a *Winning techniques* pie chart (the 7 most used techniques, the rest merged into "Other") and a *Technique* column in the recent-matches table; the matches list and tournament pages also show the technique. Technique names are shown in romaji in English and in kanji in 日本語 (`KJ` in `js/main.js`; unknown ones fall back to romaji). Bouts imported before this feature have no technique: the next hourly run re-requests those days **once** to fill them in (tracked in `data/sync.json` as `kchk`, so days where the API gives no technique, such as forfeits, are not asked for again). Expect that first run to make extra requests, like the first full import. The demo data has fictional techniques.
- **Shusshin (birthplace).** The importer stores `sh`, the birthplace text exactly as Sumo-API gives it, and each profile shows it next to the country code the flag was worked out from (`Shusshin (birthplace): … → JP`), so a wrong flag can be traced to its source text. Demo data has none, so the chip is hidden there.
- **Fixing a wrong flag.** If Sumo-API's birthplace text is wrong or ambiguous, put the rikishi's ID (shown on the profile, e.g. `R123`) and the right country code into `data/country-overrides.json`, like `{"R123":"JP"}`. It is applied on every import and wins over the birthplace text.
- **Heya (stable).** The importer stores `heya` from Sumo-API's rikishi record (the same request that gets the name and birthplace; rikishi imported earlier are asked for once more on the next run to fill it in). It shows as a chip on profiles, a row on match pages and a column on the leaderboard and directory. Clicking a heya opens the directory filtered to that stable, and the search boxes also match heya names. The heya is the one Sumo-API currently lists, so it is not historical: a rikishi who changed stable shows the new one on old bouts. Demo data has fictional stables.
- **Podium.** The home page (inside *Top 10 rikishi*, with ranks 4–10 in the table below) and the leaderboard show the top 3 on gold / silver / bronze steps. Each has their photo (`photo` in `data/athletes.json`, real data only; demo data shows the first letter of the name instead) and their country's flag waving on a pole fixed to the step. The flag is the same shiny Flagsapi image used everywhere else, fixed to the pole with two gold rings (`fitFlags` trims any transparent padding so it sits flush against the pole) and cut into 8 strips that bob one after another (CSS in `css/style.css`, `waveFlag` / `podium` in `js/main.js`); if the flag image can't load, the country code is shown instead. Motion stops for people who ask their system to reduce motion.
- **Rikishi by country.** An interactive bar chart on the home page (`countryBars` in `js/main.js`): hover a bar for the share and the best-ranked rikishi of that country, sort by number or name, switch between all rikishi, not retired, or the top 100, show the biggest 12 or all countries, and click a bar to open the directory filtered to that country (`athletes.html?c=XX`; the same `?c=` filter works on the leaderboard).
- **Height & weight diagrams.** Each profile has a *Height & weight vs the next two ranked* panel: a sumo silhouette stretched to the rikishi's real height (tallness) and weight (width), standing on one line next to the two rikishi ranked just below, with the differences in cm and kg underneath (all three share one scale; rikishi without height/weight are skipped; the last ranked rikishi has nobody below, so no panel). `athletes.html` also has a scatter diagram of every rikishi (height across, weight up; each dot links to the profile). The importer reads `height` and `weight` from Sumo-API's rikishi record (0 = not known; rikishi imported earlier are asked for once more on the next run to fill it in). Demo data has fictional values. Both are plain SVG built in `js/main.js` (`sumoChart`, `hwChart`).
- **Sanshō (special prizes).** Each profile has a *Sanshō* panel with the count of each prize (殊勲賞 Outstanding Performance, 敢闘賞 Fighting Spirit, 技能賞 Technique) and a dated list. The importer reads them from Sumo-API's basho record (`/api/basho/<id>`, field `specialPrizes`, read defensively because that field name is unverified) into `data/prizes.json`. They are announced around day 14-15, so a running basho is re-checked every run; once it is over it is recorded in `data/sync.json` (`prizes`) and not asked again. Older tournaments are filled in on the first run (one extra request each). Demo data has fictional prizes.
- **Gyoji, duration and videos (SumoStats).** Sumo-API has none of these, so `engine/sumostats.js` reads them from [SumoStats](https://sumostats.com/docs) after the Sumo-API import and matches each result onto our bouts (by rikishi id pair within a basho day; if the ids do not match, by shikona). The match page then shows the **Gyoji** and **Duration** chips and a **Bout video** panel (a plain HTML5 player on the clip URL SumoStats gives; sources such as NHK are labelled, torinaoshi rematches are marked). A basho day is fetched when never fetched, and again until 3 days after the bout (clips arrive after the results); about 120 days are backfilled per run (`SUMOSTATS_DAYS_PER_RUN`). This step is **never fatal**: if SumoStats is unreachable or nothing matches, the run logs `[sumostats] …` and carries on. `SUMOSTATS=off` skips it; `SUMOSTATS_KEY` (sent as a Bearer token) and `SUMOSTATS_BASE` exist in case they are needed.
  **Read this before relying on it:** the Results object is confirmed by SumoStats' docs, but these were *assumed* and never tested against the live API: that `GET /v1/results` accepts `basho_id` and `day` filters; that rikishi ids equal Sumo-API's; the field names inside the expanded gyoji object (`name`/`shikona`, `rank`, …); and that the API answers GitHub Actions' IP addresses (it has bot protection). Check the first Actions log for the `[sumostats]` lines. Videos are hotlinked from SumoStats' storage and belong to their broadcasters; check SumoStats' terms and consider asking them. Demo data has fictional gyoji and durations but no videos.
- **Live bouts.** `live.html` shows the bouts of the current tournament day, one table per division, refreshing every 30 seconds. Unlike the rest of the site it is **not** hourly static data: your browser asks Sumo-API.com directly (the same way profile pages already fetch missing Japanese names). Decided bouts show the winner and technique, and a bout that is decided while you watch gets a red NEW badge. Outside a tournament (six 15-day basho a year, 2nd Sunday to day 15, Japan time) it shows when the next one starts and the last tournament's days. Sumo-API does not say which bout is on the dohyo right now, so bouts without a winner just show as "pending".
- **Japanese.** Use the **EN / 日本語** buttons in the header, or add `?lang=ja` to any URL. The choice is remembered in the browser; with no choice made, the browser language decides. Interface text, division names, basho names and rikishi names (from `jp` in `athletes.json`) are translated. Translations live next to the English text in `js/main.js` as `L('English','日本語')`.

---

## Limitations

- Only the **last 36 tournaments** of the six professional divisions (Makuuchi, Juryo, Makushita, Sandanme, Jonidan, Jonokuchi) are imported by default (`BACKFILL_BASHO` changes the history). The history is filled in gradually: every run takes the 2 newest tournaments plus `BASHO_PER_RUN` older ones (12 in the workflow, 6 by default), so the leaderboard only lists rikishi who appear in the tournaments loaded so far. A single tournament has roughly 650 rikishi across the six divisions, so right after the first runs the list is well under 1000 and it grows over the following hourly runs. Check the Actions log for `[import] N older tournaments queued for later runs`: while that line appears, the backfill is not finished.
- The formula is provisional and has not been validated against the official banzuke.
- The live page depends on Sumo-API.com being reachable from the visitor's browser and on how quickly it publishes results; it is a convenience view, not an official live feed.
- Results depend on Sumo-API's completeness and timing. It is not a guaranteed real-time feed, so an update can lag during a tournament.
- Nationality is inferred from birthplace and can be wrong.
- This is an early version. The importer was tested against a simulated API; check the first real Actions run in the **Actions** tab.

## Project layout

```
index.html standings.html athletes.html athlete.html
tournaments.html tournament.html matches.html match.html live.html trophies.html archives.html about.html   pages
js/main.js        all page logic        css/style.css   theme
engine/           ingestion · validation · rating · generate
scripts/          demo-data generator, local server
data/  timeline/  generated JSON the site reads
.github/workflows/pulse.yml   hourly automation
```

Sumo data provided by [Sumo-API.com](https://www.sumo-api.com/). Referee and bout-video data from [SumoStats.com](https://sumostats.com).

---

## Set it up yourself (beginner guide)

No programming experience needed. Every step says exactly what to click.


### A. What do I need? (all free)
- A Mac, a code editor ([VS Code](https://code.visualstudio.com): click *Download for Mac*), [Node.js](https://nodejs.org) (click the **LTS** button, open the installer), a free [GitHub](https://github.com) account.

### B. Run it on your Mac
1. Unzip `hakkeyoi.zip` (double-click it) and put the `hakkeyoi` folder on your Desktop.
2. Open VS Code → *File ▸ Open Folder…* → choose `hakkeyoi`.
3. In VS Code: *Terminal ▸ New Terminal*. A panel opens at the bottom, already inside the project folder.
4. Type `npm run import` and press Enter (needs internet; a few minutes the first time). It downloads real results from Sumo-API.com. Then type `npm run generate`. Success looks like `[import] done: …` then `Rankings OK: …`.
5. Type `npm start` and press Enter. You will see `hakkeyoi running: open http://localhost:8080`.
6. Open **http://localhost:8080** in your browser. Press `Ctrl+C` in the terminal to stop.
(Don't double-click `index.html`: browsers block data loading from files.)

### C. Publish on GitHub Pages
1. On github.com click **+ ▸ New repository**. Name it `hakkeyoi`, choose **Public**, click **Create repository**.
2. Click **uploading an existing file**, drag in *everything inside* the hakkeyoi folder (including `.github`, `data`, `timeline`; if `.github` is hidden press `Cmd+Shift+.` in Finder), then **Commit changes**.
3. Go to **Settings ▸ Pages**. Under *Build and deployment*, Source = **Deploy from a branch**; Branch = **main**, folder **/ (root)**; click **Save**.
4. Wait 1–2 minutes, refresh the Pages screen: your URL (`https://YOUR-NAME.github.io/hakkeyoi/`) appears at the top.

### D. GitHub Actions (hourly updates)
- Click the **Actions** tab. If asked, click **I understand my workflows, enable them**. Select **pulse** in the left list.
- Run now: **Run workflow ▸ Run workflow** (green button). Click the run to see logs; a green ✔ means success, a red ✖ means failure (click the failed step to read the error).
- The schedule is in `.github/workflows/pulse.yml` (`cron: '17 * * * *'` = minute 17 of every hour). To edit: open the file on GitHub, click the ✏ pencil, change it, click **Commit changes**. GitHub may delay scheduled runs, so exact timing is not guaranteed.
- With the Sumo-API importer, each hourly run downloads any new bouts, recalculates, and commits the changed data files. If nothing changed, nothing is committed. Outside tournament periods (six 15-day tournaments a year) there is usually nothing new.
- If `pulse` is missing in Actions, the hidden `.github` folder was skipped by the upload: on the repo's **Code** tab click **Add file ▸ Create new file**, type `.github/workflows/pulse.yml` as the name, paste the contents of that file from the project, and click **Commit changes**.

### E. Updating data
Nothing to do by hand: the hourly job (or `npm run import`) fetches results from Sumo-API.com. First run: Actions ▸ pulse ▸ Run workflow (replaces any demo data and starts loading the last 36 tournaments of all six divisions, 14 tournaments in the first run (about 1,300 requests, roughly 10 to 15 minutes) and 12 more each hour until the history is complete). Change `BACKFILL_BASHO` in `engine/ingestion.js` or the workflow to fetch more history. Don't edit `data/` files by hand.

### F. Data source
Real data comes from [Sumo-API.com](https://www.sumo-api.com) (free, no key; credit is shown in the footer as their usage page requires). Nationality is guessed from each wrestler's birthplace and defaults to JP. If the first import fails with `Unexpected response`, the message shows what the API returned; send it to me and the field names in `engine/ingestion.js` can be adjusted.

### G. Changing the ranking formula
Edit the `CONFIG` weights at the top of `engine/rating.js` (or replace `compute`). Test locally with `npm run generate` and look at the site; to undo, restore the file from GitHub's history. Use a copy of the project folder to experiment safely.

### H. Troubleshooting
- *Page says "Could not load data"*: use `npm start`, and run `npm run build` first.
- *Pages 404*: re-check Settings ▸ Pages (main, /root); files must be at the repo's top level.
- *No CSS/JS*: the `css/` and `js/` folders must be uploaded with exact lowercase names.
- *Flags show as grey codes*: the FlagsAPI image failed to load; the code fallback is intentional.
- *Actions fails*: open the failed step's log. *Ranking not updating*: Actions only changes things when data changes.
- *Invalid JSON*: paste the file into jsonlint.com.

### I. FAQ
Mac must stay on? No. Costs? GitHub Pages and Actions are free for public repos. Needs an API key? No: Sumo-API is free and keyless. Does it update itself? Yes, hourly via GitHub Actions.

### J. Structure
`*.html` pages · `css/style.css` · `js/main.js` (all page logic) · `engine/rating.js` (formula), `validation.js`, `ingestion.js`, `generate.js` · `scripts/` demo-data generator & local server · `data/` · `timeline/` ranking snapshots · `config/` · `.github/workflows/pulse.yml`.
