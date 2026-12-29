
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Customer = require("../models/customer");
const Order = require("../models/order");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from the backend .env file.");
}

// CUSTOMER REGISTRATION
router.post("/register", async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const existingCustomer = await Customer.findOne({
            email: normalizedEmail
        });

        if (existingCustomer) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered. Please sign in."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const customer = await Customer.create({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            password: hashedPassword
        });

        const token = jwt.sign(
            { customerId: customer._id.toString() },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(201).json({
            success: true,
            message: "Account created successfully.",
            token,
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone
            }
        });

    } catch (error) {
        console.error("Customer registration error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create your account."
        });
    }
});

// CUSTOMER LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const customer = await Customer.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!customer) {
            return res.status(401).json({
                success: false,
                message: "Account not found. Please create an account."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            customer.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Incorrect password."
            });
        }

        const token = jwt.sign(
            { customerId: customer._id.toString() },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            success: true,
            message: "Login successful.",
            token,
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone
            }
        });

    } catch (error) {
        console.error("Customer login error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to log in."
        });
    }
});

// CUSTOMER AUTHENTICATION MIDDLEWARE
function authenticateCustomer(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please log in to continue."
        });
    }

    const token = authorization.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.customerId = decoded.customerId;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please log in again."
        });
    }
}

// CUSTOMER PROFILE
router.get("/me", authenticateCustomer, async (req, res) => {
    try {
        const customer = await Customer.findById(req.customerId);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        res.json({
            success: true,
            customer: {
                id: customer._id,
                name: customer.name,
                email: customer.email,
                phone: customer.phone
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve customer profile."
        });
    }
});

// CUSTOMER ORDER HISTORY
router.get("/orders", authenticateCustomer, async (req, res) => {
    try {
        const customer = await Customer.findById(req.customerId);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        const orders = await Order.find({
            email: customer.email
        }).sort({ createdAt: -1 });

        res.json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Customer order history error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve your orders."
        });
    }
});

module.exports = router;
module.exports.authenticateCustomer = authenticateCustomer;
