# Royal Ranch

Royal Ranch is a mobile-friendly fashion store for men, women and children in India. It uses plain HTML, CSS and JavaScript. The images and Google Fonts are included, so you can preview the store without installing anything.

The catalogue contains 102 sample products. Customers can search and filter products, choose sizes and colours, save favourites and add items to a shopping bag. The browser remembers the bag after a refresh.

## Preview the website

1. Download and extract the project folder. On GitHub, choose **Code → Download ZIP**.
2. Open the folder and double-click **index.html** in a recent browser.
3. Choose **Shop**, open a product and select **Add to bag**. Change a quantity and refresh to check that the bag is saved.

Keep the folders together. For a local preview, use one tab and allow browser storage. Opening WhatsApp requires an internet connection.

## Edit the store

Open the files in a text editor. Save your changes and refresh the browser.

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

All 102 products are samples. Shoppers can preview payment amounts or share their bag with the WhatsApp concierge without entering delivery details. No sample, mixed, out-of-stock or pre-order bag can be paid for. Local and static previews can’t process real payments.

Checkout lists Razorpay first, followed by cash on delivery, a payment link or bank transfer, and WhatsApp concierge. When enabled, Razorpay is selected by default for UPI, debit cards, credit cards and net banking. At ₹50,000 or less after discounts, the buyer can also accept a non-refundable 20% advance and pay the remaining 80% in cash on delivery. Above ₹50,000 only full payment is available. Amounts use integer paise.

For eligible full payments, the hosted checkout also supports direct bank transfer. Staff must verify the credit with the bank. See the [payment setup guide](PAYMENTS.md) before taking any payments. Payment collection stays off until the server is configured. Keep private keys and customer records out of the project.

WhatsApp concierge, appointment and tracking requests go to +91 9973010775. Customer care calls go to +91 9241916402. To change these numbers, edit `STORE` in [js/main.js](js/main.js). Include the country code in `whatsapp` and use ten digits for `phone`.

## Publish the website

The site uses `https://royalranchluxury.shop/` as its main address. Keep a copy on GitHub. The instructions below are for a static catalogue. Automatic payments also require the server described in [PAYMENTS.md](PAYMENTS.md). [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) restrict commercial ecommerce hosting.

1. Connect the `main` branch to your host or upload the storefront files. Leave the build command empty. Publish from the folder containing `index.html`.
2. Include all the top-level HTML files, `css/`, `fonts/`, `images/`, `js/`, `products/`, both favicons, [robots.txt](robots.txt) and [sitemap.xml](sitemap.xml). Keep the folder names unchanged. The host needs to serve each folder's `index.html` and preserve links ending in `.html`.
3. Set `royalranchluxury.shop` as the main domain. Redirect `www` to it. Use only the DNS destinations from the active host for these two addresses. Keep email and verification records intact.
4. Check that the homepage, `/shop.html`, `/products/rr-1/`, `/sitemap.xml` and `/robots.txt` open over HTTPS. Check that the sitemap shows the Royal Ranch pages before submitting it to Google.

## Search and sharing

The homepage, shop, five categories and customer guides have their own titles, descriptions and link previews. The sitemap lists 16 public pages while the catalogue is in preview. Sample products, the generic product template and customer-specific pages such as the bag and checkout carry `noindex`. Google needs to be able to read these pages to see that instruction. Keep them accessible to crawlers.

Each product has its own share link, such as `https://royalranchluxury.shop/products/rr-1/`. Share these links so apps can read the photo and description without running JavaScript. Older links such as `product.html?id=1` still work in the browser.

### When you have real products

1. In [js/products.js](js/products.js), replace the sample details for that item. Check its name, first colour, sizes, price in whole rupees and description. Replace both `image` and `shareImage` with matching photos. Add an `alt` field for a custom text description of the photo. Keep the product ID stable.
2. Only after checking the product, price and stock, change `verified: false` to `verified: true, availability: "InStock"`. Use `"OutOfStock"` or `"PreOrder"` when appropriate. Keep every other sample marked `false`.
3. After any catalogue change, refresh the saved product pages, sharing previews, category listings and sitemap. From the project folder on a computer with Node.js, run the following command. This editing helper uses no extra packages. Browsing and hosting the finished site require no Node.js installation.

   ```sh
   node tools/refresh-seo.cjs
   ```

4. Check the printed counts. If you permanently removed an item, also remove its old `products/rr-ID/` folder before uploading. Publish all updated files together, including the generated HTML and sitemap.
5. Test a published product in the [Rich Results Test](https://search.google.com/test/rich-results). A verified product includes an offer in INR with its availability. Sample pages have basic Product data only. They are excluded from search and do not qualify for product price results.

For a domain change, update the main address in the top-level HTML files and `storeURL` in [js/products.js](js/products.js), then refresh the saved pages. Always update the original files instead of editing generated pages in `products/` by hand.
