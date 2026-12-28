# Research Desk

Research Desk is a static personal academic source-management and knowledge-organization app built with HTML5, CSS3, and vanilla JavaScript.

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
- Create and manage projects for courses, assignments, and topics
- Assign sources to multiple projects individually or in bulk
- Track reading progress and upcoming deadlines on a live dashboard
- Store independent, typed evidence notes with locations, arguments, interpretations, and tags
- Search and filter the Evidence Bank across sources and projects
- Copy evidence or source metadata without generating formatted citations
- Preserve Phase 1 source data during schema migration with a local pre-migration backup
- View source details, key findings, methods, limitations, and personal notes

## Run locally

Serve the repository directory with any static server, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages

Push `index.html`, `style.css`, and `app.js` to the repository's default branch. In the repository settings, enable GitHub Pages and select that branch as the source. The app is served directly because it has no build step or external dependencies.

## Data storage

Sources are stored in browser `localStorage` under `researchDesk.sources.v1`. Projects are stored separately under `researchDesk.projects.v1`; theme preference is stored under `researchDesk.theme.v1`.

On the first schema upgrade, the app saves a raw snapshot under `researchDesk.backup.pre-v2` before updating existing source records. Existing source IDs, project references, and notes are retained; legacy evidence strings are migrated into individual evidence notes. Avoid deleting that backup until you have verified your library after migration.

The storage module is isolated in `app.js` through `StorageInterface` for a future remote adapter. The app does not synchronize with Google Sheets or any external API. Citation formatting and reference-list generation are intentionally out of scope; users can add an optional manually entered reference to a source.
