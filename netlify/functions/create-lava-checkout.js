// Netlify Function: creates a Lava.top checkout/invoice without exposing your API key in index.html.
// Required Netlify Environment Variables:
// LAVA_API_KEY, LAVA_PRODUCT_ID, SITE_URL

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const LAVA_API_KEY = process.env.LAVA_API_KEY;
    const LAVA_PRODUCT_ID = process.env.LAVA_PRODUCT_ID;
    const SITE_URL = process.env.SITE_URL || "https://marriagerestoration.online";

    if (!LAVA_API_KEY || !LAVA_PRODUCT_ID) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Missing LAVA_API_KEY or LAVA_PRODUCT_ID in Netlify Environment Variables" }),
      };
    }

    const body = JSON.parse(event.body || "{}");
    const email = String(body.email || "").trim();

    if (!email || !email.includes("@")) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Valid email is required" }),
      };
    }

    const payload = {
      product_id: LAVA_PRODUCT_ID,
      productId: LAVA_PRODUCT_ID,
      email,
      currency: "USD",
      success_url: `${SITE_URL}/success.html`,
      successUrl: `${SITE_URL}/success.html`,
      fail_url: `${SITE_URL}/#buy`,
      failUrl: `${SITE_URL}/#buy`,
    };

    const lavaResponse = await fetch("https://gate.lava.top/api/v2/invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LAVA_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const dataText = await lavaResponse.text();
    let data;
    try {
      data = JSON.parse(dataText);
    } catch {
      data = { raw: dataText };
    }

    if (!lavaResponse.ok) {
      return {
        statusCode: lavaResponse.status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "Lava checkout creation failed",
          details: data,
        }),
      };
    }

    const checkoutUrl =
      data.checkoutUrl ||
      data.checkout_url ||
      data.paymentUrl ||
      data.payment_url ||
      data.url ||
      data.invoice_url ||
      data.invoiceUrl ||
      (data.data && (data.data.checkoutUrl || data.data.checkout_url || data.data.paymentUrl || data.data.payment_url || data.data.url || data.data.invoice_url || data.data.invoiceUrl));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkoutUrl,
        raw: data,
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Server error",
        message: error.message,
      }),
    };
  }
};
