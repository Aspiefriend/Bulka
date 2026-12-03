const YOOKASSA_API_URL = "http://host.docker.internal:3102/v3";
const authHeader =
  "Basic " +
  Buffer.from(
    `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
  ).toString("base64");

async function requestRefund(orderId, paymentId, total) {
  const response = await fetch(`${YOOKASSA_API_URL}/refunds`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotence-Key": `refund-${orderId}`,
      Authorization: authHeader,
    },
    body: JSON.stringify({
      payment_id: paymentId,
      amount: { value: total.toFixed(2), currency: "RUB" },
    }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(
      `Refund failed: ${response.status} ${JSON.stringify(body)}`,
    );
  }
  return response.json();
}

async function getPayment(paymentId) {
  const response = await fetch(`${YOOKASSA_API_URL}/payments/${paymentId}`, {
    headers: { Authorization: authHeader },
  });
  if (!response.ok) {
    throw new Error(`GET payment failed: ${response.status}`);
  }
  return response.json();
}

module.exports = { requestRefund, getPayment };
