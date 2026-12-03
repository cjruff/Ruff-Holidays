# Ruff Holiday's

A Christmas gift tracker for the family. The page runs on GitHub Pages, and the lists are kept in a Google Sheet through Apps Script. This is the same setup as Pets Trail.

Code: © Corey J Ruff

## What's here

| File | What it is |
|---|---|
| `index.html` | The whole app (home screen, each person's list, delete confirmation) |
| `manifest.webmanifest`, `icons/` | Home Screen icon (Santa on white) and in-app art (transparent) |
| `apps-script/Code.gs` | The Google back end. Paste it into the Sheet's Apps Script. |

## How it works

- **Home:** one button per person shows their total and gift count. The grand total for the year is at the top in big red.
- **Edit people:** add, rename, reorder (◀ ▶) or delete people. Delete opens a second screen, and you have to type the name before it will go through.
- **A person's page:** shows the name, the number of gifts bought and the total spent, with a spreadsheet-style list below. Type an item, press Enter, then type the price.
- **Idea checkbox:** marks something you're thinking about but haven't bought yet. Ideas aren't counted in the gift count or the total. The filter chips switch between All, Bought and Ideas.
- **Year picker** (top right): each Christmas keeps its own lists, and the people carry over from year to year.
- **Share list:** sends a person's list as text through the phone's share sheet.
- **Sync:** ✓ means saved. ⚠︎ means you're offline. Changes made offline wait on the phone and go up when you're back online.

## The Google Sheet

| Tab | Columns |
|---|---|
| **People** | Name, Order (ID column hidden) |
| **Gifts** | Person, Year, Item, Price, Idea ☐, Updated (ID columns hidden) |
| **Settings** | Family PIN (B2). Leave it blank for no PIN. |

You can edit the Sheet directly. Rows you type straight into Gifts show up in the app as long as the Person name matches someone on the People tab. To let someone else see the spreadsheet itself, use the Sheet's normal Google **Share** button.

## Setup

1. Create a Google Sheet named **Ruff Holiday's** and open **Extensions → Apps Script**. Replace `Code.gs` with `apps-script/Code.gs`, then Save.
2. Choose **setup** from the function list, click **Run**, and approve the permissions.
3. *(Optional)* On the Settings tab, type a Family PIN in **B2**.
4. Go to **Deploy → New deployment → Web app**. Set Execute as **Me** and Who has access to **Anyone**. Copy the `/exec` link.
5. In `index.html`, find `PASTE-YOUR-EXEC-LINK-HERE`, paste in the `/exec` link, and keep the quotes.
6. Upload everything to a new public repo named `ruff-holidays`. Then go to **Settings → Pages**, choose Deploy from a branch, pick `main` / root, and click Save.
7. If your GitHub address differs from `https://cjruff.github.io/ruff-holidays/`, update `SITE_URL` in `Code.gs`.

To update `Code.gs` later, go to **Deploy → Manage deployments → pencil → Version: New version → Deploy**. That keeps the same `/exec` link.

Until step 5 is done, the app runs in **Demo** mode and saves only on that one device.
