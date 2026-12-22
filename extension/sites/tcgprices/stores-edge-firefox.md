# Edge Add-ons and Firefox Add-ons (2026-12-18; 1.4.0 renamed "TCG Prices: Card & Sealed Price Checker", prices single cards too)

The same extension in two more stores, so Edge and Firefox shoppers get it too. Both developer accounts are FREE (no fee).
Copy the Summary, Description, Single purpose and Privacy text from `listing.md` word for word (same no-game-list rule).

## Microsoft Edge Add-ons
- Account: https://partner.microsoft.com/dashboard/microsoftedge/overview (sign in with a Microsoft account, register as an
  individual developer, free). Then "Create new extension".
- Upload: the CHROME zip, `dist/tcgprices-<version>.zip` (Edge runs Chrome's Manifest V3 as is).
- Category: Shopping. Markets: all. Privacy policy https://tcgprices.app/privacy, support https://tcgprices.app/extension.
- Images: the same 128 px icon, 1280x800 or 640x400 screenshots and the 440x280 tile as Chrome.
- "Notes for certification": "Shows independent card stores' prices for the single card or sealed product on TCGplayer
  product pages. The optional any-site access is asked only when the user turns on 'Price check on other shops'. No data is
  collected; the only requests are cookie-less GETs of public price files on tcgprices.app (extension.json, and for a single
  card one of 512 shared files of about 650 cards each, so the card is never named)."
- Review: usually a few days. Then set `EDGE_EXTENSION_URL` (see src/lib/extension.ts).

## Firefox Add-ons (addons.mozilla.org)
- Account: https://addons.mozilla.org/developers/ (Firefox account, free). "Submit a New Add-on", "On this site".
- Upload: the FIREFOX zip, `dist/tcgprices-<version>-firefox.zip` (`node extension/scripts/build.mjs --target firefox tcgprices`).
  Add-on id `extension@tcgprices.app`; `web-ext lint` passes with 0 errors and 0 warnings.
- Source code question: answer "No" (no minifier or bundler: the files are the source).
- Data collection: none (declared in the manifest).
- Category: Shopping. Same copy, icon and screenshots.

## Chrome Web Store (update the live listing to 1.4.0)
- https://chrome.google.com/webstore/devconsole, open "TCG Prices", Package, "Upload new package": `dist/tcgprices-1.4.0.zip`.
- Store listing: paste the new Summary and Description from `listing.md`. Privacy practices: paste the new tcgprices.app host
  permission text and single purpose from `listing.md`. Submit for review. 1.3.1 and 1.3.2 never need uploading: 1.4.0 has both.
