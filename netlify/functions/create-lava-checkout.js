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
        body: JSON.stringify({
          error: "Missing Lava API settings",
          hasApiKey: Boolean(LAVA_API_KEY),
          hasProductId: Boolean(LAVA_PRODUCT_ID),
        }),
      };
    }

    const requestBody = JSON.parse(event.body || "{}");
    const email = String(requestBody.email || "").trim();

    if (!email || !email.includes("@")) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Valid email is required" }),
      };
    }

    const payload = {
      productId: LAVA_PRODUCT_ID,
      buyer: {
        email: email,
      },
      contractType: "INVOICE",
      currency: "USD",
      successUrl: `${SITE_URL}/success.html`,
      failUrl: `${SITE_URL}/`,
    };

    const lavaResponse = await fetch("https://gate.lava.top/api/v2/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-Api-Key": LAVA_API_KEY,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await lavaResponse.text();

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { raw: responseText };
    }

    if (!lavaResponse.ok) {
      console.error("Lava API error:", {
        status: lavaResponse.status,
        payload,
        response: data,
      });

      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "Lava checkout creation failed",
          status: lavaResponse.status,
          details: data,
        }),
      };
    }

    const checkoutUrl =
      data.paymentUrl ||
      data.payment_url ||
      data.checkoutUrl ||
      data.checkout_url ||
      data.url ||
      data.link ||
      data.invoiceUrl ||
      data.invoice_url ||
      data.contractUrl ||
      data.contract_url ||
      data?.data?.paymentUrl ||
      data?.data?.payment_url ||
      data?.data?.checkoutUrl ||
      data?.data?.checkout_url ||
      data?.data?.url ||
      data?.data?.link ||
      data?.data?.invoiceUrl ||
      data?.data?.invoice_url ||
      data?.data?.contractUrl ||
      data?.data?.contract_url;

    if (!checkoutUrl) {
      console.error("Lava API returned no checkout URL:", data);

      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "No checkout URL returned by Lava",
          details: data,
        }),
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkoutUrl,
      }),
    };
  } catch (error) {
    console.error("Function error:", error);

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
