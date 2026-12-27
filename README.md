# Royal Ranch

Royal Ranch is a mobile-friendly fashion store for men, women and children in India. It uses plain HTML, CSS and JavaScript. The images and Google Fonts are included, so you can preview the store without installing anything.

The catalogue contains 207 products confirmed in stock at their listed prices. Customers can search and filter products, choose sizes and colours, save favourites and add items to a shopping bag. The browser remembers the bag after a refresh.

## Preview the website

1. Download and extract the project folder. On GitHub, choose **Code → Download ZIP**.
2. Open the folder and double-click **index.html** in a recent browser.
3. Choose **Shop**, open a product and select **Add to bag**. Change a quantity and refresh to check that the bag is saved.

Keep the folders together. For a local preview, use one tab and allow browser storage. Opening WhatsApp requires an internet connection.

## Edit the store

Open the files in a text editor. Save your changes and refresh the browser.

**Buy now** is available for all 207 in-stock products, including the [Winter Collection](winter.html) and [Summer Collection](summer.html). Shoppers confirm the colour and size, then continue to checkout with any items already in their bag.

The two collections use the `winterIds` and `summerIds` lists in [js/products.js](js/products.js). Each number points to one existing product. To change the order, move its number in that list. Run `node tools/refresh-seo.cjs` to refresh the saved pages for search engines after a catalogue change.

| File or folder | What to change |
| --- | --- |
| [index.html](index.html) | Homepage banner, categories and featured sections |
| [js/products.js](js/products.js) | Product names, prices, photos, sizes and colours. Give each product a unique ID and enter prices in whole rupees. |
| [js/main.js](js/main.js) | Business contact details, WhatsApp enquiries and shared navigation |
| [js/payments.js](js/payments.js) | Discount codes, COD threshold, advance and balance calculations |
| [pay.html](pay.html) | Bank transfer instructions for confirmed invoice links and eligible bank order references |
| [css/style.css](css/style.css) | Colours, fonts, spacing and mobile layouts |
| [images/](images/) | Store photography and product images |
| [fonts/](fonts/) | Local Google Fonts and their licences |

## How checkout works

All 207 products support full payment on the hosted store. Each style has a fixed discount from 5% to 30% off the original price. **ROYAL10** takes up to another 10% off sale prices, with a 30% limit on total savings for each piece. A ₹10,000 piece at 25% off costs ₹7,500, or ₹7,000 with the code. A piece already at 30% off stays at that price. After they enter delivery details the server checks prices and creates a pending order. Buyers can open a UPI app, scan the QR or transfer to the bank account and share the transaction reference. Staff must check the actual bank credit before confirming and dispatching. See the [payment guide](PAYMENTS.md).

Cash on delivery is paused. Razorpay requires separate merchant credentials. Opening the files locally or hosting only static files supports browsing and enquiries. For payments use the [hosted store](https://royalranchluxury.shop/). Never put payment secrets or customer records in the project.

WhatsApp concierge, appointment and tracking requests go to +91 9973010775. Customer care calls go to +91 9241916402. To change these numbers, edit `STORE` in [js/main.js](js/main.js). Include the country code in `whatsapp` and use ten digits for `phone`.

## Publish the website

The site uses `https://royalranchluxury.shop/` as its main address. Keep a copy on GitHub. The instructions below are for a static catalogue. Automatic payments also require the server described in [PAYMENTS.md](PAYMENTS.md). [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) restrict commercial ecommerce hosting.

1. Connect the `main` branch to your host or upload the storefront files. Leave the build command empty. Publish from the folder containing `index.html`.
2. Include all the top-level HTML files, `css/`, `fonts/`, `images/`, `js/`, `products/`, both favicons, [robots.txt](robots.txt) and [sitemap.xml](sitemap.xml). Keep the folder names unchanged. The host needs to serve each folder's `index.html` and preserve links ending in `.html`.
3. Set `royalranchluxury.shop` as the main domain. Redirect `www` to it. Use only the DNS destinations from the active host for these two addresses. Keep email and verification records intact.
4. Check that the homepage, `/shop.html`, `/products/rr-1/`, `/sitemap.xml` and `/robots.txt` open over HTTPS. Check that the sitemap shows the Royal Ranch pages before submitting it to Google.

## Search and sharing

The homepage, shop, five categories and customer guides have their own titles, descriptions and link previews. The sitemap includes the store pages and all approved products. Sample products, the generic product template and customer-specific pages such as the bag and checkout carry `noindex`. Google needs to be able to read these pages to see that instruction. Keep them accessible to crawlers.

Each product has its own share link, such as `https://royalranchluxury.shop/products/rr-1/`. Share these links so apps can read the photo and description without running JavaScript. Older links such as `product.html?id=1` still work in the browser.

### Catalogue and staff access

The [catalogue CSV](catalogue/Royal-Ranch-2468.csv) lists 2,468 size and colour combinations on 207 style pages. The original product photos illustrate the first colour. Stock starts at 1–5 units per combination. The opening counts were assigned for launch, so compare them with a physical count before publishing. The Staff & stock tab exports current availability after deployment. Its download respects the search filter.

Under **Explore**, customers can use My Account, visitors can open Investors or Franchise, and approved team members can use Staff login. The owner grants and revokes individual email addresses under **Admin login → Staff & stock**. No staff are granted access automatically. Staff can search the stock list and download the catalogue. Only the owner can manage access. Simulated 3–5 star examples are confined to a collapsed owner preview. Public ratings use approved purchase reviews.

The local shopping assistant finds products and answers common questions without sending chat text to a server. The separate WhatsApp option opens a new draft. All items require full prepayment. The return window is 7 days from delivery. Exchanges are unavailable.

### Editing products and stock

Keep each style's colours and sizes in their current order. The stock matrix follows those lists. Each row represents a colour, with one opening quantity per size. Append new choices to preserve existing stock codes. Before releasing this update, apply the new inventory and staff migration and publish both parts of the site together as described in [PAYMENTS.md](PAYMENTS.md).


1. In [js/products.js](js/products.js), update the item details. Check its name, first colour, sizes, price in whole rupees and description. Replace both `image` and `shareImage` with matching photos. Add an `alt` field for a custom text description of the photo. Keep the product ID stable. The `price` field in the list is the original price. Set `discountPercent` to a whole number from 5 to 30, or use 0 to remove the discount. The shop and payment server calculate the sale price from those two fields. The same discount applies to every shopper until you change it.
2. Only after checking the product, price and stock, change `verified: false` to `verified: true, availability: "InStock"`. Use `"OutOfStock"` or `"PreOrder"` when appropriate. Keep every other sample marked `false`.
3. After any catalogue change, refresh the saved product pages, sharing previews, category listings and sitemap. From the project folder on a computer with Node.js, run the following command. This editing helper uses no extra packages. Browsing and hosting the finished site require no Node.js installation.

   ```sh
   node tools/refresh-seo.cjs
   ```

4. Check the printed counts. If you permanently removed an item, also remove its old `products/rr-ID/` folder before uploading. Publish all updated files together, including the generated HTML and sitemap. When changing prices, update the payment server in the same release as described in [PAYMENTS.md](PAYMENTS.md).
5. Test a published product in the [Rich Results Test](https://search.google.com/test/rich-results). A verified product includes an offer in INR with its availability. Sample pages have basic Product data only. They are excluded from search and do not qualify for product price results.

For a domain change, update the main address in the top-level HTML files and `storeURL` in [js/products.js](js/products.js), then refresh the saved pages. Always update the original files instead of editing generated pages in `products/` by hand.

## Verified purchase reviews

Open [Review management](https://royalranchluxury.shop/review-admin.html) and sign in with your authorised ChatGPT account. The production server checks the allowlisted account on every private request.

1. In **Verify orders**, look up the full checkout reference. Check the date, amount, last four phone digits and items. Confirm the settled payment and actual delivery in your own records. For bank transfers match the UTR and the credit. A request alone does not prove payment.
2. Check the confirmation for the delivered product and select **Enable buyer review**. This grants review access only. It does not change payment or shipping records. A buyer can use **Write a review** on the product page with the reference and original phone number.
3. In **Reviews**, check the pending comments. Publish genuine feedback regardless of star value. Use **Hide review** for personal details, spam or abuse. You can hide published reviews and restore hidden ones. Each decision updates the visible count and average on the next page load.
4. **Sample preview** is an isolated owner-only layout check. Shuffling generates simulated counts and stars in memory. The preview has no publication action and never writes customer feedback.

Review submission, verification and approval require the hosted Worker and D1. Local HTML is a browsing preview. The administrator instructions are in [PAYMENTS.md](PAYMENTS.md).


## Store administration

Use [Admin login](https://royalranchluxury.shop/admin) and sign in with the owner’s authorised ChatGPT account. The hosted server checks the signed-in account against the existing REVIEW_OWNER_EMAIL setting on every owner request. Opening the public sign-in page grants no access. Private features require the hosted Worker and database.

- **Home and Growth** compare the chosen 7, 30 or 90 days with the previous equal period, by India date. Visits are estimated sessions. A new browser tab or a 30-minute gap between page loads starts a new visit. Customers can opt out under Privacy. Counts start on publication and may include automated traffic.
- **Impressions and Customers** shows anonymous browsing counts. Customer records come from order details. Search by name, phone, reference or item, then open a record to see its delivery information.
- **Orders and Returns, Payments and FBM** share order records. Verify a full bank credit independently before recording it. Returning or cancelling excludes the sale from the chart. A status edit never moves money, books a shipment, issues a refund or sends customer messages. Verified reviews retain their own checks.
- **mdirect** records WhatsApp, phone and in-store sales manually, one product and size per entry. Avoid re-entering an existing web order. Advertising results are also entered manually.
- **Listings and Inventory** and **Pricing** show the published catalogue and store internal quantities, cost and target notes. Counts are manual. Use the catalogue publishing steps above to change what shoppers see.
- **Reports** exports daily and product CSV reports. **Support** stores internal and partner requests. To grant partner access, save a name and sign-in email under **Partner portal**, then share the [partner link](https://royalranchluxury.shop/admin#portal). Partners sign in with that address and can submit and read their own cases. The first sign-in binds access to that account. Revocation blocks further requests.
- Run `node --test tests/*.cjs` with Node 24 to test locally using temporary data. Keep the hosted migration journal and the Worker in sync with the files under payments.

## Boutique additions

The Boutique Edit contains 60 new designs at ₹29,999 for clothing, ₹19,999 for footwear and ₹9,999 for accessories before discounts. Each of the five categories has 12 designs. Each product has its own description, two features, specifications and an instruction for obtaining the maker's label. Elysian Threads Private Limited markets the collection.

[Women’s selection](https://royalranchluxury.shop/women?view=selection) contains 300 distinct combinations picked across 48 styles. The full women's category offers 796 combinations. A URL ending in `?sku=RR-001-01-01` selects that particular size and colour on its product page. Alternative colours use digital previews. When you replace an original photo, check the fabric outline in `garmentPanels` in `js/main.js` before releasing it.

Run `node tools/stock-list.cjs` and `node tools/refresh-seo.cjs` after stock or product changes. The hosted [catalogue feed](https://royalranchluxury.shop/catalogue.xml) includes the first illustrated colour of each style, by size. Free listings require an approved merchant profile and any additional brand identifiers and image disclosures requested by the destination platform.
