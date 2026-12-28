# Research Desk

Research Desk is a static, Phase 1 personal academic source-management app built with HTML5, CSS3, and vanilla JavaScript.

## Features

- Add, edit, view, favorite, archive, restore, and delete academic sources
- Search across bibliographic metadata and notes
- Filter by document type, reading status, importance, and tag
- Sort by title, publication year, date added, or rating
- Switch between card and table views
- Detect potential title/year and DOI duplicates
- Persist sources and theme preference in `localStorage`
- Use removable demonstration data
- Confirm archive, restore, delete, and demo-removal actions
- Use responsive desktop and mobile layouts

## Run locally

Serve the repository directory with any static server, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages

Push `index.html`, `style.css`, and `app.js` to the repository's default branch. In the repository settings, enable GitHub Pages and select that branch as the source. The app is served directly because it has no build step or external dependencies.

## Data storage

Sources are stored in browser `localStorage` under `researchDesk.sources.v1`. Theme preference is stored under `researchDesk.theme.v1`.

The storage module is isolated in `app.js` through `StorageInterface`, with a future-ready `sync()` method for a remote adapter. Phase 1 does not synchronize with Google Sheets or any external API.
