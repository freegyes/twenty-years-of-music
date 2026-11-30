# Two decades of me in music

This repository is the code base for a music data visualisation site, served at https://20years.adamfreisinger.me: twenty years of listening, from Last.fm scrobbles and Spotify and YouTube histories, counted in days per calendar quarter.

This repository holds only the built, static page. It is generated elsewhere and replaced whole on each update. GitHub Pages serves it as it is.

## What is here

- `index.html`, `page.js`, `site.css` and `views/`: the page. `boot.js` runs first.
- `data/`: the listening, per calendar quarter. Only artists played on 10 or more days have an entry of their own.
- `photos/`: artist photos at two sizes. Each one's author, source and licence are on `credits.html`.
- `credits.html`: the photos, the typeface, the data sources and the previews.
- `vendor/`: d3 and the Source Serif 4 typeface, as published by their authors.

## Licence

The code (the HTML, the scripts and the stylesheet) is under the PolyForm Noncommercial License 1.0.0, and the page's text and data (its words and the files in `data/`) are under CC BY-NC 4.0. Both texts are in `LICENSE`, with the required notice. The genre tags in `data/` draw on MusicBrainz tags and genre associations, which MusicBrainz shares under CC BY-NC-SA 3.0 (https://creativecommons.org/licenses/by-nc-sa/3.0/); that part of the data is shared under the same licence, with credit to MusicBrainz. Third-party material keeps its own licence: the artist photos (listed on `credits.html`), the Source Serif 4 typeface (`vendor/source-serif-4/OFL.txt`), the d3 library (ISC) and Apple's artwork.

## Contact

To say hello, ask about an image or report a bug: hello@adamfreisinger.me
