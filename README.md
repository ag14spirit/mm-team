# MediaMerge team cards

Digital business cards for MediaMerge staff at [team.mediamerge.com](https://team.mediamerge.com): one directory page, plus a card and downloadable contact for each person.

**Goals:** load fast on a phone, make saving or sharing a contact effortless, match [mediamerge.com](https://www.mediamerge.com), and stay simple to maintain.

## Make a change

Everyone's details live in `src/team.json`. After editing it, rebuild with [Node.js](https://nodejs.org) 18 or later (nothing to install):

```sh
node src/build.mjs
```

Commit the generated files along with your edit. Cloudflare Pages publishes `main` as is and doesn't run the build. To confirm nothing is out of date:

```sh
node src/build.mjs --check
```

Don't edit the generated `index.html`, `404.html` or `.vcf` files by hand; the next build overwrites them.

### Add someone

1. Add a square WebP headshot at `assets/img/<slug>.webp`, 480×480 or smaller. **Strip its metadata first**, because phone photos can include the location where they were taken. [Squoosh](https://squoosh.app) does the resizing, conversion and stripping in the browser.
2. Add an entry to `src/team.json`. Directory order follows the file.
3. Rebuild.

| Field | Required | Notes |
|---|---|---|
| `slug` | Yes | The card's address and photo name. Changing it breaks existing links and QR codes. |
| `first`, `last`, `title`, `email` | Yes | |
| `certification` | | For example `CTS-D` |
| `extension` | | Digits only; dialed after the main number |
| `text` | | Number for text messages, like `+12055550123` |
| `textOnCard` | | `false` leaves the SMS button off the card. **The number is still public** in the contact download. |
| `calendar` | | Booking link |

This repository and everything in it are public, so only add details people are happy to share.

### Remove someone

Delete their entry, their folder and their photo, then rebuild.

## Lock screen images

Each person has a phone wallpaper at `<slug>/<slug>-lockscreen.jpg` (for example [team.mediamerge.com/jmckenna/jmckenna-lockscreen.jpg](https://team.mediamerge.com/jmckenna/jmckenna-lockscreen.jpg)). Its QR code holds the contact itself, so scanning it works without a connection.

To use one, save the image to your phone and set it as the lock screen wallpaper. Keep it unzoomed, use a small clock, and turn off blur and depth effects.

The build above doesn't update these. After changing someone's details or photo, redraw theirs (this one needs a browser):

```sh
npm install --no-save playwright && npx playwright install chromium
node src/lockscreens.mjs jmckenna
```

Leave off the name to redraw everyone's.

## Layout

```
src/team.json      company and staff details
src/build.mjs      page and vCard templates
src/lockscreens.mjs  lock screen image template
src/vendor/        QR code library, used only by the build
assets/            styles, card script, font and images
<slug>/            generated card, contact and lock screen image
_headers           Cloudflare Pages caching
```

The original card design came from [EnBizCard](https://enbizcard.vishnuraghav.com/). Montserrat is licensed under the [SIL Open Font License](assets/fonts/OFL.txt).
