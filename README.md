# sillytunes-js
SillyTunes revisited: tap an animal and hear its call.

Installable Progressive Web App with a Material Design 3 interface (light and dark theme) that works offline.
All animals fit on one screen without scrolling, with fullscreen and keep-screen-on buttons where the browser supports them.
No build step: <https://mad4j.github.io/sillytunes-js/>

## Run locally

Service workers need `http://localhost` or HTTPS (opening `index.html` as a file is not enough):

```sh
python3 -m http.server 8000
```

## Changing files

Installed apps serve files from the cache: bump `APP_BUILD` in `version.js` whenever a cached file changes.
`APP_VERSION` and `APP_BUILD` are shown in the info dialog.
To add an animal, put `icons/<id>.svg` and `audio/<sound>.mp3` in place and list them in `app.js` and `sw.js`.

See `credits.txt` for artwork and sound licenses.
