
const express = require("express");
const crypto = require("crypto");
const Order = require("../models/order");

const router = express.Router();

const BASE_URL =
    process.env.MPESA_ENV === "production"
        ? "https://api.safaricom.co.ke"
        : "https://sandbox.safaricom.co.ke";

// FORMAT PHONE NUMBER
function formatPhone(phone) {
    let number = String(phone).replace(/\D/g, "");

    if (number.startsWith("0")) {
        number = "254" + number.slice(1);
    } else if (number.startsWith("7") || number.startsWith("1")) {
        number = "254" + number;
    }

    if (!/^254[71]\d{8}$/.test(number)) {
        throw new Error("Enter a valid Safaricom phone number.");
    }

    return number;
}

// GENERATE ACCESS TOKEN

async function readSafaricomResponse(response, requestName) {
    const responseText = await response.text();
console.log(
    "Safaricom response headers:",
    Object.fromEntries(response.headers.entries())
);
    console.log(
        `Safaricom ${requestName} HTTP status:`,
        response.status
    );

    console.log(
        `Safaricom ${requestName} response:`,
        responseText || "[EMPTY RESPONSE]"
    );

    if (!responseText.trim()) {
        throw new Error(
            `Safaricom ${requestName} returned an empty response. HTTP ${response.status}`
        );
    }

    try {
        return JSON.parse(responseText);
    } catch (error) {
        throw new Error(
            `Safaricom ${requestName} returned invalid JSON. HTTP ${response.status}`
        );
    }
}

async function getAccessToken() {
    const credentials = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
    ).toString("base64");

    console.log("M-Pesa OAuth URL:", BASE_URL);

    const response = await fetch(
        `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
        {
            method: "GET",
            headers: {
                "Authorization": `Basic ${credentials}`,
                "Accept": "application/json"
            }
        }
    );

    const data = await readSafaricomResponse(
        response,
        "Access Token"
    );

    if (!response.ok || !data.access_token) {
        throw new Error("Could not authenticate with Safaricom.");
    }

    return data.access_token;
}

// INITIATE STK PUSH
router.post("/stkpush", async (req, res) => {
    try {
        const { orderId, phone } = req.body;

        if (!orderId || !phone) {
            return res.status(400).json({
                success: false,
                message: "Order ID and phone number are required."
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        if (order.paymentMethod !== "M-Pesa") {
            return res.status(400).json({
                success: false,
                message: "This order was not placed using M-Pesa."
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(400).json({
                success: false,
                message: "This order has already been paid."
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be paid."
            });
        }

        const amount = Math.round(Number(order.subtotal));

        if (!Number.isSafeInteger(amount) || amount < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid order amount."
            });
        }

        const phoneNumber = formatPhone(phone);

        const shortcode = process.env.MPESA_SHORTCODE;
        const passkey = process.env.MPESA_PASSKEY;
        const callbackUrl = process.env.MPESA_CALLBACK_URL;

        if (!shortcode || !passkey || !callbackUrl) {
            throw new Error("M-Pesa configuration is incomplete.");
        }

        if (!callbackUrl.startsWith("https://")) {
            throw new Error("The callback URL must use HTTPS.");
        }

       const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
}).formatToParts(new Date());

const dateParts = Object.fromEntries(
    parts.map(part => [part.type, part.value])
);

const timestamp =
    dateParts.year +
    dateParts.month +
    dateParts.day +
    dateParts.hour +
    dateParts.minute +
    dateParts.second;

        const password = Buffer.from(
            shortcode + passkey + timestamp
        ).toString("base64");

        const accessToken = await getAccessToken();

        const stkResponse = await fetch(
            `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    BusinessShortCode: shortcode,
                    Password: password,
                    Timestamp: timestamp,
                    TransactionType: "CustomerPayBillOnline",
                    Amount: amount,
                    PartyA: phoneNumber,
                    PartyB: shortcode,
                    PhoneNumber: phoneNumber,
                    CallBackURL: callbackUrl,
                    AccountReference: "AUR" + order._id.toString().slice(-8),
                    TransactionDesc: "AUREVE Order"
                })
            }
        );

       const data = await readSafaricomResponse(
    stkResponse,
    "STK Push"
);
        if (!stkResponse.ok || data.ResponseCode !== "0") {
            return res.status(400).json({
                success: false,
                message: data.errorMessage || data.ResponseDescription ||
                    "Safaricom could not initiate the payment."
            });
        }

        order.mpesaCheckoutRequestId = data.CheckoutRequestID;
        order.mpesaMerchantRequestId = data.MerchantRequestID;
        order.mpesaPhoneNumber = phoneNumber;

        await order.save();

        res.json({
            success: true,
            message: "Payment prompt sent. Check your phone.",
            checkoutRequestId: data.CheckoutRequestID
        });

    } catch (error) {
        console.error("M-Pesa STK Push error:", error.message);

        res.status(500).json({
            success: false,
            message: error.message || "Unable to start M-Pesa payment."
        });
    }
});

// RECEIVE SAFARICOM PAYMENT CALLBACK
router.post("/callback", async (req, res) => {
console.log("========== AUREVE CALLBACK RECEIVED ==========");
console.log("Callback body:", JSON.stringify(req.body, null, 2));

    try {
        const callback = req.body?.Body?.stkCallback;

       if (!callback) {
    console.error("M-Pesa callback received without stkCallback.");
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
        const order = await Order.findOne({
            mpesaCheckoutRequestId: callback.CheckoutRequestID
        });

        if (!order) {
    console.error(
        "No order found for CheckoutRequestID:",
        callback.CheckoutRequestID
    );

    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
}

if (order.paymentStatus === "Paid") {
    console.log("Order already marked as Paid:", order._id);

    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
        if (Number(callback.ResultCode) === 0) {
            console.log("SUCCESS CALLBACK DETECTED!");
console.log("Checkout Request ID:", callback.CheckoutRequestID);
console.log("Callback Metadata:", JSON.stringify(
    callback.CallbackMetadata,
    null,
    2
));
console.log("Expected order amount:", order.subtotal);
            const items = callback.CallbackMetadata?.Item || [];

            const getItem = name =>
                items.find(item => item.Name === name)?.Value;

            const receipt = getItem("MpesaReceiptNumber");
            const paidAmount = Number(getItem("Amount"));

            if (
                !receipt ||
                !Number.isFinite(paidAmount) ||
                paidAmount !== Math.round(Number(order.subtotal))
            ) {
                console.error("M-Pesa callback verification failed.", {
    receipt,
    paidAmount,
    expectedAmount: Math.round(Number(order.subtotal))
});
                return res.json({
                    ResultCode: 0,
                    ResultDesc: "Accepted"
                });
            }

            order.paymentStatus = "Paid";
            order.mpesaReceiptNumber = String(receipt);

            await order.save();

            console.log("AUREVE payment confirmed:", receipt);

        } else {
            order.paymentStatus = "Failed";
            await order.save();

            console.log("M-Pesa payment failed:", callback.ResultDesc);
        }

        res.json({
            ResultCode: 0,
            ResultDesc: "Accepted"
        });

    } catch (error) {
        console.error("M-Pesa callback error:", error.message);

        res.json({
            ResultCode: 0,
            ResultDesc: "Accepted"
        });
    }
});

module.exports = router;
