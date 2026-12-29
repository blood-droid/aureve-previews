
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Order = require("../models/order");
const Product = require("../models/product");
const Customer = require("../models/customer");
const Notification = require("../models/notification");

// GET ALL ORDERS
router.get("/", async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });

        res.json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Fetch orders error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve orders."
        });
    }
});



// UPDATE ORDER AND PAYMENT STATUS
router.patch("/:id/status", async (req, res) => {
    try {
        const { orderStatus, paymentStatus } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        const allowedOrderStatuses = [
            "Received",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        const allowedPaymentStatuses = [
            "Pending",
            "Paid",
            "Failed",
            "Refunded"
        ];

        if (
            orderStatus === undefined &&
            paymentStatus === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide a status to update."
            });
        }

        if (
            orderStatus !== undefined &&
            !allowedOrderStatuses.includes(orderStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status."
            });
        }

        if (
            paymentStatus !== undefined &&
            !allowedPaymentStatuses.includes(paymentStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status."
            });
        }

        // Get the existing order before updating
        const existingOrder = await Order.findById(req.params.id);

        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const previousStatus = existingOrder.orderStatus;

        const updates = {};

        if (orderStatus !== undefined) {
            updates.orderStatus = orderStatus;
        }

        if (paymentStatus !== undefined) {
            updates.paymentStatus = paymentStatus;
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { returnDocument: "after", runValidators: true }
        );

        // Create a customer notification only for a real status change
        if (
            orderStatus !== undefined &&
            previousStatus !== orderStatus
        ) {
            try {
                let customer = null;

                // First try the customer ID
                if (
                    existingOrder.customerId &&
                    mongoose.isValidObjectId(existingOrder.customerId)
                ) {
                    customer = await Customer.findById(
                        existingOrder.customerId
                    );
                }

                // Fall back to the order email for older orders
                if (!customer && existingOrder.email) {
                    customer = await Customer.findOne({
                        email: existingOrder.email.toLowerCase().trim()
                    });
                }

                if (customer) {
                    await Notification.create({
                        customerId: customer._id,
                        orderId: order._id,
                        orderReference: order.reference,
                        title: "Order Update",
                        message: `Your order ${order.reference} is now ${orderStatus}.`,
                        orderStatus: orderStatus
                    });
                }
            } catch (notificationError) {
                // Do not fail the order update if notification creation fails
                console.error(
                    "Notification creation error:",
                    notificationError.message
                );
            }
        }

        res.json({
            success: true,
            message: "Order status updated successfully.",
            order
        });

    } catch (error) {
        console.error("Update order error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update order status."
        });
    }
});


// CREATE NEW ORDER
router.post("/", async (req, res) => {
    try {
        const {
            customerId,
            customer,
            delivery,
            paymentMethod,
            products
        } = req.body;

        if (
            !customer ||
            !customer.fullName ||
            !customer.phone ||
            !customer.email ||
            !delivery ||
            !delivery.county ||
            !delivery.town ||
            !delivery.address ||
            !["M-Pesa", "Card"].includes(paymentMethod) ||
            !Array.isArray(products) ||
            products.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required order details."
            });
        }

        // VERIFY PRODUCTS AND USE DATABASE PRICES
        const orderProducts = [];

        for (const item of products) {
            const productId = item.id || item._id;
            const quantity = Number(item.quantity);

            if (
                !productId ||
                !Number.isInteger(quantity) ||
                quantity < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product or quantity."
                });
            }

            const databaseProduct = await Product.findById(productId);

            if (!databaseProduct) {
                return res.status(404).json({
                    success: false,
                    message: "One of the products could not be found."
                });
            }

            orderProducts.push({
                productId: databaseProduct._id.toString(),
                name: databaseProduct.name,
                category: databaseProduct.category,
                price: databaseProduct.price,
                image: databaseProduct.image,
                quantity
            });
        }

        // CALCULATE TOTAL USING DATABASE PRICES
        const subtotal = orderProducts.reduce(
            (total, item) =>
                total + item.price * item.quantity,
            0
        );

        const order = new Order({
            reference: "AUR-" + Date.now(),
            customerId: customerId || null,
            email: customer.email.trim().toLowerCase(),
            customer,
            delivery,
            paymentMethod,
            paymentStatus: "Pending",
            orderStatus: "Received",
            products: orderProducts,
            subtotal
        });

        await order.save();

        res.status(201).json({
            success: true,
            message: "Your order has been received successfully!",
            order
        });

    } catch (error) {
        console.error("Order creation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to process your order."
        });
    }
});

module.exports = router;
