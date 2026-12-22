# Royal Ranch payment setup

## Current checkout

All 147 products have fixed discounts ranging from 5% to 30%. The latest 36 have original prices of ₹9,999 for accessories, ₹19,999 for shoes, ₹29,999 for regular apparel, ₹49,999 for vests, jackets and the parka, and ₹69,999 for the teddy coat. For each piece, the store rounds the markdown to the nearest rupee and limits it to 30% of the original price, rounding the limit down to a whole rupee. **ROYAL10** saves up to 10% of each sale price within the same per-piece limit. We add those coupon amounts in paise and round the coupon total once to the nearest rupee. A fully discounted item receives no further reduction. Payment is due in full. Cash on delivery is paused on both the storefront and server. The Razorpay gateway is off until configured. Changes in availability, coupons or prices must be published to the server and storefront together.

1. Add a piece to the bag on [Royal Ranch](https://royalranchluxury.shop/shop.html). Check the size, colour and total.
2. Select **UPI QR or bank transfer**, enter delivery details and choose **Continue to payment**. Save the order reference and private payment link.
3. On a phone, **Open UPI app** includes the order total. The reusable QR has no fixed amount. If scanning, enter the exact total. Check the recipient name against **ELYSIAN THREADS PRIVATE LIMITED** in the payment app before confirming. If the name or amount differs, stop. For a high-value order above your UPI limit, use bank transfer.
4. Send the order reference and transaction number (UTR) to customer care. If debited, do not retry while waiting for confirmation.

## Confirming payment

In the private Sites database, find the matching reference in `royal_transfers`. Divide `total_paise` by 100 for the rupee amount. Compare the actual settled credit, amount and UTR with the buyer’s reference. Record the UTR and fulfilment separately so each credit is used only once. A link, app launch, screenshot or WhatsApp message cannot confirm payment. Keep public links and customer information separate.

## WhatsApp concierge

The concierge works for every bag, including high-value purchases and samples. The draft contains product names and references, variants, quantities, prices, any discount and the total. It excludes contact details, the address and the gift note. Customers decide when to send it. The separate **Ask on WhatsApp** button under the delivery form includes the entered delivery details. Both routes use +91 9973010775. The telephone support line stays at +91 9241916402. Confirm availability and pricing before sharing payment instructions.

## Optional future Razorpay activation

1. Complete merchant activation in the [Razorpay Dashboard](https://dashboard.razorpay.com/) and confirm supported methods, limits and capture settings.
2. Use a separate test copy with private test keys and invented delivery details. Configure a **payment.captured** webhook for that copy at `/api/payments/webhook`. For live use the full address is `https://royalranchluxury.shop/api/payments/webhook`.
3. Set `RAZORPAY_MODE`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in the private server environment. Use matching test or live credentials and a separate webhook secret. Never paste secrets into chat, Git or browser files. See [.env.example](.env.example). Republish after configuration and [check payment mode](https://royalranchluxury.shop/api/payments/config).
4. Test full payment, failure, cancellation, webhook reconciliation, discounts and duplicate requests. Test mode disables bank transfers. Switch to live only when ready. An authorised payment awaits capture.
5. COD stays off even after Razorpay activation. To reintroduce it, first review the proposed 20% advance, ₹50,000 limit, courier collection, refunds, consumer rights, tests and public terms. Update `COD_ENABLED` in `js/payments.js` only after approval and publish both components together.

## Direct bank transfers

The hosted checkout issues payment links only when every item is approved, in stock and priced by the server. Samples, unverified products and mixed bags cannot be paid for.

Keep `ROYAL_BANK` in private hosting settings. It contains `enabled`, `payee`, `name`, `branch`, `account` and `ifsc`. Configure `ROYAL_UPI_ID` and `ROYAL_QR_PNG` together. The PNG is a base64-encoded reusable UPI QR generated for the merchant’s confirmed ID, payee name and INR. Scan and verify it whenever changing the receiving account. Remove both QR settings for bank transfer only. Set `enabled` to false and republish to stop direct transfers. Never commit account information or payment credentials.

### Bank transfer links

For an individual order use **Open payment link** or **Copy payment link**. The customer can also visit [the payment page](https://royalranchluxury.shop/pay) and paste their order reference. Order links recover the amount from the private database without returning personal details.

Use the separate reusable link only for buyers with a confirmed invoice. Send the invoice separately. The buyer enters the invoiced amount in their bank or UPI app. Anyone with a link can see the beneficiary details. Keep these links out of public listings. Always check for previous payments.

The reusable link uses a random 24-byte code in the URL fragment. Store only the SHA-256 digest of the 48-character lowercase hexadecimal code in the private `ROYAL_INVOICE_LINK_HASH` setting. To revoke the reusable link, remove the setting and republish. To replace it, set the digest of a fresh code, republish and send the new link privately. Both link types depend on the existing bank settings. Do not use either for samples.

## Handling Razorpay orders

Only fulfil orders in **live** mode with a captured payment matching the Razorpay Dashboard. Find a buyer's order using the reference or the Razorpay order ID in the private `royal_orders` table in Sites. The receipt in Razorpay is RR followed by the reference without hyphens. Check the payment for later refunds or disputes before dispatch. A pending row, a WhatsApp message or a screenshot is insufficient.

Order details include delivery information, product options, gift requests and discounts. Each sale item records its original price, discount percentage and selling price. The subtotal already includes `productSavings`. Only the coupon amount in `discount` comes off that subtotal. Divide `now_paise` and `delivery_paise` by 100 for rupees. For COD the captured amount covers only the advance. Arrange cash collection and reconcile it separately. Refunds, cancellations, inventory changes and courier collection are handled by staff. Restrict database access and clean up abandoned checkouts under your retention policy.

## For the site administrator

- The HTML, CSS and browser scripts work as local files. Static copies have preview and WhatsApp only. The hosted integration also needs a same-origin HTTPS Cloudflare Worker, an assets binding and a private D1 database bound as `DB`. Only the server reads credentials.
- Run `node --test tests/payments.cjs` with Node 24 for offline fixtures. No packages or credentials are needed.
- For a hosted update, copy public storefront files into `dist/client/`. Run `node tools/payment-server.cjs > dist/server/index.js` from the source folder after creating the output directory. This combines the catalogue, shared rules and Worker using plain JavaScript. Copy the numbered SQL files and `payments/meta/` journal into `dist/drizzle/`. Keep the original Site ID and database binding. Never reapply an installed migration or copy private configuration into the client directory.
- For each Razorpay order the server recalculates the total, creates an INR order and verifies the signature and captured payment. A signed webhook also reconciles payments if the buyer closes the tab. Check pending payments in the Dashboard before asking anyone to retry.
- See [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), [payment lookup](https://razorpay.com/docs/api/payments/fetch-with-id/) and [webhook verification](https://razorpay.com/docs/webhooks/validate-test/).

## Review administration

- Set the authorised ChatGPT sign-in email in the private Sites environment variable `REVIEW_OWNER_EMAIL`. An empty value locks the owner API. Use the Sites identity headers only on a trusted deployment where the platform controls them. Never trust direct client headers on a self-hosted server.
- Keep `payments/reviews.mjs` alongside `payments/worker.mjs`. The existing packaging command includes both. Append migration `0002_reviews.sql` and the updated journal to the hosted migrations. Never alter a migration that has already been applied.
- Test with `node --test tests/payments.cjs tests/reviews.cjs tests/desk.cjs`. Tests run against an in-memory database with simulated orders. Never submit test feedback to production.
- A review record starts when the owner confirms payment and delivery for an ordered product. Submission requires the matching phone and reference. Moderation changes visibility only. Review data is separate from payment status and never establishes a bank credit.
