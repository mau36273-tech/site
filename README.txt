Upload this whole folder to Netlify, not only index.html.

Files:
- index.html
- success.html
- netlify/functions/create-lava-checkout.js

Netlify Environment Variables needed:
- LAVA_API_KEY
- LAVA_PRODUCT_ID
- SITE_URL = https://marriagerestoration.online

If checkout does not open, check:
Netlify -> Deploys -> Function logs -> create-lava-checkout
and send the error text.
