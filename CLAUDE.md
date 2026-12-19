# LoL tier list: how to update this site

Marvin (high Diamond / low Master, EUW) asks for an update each new patch, usually just "update it".
Hosting: Cloudflare Pages, project `lol-tierlist`, connected to this repo. Build command: none. Output directory: `public`.
Every push to `main` goes live by itself within about a minute. Nothing for Marvin to click.

## Layout

- `public/index.html` + `public/fonts/` : the live site. Never hand-edit index.html, it is generated.
- `pipeline/template.html` : the page layout, CSS and JS. build.py ships the CSS and JS as shared cached files
  (`public/assets/app.<hash>.css/js`); each page only keeps a small inline config (`window.TL`).
  Look: dark by default (light only if the visitor picks it), gold accent, own position icons, tinted tier rows,
  Z/S as big art cards (a lone Z card takes the whole row), A/B normal chips, C/D compact.
  Big card art (art fix 21 Nov 2026): 45% strength in dark mode (Marvin: background, not a distraction), full strength in
  light mode, in an area on the right, 60% of the card and at most 460px
  (phones 50%), fading in from its left edge; so a card across the whole row shows the picture at its normal shape, not a
  stretched strip, and the name and pick line stay on the plain card.
  Tried and rejected (visual test 21 Nov 2026, branch `visual-test`, never live): no box behind each champion or around the
  tier letter, S without art, three small leader rows instead of the homepage art cards, Barlow Condensed headings, plain
  side card without inner boxes, neutral instead of gold selection. Marvin preferred the live look in every point: the boxes
  pair each name with its score and group the side card's parts, and the art cards and old fonts looked better. Don't
  restyle on principles like "fewer boxes" or "fewer images"; only change the look for a problem he can see, and show him first.
  Tier colors (`--Z`..`--P` in the template, also `TCOL` in build.py, `COL` in assets.py and the logo `mark.svg`): one muted
  ramp, Z gold, S amber, A sand, B sage, C teal-slate, D steel blue, P lilac apart. Each tier is strictly darker than
  the one above in dark mode (OKLCH lightness, about 0.06 apart), so no lower tier outshines a higher one, and B/C/D have
  their own hue so they don't blur together. Logo: tier squares on the left, gold bars fading down on the right. Letter sheen = `.t-X{--Th;--Tl}`: the tier color
  +0.07 / -0.05 OKLCH lightness, precomputed; recompute them if the palette changes. Role colors share one lightness too.
  Light mode has its own block (`:root[data-theme=light]`): cool grey page, white rows, tinted label with a solid letter,
  splash art at full strength on the right of the big cards with the score in a white pill. A buff/nerf coming next patch is a
  green/red tag with the patch number ("▲26.23") on the bottom edge of the portrait, so it can't be read as last patch's
  change; "trap" is a small "!" on the portrait's top corner; the ↑↓ by the score = score moved since last patch; a low-sample score is plain grey on the chips
  (panel lists, counter finder and builds use the same grey = could be luck; no dotted underlines anywhere).
  Side card (`renderPanel`): art header with two icon buttons (star, share), one stat strip, then tabs Overview (note,
  rank x region grid, trend, changes, game length, other sites), Build (most common build, OP.GG link) and Matchups (lane
  matchups, who beats X, duos for bot lane, one colour key). `PTAB` keeps the tab while clicking through champions; the
  tab bar sticks while the card scrolls; a soft fade at its bottom edge shows there is more (`.panel::after`). The trend chart
  plots the score the site showed for each patch (history.json = `score`), so it ends on the card's number. The line under it
  ("This patch's games vs 26.22's") is a different number, `tr`, both patches' own games; when the two clearly point
  different ways it says why (the old dot is a mid-patch read; an unchanged champion's score also counts last patch).
  "Other sites' letters" name each source's rank (U.GG D+, Lolalytics E+, Mobalytics experts follow popularity). CSS in one block at the end of the stylesheet ("side card, one system").
  Avoid new short class names: three clashes happened on 15 Nov (.pw, .pn-st, .nx, .tbl). grep the template first.
  Scrolling on click (`showPick`): picking a champion from outside the list (header cards, lists below, search) leaves the
  page alone when the chip is already on screen, otherwise centres the chip. Patch notes: index links scroll to the card
  (centred if it fits, short gold ring) and pushState the change's own URL, no reload; links are made absolute first.
  Side card (desktop): never taller than the list (`--bh` = list height from a ResizeObserver, min 400px), it scrolls
  inside. Check layouts at tall screens too (1920x1080, 2560x1440), not only 1440x900.
  Strip under the controls (`.hintline`): view chip on the left (`#vwn` view name, `#hint` short source, full sources in
  its title; click opens the rank/region guide), a short key in plain words, no sample numbers (`#legend`; it never changes, so it must not look like data; what the score means is in the guide's note), patch picker on the right. The view chip is plain text, not a box. Header links (Tier list, Pick vs win, Counter pick) switch the list in place and only scroll when the list is off screen (`toBoard`; Marvin, 20 Nov 2026). Page headers are plain HTML made by build.py.
  Tier list CSS is one block near the end of the stylesheet ("the tier list, one system"): every tier row uses the same
  column grid (auto-fill, min 190px; phones 2 columns) so columns line up. Z/S cards with splash art have their own grid
  (auto-fit, min 400px, so at most two per line; a lone or last odd card fills the line; review 21 Nov 2026).
  Change it there, not with new overrides elsewhere. The Chart layout is never remembered between visits (only Tiers and
  Table are), and the header "Tier list" link switches back from the chart.
- Polish of 20 Dec 2026 (Unslop and Emil Kowalski's animation skills, Marvin approved): headline h1 weight 700, tracking -.025em;
  long champion names shrink (`.nmt.l1/.l2`) only when they really overflow (`fitNames()`, measured), not by letter count;
  press feedback scale(.97) on chips/buttons/tabs (.99 on big cards); "Show all" fades newly shown entries in (`reveal()`, 200 ms, 30 ms stagger);
  the star pops when set; homepage art-card hover lift/zoom only with a mouse; search opened with "/" appears instantly, results never animate.
  Left alone on purpose: side card, tabs, layout switches and charts stay instant (read often, data). Patch notes top box stays side by side
  (one row of numbers above the points was tried and looked worse).
- `pipeline/tiers.json` : the data for the current patch. Source of truth for what the site shows.
- `pipeline/assets/mark.svg` : the logo (tier-row icon), used for favicon, brand mark and og.png.
- `pipeline/build.py` : `python3 pipeline/build.py` builds every page from template + tiers.json: `public/index.html`,
  one page per role (`public/<role>/index.html`, own title, description and link preview), `public/method/` (site
  grades, method, sources), `404.html`, `robots.txt`, `sitemap.xml`, and the patch archive in `public/data/`.
  Template blocks: `<!--B-->` only on tier list pages, `<!--M-->` only on the method page, `<!--N-->` only on patch notes pages. Placeholders `__ROOT__`,
  `__PAGE__`, `__ROLE__`, `__TITLE__`, `__DESC__`, `__URL__`, `__OGIMG__`, `__PATCH__` are filled per page.
- Each page embeds only its own role plus a slim `_meta` (with `best` per role and `hist` = number of patches); the
  site fetches `data/<patch>.json` when you switch roles or search, and quietly after the first render.
- Share pages and link previews: chats never see the `#part` of a link, so every change has `/patch/<p>/<champion>/` and
  `/patch/<p>/i-<item>/` (noindex, own og title/text/picture, JS sends visitors to the card). "Copy link" on each card copies
  it (phones: share sheet). Pictures: build.py writes their HTML to `pipeline/.og_jobs.json`, assets.py renders only changed
  ones to `public/og/patch/` (hashes in `data/og_hashes.json`). Champion pages use their splash art as preview.
- Counter-pick finder (layout "Counter" in the Tiers/Table/Chart switch on every screen size, header link "Counter pick",
  panel button "Who beats X?"). Between 981 and 1599px wide the search is a magnifier button that opens on click or "/"
  so the four layouts fit on one line:
  tap the enemy laner, get every pick in that role ranked by the gap to what an average opponent gets against it, shrunk by
  games (rows: raw game win rate in plain colour, then "+2.5 vs avg" coloured only when clear, i.e. 1.96+ standard errors
  (`CLEAR_CP`, Marvin 6 Dec 2026: with 50+ opponents each, 1.64 let about a third of coloured rows be luck; ban tip uses it too); counters.json `b` = the
  average opponent's win rate per enemy; review 6 Dec 2026: a green 51.3% that was 1.8 below average misled; starred
  champions with under 150 games stay in "Your champions" marked; the side card shows the enemy, also from a shared link;
  a tag beside the heading names the data, "Global Diamond+ matchups, not EUW Master+" when the list shows another view) (update.py writes `pipeline/counters.json` from `data/opgg_matchups_full.json`, build.py copies it to
  `public/data/<patch>-counters.json`, loaded only when the finder opens). Emerald+, Diamond+ for D+/M+ views. Not remembered.
- "Yours" row recap (`recapHTML()`, test branch `recap-test`, 6 Dec 2026): per starred champion what the live patch changed
  (`ch`, core items `it`, move since with the noise check) and what the next patch's preview changes (`nx`, `nxi` = changed
  core items from the preview, written by update.py). "No listed change" never claims "unaffected"; the preview never gets
  ranked numbers. The patch notes page answers every starred champion too (changed here / via a core item / no listed change).
  Method page starts with a worked example (`_meta.example` from update.py `worked_example()`: the most-picked unchanged Z/S
  champion, every step with two decimals so the arithmetic adds up).
- "Yours" row (starred champions, localStorage `tl-mine` as `role|champion`): best of yours plus a ban tip (`poolBan()`):
  per opponent, mean over your champions of (actual - own matchup win rate) x n/(n+400) from the counter-finder data,
  times pick / (100 - ban); loads `data/<patch>-counters.json` once someone has stars (20 Nov 2026). Only suggested when
  the drop is at least 1 point after the pull and clear for one of the champions, with the numbers in the sentence;
  otherwise "No clear ban" (6 Dec 2026: Kog'Maw got "ban Jhin" for half a point).
  When only some starred champions have games against the enemy, the sentence says so ("a problem for 1 of your 2",
  names whose numbers they are and who has none; model review 6 Dec 2026).
- Bot lane duos on the panel (ADCs and supports): OP.GG synergies page, the 10 most played partners
  (`data/opgg_synergy.json`), each against the expected win rate = own + (partner's own in its role - 50), shrunk (`duos()`).
- Panel matchups (`matchups()` in update.py, from `data/opgg_matchups_full.json`): each against the expected win rate =
  own - (opponent's own - 50), because measured on 26.22 a matchup's gap moves about one for one with the opponent's general
  strength (slope -0.95 to -1.03 in every role). Rows show actual and expected. The counter finder stays raw on purpose.
- Review of 6 Dec 2026 (third AI review), fixed: Counter pick heading on phones (title row, explanation full width), light-mode
  champion page date line over art, Build core items cut with "...", method grades on phones (OP.GG match under each name,
  long bar labels inside the bar). Not done on purpose: quieter rows without boxes, gold only for selection, toolbar in
  rows, neutral chart dots, one big homepage card on phones (restyling on principle, partly the look rejected on 21 Nov).
- Model review of 6 Dec 2026, decided by Marvin: no "borderline" mark on the list (44 of 49 S/Z have a ± reaching into A,
  the side card's "could be A" covers it). To test at the 26.24 update, no list change: do champions whose core items
  changed move more between patches (looser prior for them?), and a fairer method-page backtest than "beats predicting 0"
  (this patch's own games alone vs with last patch, day-5 inputs against day-8's extra games).
- Method page check: `backtest.cover` = % of unchanged champions whose value lands inside last patch's ± range (about 85-90%
  is healthy; far below means the ± is too narrow).
- Patch notes pages: `/patch/<patch>/` for every patch in `patch.json` `notes`, `/patch/` = the newest live one. Built by
  build.py (`notes_body`): a short version made from the data (counts, clear score moves since last patch, items with how
  many listed champions build them, starred champions via JS), a sticky index (buffs / nerfs / adjusted / items), then per
  champion: tier chips per role now (plus the change since last patch, grey = too small to be sure), "Riot says" (`why`: Riot's
  stated reason, short and in our own words), "So far" (live patch only: most played role, Global Emerald+ win and pick
  rate last patch → now from `wr0`/`pk0`, verdict from `trz`), "Means" (fixed rules in `meaning()`: which ranks change,
  only scaling, % health, base stats per level; or a hand-written `m` that only says what the numbers show), then the
  numbers grouped by ability (`ab` = ability names) with only the changed numbers marked (`_diff`, rank by rank).
  Items show who builds them (OP.GG core/boots/starter) and an icon from `public/img/item/<id>.webp` (icons workflow).
  No guessing about how a change plays out.
  Top of the page: the numbers (buffs, nerfs, adjusted, items) as small stat boxes, then the `tldr()` sentences after the
  first. Linked from the nav ("Patch notes"), the footer, the homepage data line, the next-patch card and every panel
  line about a change ("All numbers" → `/patch/<p>/#<champion>` or `#i-<item>`). CSS classes all start with `pn-`.
- `pipeline/privacy.html` : the privacy page (English + German), built to `public/privacy/`. Contact is Discord
  `marvinpanvan` only (Marvin's choice, no real name, no Impressum). If the site starts using anything new that
  touches visitors (another service, cookies, embeds), update this page.
- `public/data/history.json` : Global Emerald+ score per champion for the last 12 archived patches, written by
  build.py. The panel shows a small chart once 3 or more patches exist.
- Cloudflare Web Analytics is on for the Pages project (cookieless, injected by Cloudflare on deploy).
- Every page has the same top menu (Tier list, Pick vs win, Counter pick, Patch notes, How it works; under 900px the patch label
  next to the logo hides, under 760px the links hide like on phones); from other pages
  the two layout links go to `/?show=chart` and `/?show=counter`.
- Homepage: above the control bar is the patch story and stays fixed (Emerald+, all regions): a one-sentence data line,
  `headline`, `lede` and three art cards (the top three Z/S picks across roles, `strongest()` in build.py, shown in the
  order the headline names them). Keep the lede to two short sentences. Below the
  bar everything follows the visitor's rank and region: the list (Top by default), then "All roles this patch" with
  Strongest picks (every Z and S, grouped under one Z and one S letter, each chip = portrait, name, role, score), Best bans across roles (per champion: score x pick summed over its roles
  with a positive score, divided by 100 - ban of its most-picked role), Popular but losing, Moved most and Changing next
  patch (deduplicated, first six with a "Show all" button). Role pages show the same cards for their role only (`renderSide` does both).
  On role pages a role tab, search hit or card for another role switches in place and swaps in that role's header: every role
  page carries all five headers (`TL.HEADS` from build.py `RHEADS`, ~3 KB zipped; `swapHead()` in render), pushState to
  /<role>/, keeps layout and rank/region, drops the counter enemy (6 Dec 2026: first only the list switched and /mid/ showed
  Top's header; then a full page load per switch took 1-2 s, which Marvin found too slow; now ~0.1 s). The homepage switches
  in place under its own header. Champion pages still load the role page.
  Role page head (Marvin, 6 Dec 2026, he preferred the homepage's head): title, the four points, and the role's top three
  (Z, then S, filled with A; `role_top3()` in build.py) as the same art cards as the homepage, Emerald+ all regions.
  Layouts: Tiers, Table and Chart (pick rate vs score; the nav link "Pick vs win" opens it). On desktop champion page
  headers hide the note and share button, because the card next to the list shows them.
  `/` always opens like a first visit (the logo leads there); `/#adc` opens ADC, `/#xayah` finds Xayah's role. Champion pages: `/mid/ahri/` for every listed champion (static header with art,
  tiers, note; the list loads below). They embed no data and load `data/<patch>.json`.
- Art: `public/img/tile/<slug>.webp` (square face crops) and `public/img/splash/<slug>.webp` (960x540), downloaded by
  the icons workflow (only missing files). In CSS custom properties use root paths (`/img/...`), because relative
  url() inside a CSS variable resolves against the stylesheet folder.
- URLs: `/mid/` is the mid page, `#katarina` selects a champion, `?patch=26.21` opens an archived patch,
  `?show=table|chart|counter` the layout (Tiers has none), `?rank=diamond|master&region=euw|kr|na` the view (nothing for
  Emerald+ all regions), `&vs=ezreal` the counter finder's enemy. Every layout or view switch goes through `syncURL()`
  (replaceState), so a reload or a shared link shows the same thing (Marvin, 21 Nov 2026; view and enemy since the review of
  6 Dec 2026). A link's view counts for that visit only: the saved `tl-view` changes only when the visitor taps rank or region; the
  address keeps the view unless it is Emerald+ all regions and also the saved view, so a reload keeps a link's view.
  Share buttons always write rank and region (`viewQ()`), plus the patch on an archive; the header share also the layout and
  enemy. The homepage stays the homepage with a role or champion hash (`/#adc`), with its three art cards: a redirect to the
  role page (from an AI review) was taken back on 6 Dec 2026 because Marvin missed the cards. `#board-sec` is only a jump mark for links from other pages and is removed on
  arrival. Back and Forward restore patch, role, champion and layout (`popstate`). Old `/#mid` links still work.
- Patch archive: `public/data/<patch>.json` per patch and `patches.json` (newest 6). build.py always writes the
  current patch in full, so when a new patch comes in, the old file simply stays as the archive. Do not delete them.
  On an archived patch the page header's take, date and tier chips hide (they describe the current patch) and the homepage
  headline reads "Patch 26.22, archived" (6 Dec 2026).
  `pipeline/archive_limited.py <patch> <code>` makes a reduced Global-only archive from `data/prev/` (used for 26.21,
  because OP.GG only keeps the current and the previous patch).
- `pipeline/data`, `pipeline/data2` : raw numbers read from the stat sites for the current patch.
- `pipeline/update.py` : the whole method, raw files to tiers.json in one run (`python3 pipeline/update.py`).
  Prints a backtest (last patch vs this patch for unchanged champions), fitted spreads and the tiers.
- `pipeline/patch.json` : texts for the page headers (`updated`, `headline`, `lede` for the homepage, `takes` = per role
  a list of [label, text] points: Best, Higher ranks, This patch, Popular but losing (Marvin, 6 Dec 2026: one long
  paragraph of numbers got skipped; build.py `take_html` shows them as labelled points), written by hand each patch
  from the numbers, Marvin's writing rules), patch numbers, previous patch code for the trend files, next patch preview per role
  (shown on the site and used for buff/nerf flags), `changes` = this patch's champion changes as
  {name: [buff|nerf|adjust, short line]} from Riot's notes, shown on the site, and `changed_this_patch` = the same names
  (no last-patch prior, excluded from the backtest). Summoner's Rift section only: the notes also have a "Classic"
  section (separate mode with old kits, e.g. 2011 Volibear) and ARAM changes. Those do not count (26.22 had 15 of them
  wrongly listed until 14 Nov).
  `notes` = {patch: {status live|preview, live (date), url, src, champs, items, other, none, skins, chromas}}. Each champion
  or item: {c, kind, short, (slot for items), (ab), (why), (m), lines: [[key, stat, old, new, tag, dir]]}. key Q/W/E/R/P/Base or "" for
  items; tag base (values per rank or low - high), cd, cost, ratio (scaling only), pct (% of target health), stats (base
  stats like "590 + 107/level"), mech (anything else, no rule applies); dir + better for the champion, - worse, ~ neither.
  Numbers copied exactly, text in our own short words. `changes` and `item_changes` must list the same names, kinds and
  short lines as `notes[patch]` (build.py stops with an error if not). Only Summoner's Rift, the client, ranked, map and
  new skins; never ARAM, Arena, Classic or other modes.
- Next patch live before its numbers (26.24, 12 Dec 2026: OP.GG froze on day 1): `notes[next]` can be status live while
  `patch` stays the old one. Then `META.nlive` holds it, `NXLIVE()` in the page script turns every "coming"/"preview" label into
  "changed in 26.24, not counted yet" (tags, side card, recap, homepage card, legend), the homepage line says the list is still
  the old patch, and the new patch's notes page adds `patch.json` `data_note`. Remove `data_note` when the real update lands.
- `pipeline/data/samples.json` : OP.GG "Total analyzed samples" per dataset. It counts 10 per match, so
  games for a champion = pick% / 100 x samples / 10 (checked against U.GG game counts, they match).
- `pipeline/data/prev/` : last patch's OP.GG Global Emerald+, Diamond+ and Master+ files (starting point for unchanged
  champions, trend arrows, backtest). The collector's 'prev' part fetches them (26.22 D+/M+ are the 14 Nov reading).

## Update procedure (each patch, every two weeks)

1. Find the patch number and the date of the next patch (official patch notes). Note big buffs/nerfs.
   Write the patch into `patch.json` `notes` with every number (status live), and the next patch from Riot Phroxzon's
   preview (status preview, numbers as far as the preview has them; strafe.com lists them as text). The old preview
   entry is replaced by the official notes once the patch is live.
2. Collect data for the new patch, ranked solo/duo. Save raw files in the same formats as now.
   ALL OP.GG parts run from one saved script: open any op.gg page in the built-in browser, paste
   `pipeline/collect/opgg_collect.js` into javascript_tool, then `await TLC.run('16.xx', ['stats'])`, then
   `['matchups','builds']`, then `['vs','runes','length']` (vs needs matchups in the same run, so in practice:
   `['matchups','builds','vs','runes','length']` in one long run, ~1.5 h, or stats + the rest). Add 'duos' for
   the bot lane synergies (ADC and support synergies pages, ~80 pages). Each run saves one file
   (Marvin clicks save once, into Downloads/lol-tierlist-data/); stage it and run
   `python3 pipeline/collect/import_bundle.py <file> <length> <sum>` with the numbers run() returned. The importer checks
   the file, computes the matchup ranking and writes every data file below. Tested on 15 Nov 2026 against the data in the
   repo (identical). The other stat sites (U.GG, Blitz, dpm.lol, League of Graphs) have their own saved script,
   `pipeline/collect/sites_collect.js` (paste into a tab on the site, call `TLS.ugg/blitz/dpm/log`, one save each; the
   file header lists the URLs and traps), then `python3 pipeline/collect/import_sites.py <folder> 16.xx` on a folder that
   holds only the new files (an old log-metasrc.json there would overwrite League of Graphs with old numbers).
   Lesson from 11 Dec 2026: on day 2 of 26.24 OP.GG had no 16.24 data for EUW and NA and silently served 16.23's numbers for
   `patch=16.24` (same samples, same win rates), and Global had only 297k samples (26.23 day 2: 4.0M). import_bundle.py now
   stops when a region has more samples than Global at the same rank. Before a full read, check that each region's 16.xx
   samples differ from its 16.(xx-1) ones; if OP.GG is behind, wait a day (the other sites can be read the same day or kept).
   Lessons from 17 Dec 2026: OP.GG updated 26.24 once (14 Dec, day 5, 8.85M Global E+ samples) and then froze again, so 26.24
   went live on that day-5 read plus the other four sites read on 17 Dec. A save window does not appear while a site's cookie
   banner is open (op.gg, Blitz, dpm.lol): close the banner first (reject optional cookies; Marvin accepted op.gg's himself).
   The auto-download after a run often shows nothing: click the gold button and tell Marvin to save. U.GG added a "Lane WR"
   column (the reader now finds columns by header name) and Blitz hides off-screen rows from innerText (now textContent).
   The script files are loaded into a page from raw.githubusercontent.com at a pinned commit (eval), not pasted.
   `patch.json` `stale_sites` (e.g. Mobalytics experts, Lolalytics) hides letters from sites not read again this patch.
   Lessons from 27 Nov 2026: (1) a page may start only ONE download by itself; a second one from the same site (stats in
   the morning, the long run later) is silently blocked and Marvin sees no save window. Both scripts therefore also put
   a gold "SAVE TIER LIST FILE" button on the page: front the tab (tabs_select), find the button, left_click it with the
   computer tool (a real click always works), or ask Marvin to click it. (2) The save window needs the page that made the
   file: never navigate a tab away before its file is in the folder ("Die Datei konnte nicht gespeichert werden").
   (3) opgg_collect.js keeps a checkpoint in op.gg's IndexedDB every 25 pages and the finished file until the next run,
   so after a crash or PC restart paste it again and call the same TLC.run(...): it skips pages already read;
   TLC.save() re-offers a finished file, TLC.pending() lists what is stored. The sites script has no checkpoint (each
   read takes a minute), so save its files right after each read.
   The notes below describe what it does, for when OP.GG changes its pages:
   - OP.GG champion stats, Emerald+: Global, EUW, KR, NA; plus Global Master+ and Global Diamond+.
     Always add `&patch=16.xx` (OP.GG's internal number, 16.22 = 26.22) or it serves an old patch.
     CSV: `champion,win,pick,ban` per role -> `data/opgg_{global,euw,kr,na}_e_{role}.csv`, `opgg_global_{m,d}_{role}.csv`.
   - U.GG tier list Diamond+ and Master+ (scroll the rendered table; do not hit their API directly).
     `data2/ugg_d.txt`, `ugg_m.txt`: `slug;role;tier;win;pick;ban;games`.
   - Blitz Diamond+ (`data2/blitz_d.txt`), dpm.lol Diamond+ (`dpm_d.txt`), Mobalytics high elo expert list (`moba_highelo.json`).
   - League of Graphs Diamond+ (`log_d.csv`): open it in Claude in Chrome. The built-in browser gets stuck in a
     Cloudflare check there. Chrome tool output is blocked when text contains "&", "=" or "?", replace them.
   - METAsrc is no longer read (Marvin, 20 Nov 2026): its letters followed pick rate (0.94), not win rate (-0.18), its
     win rates matched OP.GG at only 0.42, and it was never scored. The method page keeps a "dropped" row for it.
   - Lolalytics Emerald+ (runs about +1.6 points high on win rate, use only for shape) and lol.ps KR as cross-checks.
   - Reject optional cookies on every site. If a fetch gets blocked, use the browser, never work around a block.
   - Ask Marvin to be at his PC with the browser open if the cloud fetch cannot read a site.
3. Score: run `python3 pipeline/update.py`. Method (keep unless Marvin asks to change it):
   - Per dataset: win rate minus the pick-weighted role average.
   - Shrinkage: empirical Bayes per dataset and role. tau^2 = mean(delta^2) - mean(2500/n) over champions with
     n >= 300 (floor 0.35^2); shrunk = delta * tau^2 / (tau^2 + 2500/n).
   - Last patch as the starting point for champions the patch did not change, OP.GG Global at Emerald+, Diamond+ and
     Master+ (Marvin, 20 Nov 2026; Emerald+ only before). Prior variance = true patch-to-patch change of that rank,
     fitted once over all roles (per role it was noise: 0.17 to 0.96 at Master+), + last patch's own sd. 26.23: 0.17 /
     0.31 / 0.44. Backtest 26.22 -> 26.23 with other games: error 0.06 / 0.16 / 0.40 vs 1.8 predicting 0, cover 91%.
   - One-trick penalty 0.4*ln(2/pick) when pick < 2%. It is a guess until the mastery data exists, so tiers.json keeps what it
     took off per view (`e.pen`, only where 0.05+) and the side card shows "Without the one-trick estimate: +2.0 (0.3 comes off
     for a 0.9% pick rate)" (Marvin, 6 Dec 2026; a model review found 158 of 2,827 letters depend on it).
   - Which champions are listed in a role: 0.6%+ pick in Global Emerald+, or 1.5%+ in any one of the 12 views, and data in 4
     of 5 consensus sets (Marvin, 6 Dec 2026: Karthus ADC was 2% of EUW Master+ games but 0.59% in Global Emerald+, so missing).
     Where such a pick is under 1.5% it is rare-flagged like any other. Added Karthus ADC and Riven mid; no other letter moved.
   - Views (Marvin chose this in 26.22): every list is one rank (Emerald+, Diamond+, Master+) x one region (All, EUW,
     KR, NA), 12 views, all scored the same way with the same tier rules. Site controls: Rank and Region buttons, the
     panel grid (tap a cell to switch), stored in localStorage `tl-view` as `rank|region`.
     - All regions = the Global block alone at that rank (Marvin, 15 Nov 2026: the old .5/.2/.2/.1 mix counted EUW, KR and
       NA twice, since Global already holds ~52% of its games from them). Global block: Emerald+ =
       OP.GG Global; Diamond+ = OP.GG, U.GG, Blitz, dpm.lol at 1 and League of Graphs at 0.5; Master+ = OP.GG and U.GG.
     - One region = that region's OP.GG numbers pulled toward the all-regions value of the same rank (not toward 0):
       w = 0.5^2 / (0.5^2 + 2500/n + sd_all^2), value = all + w x (raw - all) (`TAU_REGION`; Marvin, 20 Nov 2026). Tested
       against 26.22's region numbers (other games): error 0.83/1.42/2.16 -> 0.20/0.18/0.30 (E+/D+/M+), 90% ranges hold
       92-94%. Early in a patch and at Master+ region lists therefore look a lot like the all-regions list. Pick rate for
       the one-trick penalty and Z = the view's OP.GG dataset (Global at that rank for All). ± = 1.64 x combined sd.
     - tiers.json: `e.v = {E, D, M, euw, kr, na, euwd, krd, nad, euwm, krm, nam: [score, ±, tier]}`; `score/se/t` =
       Emerald+ all regions (homepage, link previews, takes); `st` = games, pick, ban, win per OP.GG dataset.
   - Tiers, same rules for every view, no hand edits (Marvin chose role-scaled lines on 15 Nov 2026, because support's
     spread is about twice top's and fixed lines put almost every support in S or D):
     Z score>=1.8 and z>=1.6 (Marvin, 20 Nov 2026: a flat +1.8 gave Master+ jungle 6 outliers, support none), every region's value (EUW, KR, NA, pulled as above, before the one-trick penalty) >=1.5, pick>=2; the rest in steps of z = score / sd, sd = pick-weighted
     standard deviation of the scores of the role's picks with 1.5%+ pick in the all-regions list of that rank (`role_spread`,
     `_meta.spread[role][E|D|M]`, rounded to 3 decimals, also in verify_views; single-region lists use their rank's lines): S z>=1.25 (Marvin, 20 Nov 2026: S = the best picks, not just good ones; 1.0 before gave jungle and support 9-10 S) and every region's value above
     average (until 20 Nov 2026 the raw region numbers, which decided 26 of 38 S/Z calls by luck), A z>=.45, B z>=0, C z>=-.6, else D. Picks under 1.5% get their letter the same way plus a rare flag
     (`v[view] = [score, ±, tier, rare]`, `e.rare` for Emerald+); the site shows them in one "Off-role picks" row, best first,
     strongest four visible. Exception (Marvin, 15 Nov 2026): a champion's main role (highest pick in Global Emerald+, same
     for every view, `MAIN` in update.py, `e.main`) never gets the rare flag, so Taric support, Rek'Sai jungle or Nilah ADC are
     listed like any other pick; the side card says "rare pick, under 1.5%" for them. The spread still uses only 1.5%+ picks. The old P tier is gone (archives still have it). The "could be A" hint uses the same lines (`cutT`).
     Why 1.5% (checked with Marvin on 15 Nov 2026): no natural break in pick rates; 1.5% keeps 89-95% of each role's games
     in the main list. Going to 1% barely moves the lines (sd +0.00 to +0.09) but puts niche specialist picks with inflated
     scores into S/A (Swain/Vel'Koz/Hwei bot +3 to +4, Taric, Rek'Sai, Rammus). Off-role picks above 1.5% (Yasuo, Viktor
     ADC) stay in the main list on purpose: Marvin sees them as normal, just rare-ish picks.
   - Check after scoring: `python3 pipeline/scripts/verify_views.py` (independent recompute, must print 0 mismatches) and
     that the takes in patch.json still match the Emerald+ list and what they say about Diamond+/Master+.
   - Notes are written by update.py from the numbers. Change the wording rules there, not by hand.
     Notes never claim "every rank and region" when a view has no games (`no_games()`: "Above average in all 9 views
     with games. No games in KR."; model review 6 Dec 2026, Nilah). A region with no games can't count for or against S/Z.
     Rare picks: "often played by mains" (an estimate), never "mostly by mains" as a fact.
     "Sites disagree" only compares sites whose letters follow win rate (method page grade r >= 0.3, `TRUST`); METAsrc and
     the Mobalytics expert list rank by popularity, so their S is no strength claim (20 Nov 2026).
   - Also collect OP.GG EUW, KR and NA Diamond+ and Master+ (`opgg_{euw,kr,na}_{d,m}_{role}.csv`), the previous patch
     Global Emerald+ (`data/prev/`), and the "Total analyzed samples" number for every OP.GG dataset into samples.json.
     Every one of these is a view of its own (see Views above).
   - OP.GG matchups (Global Emerald+ and Diamond+, every listed champion and role): fetch
     `/lol/champions/{key}/counters/{position}?region=global&tier=emerald_plus|diamond_plus&patch=16.xx` and regex the records
     `{"play":N,"win":W,"win_rate":..,"champion":{"image_url":..,"name":..}` (all opponents, 36-63 per champion). In the page,
     before ranking: per role, tau^2 = mean(delta^2 - 2500/n) over matchups with 300+ games (delta = matchup win rate minus the
     champion's own, in points); shrunk = delta * tau^2 / (tau^2 + 2500/n); keep the 5 lowest and 5 highest shrunk with 150+ games;
     clear = |delta| >= 1.64 * sqrt(2500/n). -> `data/opgg_matchups.json` {"e"|"d": {names, m: {"role|champ": {o: [games, wins],
     h|g: [[name index, games, wins, clear]]}}}}. Only ~29% (E+) / 23% (D+) of 150+ game matchups are clear; the rest is luck,
     which is why the raw lowest win rates are never used. The panel shows Diamond+ when the view is Diamond+ or Master+.
     `data/opgg_counters.json` (old positionCounters, 3 per champion) is only kept for archived patches.
   - OP.GG build stats (the build page, same fetch as builds below): spells_table_N, core_items_N, boots_N, starter_items_N
     rows plus `"data":{"rune_pages":[...]}`; RSC references (`$L9a`) are resolved by finding the chunk `9a:` and parsing it.
     IMPORTANT: OP.GG splits page data across `<script>self.__next_f.push([1,"...` tags, so first remove every
     `"])</script><script>self.__next_f.push([1,"` from the HTML, or chunks break mid-record. -> `data/opgg_build_stats.json`
     {"role|champ": [spells, rune pages, core builds, boots, starters]} (OP.GG's build page has 2 spell sets, 2 rune pages,
     5 core builds, 2 boots, 2 starts; pick and win x10). Skill order: the row with `"metaType":"skill"` (max order in extraData, 15 level letters from the
     `translate:"no"` strong tags, pick, win, games) -> `data/opgg_skills.json`. update.py turns both into `bd` per champion.
     Build win rates are inflated (finishing items means you are ahead), so the card compares options with each other.
   - OP.GG matchup builds ("more vs" lines on the build card): for every champion and its 6 most played opponents fetch
     `/lol/champions/{key}/build/{position}?region=global&tier=emerald_plus&patch=16.xx&target_champion={opponent key}` and
     parse it like the build page -> `data/opgg_vs_builds.json` {"role|champ": {opponent: {n: games, sp, rn, bo, co, st:
     [[option, % of games]]}}}. update.py `switches()`: an option counts as "more vs X" when its share in that matchup is 10+
     points above its usual share and 3+ standard errors; if 2+ such opponents share a type (Riot's class tags, range > 325 =
     ranged, damage type from Data Dragon `info`, saved by the icons workflow in `ddragon_champions.json` "traits") that the
     other opponents mostly lack, the card names the type ("more vs ranged champions, like Teemo"). ~1,500 pages, ~60 min.
   - OP.GG runes page (`/lol/champions/{key}/runes/{position}?...`): up to 5 rune pages (the build page shows only 2) ->
     `data/opgg_rune_pages.json`, same format as the build page's rune pages (pick and win per mille).
   - OP.GG trends page (`/lol/champions/{key}/trends/{position}?...`): win rate by game length (under 25, 25-30, 30-35,
     35-40, 40+ minutes; the records `{"game_length":N,"rate":R,"average":50}` before `"xAxisKey":"game_length"`) ->
     `data/opgg_game_length.json`. OP.GG gives no game counts per bucket; update.py estimates them from the game lengths in
     our own Riot matches (`data/riot/matches_*.jsonl`) and only says "wins more in long/short games" when the gap between
     under 25 and 35+ is 2+ points and beyond that noise. League of Graphs and Lolalytics have similar curves but no counts.
   - OP.GG builds, for item changes: for every listed champion and role fetch (page JS, like below)
     `/lol/champions/{key}/build/{position}?region=global&tier=emerald_plus&patch=16.xx` (key: OP.GG slug, e.g.
     monkeyking, nunu, renata; position top/jungle/mid/adc/support). In the page data, rows keyed `core_items_N`,
     `boots_N`, `starter_items_N` hold `"metaType":"item","metaId":ID ... "alt":"Item name"`. Keep core_items_0/1 (first
     3 items), boots_0 and starter_items_0 -> `data/opgg_builds.json` {role: {champ: {c0, c1, b0, s0: [[id, name]]}}}.
     Pages are ~700 KB, so 248 of them take about 15 minutes; run it in the background and poll. In `patch.json`
     `item_changes` = {item: [buff|nerf|adjust, short line, core|starter]} from the notes' Summoner's Rift item section.
     The site names a changed item only when it is in a champion's core builds or boots, never starter items.
   - Getting data out of the browser: never copy it out of the page by reading it in pieces. The page saves ONE bundled
     JSON per collection run with a Blob download (`a.download='lol-tierlist-16.xx-<what>.json'`); a save window opens on
     Marvin's PC and he saves it to `Downloads/lol-tierlist-data/` (one click per file, so bundle everything of a run).
     Then `device_stage_files` copies it into the container; check length and number sum against the page before using it.
     The device shell does not run on his PC (virtualization is off in BIOS), so files there can't be moved or deleted.
   - Reading OP.GG: NEVER use the visible table. It stops at 55 rows ranked by OP.GG's own tier order, which silently
     drops losing champions (in 26.22 that hid K'Sante top, Jayce jungle and 9 others). Read the page data instead:
     open any op.gg champions page in the browser, then in page JS `fetch('/lol/champions?region=kr&tier=master_plus&
     position=top&patch=16.xx')`, take the HTML, replace `\\"` with `"` and regex the records
     `{"key":..,"name":..,"image_url":..,"positionName":"TOP","positionWinRate":..,"positionPickRate":..,"positionBanRate":..`
     (names are JSON-escaped, e.g. `Nunu \\u0026 Willump`; decode with JSON.parse). Each record also has
     `positionCounters` = three hardest matchups as {name, play, win}. "Total analyzed samples" is in the page text.
     Regions global/euw/kr/na, tiers emerald_plus/diamond_plus/master_plus, positions top/jungle/mid/adc/support,
     0.4 s between pages. Collecting all 65 pages takes about 2 minutes: run it, store in sessionStorage, read back.
     Check after collecting: pick rates per role add up to roughly 180-200% (two players per role per game) and the
     pick-weighted role average is about 50%.
4. Update the texts: in `patch.json` `updated`, `headline` (short, names the patch leaders, about 40 characters),
   `lede` (counts) and the five `takes` (short labelled points, numbers as the site rounds them); the homepage leader cards are picked by build.py (Z tier, filled with the best S); in
   `pipeline/template.html` the top bar pill "Patch xx.xx", the NEXT list ("Changing on ..."), method and limits
   bullets that name champions, footer line, patch info links. Notes per champion live in tiers.json.
   Rewrite notes that no longer match the numbers.
   Writing rules from Marvin: blunt, no em dashes, must not sound AI-written, explain jargon.
5. `python3 pipeline/build.py`, then `python3 pipeline/scripts/assets.py` (favicon, apple-touch-icon, og.png and
   og-<role>.png link previews with portraits; it reads the patch from the top bar pill and the date from `updated` in patch.json). Then run `python3 pipeline/scripts/check_site.py` (serves public/ itself; JS errors and sideways scrolling at 390/1024/
   1440 in light and dark, broken links and images, meta, empty panels, the chart can be left, share pages redirect, search
   opens on screen at 390/1024/1348/1500, rank/region travel with links, counter colours follow the gap; must
   print "no problems"), and still look at screenshots yourself: desktop, dark mode, the mobile sheet.
6. Commit "Patch 26.xx" and push to main. Check https://lol-tierlist.pages.dev after a minute.
7. Mid-patch refresh around day 8 of each patch: same collection again (bigger samples), rerun, rebuild, push.
   7a. Stats-only refresh around day 5 (Marvin, 20 Nov 2026): the first read on day 2-3 has only about a sixth of a
   patch's games, so day 5 roughly doubles them and cuts the noise by about a third. Only `TLC.run('16.xx', ['stats'])`
   (about 2 minutes, one save click), import, update.py, texts (lede day count and games, `updated`), build, check, push.
   Matchups, builds and the other sites stay from the first read.
   Reminders are scheduled in Marvin's Claude session. 26.24 went live on the site on 17 Dec (OP.GG frozen, see above);
   no day-8 refresh for 26.24. The 26.23 day-8 refresh ran on 27 Nov (26 Nov's try failed, PC offline). After each day-8 refresh, schedule
   the next patch's three reminders.

## Riot API collector (prototype, development key)

- `.github/workflows/collect.yml` runs `pipeline/riot/collect.py` then `aggregate.py` on GitHub's servers and commits
  `pipeline/data/riot/matches_<region>_<version>.jsonl` and `agg_<version>.json` (champion win rates per role, lane
  matchups, ban rates). Trigger: change `pipeline/riot/run.txt` and push, or "Run workflow" on the Actions tab.
- The key lives only in the repo secret `RIOT_API_KEY`. Never copy or handle the key. A development key expires every
  24 hours: Marvin regenerates it on developer.riotgames.com (captcha) and pastes it into the secret himself.
- Stored per match: match id, version, duration, champion/position/team/win for the 10 players, banned champion ids, and
  since 15 Nov 2026 each player's build (`k`: spells, keystone, secondary tree, final items). No player names or ids. Keep it that way.
- Plan for the build card's "when" lines: today only ~6% of the alternative options have one (OP.GG matchup builds cover
  just the 6 most played lane opponents, and items depend on the whole enemy team). With enough matches in `k` (needs the
  production key), compute each option's share by enemy team (AD/AP mix, ranged lane opponent, tanks) per champion, with
  the same significance rules as `switches()`.
- Plan for a real "new to the champion" number (replaces the crude one-trick penalty): at collection time look up each
  player's champion-mastery-v4 points for the champion they played and store only a bucket (no puuid, no name), so win
  rate by experience comes with game counts. 10 extra calls per match, so it needs the production key. Checked 20 Nov
  2026: League of Graphs' "Winrate / Ranked Games Played" chart can't be used (no game counts, 10-game buckets, and every
  bucket of Ahri Diamond+ sits above her overall 52.0%, so it is not a split of the same games); no other site shows it.
- Not part of the scoring yet. Next: once the sample is big enough (and a production key is approved), add it as a
  dataset in update.py and use the matchups for counters. Production key: Marvin applied (14 Nov 2026, app 907562 "LoL Tier List"), still "Pending Review" with no messages on
  20 Nov; when approved it goes into the same secret. The app description was updated on 20 Nov to match what we store
  (builds since 15 Nov) and the planned mastery buckets; keep it in line with collect.py (limit 1500 characters).
- `pipeline/data/riot/agg_*.json` uses `pipeline/data/ddragon_champions.json` to name banned champions.

## Champion portraits

- `.github/workflows/icons.yml` runs `pipeline/scripts/icons.py`: downloads every champion portrait from Riot's Data
  Dragon, saves 64x64 webp to `public/img/champ/<slug>.webp` (slug = lowercase letters and digits of the name) and
  commits them. Re-run when a new champion comes out: change `pipeline/riot/icons.txt` and push.
- Images are served from the site itself, never hotlinked (same privacy reason as the fonts).
- Lolalytics best players per role (`data/lolalytics_best_<role>.csv`, top 20 per role) feed the "Rewards mastery" tag.

## Keep

- Footer must keep Riot's Legal Jibber Jabber notice. No ads and no Riot logos (fan project rules).
- Fonts are self-hosted on purpose (no Google Fonts requests from a German site).
