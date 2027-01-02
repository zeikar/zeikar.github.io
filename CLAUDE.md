# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio + project archive at zeikar.dev. Jekyll static site deployed to GitHub Pages from `main` via [.github/workflows/pages.yml](.github/workflows/pages.yml). Custom domain via [CNAME](CNAME). No JS/Node toolchain. No test suite.

## Commands

- `bundle install` — install gems (Ruby + Bundler required)
- `bundle exec jekyll serve` — dev server at http://127.0.0.1:4000, auto-rebuild
- `bundle exec jekyll build` — production build to `_site/`

A change asked for here ships: commit to `main`, push, and confirm the Pages deploy. Ask first only for a proposal or mockup the user is still weighing. This repo is also the hub for the project repos the site lists: a site-facing fix there that work here calls for (a README link, a project's own Pages title or meta tags) ships the same way, in that repo, following its own conventions.

A project's own site ends with a footer link back to the hub: `Made by <a href="https://zeikar.dev/">Singular Gadget Lab</a>`, no owner name.

## Non-obvious architecture

### OG images come from a plugin, not from front matter

[_plugins/og_image.rb](_plugins/og_image.rb) runs at `post_read` and auto-fills `page.image` with `https://dogimg.vercel.app/api/og?url=<page-url>` whenever a doc lacks an explicit `image:`. Coverage: **`site.documents`** (posts + every collection doc, including `_projects/*.md`) plus **top-level pages with `layout: default`**. `jekyll-seo-tag` then emits `og:image` / `twitter:image` from `page.image`. Don't add a layout-level OG-image fallback in [_layouts/default.html](_layouts/default.html) — it would be dead code under this plugin.

A project's explicit `image:` is therefore also its `og:image`, so keep it PNG (not every link-preview crawler reads WebP). For display, [_includes/image-src.html](_includes/image-src.html) swaps in a same-named `.webp` sibling when one exists in `site.static_files`; the home card and the project page both go through it, and the card (`card=true`) prefers a 960px `.card.webp` over that. A project with no `image:` gets the live DOGimg URL in its home card too, so every project ships a static PNG. Each one needs its own palette, layout and art style, since home shows every card side by side and lookalikes blur together: check `assets/images/projects/` before making a new one (a dotfiles draft that copied like-surgeon's look was redone).

### SEO signals live in the layout, not in _config.yml

[_layouts/default.html](_layouts/default.html) injects:

- `alternateName` inside jekyll-seo-tag's own WebSite JSON-LD — homepage only. Google picks the search result's site name mainly from that block and asks for just one, so don't add a second. It names a whole host, so every `zeikar.dev/<repo>/` shows the same name
- Person JSON-LD with `sameAs` — `/about/` only
- `<link rel="alternate" hreflang>` (en / ko / x-default) — for any page with `translations:` in front matter
- `<meta name="robots" content="noindex">` — for any page with `noindex: true` (both resumes, which also stay out of the sitemap). Never block such a page in `robots.txt`, or crawlers can't read the tag
- SoftwareSourceCode JSON-LD (name, repo, author) — every project page, beside jekyll-seo-tag's CreativeWork. AI search answers bring most visitors to project pages, so this is what they cite a project by
- `<title>` as the bare post title, without `| site` — every post, since post titles are already near the result's width
- `<title>` as `title — tagline` instead of `title | site` — for any page with `tagline:` (every project, and About as "Zeikar — Founder of the Singular Gadget Lab"). `og:title` stays the bare title, since link previews show the description under it

When debugging Google/social cards, check the layout AND [_plugins/og_image.rb](_plugins/og_image.rb) before `_config.yml`.

### llms.txt is generated

[llms.txt](llms.txt) (served at `/llms.txt`) lists the site's description, then every project (tagline, description, source, demo) in `project_order.yml` order, then the English posts with their descriptions, so a new project or post joins it with no edit there. A project whose own site serves an llms.txt sets `llms_url:` (Iki does) and the entry points at it.

### Analytics events

GA4 loads only in production builds ([_layouts/default.html](_layouts/default.html)). Its config sends `page_location` without the hash (the resume's `#name=` stays out of GA) and tags a browser that once opened `/?internal` as `traffic_type: internal`, which GA's Internal Traffic filter drops. Custom events, all in [assets/js/main.js](assets/js/main.js) except the bench's and the design sheet's: `project_link` (`project`, `link_type` demo/github, `placement` project_page/card/post_unit) from any link with `data-track`, the key event, since demos on zeikar.dev never count as outbound clicks; `project_open` (`project`, `placement` bench/card/post_unit/post_meta/post_row/other); `language_switch` (`to_lang`); `resume_print` (`lang`); `theme_toggle` (`to_theme`); `bench_throw` (`project`, once per page, [assets/js/bench.js](assets/js/bench.js)); `easter_egg` (`egg` poke/hit/night/xmas/talk, see Lab members below; talk also sends `member`); `sheet_open` (`member`, [assets/js/sheets.js](assets/js/sheets.js)) when an About portrait opens its design sheet. A new demo or source link gets the same `data-track` / `data-project` / `data-placement` attributes, except a demo that is the home page itself (zeikar.dev's own "You're here"), which leads nowhere new and stays untracked. An event fired by a click that navigates in the same tab (`project_open`, `language_switch`) would never reach GA, since the page unloads before gtag's batch goes out, so `trackOnLeave` parks one entry in sessionStorage with the destination path, and only that destination sends it. Its `page_location` is therefore the destination page; `page_referrer` and `placement` say where the click was. A new same-tab event goes through it too. Every project site under `zeikar.dev/<repo>/` reports into the same property too, loading GA only on the hostname zeikar.dev and honouring `ga_internal`; Repozine sites (leetcode, atcoder) set it in their `config.json`, and Repozine's own site through a `GA_ID` Actions variable, so template copies don't inherit it. traffolio-demo works the same way: `GA_ID`, `CREDIT_NAME` and `CREDIT_URL` Actions variables on that repo add GA and the hub footer to its published dashboard only; with no hostname to check in a template, a set `GA_ID` is the only gate. chordotomy's page keeps a CSP that lets it send nothing, so its GA runs in a hidden frame (`viewer/visit.html`) that counts only the visit and is removed when a file is opened; kakaotalk-viewer sends no custom events and turns GA off the moment a chat file is picked, since GA's automatic outbound-click event would send the links inside the chat; Exoglot sends `translate` (`direction` to_navi/from_navi, `lang`, `result`) and `translate_feedback` (the same plus `rating` good/bad) from its own repo, never the text. Every event parameter above is registered as an event-scoped custom dimension in GA; a new parameter needs one too (GA admin → Custom definitions), or its values never show in reports, and registering later doesn't recover what was already sent.

### Bilingual posts and resume

English posts live in `_posts/`, Korean in `_posts/ko/`. Permalinks differ by language (`/blog/:title/` vs `/blog/ko/:title/`), set via `defaults` in [_config.yml](_config.yml) — that block is **type-scoped to `posts`** so it doesn't rewrite `/about/`, `/resume/`, etc. Cross-link translations via:

```yaml
translations:
  ko: /blog/ko/some-post/
```

Both [_layouts/default.html](_layouts/default.html) (hreflang) and [_layouts/post.html](_layouts/post.html) (the other-language link on the meta line) read this field. The resume page pair (`/resume/` + `/resume-ko/`) also uses it. [blog.html](blog.html) reads `translations.ko` too: it lists each English post once with its Korean title underneath, and gives a Korean post its own row only when it has no `translations.en`. The row is [_includes/post-row.html](_includes/post-row.html), which home's Lab notes reuse.

The site is set in IBM Plex, self-hosted in [_sass/_fonts.scss](_sass/_fonts.scss): Plex Sans for text, Plex Sans Condensed for every tape (`--font-tape`), Plex Mono for code, meta lines and unit numbers (`--font-mono`). Plex has no Hangul, so Korean text falls through each of them to Pretendard, loaded from jsDelivr without blocking the first paint in [_layouts/default.html](_layouts/default.html).

A post about a project sets `unit: <project file name>` on both languages, or a list (`unit: [riroa, dotfiles]`) when it is about several; [_includes/unit-tape.html](_includes/unit-tape.html) turns it into one tape label per project on the index and the post page. It also links the two ways: the post ends with each project's card ("Filed under"), and each project page lists its English posts under Lab notes (Jekyll's `where` matches a value inside a list). A name that matches no project renders nothing.

### Resume PDF is the print stylesheet

The resume's PDF button only calls `window.print()`; the submission layout is the `@media print` block at the end of [_sass/_resume.scss](_sass/_resume.scss) (A4 via a named `@page resume`). Every selector there carries `.resume-page` because A4 width trips the 760px rules in `_responsive.scss`, which load later. The name at the top of the PDF is print-only and defaults to `site.author.name`; the real name is supplied only through a `#name=…` URL fragment read by [assets/js/main.js](assets/js/main.js). Never write the real name into the source.

### Sitemap is hand-rolled

The site does **not** use `jekyll-sitemap` despite the Gemfile listing — it's not in the `plugins:` array in [_config.yml](_config.yml). [sitemap.xml](sitemap.xml) is a manual sitemap *index* pointing at:

- [sitemap-main.xml](sitemap-main.xml) — pages, posts, projects, plus URLs from `extra_sitemap_urls:` in `_config.yml`
- `/<repo>/sitemap.xml` — one per *separate* Pages site in another repo that ships its own sitemap (atcoder, iki, leetcode, …). Every repo with Pages on serves at `zeikar.dev/<repo>/`

If a new sub-Pages site lands under zeikar.dev, add its sitemap to both [sitemap.xml](sitemap.xml) and [robots.txt](robots.txt). A single-page one can skip its own sitemap, since its root joins sitemap-main through its project's `demo_url`. A URL that a sub-sitemap already lists stays out of `extra_sitemap_urls`. javascript-30 is the one sub-site left out on purpose: its day pages are a course's exercises, near-identical to thousands of other forks, so they carry `noindex` and have no sitemap.

### Project ordering

The curated display order ("listed here by preference") is [_data/project_order.yml](_data/project_order.yml), one project file name per line. [_plugins/project_order.rb](_plugins/project_order.rb) sorts `site.projects` by it at `post_read`, so the home page and [sitemap-main.xml](sitemap-main.xml) loop over `site.projects` unsorted; a project missing from the list goes last with a build warning. `gadget_no` is the UNIT number by build order and never changes. A new project needs a line in the list and a `gadget_no`, plus `tagline:` and `date:` (the repo's creation date): a collection doc without a date gets the build time, which jekyll-seo-tag then publishes as `datePublished` on every deploy. Front-matter dates are KST calendar dates (`timezone: Asia/Seoul` in [_config.yml](_config.yml)), so today's date is safe; a date after today is skipped until the first deploy on or after that date, and the deploy workflow's daily cron is set for just after midnight KST, so a post dated ahead publishes itself on that day. GitHub runs that cron hours late (14 to 16 hours in December 2026), so when a dated post should be up early in its day, run the workflow by hand (`gh workflow run pages.yml`). A project's sitemap `<lastmod>` appears only when it sets `last_modified_at`. If `demo_url` is on `zeikar.dev`, it auto-joins the sitemap — don't also list it in `extra_sitemap_urls`.

Home lists every project on purpose: the resume's Independent Work is the curated short list, so don't split home into featured and the rest.

### Motion is page-scoped scripts

Home, About and the 404 load their own script after [assets/js/main.js](assets/js/main.js)'s site-wide one. Home's hero has a bench where every project's tape drops in by `gadget_no` and can be thrown: [index.html](index.html) renders the tapes with Liquid, and [assets/js/bench.js](assets/js/bench.js) runs them on Matter.js 0.20.0, committed as [assets/js/matter.min.js](assets/js/matter.min.js). It can't live in a `vendor/` folder: `.gitignore` drops every `vendor/` for Bundler. The bench is a toy copy of the catalogue, so it stays `aria-hidden` and out of the tab order, and a `<noscript>` style hides it when scripts are off. The `>_<` logo on About and the 404 looks toward the mouse and flinches when poked ([assets/js/face.js](assets/js/face.js), CSS in [_sass/_about.scss](_sass/_about.scss)). A bench tape that lands upside down stays put: making it hop to flip itself was tried and removed as awkward. A `>_` command palette (jump to a unit, search posts) was also turned down.

Site-wide, navigation is a cross-document view transition ([_sass/_layout.scss](_sass/_layout.scss)). A project page's title tape always carries `view-transition-name: unit-title`, and main.js gives the same name to the tape that was clicked (bench, card, post row, a post's unit card), so it grows into the title; back on home, the title flies into its card. Only one element per page may hold a name, or the transition is skipped, so never give it to a tape statically outside the project title. All of this honours `prefers-reduced-motion`: the bench shows the pile already settled and the transitions are off. Blog posts and the resume stay still.

### Lab members are drawn characters

The site's drawings star five original characters, No. 001 Zeikar (the owner) to No. 005 ChatGPT; desk No. 006 is the open one (About's members line and the console note). Their looks, personalities, accent colours and the drawing style are in [_art/lab-members/README.md](_art/lab-members/README.md), beside their design sheets; read it before drawing anything new. Jekyll skips `_` folders, so the sheets' webp copies in [assets/images/lab/sheets/](assets/images/lab/sheets/) are what About opens in a dialog when a portrait is clicked ([assets/js/sheets.js](assets/js/sheets.js)); a redrawn sheet updates both. The README's banner of the five busts is rendered from [_art/readme/banner.html](_art/readme/banner.html), so a redrawn bust re-renders it (steps in that file), and the GitHub profile README (zeikar/zeikar) shows a copy of the same pair. Four-panel comics with the members go to Threads (@zeikar.dev, in Korean), not the site; their sources are in [_art/comics/](_art/comics/), and the first one's page says how they're made.

Every drawing is a `.doodle` ([_sass/_doodle.scss](_sass/_doodle.scss)): a webp in [assets/images/lab/](assets/images/lab/) on pure white, so `mix-blend-mode: multiply` drops it onto the page in light; in dark it becomes a tilted paper slip with a tape strip, and print hides it. The blend sits on the wrapper, so a placement may move it with a transform, but its nearest stacking context needs a painted background (Home's hero paints `var(--bg)` for this). Each is decorative (`aria-hidden`, `alt=""`) with explicit width and height matching the file, and lazy-loaded unless it's in the first screen on every width.

Fixed placements: No. 001 printing a tape in Home's hero, in seiza beside About's greeting, panicking on the 404; About's member cards; No. 002 writing beside the Blog index intro; and the footer's No. 003 (a page with `footer_doodle: false` drops it, as both resumes do). A page shows at most its own drawing plus the footer's (About's member cards excepted), always in a margin, never between paragraphs or cards, so a new drawing replaces one or joins the project set instead of taking a new spot. Project pages and blog posts get one from a set of thirteen in [_includes/project-doodle.html](_includes/project-doodle.html), picked at random on every visit by an inline script before the lazy image is fetched (without scripts, `gadget_no` modulo 13, or a post's title length); a new one means a new `when` there, with the loop's range and the modulus following the set's size. It sits in its own grid row after the layout, because the sticky side column would cover it (a post moves its comments into that row, so the drawing sits beside them, level with their foot, instead of adding height below); No. 001 peeking hangs on the footer's top rule instead (a post's shallower bottom padding gives it its own offset). Clicked, a drawing marked `data-talk` talks: the project drawing, About's seiza, the Blog index's, the 404's and the footer's, but not Home's hero, where a click is a poke (below), nor About's member cards, which open their sheets. main.js shows the next of its three lines in an inked speech bubble with its tail at her head (beside the peeking one, which CSS places), the member's colour run under the words as a highlighter (none for the flask), while the label maker prints the unit's title on a tape (on a post, its first unit's, or "Lab note"); each drawing sends `easter_egg` on its first click of a page view. The lines live in [_data/doodle_lines.yml](_data/doodle_lines.yml), keyed by file name, which the layout prints into the page as JSON for main.js; a new talking drawing gets lines there too, plus a `tip` (the empty spot beside the head the tail points at, as fractions of the image) and `side: left` when the bubble should open leftward; main.js slides the bubble along its tail to keep it on screen. A redrawn image needs its `tip` measured again. Keep them short (a bubble wraps to two lines at most on a phone) and in character. The night drawing (No. 001 asleep) and the Santa one stay out of the set, so they only ever show in Home's hero.

Each drawing gets a small tilt and nudge from [_includes/doodle-jitter.html](_includes/doodle-jitter.html) (`--jt`, `--jx`, `--jy`, read as the individual `rotate` and `translate` properties), seeded by the page and a per-drawing `salt`, so a page always gets the same tilt with no script and no layout shift. A placement that sets its own `translate` adds `var(--jx)` / `var(--jy)` to it (the 404's does); Home's hero uses a fixed tilt that turns her away from the headline.

Home's hero hides two secrets and a seasonal look in [index.html](index.html) and [assets/js/main.js](assets/js/main.js): a poke on No. 001 makes her flinch, and three within two seconds swap in the panicking drawing for 1.5s (no shake or knock under reduced motion), and so does a bench tape thrown into her face or body: [assets/js/bench.js](assets/js/bench.js) watches a tape for 2.5s after it leaves the hand and, if it reaches her fast enough, sends a cancelable `hit` event on the figure; main.js cancels it when she reacts (the panic and a harder knock of the whole figure away from the throw), and only then does the tape bounce off. The pile settling against her feet never counts. From 02:00 to 04:59 local time an inline script shows her asleep instead, picking the src before anything is fetched (asleep, she ignores pokes and hits). The same script dresses her in a Santa suit from December 1 to 25 (night still wins), and she panics in it too, her hat knocked off (`no-001-santa-panicking.webp`); it's the one drawing with a second highlighter colour, red on the suit, as a seasonal exception. Each sends `easter_egg`; night and xmas only at ≥1000px, where the hero figure shows, so phones never report them. The day drawing's size is its `<img>` width and height plus its `<noscript>` copy, and the night, Santa and both panic sizes live in `data-*-size` attributes beside their srcs, so a redrawn image updates them there. main.js also prints a `(>_<)` recruiting note for desk No. 006 in the DevTools console, on every page but the resumes.

### Colours are tokens, in two themes

Every colour comes from the custom properties in [_sass/_tokens.scss](_sass/_tokens.scss), which a dark block redefines (screen only, so a printed resume stays black on white). The members' accents live there too (`--member-001` … `005`, 001's being `--brand`): selected text is run over with one of them as a highlighter, picked per page in the layout (`data-hl` on `<html>`, seeded so a reload keeps it), except on a page with `footer_doodle: false` (both resumes). The site follows the system unless the header's theme toggle (the nav's last item; a labelled row in the phone menu) picked the other theme: the choice lives in `localStorage.theme` and on `<html data-theme>`, set by an inline script in the head before the stylesheet paints, and picking the system's own theme clears it. Every dark rule goes through the `theme.dark` mixin in [_sass/_theme.scss](_sass/_theme.scss), never a bare `prefers-color-scheme` query, or the toggle can't reach it; it keeps a dark rule's specificity as low as the old media query, so later placement rules still win. A literal colour in a partial breaks one of the two themes, so text on an ink or brand fill uses `--on-solid`, and a tint of ink is `color-mix(in srgb, var(--ink) N%, transparent)`. In dark, the black label tape becomes white tape with black letters. Code blocks stay dark in both themes. Giscus starts in the theme the page shows (`preferred_color_scheme` when there's no choice) and main.js re-themes its iframe on toggle.

### Manifest needs empty Jekyll front matter

[assets/images/site.webmanifest](assets/images/site.webmanifest) starts with `---` / `---` so Jekyll runs Liquid on it. Without that, `{{ site.title }}` ships as a literal string. The IDE will flag the file as invalid JSON — that's expected; Jekyll strips the front matter at build time.

## Content tone

Home and About copy is playful and confident. The humour is a mad scientist's lab with an otaku streak: a nod to Steins;Gate's Future Gadget Lab (gadgets numbered like lab equipment, grand names for small tools), the GitHub bio's "Ideas → Reality. Always shipping (•̀ᴗ•́)و", the `(>_<)` logo (a terminal prompt `>_` that one `<` turns into a face) and the cosmic address on About, which its "Response time" row pays off (one physics disclaimer is the joke; don't add a privacy one, since the site really runs GA). Keep Steins;Gate a nod, not a copy: no "Future Gadget" wording. No jokes about projects failing, being abandoned or not working. Resume pages stay professional as deliberate contrast. Don't carry resume tone into home/about, or vice versa.

A project is written up in four places, each for a different reader:

- **The app itself** (its own site): someone who came to do the task. How to use it, examples, honest limits; its title targets the task search ("Na'vi translator").
- **Project page** (`/projects/<name>/`): a lab visitor or an AI search answer. What it does and why it can be trusted, the technical points only as far as a user cares, linking to the app and the posts.
- **Blog post**: a developer. The build story: the problem, what was tried, what failed, the numbers. Dated, so never updated for a new feature; that gets a new post.
- **README**: a developer on GitHub. Running, deploying, architecture, limits, licences.

A post needn't be about a project: an essay or thought experiment (the Genshin-lore-as-machine-learning post) is fine, with no `unit`, in the same plain voice, its claims sourced like any other post's.

When a feature changes, the app, the README and the project page change with it. Depth lives in one place and the others link to it, since a copy goes stale.

A project page is read long after it's written, so leave out what the next release changes: version numbers, and counts of features, samples, tests or files ("ten motions", "450 test files"). Name a few examples instead, or link to where the current number lives. A measurement from a past experiment doesn't go stale, and a limit the user runs into is worth knowing, so both can stay.

Project pages have no shared template. Open with a paragraph that says what the thing is, then build sections around what that project does, with project-specific headings and details checked against the source repo. Each `##` heading is also an entry in the page's sticky contents list beside the text, which appears once a page has two. The old Overview / Key Features / Challenges / What I Learned / Impact skeleton is retired. `description` is both the card text and the hero summary; `tagline` is a short search title that says what the thing is (keep `title — tagline` near 60 characters), shown nowhere on the page. The card shows the first 6 `tech_stack` items, listed without version numbers. Link sibling projects as `/projects/<name>/`. Iki's copy anywhere (its page, the resume, About, cross-references from Charivo or LiveClaw) leads with a 2D rig engine whose headline strength is AI rigging; the Live2D comparison stays brief. The resume's Independent Work blurbs paraphrase project descriptions, so when a description's facts change, update `resume.html` and `resume-ko.html` too.

In `.html` page bodies, HTML-escape angle brackets in copy: `(&gt;_&lt;)`, not `(>_<)`. Kramdown only processes `.md`, but the HTML parser can still misread a bare `<`.

Blog post titles say plainly what the post is about, so a reader or a search knows the subject from the title alone; the story angle goes in the subtitle. When a post retells what the author told Claude in a session, paraphrase it in the post's voice instead of quoting the chat line as typed (ㅋㅋ and chat spelling read as unpolished).
