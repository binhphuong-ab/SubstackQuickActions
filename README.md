# Substack Quick Actions

A Chrome extension that turns [substack.com](https://substack.com) into a
writing-first place: one-click actions on every note, your Saved posts always in
view, and a left column that nudges you to post today.

![Substack home feed with the extension: writer column on the left, quick actions under each note, Saved panel on the right](docs/overview.png)

## Features

### Quick actions on every note

Five buttons are added to each note's action bar, right after Like, Comment,
Restack and Share, so you no longer have to dig through the **…** menu:

![A note's action bar with the added Copy link, Hide, Mute, Block and Save buttons](docs/quick-actions.png)

| Button (left to right) | What it does |
| --- | --- |
| Copy link | Copies the note's link |
| Hide note | Hides the note from your feed |
| Mute | Mutes the author |
| Block | Blocks the author |
| Save | Saves the note, or the article it shares (hover the button to see which) |

Each button clicks the matching item in the note's own **…** menu, with the
menu kept out of sight. Everything behaves exactly as if you'd done it by hand,
including Substack's confirmation dialogs for Mute and Block. The buttons that
toggle also work in reverse (Unsave, Unmute, Unblock). The icon briefly shows a
✓ or ✗, and hovering it after a failure tells you why.

### Writer column

On screens 1280px and wider, Substack's left navigation is replaced by a column
built to get you writing:

<img src="docs/writer-column.png" alt="Writer column: New article and New note buttons, a 'First post of the week' nudge with a weekly tracker and today's prompt, and recent notes and articles" width="355">

- **New article** opens the post editor of your publication. **New note**
  opens Substack's own note composer.
- **A nudge** for the first post of the week, then the first post of the day,
  with your current streak and a Monday–Sunday tracker of the days you posted.
- **Today's prompt**: a short writing prompt that changes daily. Click it to
  start a note.
- **Your 3 most recent notes and articles**, with likes and replies.
- **☰** opens Substack's original navigation as a popover whenever you need it.

Your posting history comes from Substack's API and is kept locally, so your
streak isn't limited to the posts in the latest page of results. The column
refreshes every 5 minutes, when you come back to the tab, and a few seconds
after you close the note composer.

### Saved panel

On the home feed, the right sidebar's *Subscriptions* and *Recommended for you*
cards are replaced by the posts you've saved, newest first, with publication,
subtitle, author, reading time and cover image. **Load more** pages through the
rest. The panel refreshes after you save something and when you return to the
tab.

<img src="docs/saved-sidebar.png" alt="Saved panel listing saved posts with titles, subtitles, authors, reading times and cover images" width="382">

### Reading mode

When you open an article, the writer column and Substack's left icon rail are
hidden so the reader pane gets the whole window. The reader's top bar (Close,
Subscribe) and bottom bar (Like, Comment, Share) no longer float over the text:
the top bar scrolls away above the title and the bottom bar appears at the end
of the article. The email *Subscribe* boxes and tip-jar images (*Buy me a
coffee*, Ko-fi, PayPal) that writers put between paragraphs are hidden. A slider in the top bar sets the width of the text column (from 480px up to the full width of the
article; Substack's default is
600px). Your choice is saved and applies to every article; double-click the
number to reset it.

### Dim and dark themes for publication sites

Publication sites (`name.substack.com`, or a publication's own domain such as
`www.personalcanon.com`) follow each writer's own theme, which is usually light. The extension repaints them in **Dim** by default: deep forest
green background, warm ivory text, left-aligned body text with roomier line
spacing, soft amber link underlines, slightly dimmed images (full brightness on
hover), and no brand-coloured "Ready for more?" sign-up band at the end. The
subscribe blocks and tip-jar images writers put between paragraphs are hidden
too.
Three swatches at the left of the top bar switch between **Original** (light),
**Dim** and **Dark**. On article pages, a slider next to them sets the width of
the text column (from 480px up to the window width; double-click the number to go back to the
publication's own width). It's the same setting as the reader's slider on
substack.com. Both choices apply to every publication and are synced across
tabs.

### No subscribe cover

Opening a publication's home page, on `name.substack.com` or on its own domain
(e.g. `www.personalcanon.com`), can show a full-page *Subscribe* cover. The
extension presses its *I'll subscribe later* button for you, so you go straight
to the page.

### Fewer distractions

- The *People to follow* modules are removed from the feed.
- The feed is re-centered between the writer column and the right sidebar.

## Install

The extension isn't in the Chrome Web Store, so you load it from this folder:

1. Download this repository: `git clone https://github.com/binhphuong-ab/SubstackQuickActions.git`
   (or **Code → Download ZIP** and unzip it).
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and select the `SubstackQuickActions` folder.
4. Open or reload [substack.com](https://substack.com). You need to be signed in.

**To update:** run `git pull` (or download again), click ↻ on the extension's
card in `chrome://extensions`, then reload your Substack tabs.

It works in Chrome and other Chromium browsers that support Manifest V3
extensions (Edge, Brave, Arc).

## Privacy

- **No servers of its own:** the extension talks only to substack.com's own
  API, using the session you're already signed in with.
- **One permission:** `storage`, used to keep your posting history (for the
  streak) on your own computer, in `chrome.storage.local`.
- **No tracking:** no analytics and no third-party scripts.
- **Where it runs:** the main features run on `https://substack.com/*`. The
  theme and the subscribe-cover skip (`theme.js`, `theme.css`, `splash.js`)
  are loaded on every https page, because publications with their own domain
  can't be listed in advance. They do nothing on a page that isn't served by
  Substack: the scripts stop as soon as the page is parsed, and every style
  rule only applies once the page has been recognised as Substack. They never
  read page content or send anything. Chrome therefore describes the extension
  as able to "read and change your data on all websites".

## Limitations

- It's built on Substack's page structure, which isn't a public API. If
  Substack redesigns a page, part of the extension may stop working until it's
  updated.
- Most features run on substack.com itself. On publication subdomains
  (`name.substack.com`) and publications' own domains, only the Dim / Dark
  theme, the width slider and the subscribe-cover skip run. On an own domain
  the theme starts a moment after the page begins loading (once it's
  recognised as Substack), so a brief flash of the original colours is
  possible.
- The writer column needs a window at least 1280px wide. Below that, Substack's
  own navigation is left alone.
- The labels it matches (menu items, section headings) are in English.

## Project layout

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (MV3) |
| `content.js` / `content.css` | Quick actions, Saved panel, hidden feed modules |
| `writer.js` / `writer.css` | Writer column, nudges and streak, feed centering |
| `reader.js` / `reader.css` | Reading mode: hidden rail, adjustable text width |
| `theme.js` / `theme.css` | Dim / Dark themes and switcher on publication sites |
| `splash.js` | Skips the subscribe cover on any Substack site |
| `docs/` | Screenshots used in this README |

There's no build step: edit the files, then click ↻ on the extension's card in
`chrome://extensions` and reload the Substack tab.

## License

[MIT](LICENSE). This project isn't affiliated with or endorsed by Substack.
