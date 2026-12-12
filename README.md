# wonderlay.skymesh.app

Marketing site for **Wonderlay: Tile Match Puzzle** (iPhone & iPad), hosted on GitHub Pages.

- `index.html` – home page (playable tile demo, 60-wonder gallery, quiz, trailer)
- `privacy.html` → https://wonderlay.skymesh.app/privacy (App Store privacy policy URL)
- `support.html` → https://wonderlay.skymesh.app/support (App Store support URL)
- `daily/` → https://wonderlay.skymesh.app/daily/?code=YYYYMMDD (shared Daily links for people without the app; `.well-known/apple-app-site-association` makes the same links open the app)
- `assets/w/` – the game's painted wonder backdrops (`_play` and `_fact`; wonders 41 to 60 have `_play` only, marked `"art": "play"` in the data), `assets/wonders.json` from the app's wonders data
- `assets/video/` – trailer (720p web cut)

The `launch` branch holds the launch-day version (App Store button in place of "Coming soon"). Merge its pull request once the App Store page is live.
