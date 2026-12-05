# Ideas

Small ideas and found problems, each with an honest take. Big picture lives in README / AG_CONTEXT.

## 2026-11-21 · from Muzak's Share button (links built with hud-kit web/share, same slug rules as app/lib/slugify.ts)

All of these links answer 200 with a preview image; the problem is the page's title (og:title), which is what a Messages
preview shows.

- **Album pages never look up the real name.** `/album/simon-and-garfunkel/bridge-over-troubled-water` titles itself
  "Simon And Garfunkel - Bridge Over Troubled Water"; `/album/mk-gee/two-star-and-the-dream-police` → "Mk Gee - Two Star
  And The Dream Police". Songs go through `lookupSong`; the `/album/…` branch of `generateMetadata` only runs
  `formatSlug`. Take: worth doing, small: an iTunes album lookup like `lookupSong`, cached the same way.
- **Wrong version for a song.** `/beyonce/lemonade/formation` titles itself "Formation (Homecoming Live)", although the
  album segment says Lemonade. `isAlternateVersion` should push the live take down when the request names no version.
  Take: a real bug, the one most worth fixing here (it can also pick the wrong YouTube video).
- **Lookup misses on names the slug flattens.** `/sigur-ros/ag%C3%A6tis-byrjun/svefn-g-englar` → "Svefn-G-Englar" (artist
  found, title not); `/bon-iver/22-a-million/22-over-s-n` → "22 Over S N" (title is "22 (OVER S∞∞N)");
  `/fred-again/danielle-smile-on-my-face/danielle-smile-on-my-face` → "Fred Again - Danielle Smile On My Face".
  Take: medium; a looser match (compare slugs of iTunes results to the request's slugs) would catch most. Low stakes:
  the page still works.
- **Artist links are a search, not a page.** `/portishead` works (title "Portishead") but it's the one-segment search
  path. Take: an `/artist/<name>` page (top songs, albums, every service's artist page) would make Muzak's artist Share
  exact; not needed today.
- **Slub Link (link.slub.cc): links for anything, not just music (2026-12-04).** Rename music.slub.cc to Slub Link and
  cross-link other media too. The page adapts to the viewer: services you use (e.g. signed in to Apple Music, which we
  encourage for add-to-library and in-browser playback) come first. Worry: a viewer who only sees Apple Music may think
  the link only works for Apple Music users. Fix: "Your apps" section on top, every other service always listed below,
  plus a plain line like "You see Apple Music first because you use it; everyone else sees their own apps."
  Take: strong for the personal-first part; go slow on "anything". Music works because songs have exact matches on
  every service. Podcasts, videos, books and places do too, so add those one type at a time. "Anything" with no exact
  match is just a link shortener. Keep music.slub.cc redirecting.
