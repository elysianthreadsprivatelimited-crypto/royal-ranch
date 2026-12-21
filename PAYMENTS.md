# Royal Ranch payment setup

Checkout shows Razorpay, cash on delivery, payment link or bank transfer, and WhatsApp concierge in that order. Razorpay is selected by default when available. It supports full payment by UPI, debit card, credit card or net banking. If Razorpay is off, eligible orders can still use bank transfer, but the COD advance is unavailable. All 102 current sample products are for preview only. A single sample in the bag prevents any payment.

| Total after discounts | Full online payment | Cash on delivery |
| --- | --- | --- |
| ₹29,999 | ₹29,999 | ₹5,999.80 online + ₹23,999.20 in cash |
| ₹50,000 | ₹50,000 | ₹10,000 online + ₹40,000 in cash |
| ₹50,001 | ₹50,001 | Unavailable |

The buyer must agree to the non-refundable 20% advance before continuing with cash on delivery. Statutory rights are unaffected. Razorpay collects only the online portion. Your courier must collect the cash balance. Check that the courier can collect the exact balance, including paise.

## Preview today

1. Open [the pocket square sample](https://royalranchluxury.shop/products/rr-15/) and add one to an empty bag.
2. Go to checkout and check that **Pay online with Razorpay** appears first and is selected. Choose **Cash on delivery** to see the two amounts. You can read the terms without entering an address.
3. Choose **Payment link or bank transfer** to preview the total. Samples cannot generate a payment link or reveal bank details.
4. Choose **WhatsApp concierge** and tap **Chat with a personal shopper**. Check the bag and total in the WhatsApp draft. You can close it without sending. This choice skips the delivery form, and it never submits an order or starts a payment.
5. Return to the bag and increase the quantity to two. COD is now unavailable. You can still ask the concierge for help. Never send payment for a sample.

## WhatsApp concierge

The concierge works for every bag, including high-value purchases and samples. The draft contains product names and references, variants, quantities, prices, any discount and the total. It excludes contact details, the address and the gift note. Customers decide when to send it. The separate **Ask on WhatsApp** button under the delivery form includes the entered delivery details. Both routes use +91 9973010775. The telephone support line stays at +91 9241916402. Confirm availability and pricing before sharing payment instructions.

## Before accepting money

1. Complete merchant activation in the [Razorpay Dashboard](https://dashboard.razorpay.com/). Check UPI, debit cards, credit cards, net banking, account limits and automatic capture. A payment that is only authorised will stay unconfirmed.
2. Confirm real prices, stock by variant, taxes, shipping, wrapping and returns before enabling a product. The site currently charges the displayed total after discounts. There is no separate shipping or tax calculation. Review the example **ROYAL10** code in `js/payments.js`. Review advance and cancellation wording with an Indian consumer-law adviser before launch.
3. Keep testing separate from live orders. On a private test copy use Razorpay Test Mode, an approved test product and invented delivery details. Leave the public samples unverified. Follow the [catalogue instructions](README.md#when-you-have-real-products) and republish the catalogue and server together whenever products change.
4. In Razorpay, add a webhook for **payment.captured** at your test copy's HTTPS address followed by `/api/payments/webhook`. Choose a random, separate webhook secret. For the public store the endpoint is `https://royalranchluxury.shop/api/payments/webhook`. Use the correct environment for each endpoint.
5. Have the site administrator set the four values listed in [.env.example](.env.example) in the host's private server environment. Set the mode to `test` with Test Mode keys for testing. The key ID and secret come from Razorpay. The webhook secret must match step 4. Never paste secrets into chat, the storefront, a ZIP or GitHub. Republish after configuration. [Check the public payment mode](https://royalranchluxury.shop/api/payments/config) without displaying any keys.
6. On the test copy, complete a full payment and a COD advance. Also try cancelling, a failed payment, discounts, the ₹50,000 boundary and a lost browser connection. Confirm amounts and captured status in Razorpay and in the private orders table. Test mode does not collect money.
7. When ready, publish verified in-stock products, configure the live webhook, replace the test credentials with the corresponding live credentials and switch the mode to `live`. Verify a controlled order and the courier amount before wider launch. Switch the mode to `off` to stop new online payments. Keep the webhook active for outstanding payments.

## Direct bank transfers

The hosted checkout issues bank transfer links only for a fully verified, in-stock bag with private bank settings. Sample products cannot request payment details. The buyer enters delivery information, then sees the beneficiary, account number, IFSC, full total and order reference. The QR appears only if the bank’s original reusable image has been checked and configured.

A request creates an entry in the private `royal_transfers` table. Its amount is in paise. Staff must match the buyer’s order reference and transaction number (UTR) with the actual settled bank credit before confirming or dispatching the order. Keep a separate reconciliation record. Opening the bank details or emailing a reference never marks a payment as received.

The server setting `ROYAL_BANK` contains a JSON object with `enabled`, `payee`, `name`, `branch`, `account` and `ifsc`. Keep the account number as text. When the original QR is approved, add its verified `upi` value and save its PNG as base64 in `ROYAL_QR_PNG`. Store both as private settings. Never commit a cheque image, merchant account number or payment code.

Direct transfers work independently of Razorpay. Razorpay test mode disables direct transfers. To disable the manual option, set `enabled` to false and republish. Review this setting before marking the first product as available.

### Bank transfer links

Use the reusable link supplied privately in chat with buyers who have a confirmed invoice. The link displays the bank account and payment instructions. It cannot initiate or confirm a transfer. Send the customer their invoice separately. Anyone with the complete link can view the receiving account details. Keep it out of public listings.

For an eligible bank transfer request, choose **Payment link or bank transfer**, enter delivery details and press **Get payment link**. Then use **Open bank transfer link** or **Copy payment link**. That order’s link retrieves its original full total and reference. The customer can also open `/pay` and paste their transfer reference. The page never shows delivery information. Orders can be paid outside the site, so always check for previous payments before requesting a transfer.

The reusable link uses a random 24-byte code in the URL fragment. Store only the SHA-256 digest of the 48-character lowercase hexadecimal code in the private `ROYAL_INVOICE_LINK_HASH` setting. To revoke the reusable link, remove the setting and republish. To replace it, set the digest of a fresh code, republish and send the new link privately. Both link types depend on the existing bank settings. Do not use either for samples.

## Handling Razorpay orders

Only fulfil orders in **live** mode with a captured payment matching the Razorpay Dashboard. Find a buyer's order using the reference or the Razorpay order ID in the private `royal_orders` table in Sites. The receipt in Razorpay is RR followed by the reference without hyphens. Check the payment for later refunds or disputes before dispatch. A pending row, a WhatsApp message or a screenshot is insufficient.

The order details include delivery information, product options, gift requests and discounts. Divide `now_paise` and `delivery_paise` by 100 for rupees. For COD the captured amount covers only the advance. Arrange cash collection and reconcile it separately. Refunds, cancellations, inventory changes and courier collection are handled by staff. Restrict database access and clean up abandoned checkouts under your retention policy.

## For the site administrator

- The HTML, CSS and browser scripts work as local files. Static copies have preview and WhatsApp only. The hosted integration also needs a same-origin HTTPS Cloudflare Worker, an assets binding and a private D1 database bound as `DB`. Only the server reads credentials.
- Run `node --test tests/payments.cjs` with Node 24 for offline fixtures. No packages or credentials are needed.
- For a hosted update, copy public storefront files into `dist/client/`. Run `node tools/payment-server.cjs > dist/server/index.js` from the source folder after creating the output directory. This combines the catalogue, shared rules and Worker using plain JavaScript. Copy the numbered SQL files and `payments/meta/` journal into `dist/drizzle/`. Keep the original Site ID and database binding. Never reapply an installed migration or copy private configuration into the client directory.
- For each approved order the server recalculates the total, creates an INR order and verifies the signature and captured payment. A signed webhook also reconciles payments if the buyer closes the tab. Check pending payments in the Dashboard before asking anyone to retry.
- See [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), [payment lookup](https://razorpay.com/docs/api/payments/fetch-with-id/) and [webhook verification](https://razorpay.com/docs/webhooks/validate-test/).
