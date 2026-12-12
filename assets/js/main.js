// GA4 events (gtag only loads in production builds, so this is a no-op locally).
const track = (name, params) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }
};

// A click that leaves for another page in this tab unloads the page before
// gtag's batch goes out, so the event would never arrive. It waits in
// sessionStorage with the page it leads to, and that page sends it (so its
// page_location is the destination; page_referrer and placement say where
// the click was). A tab makes one navigation at a time, so a new click
// replaces the entry, and a page that isn't the destination (the navigation
// was abandoned, or an alt-click downloaded the link) drops it. A
// modifier-click opens a new tab and keeps this page, so it sends right away.
const PENDING_KEY = 'ga_pending';

const pagePath = (url) => url.pathname.replace(/\/$/, '');

const trackOnLeave = (event, href, name, params) => {
  if (typeof window.gtag !== 'function') {
    return;
  }
  const dest = new URL(href, location.href);
  // Another site's /projects/ path isn't one of these units.
  if (dest.origin !== location.origin) {
    return;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey) {
    track(name, params);
    return;
  }
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ path: pagePath(dest), name, params }));
  } catch (e) {
    // Storage blocked: sending now is the only chance, even if unload drops it.
    track(name, params);
  }
};

try {
  const raw = sessionStorage.getItem(PENDING_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  const pending = raw && JSON.parse(raw);
  if (pending && pending.path === pagePath(location)) {
    track(pending.name, pending.params);
  }
} catch (e) {
  // Storage blocked or a garbled entry: nothing can be sent from it.
  console.warn('ga_pending:', e);
}

// Where a link to a project page sits, for project_open's placement.
const projectPlacement = (el) => {
  if (el.closest('.bench')) return 'bench';
  if (el.closest('.post-unit')) return 'post_unit';
  if (el.closest('.post-meta')) return 'post_meta';
  if (el.closest('.post-row')) return 'post_row';
  if (el.closest('.project-card')) return 'card';
  return 'other';
};

const projectSlug = (href) => {
  const match = href && new URL(href, location.href).pathname.match(/^\/projects\/([^/]+)\/?$/);
  return match ? match[1] : null;
};

// Demo and source links carry data-track (_layouts/project.html,
// _includes/project-card.html). They open in a new tab, so the page stays
// and the event has time to send.
document.addEventListener('click', (event) => {
  const el = event.target instanceof Element ? event.target : null;
  const link = el && el.closest('a[data-track]');
  if (link) {
    track('project_link', {
      project: link.dataset.project,
      link_type: link.dataset.track,
      placement: link.dataset.placement,
    });
  }
  const translation = el && el.closest('.post-translation-link');
  if (translation) {
    trackOnLeave(event, translation.getAttribute('href'), 'language_switch', { to_lang: translation.getAttribute('hreflang') });
  }
});

// Cross-page tape (view transition, _layout.scss): the tape that was clicked
// carries view-transition-name: unit-title, so the project page's title tape
// grows out of it. Only one element may hold a name, so naming one clears the
// last. Outside DOMContentLoaded: pagereveal can fire before it.
let namedTape = null;

const nameTape = (tape) => {
  if (namedTape) {
    namedTape.style.viewTransitionName = '';
  }
  namedTape = tape || null;
  if (namedTape) {
    namedTape.style.viewTransitionName = 'unit-title';
  }
};

document.addEventListener('click', (event) => {
  // A thrown bench tape cancels its click.
  if (event.defaultPrevented) {
    return;
  }
  const link = event.target instanceof Element ? event.target.closest('a[href*="/projects/"]') : null;
  const slug = link && projectSlug(link.getAttribute('href'));
  if (slug) {
    trackOnLeave(event, link.getAttribute('href'), 'project_open', { project: slug, placement: projectPlacement(link) });
  }
  // A modifier opens a new tab, which runs no transition.
  if (event.metaKey || event.ctrlKey || event.shiftKey) {
    return;
  }
  if (link) {
    nameTape(link.classList.contains('tape') ? link : link.querySelector('.tape'));
  }
});

// Back from a page restored from the back/forward cache, nothing is mid-flight.
window.addEventListener('pageshow', () => nameTape(null));

// Coming back from a project page, its title tape flies back into its card.
// Only that case reads event.viewTransition: Chrome reports a transition it
// skipped as an error once the page has touched it.
window.addEventListener('pagereveal', (event) => {
  const from = window.navigation && window.navigation.activation && window.navigation.activation.from;
  const match = from && from.url && new URL(from.url).pathname.match(/^\/projects\/([^/]+)\/$/);
  const card = match && document.getElementById(`unit-${match[1]}`);
  const transition = card && event.viewTransition;
  if (transition) {
    nameTape(card.querySelector('.project-name .tape'));
    transition.finished.finally(() => nameTape(null));
  }
});

// Theme: the system's unless the header toggle picked one, stored as
// localStorage.theme and mirrored on <html data-theme> (the inline script in
// the layout sets it before first paint). Picking the system's own theme
// clears the choice, so the site follows the system again.
const THEME_KEY = 'theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const systemTheme = () => (darkQuery.matches ? 'dark' : 'light');
const chosenTheme = () => document.documentElement.dataset.theme || null;
const shownTheme = () => chosenTheme() || systemTheme();

// Giscus's iframe themes itself; with no choice it keeps following the system.
const giscusTheme = () => chosenTheme() || 'preferred_color_scheme';

const syncTheme = () => {
  const shown = shownTheme();
  const choice = chosenTheme();
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.content = choice ? meta.dataset[choice] : meta.dataset[meta.media.includes('dark') ? 'dark' : 'light'];
  });
  const button = document.querySelector('.theme-toggle');
  if (button) {
    button.setAttribute('aria-label', shown === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  const giscus = document.querySelector('iframe.giscus-frame');
  if (giscus) {
    giscus.contentWindow.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, 'https://giscus.app');
  }
};

const setTheme = (theme) => {
  const root = document.documentElement;
  try {
    if (theme === systemTheme()) {
      localStorage.removeItem(THEME_KEY);
    } else {
      localStorage.setItem(THEME_KEY, theme);
    }
  } catch (e) {
    // Storage blocked: the choice still holds for this page.
  }
  if (theme === systemTheme()) {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
  syncTheme();
};

darkQuery.addEventListener('change', syncTheme);

// Giscus loads its iframe only when the comments scroll into view, so a
// toggle before that never reaches it. Its first message means it's ready;
// send the current theme then.
let giscusSynced = false;
window.addEventListener('message', (event) => {
  if (giscusSynced || event.origin !== 'https://giscus.app') return;
  giscusSynced = true;
  syncTheme();
});

document.addEventListener('DOMContentLoaded', () => {
  const themeButton = document.querySelector('.theme-toggle');
  if (themeButton) {
    syncTheme();
    themeButton.addEventListener('click', () => {
      const next = shownTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      track('theme_toggle', { to_theme: next });
    });
  }

  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    const closeNav = () => {
      navToggle.setAttribute('aria-expanded', 'false');
      primaryNav.classList.remove('is-open');
    };

    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav.classList.toggle('is-open', !expanded);
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      if (!primaryNav.contains(target) && !navToggle.contains(target)) {
        closeNav();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !primaryNav.classList.contains('is-open')) {
        return;
      }

      closeNav();
      navToggle.focus();
    });
  }

  const resumeName = document.querySelector('[data-resume-name]');

  if (resumeName) {
    const defaultName = resumeName.textContent;
    const defaultTitle = document.title;

    const applyName = () => {
      const name = (new URLSearchParams(window.location.hash.slice(1)).get('name') || '').trim();
      resumeName.textContent = name || defaultName;
    };

    applyName();
    // Typing #name=… into the address bar of an open page doesn't reload it.
    window.addEventListener('hashchange', applyName);

    // Chrome and Safari use the document title as the Save-as-PDF file name.
    window.addEventListener('beforeprint', () => {
      document.title = `${resumeName.textContent}_${resumeName.dataset.pdfTitle}`;
    });
    window.addEventListener('afterprint', () => {
      document.title = defaultTitle;
    });
  }

  document.querySelectorAll('[data-print]').forEach((button) => {
    button.addEventListener('click', () => {
      track('resume_print', { lang: document.documentElement.lang });
      window.print();
    });
  });

  // Project and post pages: mark the section being read in the sticky
  // contents list (_includes/toc.html).
  const tocLinks = Array.from(document.querySelectorAll('.toc a'));

  if (tocLinks.length > 0) {
    const headings = tocLinks.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
    let queued = false;
    // A clicked (or linked-to) entry stays marked until the reader scrolls on
    // their own: a short last section never reaches the line that picks one.
    let pinned = tocLinks.findIndex((link) => link.hash === window.location.hash);

    const markCurrent = () => {
      queued = false;
      // The last heading past the top third of the window, or the last one
      // once the page bottoms out, since a short final section never gets there.
      const line = window.innerHeight / 3;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = -1;
      headings.forEach((heading, i) => {
        if (heading && heading.getBoundingClientRect().top <= line) {
          current = i;
        }
      });
      if (atBottom) {
        current = headings.length - 1;
      }
      if (pinned >= 0) {
        current = pinned;
      }

      tocLinks.forEach((link, i) => {
        if (i === current) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    window.addEventListener('scroll', () => {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(markCurrent);
      }
    }, { passive: true });

    tocLinks.forEach((link, i) => {
      link.addEventListener('click', () => {
        pinned = i;
        markCurrent();
      });
    });
    ['wheel', 'touchstart', 'keydown'].forEach((type) => {
      window.addEventListener(type, () => {
        pinned = -1;
      }, { passive: true });
    });
    markCurrent();
  }

  // "Back to projects" is Back when the page before this one was home: home
  // returns as it was left (scroll, the bench) and the title tape flies back
  // into its card, which a fresh load of /#unit-… doesn't do. Otherwise
  // (a direct visit, a new tab) the link goes to the card.
  const backLink = document.querySelector('.back-link');

  const homeBehind = () => {
    const isHome = (url) => {
      const parsed = new URL(url, window.location.href);
      return parsed.origin === window.location.origin && parsed.pathname === '/';
    };

    if (window.navigation && typeof window.navigation.entries === 'function') {
      const entries = window.navigation.entries();
      // Step over this page's own #section entries from the contents list.
      for (let i = window.navigation.currentEntry.index - 1; i >= 0; i -= 1) {
        if (new URL(entries[i].url).pathname !== window.location.pathname) {
          const key = entries[i].key;
          return isHome(entries[i].url) ? () => window.navigation.traverseTo(key) : null;
        }
      }
      return null;
    }

    // No Navigation API: trust the referrer, unless a #section hop on this
    // page sits between it and here.
    if (document.referrer && isHome(document.referrer) && !window.location.hash && window.history.length > 1) {
      return () => window.history.back();
    }
    return null;
  };

  if (backLink) {
    backLink.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const goBack = homeBehind();
      if (goBack) {
        event.preventDefault();
        goBack();
      }
    });
  }

  const interactiveSelector = 'a, button, input, textarea, select, label';
  const projectCards = document.querySelectorAll('.project-card[data-project-url]');

  projectCards.forEach((card) => {
    const url = card.getAttribute('data-project-url');
    if (!url) {
      return;
    }

    // Mouse convenience only: keyboard and screen-reader users get the card's
    // title link, so the card itself is not a focusable control.
    card.addEventListener('click', (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest(interactiveSelector)) {
        return;
      }

      // A drag that selected some of the card's text isn't a click on it.
      if (String(window.getSelection())) {
        return;
      }

      trackOnLeave(event, url, 'project_open', { project: projectSlug(url), placement: projectPlacement(card) });

      // Cmd/Ctrl/Shift-click opens a new tab, as it would on a real link.
      if (event.metaKey || event.ctrlKey || event.shiftKey) {
        window.open(url, '_blank', 'noopener');
        return;
      }

      nameTape(card.querySelector('.project-name .tape'));
      window.location.href = url;
    });
  });
});

// Secrets in Home's hero (index.html): poke No. 001 and she flinches;
// poke her three times in two seconds, or hit her with a thrown bench tape
// (bench.js sends a "hit" event on the figure), and she panics for a moment;
// between 02:00 and 04:59 she's asleep, and from December 1 to 25 she
// wears a Santa suit (the inline script there picked the drawing). Only a visible figure counts, so a phone, which
// hides her, never reports the night or Santa one.
document.addEventListener('DOMContentLoaded', () => {
  const figure = document.querySelector('.hero-figure');
  const img = figure && figure.querySelector('img[src]');
  if (!img || getComputedStyle(figure).display === 'none') {
    return;
  }

  if (figure.classList.contains('is-asleep')) {
    track('easter_egg', { egg: 'night' });
  } else if (figure.classList.contains('is-santa')) {
    track('easter_egg', { egg: 'xmas' });
  }

  // In December she panics in the Santa suit too, the hat knocked off.
  const santa = figure.classList.contains('is-santa');
  const panicSrc = santa ? img.dataset.santaPanic : img.dataset.panic;
  const panicSize = santa ? img.dataset.santaPanicSize : img.dataset.panicSize;
  const restingSrc = img.getAttribute('src');
  const restingSize = [img.getAttribute('width'), img.getAttribute('height')];
  let pokes = [];
  let panicking = false;

  // Asleep, she sleeps through both.
  const calm = () => panicking || figure.classList.contains('is-asleep');

  const panic = (egg, jolt) => {
    panicking = true;
    [img.width, img.height] = panicSize.split(' ').map(Number);
    img.src = panicSrc;
    figure.classList.add(jolt);
    track('easter_egg', { egg });
    setTimeout(() => {
      img.src = restingSrc;
      [img.width, img.height] = restingSize;
      figure.classList.remove(jolt);
      panicking = false;
    }, 1500);
  };

  img.addEventListener('click', () => {
    if (calm()) {
      return;
    }
    const now = Date.now();
    pokes = pokes.filter((t) => now - t < 2000).concat(now);
    if (pokes.length === 1) {
      // Fetch the panicking face early so the swap doesn't flash blank.
      new Image().src = panicSrc;
    }
    if (pokes.length < 3) {
      // A poke short of the third only makes her flinch; restarting the
      // class replays it on a quick second one.
      figure.classList.remove('is-flinching');
      void figure.offsetWidth;
      figure.classList.add('is-flinching');
      return;
    }
    pokes = [];
    figure.classList.remove('is-flinching');
    panic('poke', 'is-poked');
  });

  // A throw starts with a grab, so fetch the panicking face then (asleep,
  // she won't need it).
  const bench = document.querySelector('[data-bench]');
  if (bench && !figure.classList.contains('is-asleep')) {
    bench.addEventListener('pointerdown', () => { new Image().src = panicSrc; }, { once: true });
  }

  // A tape flung from the left knocks her to the right, and the other way.
  // Cancelling it tells bench.js she felt it, so the tape bounces off.
  figure.addEventListener('hit', (event) => {
    if (calm()) {
      return;
    }
    event.preventDefault();
    figure.style.setProperty('--hit-dir', event.detail.dir < 0 ? -1 : 1);
    panic('hit', 'is-hit');
  });
});

// A drawing marked data-talk talks when clicked: a speech bubble with its
// tail at the head, the member's colour run under the words, the next of its
// three lines on each click. Keyed by drawing, since a project page or post
// picks its margin one at random (_includes/project-doodle.html); the label
// maker prints the unit's title on a tape instead. Home's hero isn't one: a
// click there is a poke.
// Each drawing's lines live in _data/doodle_lines.yml, which the layout
// prints into #doodle-lines.
let doodleLines = null;
function linesFor(file) {
  if (!doodleLines) {
    const data = document.getElementById('doodle-lines');
    doodleLines = data ? JSON.parse(data.textContent) : {};
  }
  return doodleLines[file];
}

// Puts a bubble's tail on the spot beside the head: `tip`, as fractions of
// the image. The bubble opens rightward from it, or leftward with `side:
// left`, and slides along its tail rather than run off the screen. The tail
// is 0.9rem by 0.75rem, its point 0.135rem in (_doodle.scss).
function pointAt(says, doodle, img, [fx, fy], side) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const x = img.offsetLeft + fx * img.offsetWidth;
  const y = img.offsetTop + fy * img.offsetHeight;
  // A wrapped line leaves the box at its max width; shrink it to the words.
  const spare = says.clientWidth - says.firstChild.offsetWidth - 1.6 * rem;
  if (spare > 1) {
    says.style.width = `${Math.ceil(says.offsetWidth - spare) + 1}px`;
  }
  const width = says.offsetWidth;
  const inset = 1.135 * rem;
  const toLeft = side === 'left';
  let left = toLeft ? x + inset - width : x - inset;
  const place = () => {
    says.style.left = `${left}px`;
    says.style.setProperty('--says-tail', `${x - left - (toLeft ? 0.765 : 0.135) * rem}px`);
  };
  says.classList.toggle('doodle-says-left', toLeft);
  says.style.bottom = `${doodle.clientHeight - y + 0.75 * rem}px`;
  place();
  // Measured as drawn, since the drawing's tilt moves the bubble sideways,
  // and with the pop off, since it starts small.
  says.style.animation = 'none';
  const box = says.getBoundingClientRect();
  const edge = 0.5 * rem;
  left += Math.max(edge - box.left, Math.min(0, document.documentElement.clientWidth - edge - box.right));
  place();
  says.style.animation = '';
}

function makeTalk(doodle) {
  const img = doodle.querySelector('img');
  if (!img) {
    return;
  }
  let said = 0;
  let says = null;
  let timer = 0;

  img.addEventListener('click', () => {
    const file = img.getAttribute('src').split('/').pop().replace('.webp', '');
    const entry = linesFor(file);
    if (!entry) {
      return;
    }
    const { member, lines, tip, side } = entry;
    if (said === 0) {
      track('easter_egg', { egg: 'talk', member });
    }
    // A fresh one each time, so its entrance plays again.
    if (says) {
      says.remove();
    }
    // The label maker prints its line; everyone else says it in a bubble.
    says = document.createElement('span');
    says.setAttribute('aria-hidden', 'true');
    const line = lines[said % lines.length] ?? doodle.dataset.unit;
    if (member === 'label-maker') {
      says.className = 'tape doodle-says doodle-says-tape';
      says.textContent = line;
    } else {
      says.className = `doodle-says doodle-says-bubble doodle-says-${member}`;
      says.append(document.createElement('span'));
      says.firstChild.textContent = line;
    }
    doodle.append(says);
    if (tip) {
      pointAt(says, doodle, img, tip, side);
    }
    said += 1;
    clearTimeout(timer);
    timer = setTimeout(() => {
      says.remove();
      says = null;
    }, 2800);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.doodle[data-talk]').forEach(makeTalk);
});

// For whoever opens the console; the resumes stay professional.
if (!document.querySelector('.resume-page')) {
  console.log(
    '%c(>_<)%c Singular Gadget Lab — desk No. 006 is open.\n%cPull requests welcome: https://github.com/zeikar',
    'font: 700 16px ui-monospace, Menlo, monospace; color: #8b5cf6;',
    'font: 700 13px system-ui, sans-serif;',
    'font: 12px system-ui, sans-serif; color: #8a8478;'
  );
}
