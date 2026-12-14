# Avengers — ASSEMBLE (fan site)

A cinematic, unofficial Avengers fan tribute: a roll-call intro film, a video hero, scroll-pinned hero panels with original portraits, a power effect and sound for each hero, a team-up moment, a 3D poster ring, a Doomsday countdown, a poster archive, a timeline, a trailer and synthesized scroll sound effects.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run locally

Double-click `start.cmd`, or run:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open http://localhost:5173/

## Deploy

It is a static site, so any static host works. On Vercel, import the repo with the "Other" framework preset and no build command.

## Add your own media

- Character photos and clips: put files in `media/` and set them under `characters` in `config.js`.
- Poster wall images: put files in `media/gallery/` and list them under `gallery` in `config.js`.
- Re-render the roll-call film with `montage.html`.

## Files

- `index.html` page structure
- `styles.css` styling and animation
- `main.js` scroll effects, transitions, sound, powers
- `data.js` hero data and emblems
- `portraits.js` original silhouette portraits
- `montage.js` the roll-call film renderer (intro, team-up, video export)
- `config.js` video, photo and gallery slots
- `serve.ps1` / `start.cmd` local server

## Credits

Sample footage: *Tears of Steel* and *Sintel* © Blender Foundation, CC BY 3.0, streamed from Wikimedia Commons. Portraits, emblems, the roll-call film, sound and code are original. Not affiliated with Marvel or Disney.
