# Personal site

A small Linux desktop that introduces you: a terminal, your heroes pinned to the wallpaper, a music player, a shelf of favourites, your story and your projects. It's plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Run it

From this folder:

```bash
python3 -m http.server 5173
```

Then open <http://localhost:5173>. Opening `index.html` by double-clicking won't work, because browsers don't load this kind of script straight from disk.

## Make it yours

Edit the files in `content/` and reload the page. You don't need to touch anything else.

| File | What it holds |
|---|---|
| `site.js` | Name, title, intro, quick facts, contact links, the `fetch` panel |
| `about.md` | Your longer story, in Markdown |
| `projects.js` | Projects |
| `music.js` | Favourite songs |
| `heroes.js` | People you look up to |
| `shelf.js` | Books, films, games, or any shelf you add |
| `life.js` | The "now" note, your story, hobbies and photos |

Search engines and chat apps read the title and description at the top of `index.html`, so keep those up to date too.

If a file has a typing mistake, usually a missing comma or quote, the page tells you which file and which line. An app with nothing in it hides itself. For example, with `export default [];` in `heroes.js`, Heroes disappears everywhere.

### Add a photo or cover

1. Put the image in `assets/img/`. Around 800 pixels wide is plenty.
2. Point to it, for example `photo: 'assets/img/ada.jpg'`.

Leave it as `null` and the site draws a picture that matches the theme.

### Add a song

Add a `link` to the song. YouTube links play inside the site, and other links, like Spotify, open in a new tab.

The songs play in YouTube's own player. YouTube's rules ask for the video to stay visible and uncovered while it plays, so it floats above the other windows, and closing it stops the music. Nothing loads from YouTube until someone presses play. Some videos can't be played on other sites; if one won't play, try another official upload.

For music you made yourself, put the file in `assets/audio/` and set `audio: 'assets/audio/my-song.mp3'`. Putting someone else's recording on your site needs their permission, even for a short clip.

For photos of your heroes, [Wikimedia Commons](https://commons.wikimedia.org) lists the author and licence of each picture. Name both in `credit`, where links work too: `[name](https://...)`.

### Change the default theme

Visitors choose between Ember, Midnight and Paper. New visitors start with the `data-theme` in the second line of `index.html`. The colours are in `css/themes.css`.

## Check your changes

Open <http://localhost:5173/tests/>. It checks the terminal, search and text formatting, then looks through your content for missing names and for images or songs that don't exist.

## How it fits together

| Part | Where |
|---|---|
| Startup and links such as `#/music` | `js/main.js` |
| Reading `content/` | `js/content.js` |
| Windows, dock, search, wallpaper | `js/windows.js`, `js/dock.js`, `js/launcher.js`, `js/wallpaper.js` |
| Terminal commands, and the files it shows | `js/terminal.js`, `js/files.js` |
| Music player | `js/player.js`, `js/youtube.js`, `js/apps/music.js` |
| Drawn covers, portraits and photos | `js/art.js` |
| Each window's contents | `js/apps/` |

To add an app, copy a small one such as `js/apps/contact.js`, give it an icon in `js/icons.js`, and add it to the list in `js/main.js`.

## Publishing

The site is live at <https://itsakashp.github.io/>. GitHub Pages serves it from the `main` branch, so publishing a change means committing and pushing it:

```bash
git add -A
git commit -m "Update my site"
git push
```

It's online a minute or two later. A few things to know:

- Run the checks above first.
- Keep the empty `.nojekyll` file. Without it, GitHub Pages turns `about.md` into a web page and the site can't read it.
- Match capitals in file names exactly. `Ada.jpg` and `ada.jpg` are different files online.
- `assets/img/preview.jpg` is the picture people see when they share the link.
