
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        reference: {
            type: String,
            required: true,
            unique: true
        },

        customerId: {
            type: String,
            default: null
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        customer: {
            fullName: {
                type: String,
                required: true
            },
            phone: {
                type: String,
                required: true
            },
            email: {
                type: String,
                required: true
            }
        },

        delivery: {
            county: {
                type: String,
                required: true
            },
            town: {
                type: String,
                required: true
            },
            address: {
                type: String,
                required: true
            }
        },

        paymentMethod: {
            type: String,
            enum: ["M-Pesa", "Card"],
            required: true
        },

        paymentStatus: {
            type: String,
            default: "Pending"
        },
        mpesaCheckoutRequestId: { type: String, default: null },
mpesaMerchantRequestId: { type: String, default: null },
mpesaReceiptNumber: { type: String, default: null },
mpesaPhoneNumber: { type: String, default: null },

        orderStatus: {
            type: String,
            default: "Received"
        },

        products: [
            {
                productId: String,
                name: String,
                category: String,
                price: Number,
                image: String,
                quantity: Number
            }
        ],

        subtotal: {
            type: Number,
            required: true,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Order", orderSchema);
