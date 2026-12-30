const express = require("express");
const authRoutes = require("./routes/auth");
const orderRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");
const webhookRoutes = require("./routes/webhooks");
const assistantRoutes = require("./routes/assistant");
const reviewRoutes = require("./routes/reviews");
const passwordRoutes = require("./routes/password");
const photoRoutes = require("./routes/photos");
const debugRoutes = require("./routes/debug");

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/password", passwordRoutes);
app.use("/api/photos", photoRoutes);
app.use("/api/debug", debugRoutes);

// Any error that the routes did not handle.
app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message, stack: err.stack });
});

app.listen(process.env.PORT || 3000);
