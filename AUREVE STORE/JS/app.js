
// ==========================================
// AUREVE PRODUCT CATALOGUE
// MONGODB DATABASE CONNECTION
// ==========================================

const API_URL = "https://aureve-backend-7bbo.onrender.com/api/products";

let products = [];

// LOAD PRODUCTS FROM MONGODB
async function loadProducts() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Could not load products.");
        }

        products = data.products.map(product => ({
            ...product,
            id: product._id,
            price: Number(product.price)
        }));

    } catch (error) {
        console.error("AUREVE product loading error:", error);
        products = [];
        alert("Unable to load products. Please check your backend connection.");
    }
}


// ==========================================
// WEBSITE SETTINGS
// ==========================================

const isShopPage = window.location.pathname.endsWith("shop.html");

const categories = [
    "Body Care",
    "Fragrance",
    "Skincare",
    "Personal Care"
];

const CART_STORAGE_KEY = "aureveCart";

// ==========================================
// LOAD SAVED CART
// ==========================================

function loadCart() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);

        if (!savedCart) return [];

        const parsedCart = JSON.parse(savedCart);

        if (!Array.isArray(parsedCart)) return [];

        return parsedCart
            .filter(item => products.some(product => product.id === item.id))
            .map(item => {
                const product = products.find(product => product.id === item.id);

                return {
                    ...product,
                    quantity: Number.isInteger(item.quantity) && item.quantity > 0
                        ? item.quantity
                        : 1
                };
            });

    } catch (error) {
        console.error("Could not load AUREVE cart:", error);
        return [];
    }
}

let cart = [];

// ==========================================
// SAVE CART
// ==========================================

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
        console.error("Could not save AUREVE cart:", error);
    }
}

// ==========================================
// KENYAN CURRENCY FORMAT
// ==========================================

function formatPrice(price) {
    return "KSh " + price.toLocaleString("en-KE");
}

// ==========================================
// CATEGORY FILTER SETUP
// ==========================================

const categoryFilter = document.getElementById("categoryFilter");
const searchInput = document.getElementById("searchInput");

if (categoryFilter) {

    categories.forEach(category => {

        const exists = Array.from(categoryFilter.options)
            .some(option => option.value === category);

        if (!exists) {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        }

    });

    const selectedCategory =
        new URLSearchParams(window.location.search).get("category");

    if (isShopPage && categories.includes(selectedCategory)) {
        categoryFilter.value = selectedCategory;
    }
}

// ==========================================
// DISPLAY PRODUCTS
// ==========================================

function displayProducts(items) {

    const productGrid = document.getElementById("productGrid");

    if (!productGrid) return;

    if (items.length === 0) {
        productGrid.innerHTML = `
            <div class="col-12 text-center py-5">
                <h5>No products found.</h5>
                <p>Try another search or category.</p>
            </div>
        `;
        return;
    }

    productGrid.innerHTML = items.map(product => `
        <div class="col-6 col-lg-3">
            <div class="product-card">

                <img src="${product.image}"
                    alt="${product.name}"
                    loading="lazy">

                <div class="product-info">

                    <span class="product-category">
                        ${product.category}
                    </span>

                    <h5>${product.name}</h5>

                    <p class="product-price">
                        ${formatPrice(product.price)}
                    </p>

                  <button class="add-cart-btn"
    onclick="addToCart('${product.id}')">
    ADD TO BAG +
</button>

                </div>
            </div>
        </div>
    `).join("");
}

// ==========================================
// SEARCH AND CATEGORY FILTERING
// ==========================================

function filterProducts() {

    if (!searchInput || !categoryFilter) return;

    const search = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;

    const filteredProducts = products.filter(product => {

        const matchesSearch =
            product.name.toLowerCase().includes(search) ||
            product.category.toLowerCase().includes(search);

        const matchesCategory =
            category === "All" || product.category === category;

        return matchesSearch && matchesCategory;
    });

    displayProducts(filteredProducts);
}

if (searchInput) {
    searchInput.addEventListener("input", filterProducts);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", filterProducts);
}

// ==========================================
// SHOPPING CART
// ==========================================

// ADD PRODUCT
function addToCart(productId) {

    const product = products.find(item => item.id === productId);

    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    saveCart();
    updateCart();
}

// UPDATE CART DISPLAY
function updateCart() {

    const cartCount = document.getElementById("cartCount");
    const cartItems = document.getElementById("cartItems");
    const cartSubtotal = document.getElementById("cartSubtotal");
    const checkoutButton = document.getElementById("checkoutButton");

    const totalItems = cart.reduce(
        (total, item) => total + item.quantity, 0
    );

    const subtotal = cart.reduce(
        (total, item) => total + (item.price * item.quantity), 0
    );

    if (cartCount) cartCount.textContent = totalItems;

    if (cartSubtotal) {
        cartSubtotal.textContent = formatPrice(subtotal);
    }

    if (checkoutButton) {
        checkoutButton.disabled = cart.length === 0;
    }

    if (!cartItems) return;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <p class="text-muted">Your shopping bag is empty.</p>
        `;
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="d-flex justify-content-between align-items-center mb-3">

            <div>
                <strong>${item.name}</strong>

                <p class="small mb-1">
                    ${formatPrice(item.price)} × ${item.quantity}
                </p>

              <button class="btn btn-sm btn-outline-dark"
    onclick="changeQuantity('${item.id}', -1)">-</button>

<button class="btn btn-sm btn-outline-dark"
    onclick="changeQuantity('${item.id}', 1)">+</button>

<button class="btn btn-sm text-danger"
    onclick="removeFromCart('${item.id}')">
    Remove
</button>
            </div>

            <strong>
                ${formatPrice(item.price * item.quantity)}
            </strong>

        </div>
    `).join("");
}

// CHANGE QUANTITY
function changeQuantity(productId, amount) {

    const item = cart.find(product => product.id === productId);

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== productId);
    }

    saveCart();
    updateCart();
}

// REMOVE PRODUCT
function removeFromCart(productId) {

    cart = cart.filter(item => item.id !== productId);

    saveCart();
    updateCart();
}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

async function initializeWebsite() {

    await loadProducts();

    // Load saved cart after products are available
    cart = loadCart();

    if (isShopPage) {
        filterProducts();
    } else {
        displayProducts(products.slice(0, 4));
    }

    updateCart();
}

initializeWebsite();
// PROCEED TO CHECKOUT
const checkoutButton = document.getElementById("checkoutButton");

if (checkoutButton) {
    checkoutButton.addEventListener("click", function () {
        if (cart.length > 0) {
            window.location.href = "JS/checkout.html";
        }
    });
}
const accountLink = document.getElementById("accountLink");

if (accountLink) {
    const customerSession = sessionStorage.getItem("aureveCustomerLoggedIn");

    if (customerSession) {
        accountLink.href = "account.html";
    }
}