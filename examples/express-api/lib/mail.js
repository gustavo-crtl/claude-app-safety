// Sends an e-mail through the provider's HTTP API.
async function sendMail(to, subject, text) {
  await fetch(process.env.MAIL_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.MAIL_API_KEY}` },
    body: JSON.stringify({ to, subject, text }),
  });
}

module.exports = { sendMail };
