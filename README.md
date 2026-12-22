# Royal Ranch

Royal Ranch is a mobile-friendly fashion store for men, women and children in India. It uses plain HTML, CSS and JavaScript. The images and Google Fonts are included, so you can preview the store without installing anything.

The catalogue contains 111 products confirmed in stock at their listed prices. Customers can search and filter products, choose sizes and colours, save favourites and add items to a shopping bag. The browser remembers the bag after a refresh.

## Preview the website

1. Download and extract the project folder. On GitHub, choose **Code → Download ZIP**.
2. Open the folder and double-click **index.html** in a recent browser.
3. Choose **Shop**, open a product and select **Add to bag**. Change a quantity and refresh to check that the bag is saved.

Keep the folders together. For a local preview, use one tab and allow browser storage. Opening WhatsApp requires an internet connection.

## Edit the store

Open the files in a text editor. Save your changes and refresh the browser.

The [Winter Collection](winter.html) includes nine styles with **Buy now** buttons. Each `styleCode` from RR-W01 to RR-W09 still works in search. A customer selects a size, then continues to checkout with their bag or chooses **Add to bag**. Product pages also support direct checkout.

The collection uses the `winterIds` list in [js/products.js](js/products.js). Each number points to one existing product. To change the order, move its number in that list. Run `node tools/refresh-seo.cjs` to refresh the saved pages for search engines after a catalogue change.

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

All 111 products support full payment on the hosted store. The original 102 have fixed discounts of 5% to 20%. The nine new winter designs use their approved prices without a markdown. Entering **ROYAL10** in the bag takes a further 10% off the sale subtotal. For example, a ₹10,000 piece with 20% off costs ₹8,000, or ₹7,200 with the code. After they enter delivery details the server checks prices and creates a pending order. Buyers can open a UPI app, scan the QR or transfer to the bank account and share the transaction reference. Staff must check the actual bank credit before confirming and dispatching. See the [payment guide](PAYMENTS.md).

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

### Editing products and stock

1. In [js/products.js](js/products.js), update the item details. Check its name, first colour, sizes, price in whole rupees and description. Replace both `image` and `shareImage` with matching photos. Add an `alt` field for a custom text description of the photo. Keep the product ID stable. The `price` field in the list is the original price. Set `discountPercent` to a whole number from 5 to 20, or use 0 to remove the discount. The shop and payment server calculate the sale price from those two fields. The same discount applies to every shopper until you change it.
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
