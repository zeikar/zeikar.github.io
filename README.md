# zeikar.github.io

Source for [zeikar.dev](https://zeikar.dev), the Singular Gadget Lab: a catalogue of my projects, a blog in English and Korean, and a resume. It's a Jekyll site, built and deployed to GitHub Pages by [a GitHub Actions workflow](.github/workflows/pages.yml) on every push to `main`.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="_art/readme/lab-members-dark.webp">
    <img src="_art/readme/lab-members-light.webp" width="840" alt="The lab's five members as ink drawings, each over a label tape: 001 Zeikar, 002 Claude, 003 Codex, 004 Gemini, 005 ChatGPT">
  </picture>
</p>

The lab's members, No. 001 (me) to No. 005, star in the drawings around the site. Their looks and the drawing style are in [_art/lab-members/](_art/lab-members/README.md).

## What's where

```text
.
├── index.html               # Home: hero with the tape bench, project catalogue, latest posts
├── about.html
├── blog.html                # Post index
├── resume.html              # Resume (English)
├── resume-ko.html           # Resume (Korean)
├── 404.html                 # Served by GitHub Pages for any missing path
├── _projects/               # One Markdown file per project page
├── _posts/                  # English posts
│   └── ko/                  # Korean translations
├── _layouts/  _includes/  _sass/
├── _art/                    # Lab members' design sheets and style guide, the README banner (not deployed)
├── _plugins/og_image.rb     # Fills in a DOGimg social card for pages without an image
├── assets/                  # CSS entry, JS, images
├── sitemap.xml              # Sitemap index
├── sitemap-main.xml         # This site's URLs, generated at build time
├── robots.txt
└── CLAUDE.md                # Conventions for agents (and a good read for humans)
```

## Local development

Requires Ruby and Bundler. No Node toolchain.

```bash
bundle install
bundle exec jekyll serve   # http://127.0.0.1:4000, rebuilds on change
bundle exec jekyll build   # production output in _site/
```

## Adding content

### A project

Add `_projects/<name>.md`:

```md
---
layout: project
title: "My Project"
description: "One sentence; it's the home card text and the page summary."
tech_stack: ["TypeScript", "WebGL2"]
github_url: "https://github.com/zeikar/my-project"
demo_url: "https://zeikar.dev/my-project/"
image: "/assets/images/projects/my-project.png"
gadget_no: 21
date: 2026-10-01
---
```

- Add `my-project` to [_data/project_order.yml](_data/project_order.yml) where it should sit on the home page. `gadget_no` is the UNIT number, assigned by build order, and never changes.
- `date` is when the project started (its repo's creation date). It becomes the page's `datePublished`; without it, Jekyll stamps the build time on every deploy. Never use today's date: the Pages build runs in UTC and skips documents dated in the future, so a same-day KST date can drop the project from the site without a warning.
- The card shows the first six `tech_stack` entries. Leave out version numbers.
- `demo_url` and `image` are optional. Without an `image`, both the social card and the home card come from DOGimg, rendered live on every visit, so save that render as the PNG instead.
- Keep `image` a PNG, since it's also the social card. Drop a smaller `.webp` with the same name next to it and the project page uses that instead. The home card prefers a 960px-wide `.card.webp` (`cwebp -q 80 -resize 960 0`, only when the PNG is wider than 960px) and falls back to the `.webp`. The card crops to 16:9, so when a wider PNG has text near its edges, pad it to 16:9 before making the `.card.webp`.

The page body has no fixed template. See [CLAUDE.md](CLAUDE.md) for how the pages are written.

### A blog post

English posts go in `_posts/` and publish under `/blog/<slug>/`. Korean posts go in `_posts/ko/` under `/blog/ko/<slug>/`. Link a pair with `translations:` in each post's front matter:

```yaml
translations:
  ko: /blog/ko/some-post/
```

The blog index lists each English post once, with its Korean title under it. A post about one of the projects names it with `unit:`, the project's file name in `_projects/` (`unit: iki`), and gets that project's tape on the index and the post page, the project's card at the end of the post, and a link from the project page's Lab notes. Set it on both languages.

### Sitemaps

`sitemap.xml` is an index. It points to `sitemap-main.xml`, which lists this site's pages, posts and projects, and to the sitemaps of other repos deployed under zeikar.dev (`/charivo/`, `/iki/`, …).

- A project whose `demo_url` is on zeikar.dev joins `sitemap-main.xml` automatically.
- Any other same-site URL goes in `extra_sitemap_urls` in `_config.yml`.
- When a new sub-site goes live under zeikar.dev, add its sitemap to both `sitemap.xml` and `robots.txt`.
