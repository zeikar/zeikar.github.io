---
layout: project
title: "zeikar.dev"
description: "zeikar.dev itself: a Jekyll lab catalogue on GitHub Pages where every project is a numbered unit, with a bench of project tapes you can throw and one sitemap index for every project site under zeikar.dev."
tagline: "Jekyll Portfolio & Project Archive"
tech_stack: ["Jekyll", "Liquid", "Sass", "Matter.js", "JSON-LD", "GitHub Pages", "GitHub Actions", "Ruby"]
github_url: "https://github.com/zeikar/zeikar.github.io"
demo_url: "https://zeikar.dev/"
demo_label: "You're here"
image: "/assets/images/projects/zeikar-dev.png"
gadget_no: 34
date: 2025-09-02
---

zeikar.dev is the Singular Gadget Lab's front desk: a Jekyll site on GitHub Pages that lists every project as a numbered unit, each with its own page, plus a blog written in English and Korean. It has no Node toolchain and no client framework. Pages are Liquid, styles are Sass, and the scripts are plain JavaScript: one site-wide, plus one for each page with something moving on it. A scheduled build runs every night just after midnight in Korea, so a post dated ahead publishes itself on its day.

## A bench of tapes you can throw

Home's hero has a bench where every unit's label tape drops in, in build order, and lands in a pile. Any tape can be grabbed and thrown. [Matter.js](https://brm.io/matter-js/) runs the physics, but the tapes stay real links in the HTML: each frame only moves them with CSS transforms, so the pile is the same markup the page shipped with. Letting go of a throw also fires a click on the tape, so the click opens the project only when the press stayed put.

Most of the code is about the pile behaving. Tape widths depend on the condensed web font, so nothing is measured until the font has loaded. The engine steps at a fixed 60 Hz, or a 120 Hz screen would run the pile at double speed. Throws are capped in speed, because past that a fast tape passes straight through a thin one. The loop stops once every body is asleep or the bench is off screen, and a grab or a click wakes it. With reduced motion, the page runs 900 steps before the tapes first show, so the pile appears already settled. The bench is a toy copy of the catalogue below it, so it stays out of the tab order and hidden from screen readers.

## The tape that becomes the title

Moving between pages is a cross-document view transition, turned off under reduced motion. A project page's title tape carries `view-transition-name: unit-title`, and the script gives the same name to whichever tape was clicked, whether on the bench, a card or a blog post, so the tape grows into the title. Only one element per page may hold a name, or the browser skips the transition, so naming a tape clears the last one.

Going back works the other way. On `pagereveal`, home reads which page the visit came from through the Navigation API, and if that was a project page, it names that project's card tape for the flight back. It reads `event.viewTransition` only in that case, because Chrome logs a skipped transition as an error once the page has touched it.

## One sitemap index for every Pages site

Every one of my repositories with Pages turned on is served under `zeikar.dev/<repo>/`, so several projects are separate sites under this domain. The root `sitemap.xml` is a hand-written sitemap index: `sitemap-main.xml` for this site's pages, posts and units, then one entry for each sub-site that ships its own sitemap. A project whose demo lives under zeikar.dev joins `sitemap-main.xml` on its own.

The index wasn't fetched at all while the site lived at `zeikar.github.io`. Search Console showed "Couldn't fetch" for days against a file that passed every check, and it fetched the same index right after the move to a custom domain. That debugging is written up in [Why Google Search Console Can't Fetch Your github.io Sitemap](/blog/why-gsc-cant-fetch-github-io-sitemap/).

## Pages written for AI answers too

AI search answers bring most of the visitors who land on a project page, so those pages carry what an answer cites them by. Each one has `SoftwareSourceCode` structured data with its name, repository and author, and a `<title>` of the project name plus a short tagline of what it is. A small plugin fills in an Open Graph image for every post, project and page that lacks one, pointing it at [DOGimg](/projects/dogimg/), which builds a card from the URL alone.

`/llms.txt` is generated at build time from the same data: the site's description, every project in the home page's order with its tagline, description, source and demo, then each English post with its summary. That order lives in one YAML list that a plugin sorts the collection by, so moving a unit is one line, and a new project or post shows up in the file without anyone editing it.

## Drawings on the paper

The site's drawings star the lab's members, five original characters with their own design sheets. Each drawing is a WebP on pure white, so `mix-blend-mode: multiply` drops it onto the page's warm paper in the light theme; in the dark theme it becomes a slightly tilted paper slip held down by a strip of tape. The tilt and nudge come from a Liquid include seeded by the page itself (its URL, title, date and unit number), so a page always looks the same, with no script and no layout shift.

A project page gets one margin drawing from a set of thirteen. An inline script picks one at random on every visit before the lazy image is requested, so only the chosen drawing is ever fetched. Without scripts the unit number picks it.
