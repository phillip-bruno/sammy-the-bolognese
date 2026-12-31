# Sammy the Bolognese 🐾

A photo gallery for Sammy, the world's fluffiest Bolognese dog.

Live at [phillip-bruno.github.io/sammy-the-bolognese](https://phillip-bruno.github.io/sammy-the-bolognese).

## Adding photos

Put image or video files in `images/` and commit to `main`. That is the full
procedure. You do not update a list.

After a push, the **Build gallery** workflow makes these files again:

| File | What it's for |
| --- | --- |
| `images.json` | The manifest the page reads: filenames, dimensions, media type |
| `images/thumbs/*-600.webp`, `*-1200.webp` | Small copies for the tiles |
| `images/thumbs/*-web.mp4` | H.264 copies of videos (phones record HEVC, which many browsers can't play) |
| `images/thumbs/*-poster.jpg` | Poster frames for videos |
| `og-image.jpg` | 1200×630 preview shown when the link is shared |

Supported: `.jpg` `.jpeg` `.png` `.webp` `.gif` `.avif` `.mp4` `.webm` `.mov`.
The build applies the rotation data from the phone, so photos show the correct
way up. If you delete a file from `images/`, the next build removes its derived
files.

When **Build gallery** is complete, the **Deploy site** workflow publishes the
site.

## Run the site on your computer

You must have Node.js 22.12 or newer.

```sh
npm ci
npm run dev         # development server
npm test            # unit tests
npm run typecheck
npm run build       # writes the site to dist/
```

To make the gallery files again:

```sh
pip install -r requirements.txt   # also install ffmpeg (with zscale for HDR) if there are videos
python scripts/build_gallery.py
```

The script processes only files with a newer source, so you can run it again
quickly.

## How the page works

The site is a React app, and Vite builds it. The console look comes from
[EVA-UI](https://www.ff.bio/ui/evangelion) (MIT license).

| Path | Content |
| --- | --- |
| `src/lib/` | Logic without UI: media list, photo deck, layout, slideshow clock |
| `src/hooks/` | Connects the logic to React |
| `src/components/` | The screen: header, stage, control bar, viewer, panels |
| `src/components/evangelion/` | Files copied from EVA-UI. Read `NOTICE.md` before you change them |
| `src/app.css` | Site styles |

- **Justified rows:** the width of each tile is in proportion to the shape of
  its photo. Thus no photo is cropped.
- **Number of tiles:** 2 on a phone, and up to 8 on a large display.
- **Photo deck:** each photo shows one time before a photo shows again. The
  browser remembers the position in the deck.
- **Preload:** the page loads the next set early, so a shuffle is immediate.
- **Videos:** the grid shows only a poster frame. The video loads when you open
  it. The viewer plays the H.264 copy, which has no metadata.
- **Log date:** the viewer reads the date from the filename. For Signal and
  WhatsApp files, this is the save date and not the capture date.
- **Sync rank:** a file with a name such as `s_rank_crop.jpg` (S, or A to E)
  shows a rank in the viewer.
- **Themes:** Original and Mono. The browser remembers your selection.
- **Fallback:** if `images.json` is missing, the page uses the GitHub Contents
  API.

## Deployment

**Deploy site** runs the tests, builds the site and publishes `dist/` to GitHub
Pages. In the repository settings, the Pages source must be **GitHub Actions**.

GitHub Pages permits a maximum site size of 1 GB. The original photos and videos
are part of the site.

## Keyboard

| Key | Action |
| --- | --- |
| `Tab` / `Enter` | Move between photos, open a photo |
| `←` `→` | Previous or next photo in the viewer |
| `Esc` | Close the viewer |
| `↑` `↑` `↓` `↓` `←` `→` `←` `→` `B` `A` | Classified |

If the system asks for reduced motion, the slideshow starts paused. You can
always stop it with the pause button.
