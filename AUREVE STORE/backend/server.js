
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// PRODUCT ROUTES
const productRoutes = require("./routes/productRoutes");
app.use("/api/products", productRoutes);

// ORDER ROUTES
const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

// M-PESA ROUTES
const mpesaRoutes = require("./routes/mpesaRoutes");
app.use("/api/mpesa", mpesaRoutes);

// CUSTOMER ROUTES
const customerRoutes = require("./routes/customerRoutes");
app.use("/api/customers", customerRoutes);

// NOTIFICATION ROUTES
const notificationRoutes = require("./routes/notificationRoutes");
app.use("/api/notifications", notificationRoutes);
// TEST ROUTE
app.get("/", (req, res) => {
    res.send("Welcome to AUREVÉ Backend!");
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "AUREVÉ Backend is running successfully!",
        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Disconnected"
    });
});

// CONNECT TO MONGODB ATLAS
mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("Connected to MongoDB Atlas successfully!");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`AUREVÉ Backend running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
    });
