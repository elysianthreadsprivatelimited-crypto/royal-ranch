# Royal Ranch

Royal Ranch is a mobile-friendly fashion store for men, women and children in India. It uses plain HTML, CSS and JavaScript. The images and Google Fonts are included, so you can preview the store without installing anything.

The store lists 207 checkout styles and 35 authorised sneaker references for enquiry. Filter by collection or colour, select a size, and save favourites locally.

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

Full payment is required. A fixed selling price of ₹32,999 to ₹10,54,999 applies to each style. ROYAL10 saves up to 10% subject to each style’s floor. No random sale or unverified MRP appears.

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

The [active stock CSV](catalogue/Royal-Ranch-941.csv) lists opening quantities for 941 size SKUs. The earlier 2,192 and 2,468 files are historical snapshots. Always check current reservations in the store before committing stock.

Under **Explore**, customers can use My Account, visitors can open Investors or Franchise, and approved team members can use Staff login. The owner grants and revokes individual email addresses under **Admin login → Staff & stock**. No staff are granted access automatically. Staff can search the stock list and download the catalogue. Only the owner can manage access. Simulated 3–5 star examples are confined to a collapsed owner preview. Public ratings use approved purchase reviews.

The local shopping assistant finds products and answers common questions without sending chat text to a server. The separate WhatsApp option opens a new draft. All items require full prepayment. The return window is 7 days from delivery. Exchanges are unavailable.

### Editing products and stock

Use a new style ID for another colour and matching photos. Preserve existing IDs, sizes and their order. Each stock row is the original opening quantity per size, before reservations. Leave earlier stock records in place.


1. In [js/products.js](js/products.js) set one colour per style. Verify image, detailImage and shareImage. Set the final price in whole rupees and couponFloor between ₹32,999 and the selling price. Keep discountPercent at zero. Keep partner enquiries in the separate sneakers array.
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

The Boutique Edit has 60 styles. Elysian Threads Private Limited markets the collection. Confirm physical labels, legal disclosures, price ceilings and available quantities before adding items.

Women’s apparel has 48 designs. The [women’s footwear edit](womens-footwear.html) features 16 styles. The [men’s sneaker edit](mens-sneakers.html) links to 35 marketplace items. Update their separate references in js/products.js and rebuild pages with tools/refresh-seo.cjs.

Run `node tools/stock-list.cjs` and `node tools/refresh-seo.cjs` after stock or product changes. The hosted [catalogue feed](https://royalranchluxury.shop/catalogue.xml) includes the first illustrated colour of each style, by size. Free listings require an approved merchant profile and any additional brand identifiers and image disclosures requested by the destination platform.

## Search updates

Keep the public IndexNow verification text file at the site root. Send only the changed public canonical URLs after a verified release. Customer and account URLs never belong in a submission. Hosting redirects HTML filenames to extensionless URLs. Local file links keep the extension so they still work offline.
