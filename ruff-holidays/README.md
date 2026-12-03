# Ruff Holiday's

A Christmas gift tracker for the family. The page runs on GitHub Pages, and the lists are kept in a Google Sheet through Apps Script. This is the same setup as Pets Trail.

Code: © Corey J Ruff

## What's here

| File | What it is |
|---|---|
| `index.html` | The whole app (home screen, each person's list, delete confirmation, Ready to Wrap PDF) |
| `config.js` | Your Apps Script `/exec` link. Upload it once. Later updates leave it alone. |
| `manifest.webmanifest`, `icons/` | Home Screen icon (Santa on white) and in-app art (transparent) |
| `apps-script/Code.gs` | The Google back end. Paste it into the Sheet's Apps Script. |

## How it works

- **Home:** one button per person shows their total and gift count. The grand total for the year is at the top in big red.
- **Edit people:** add, rename, reorder (◀ ▶) or delete people. Delete opens a second screen, and you have to type the name before it will go through.
- **A person's page:** shows the name, the number of gifts bought and the total spent, with a spreadsheet-style list below. Type an item, press Enter, then type the price.
- **Idea checkbox:** marks something you're thinking about but haven't bought yet. Ideas aren't counted in the gift count or the total. The filter chips switch between All, Bought and Ideas.
- **Rcvd / Wrap boxes:** track where each gift stands. Checking Wrap also checks Rcvd. An idea can't be received or wrapped. The **To wrap** filter shows bought gifts that still need wrapping.
- **Ready to Wrap** (home screen): builds a printable 8½ × 11 PDF. Page 1 is the summary, then each person gets a page with checkboxes. On a phone it opens the share sheet (Print, Save to Files). On a computer it opens in a new tab, ready to print.
- **Year picker** (top right): each Christmas keeps its own lists, and the people carry over from year to year. This year and next always show. Later years appear on their own as the calendar rolls over, or you can add one now with **＋ Add a year…**.
- **Share list:** sends a person's list as text through the phone's share sheet.
- **Sync:** ✓ means saved. ⚠︎ means you're offline. Changes made offline wait on the phone and go up when you're back online.

## The Google Sheet

| Tab | Columns |
|---|---|
| **People** | Name, Order (ID column hidden) |
| **Gifts** | Person, Year, Item, Price, Idea ☐, Received ☐, Wrapped ☐, Updated (ID columns hidden) |
| **Settings** | Family PIN (B2). Leave it blank for no PIN. |

The script finds Gifts columns by their header names, so you can add your own columns (Store, Notes…) at the end and they'll be left alone. Older Sheets get the Received and Wrapped columns added automatically the first time the new script runs.

You can edit the Sheet directly. Rows you type straight into Gifts show up in the app as long as the Person name matches someone on the People tab. To let someone else see the spreadsheet itself, use the Sheet's normal Google **Share** button.

## Setup

1. Create a Google Sheet named **Ruff Holiday's** and open **Extensions → Apps Script**. Replace `Code.gs` with `apps-script/Code.gs`, then Save.
2. Choose **setup** from the function list, click **Run**, and approve the permissions.
3. *(Optional)* On the Settings tab, type a Family PIN in **B2**.
4. Go to **Deploy → New deployment → Web app**. Set Execute as **Me** and Who has access to **Anyone**. Copy the `/exec` link.
5. In `config.js`, paste the `/exec` link between the quotes after `API_URL:`.
6. Upload everything to GitHub and turn on GitHub Pages. The site lives at `https://cjruff.github.io/Ruff-Holidays/ruff-holidays/`, which is also `SITE_URL` in `Code.gs`.

To update `Code.gs` later, go to **Deploy → Manage deployments → pencil → Version: New version → Deploy**. That keeps the same `/exec` link.

Until `config.js` has the link, the app runs in **Demo** mode and saves only on that one device.
