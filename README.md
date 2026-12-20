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
| [js/main.js](js/main.js) | Business contact details, UPI settings, promotions and shared navigation |
| [css/style.css](css/style.css) | Colours, fonts, spacing and mobile layouts |
| [images/](images/) | Store photography and product images |
| [fonts/](fonts/) | Local Google Fonts and their licences |

## How checkout works

Checkout prepares a WhatsApp message with the items, quantities, total and delivery details. The customer reviews it and taps **Send**. The boutique confirms the order, delivery charges and payment manually. Appointments and tracking requests also go through WhatsApp.

Before taking orders, edit the `STORE` settings at the top of [js/main.js](js/main.js).

- Set `whatsapp` to the business number with country code, using digits only. For India, use 91 followed by the ten-digit number. Until then, WhatsApp asks the customer to pick a contact.
- Set `phone` and `email` to your public business details.
- Set `upi` to your verified UPI ID and `qrImage` to the path of your payment QR image. Verify the payee in a UPI app. The website cannot verify payments.
- Replace the sample products and AI images, review the test discount code and confirm your shipping, returns and privacy policies.

Everything in the published site is public. Keep passwords, secret keys and customer records out of the project.

## Publish with GitHub Pages

For a public repository on GitHub Free, push the files to the `main` branch with `index.html` at the top level. Open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**, choose **main** and **/(root)**, then click **Save**.

The sharing links assume `https://royalranchluxury.com/`. If your published address is different, replace that address in the HTML files and `js/main.js`, including the repository path if needed. Test the published site on a phone before sharing it with customers.
