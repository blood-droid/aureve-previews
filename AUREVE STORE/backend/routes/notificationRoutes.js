const express = require("express");
const router = express.Router();

const Notification = require("../models/notification");
const { authenticateCustomer } = require("./customerRoutes");

// Get logged-in customer's notifications
router.get("/", authenticateCustomer, async (req, res) => {
    try {
        const notifications = await Notification.find({
            customerId: req.customerId
        }).sort({ createdAt: -1 });

        const unreadCount = notifications.filter(
            notification => !notification.isRead
        ).length;

        res.json({
            success: true,
            notifications,
            unreadCount
        });

    } catch (error) {
        console.error("Notification fetch error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load notifications."
        });
    }
});

// Mark one notification as read
router.patch("/:id/read", authenticateCustomer, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                customerId: req.customerId
            },
            {
                isRead: true
            },
            {
                returnDocument: "after"
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        res.json({
            success: true,
            notification
        });

    } catch (error) {
        console.error("Notification update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
});

// Mark all notifications as read
router.patch("/read-all", authenticateCustomer, async (req, res) => {
    try {
        await Notification.updateMany(
            {
                customerId: req.customerId,
                isRead: false
            },
            {
                isRead: true
            }
        );

        res.json({
            success: true,
            message: "All notifications marked as read."
        });

    } catch (error) {
        console.error("Mark all notifications error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
});

module.exports = router;