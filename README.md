# Bedroom Air Score

A static, installable progressive web app for checking overnight bedroom
humidity, dew point, and throat comfort. The app shell is cached for offline
use; saved settings and readings stay in the browser's local storage.

## Run locally

Open `index.html` in a browser for the basic experience. Service workers require
HTTPS or localhost, so use a local static server to test installation and
offline behavior.

## Deploy

Push to `main` to publish the repository root with GitHub Pages. The workflow
in `.github/workflows/pages.yml` also supports manual runs from the Actions tab.

The app uses relative asset URLs so it works both at a project Pages URL and
when served from the domain root.
