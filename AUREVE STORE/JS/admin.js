// AUREVÉ ADMIN DASHBOARD
// Products and orders are loaded from the AUREVÉ backend.
// Local Live Server uses localhost:5000; the deployed site uses Render.

const API_BASE_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:5000/api"
        : "https://aureve-backend-7bbo.onrender.com/api";

const productsTableBody = document.getElementById("productsTableBody");
const ordersTableBody = document.getElementById("ordersTableBody");
const productForm = document.getElementById("productForm");

const productModalElement = document.getElementById("productModal");
const productModal = bootstrap.Modal.getOrCreateInstance(productModalElement);

let products = [];
let orders = [];
let aureveCategoryChart = null;
let aureveProductChart = null;

const ORDER_STATUSES = [
    "Received",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];

function formatKES(value) {
    return "KSh " + Number(value || 0).toLocaleString("en-KE");
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {})
        }
    });

    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error(`The server returned an unreadable response (${response.status}).`);
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || `Request failed (${response.status}).`);
    }

    return data;
}

function showTableMessage(tableBody, message, columns) {
    if (!tableBody) return;

    tableBody.innerHTML = "";

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.className = "text-center muted py-4";
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.appendChild(row);
}

// ------------------------------
// PRODUCTS
// ------------------------------

async function displayProducts() {
    if (!productsTableBody) return;

    productsTableBody.innerHTML = "";

    try {
        const data = await apiRequest("/products");
        products = Array.isArray(data.products) ? data.products : [];

        if (products.length === 0) {
            showTableMessage(
                productsTableBody,
                "No products found in the database.",
                5
            );
        } else {
            products.forEach(product => {
                const row = document.createElement("tr");

                const imageCell = document.createElement("td");
                const image = document.createElement("img");

                image.src = product.image || "";
                image.alt = product.name || "Product";
                image.width = 50;
                image.height = 50;
                image.style.objectFit = "cover";
                image.style.borderRadius = "6px";

                image.onerror = () => {
                    image.style.display = "none";
                    imageCell.textContent = "No image";
                };

                imageCell.appendChild(image);

                const nameCell = document.createElement("td");
                nameCell.textContent = product.name || "Unnamed product";

                const categoryCell = document.createElement("td");
                categoryCell.textContent = product.category || "Uncategorized";

                const priceCell = document.createElement("td");
                priceCell.textContent = formatKES(product.price);

                const actionsCell = document.createElement("td");

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.textContent = "Edit";
                editButton.className = "btn btn-sm btn-outline-dark me-2";
                editButton.addEventListener("click", () => editProduct(product._id));

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.textContent = "Delete";
                deleteButton.className = "btn btn-sm btn-outline-danger";
                deleteButton.addEventListener("click", () => deleteProduct(product._id));

                actionsCell.append(editButton, deleteButton);
                row.append(imageCell, nameCell, categoryCell, priceCell, actionsCell);

                productsTableBody.appendChild(row);
            });
        }

        setText("totalProducts", products.length.toLocaleString("en-KE"));

    } catch (error) {
        showTableMessage(
            productsTableBody,
            `Could not load products: ${error.message}`,
            5
        );

        console.error("Product loading error:", error);
        setText("totalProducts", "—");
    }
}

// Open add product modal
document.getElementById("addProductBtn")?.addEventListener("click", () => {
    productForm.reset();

    document.getElementById("productId").value = "";

    setText("productModalTitle", "Add New Product");

    productModal.show();
});

// Add or update product
productForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("productId").value.trim();

    const product = {
        name: document.getElementById("productName").value.trim(),
        category: document.getElementById("productCategory").value,
        price: Number(document.getElementById("productPrice").value),
        image: document.getElementById("productImage").value.trim()
    };

    if (
        !product.name ||
        !product.category ||
        !product.image ||
        !Number.isFinite(product.price) ||
        product.price <= 0
    ) {
        alert("Please enter valid product details.");
        return;
    }

    const submitButton = productForm.querySelector('button[type="submit"]');
    const originalText = submitButton?.textContent;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";
    }

    try {
        if (id) {
            await apiRequest(`/products/${encodeURIComponent(id)}`, {
                method: "PUT",
                body: JSON.stringify(product)
            });
        } else {
            await apiRequest("/products", {
                method: "POST",
                body: JSON.stringify(product)
            });
        }

        productModal.hide();
        productForm.reset();

        await displayProducts();

        alert(id ? "Product updated successfully." : "Product added successfully.");

    } catch (error) {
        console.error("Product save error:", error);
        alert(`Could not save product: ${error.message}`);

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalText || "Save Product";
        }
    }
});

// Edit product
function editProduct(id) {
    const product = products.find(item => item._id === id);

    if (!product) {
        alert("That product could not be found. Refresh the product list and try again.");
        return;
    }

    document.getElementById("productId").value = product._id;
    document.getElementById("productName").value = product.name || "";
    document.getElementById("productCategory").value = product.category || "";
    document.getElementById("productPrice").value = product.price ?? "";
    document.getElementById("productImage").value = product.image || "";

    setText("productModalTitle", "Edit Product");

    productModal.show();
}

// Delete product
async function deleteProduct(id) {
    const confirmed = confirm("Are you sure you want to delete this product?");

    if (!confirmed) return;

    try {
        await apiRequest(`/products/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        await displayProducts();

        alert("Product deleted successfully.");

    } catch (error) {
        console.error("Product delete error:", error);
        alert(`Could not delete product: ${error.message}`);
    }
}

// ------------------------------
// ORDERS
// ------------------------------

async function displayOrders() {
    if (!ordersTableBody) return;

    showTableMessage(ordersTableBody, "Loading orders...", 6);

    const emptyMessage = document.getElementById("noOrdersMessage");

    if (emptyMessage) emptyMessage.style.display = "none";

    try {
        const data = await apiRequest("/orders");

        orders = Array.isArray(data.orders) ? data.orders : [];

        ordersTableBody.innerHTML = "";

        if (orders.length === 0) {
            if (emptyMessage) emptyMessage.style.display = "block";

            showTableMessage(
                ordersTableBody,
                "No orders have been received yet.",
                6
            );

        } else {
            if (emptyMessage) emptyMessage.style.display = "none";

            orders.forEach(order => {
                const row = document.createElement("tr");

                const values = [
                    order.reference || order._id || "Unknown",
                    order.customer?.fullName || "Unknown",
                    formatKES(order.subtotal),
                    order.paymentMethod || "Not specified"
                ];

                values.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

                // Order status
                const statusCell = document.createElement("td");
                const statusSelect = document.createElement("select");

                statusSelect.className = "form-select form-select-sm";

                ORDER_STATUSES.forEach(status => {
                    const option = document.createElement("option");

                    option.value = status;
                    option.textContent = status;

                    statusSelect.appendChild(option);
                });

                statusSelect.value = ORDER_STATUSES.includes(order.orderStatus)
                    ? order.orderStatus
                    : "Received";

                statusSelect.addEventListener("change", async () => {
                    statusSelect.disabled = true;

                    await updateOrderStatus(
                        order._id,
                        statusSelect.value,
                        statusSelect
                    );
                });

                statusCell.appendChild(statusSelect);
                row.appendChild(statusCell);

                // View order
                const actionCell = document.createElement("td");
                const viewButton = document.createElement("button");

                viewButton.type = "button";
                viewButton.textContent = "View";
                viewButton.className = "btn btn-sm btn-dark";

                viewButton.addEventListener("click", () => {
                    viewOrderDetails(order._id);
                });

                actionCell.appendChild(viewButton);
                row.appendChild(actionCell);

                ordersTableBody.appendChild(row);
            });
        }

        updateDashboardStats();
        renderCustomers();
        renderReports();

    } catch (error) {
        showTableMessage(
            ordersTableBody,
            `Could not load orders: ${error.message}`,
            6
        );

        console.error("Order loading error:", error);

        setText("totalOrders", "—");
        setText("pendingOrders", "—");

        renderCustomers();
        renderReports();
    }
}

// Update order status in database
async function updateOrderStatus(orderId, newStatus, selectElement) {
    const previousOrder = orders.find(order => order._id === orderId);

    const previousStatus = previousOrder?.orderStatus || "Received";

    try {
        await apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
            method: "PATCH",
            body: JSON.stringify({
                orderStatus: newStatus
            })
        });

        if (previousOrder) {
            previousOrder.orderStatus = newStatus;
        }

        updateDashboardStats();
        renderCustomers();
        renderReports();

        alert("Order status updated successfully.");

    } catch (error) {
        if (selectElement) {
            selectElement.value = previousStatus;
        }

        console.error("Order status update error:", error);

        alert(`Could not update order status: ${error.message}`);

    } finally {
        if (selectElement) {
            selectElement.disabled = false;
        }
    }
}

// View order details
function viewOrderDetails(orderId) {
    const order = orders.find(item => item._id === orderId);

    if (!order) return;

    const content = document.getElementById("orderDetailsContent");

    if (!content) return;

    content.innerHTML = "";

    function addDetail(label, value) {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = `${label}: `;

        paragraph.append(
            strong,
            document.createTextNode(
                value === undefined || value === null || value === ""
                    ? "Not provided"
                    : String(value)
            )
        );

        content.appendChild(paragraph);
    }

    addDetail("Order Reference", order.reference);
    addDetail("Customer", order.customer?.fullName);
    addDetail("Phone", order.customer?.phone);
    addDetail("Email", order.customer?.email || order.email);
    addDetail("County", order.delivery?.county);
    addDetail("Town", order.delivery?.town);
    addDetail("Delivery Address", order.delivery?.address);
    addDetail("Payment Method", order.paymentMethod);
    addDetail("Payment Status", order.paymentStatus);
    addDetail("Order Status", order.orderStatus);

    const heading = document.createElement("h6");

    heading.className = "fw-bold mt-4";
    heading.textContent = "Products Ordered";

    content.appendChild(heading);

    (order.products || []).forEach(product => {
        const item = document.createElement("p");

        const quantity = Number(product.quantity || 1);
        const price = Number(product.price || 0);

        item.textContent =
            `${product.name || "Product"} × ${quantity} — ${formatKES(price * quantity)}`;

        content.appendChild(item);
    });

    const total = document.createElement("h5");

    total.className = "fw-bold mt-3";
    total.textContent = `Order Total: ${formatKES(order.subtotal)}`;

    content.appendChild(total);

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("orderDetailsModal")
    ).show();
}

// ------------------------------
// CUSTOMERS
// Aggregated from real database orders
// ------------------------------

function getCustomers() {
    const customerMap = new Map();

    orders.forEach(order => {
        const details = order.customer || {};

        const email = String(
            details.email || order.email || ""
        ).trim().toLowerCase();

        const phone = String(details.phone || "").trim();

        const key = email || phone.toLowerCase();

        if (!key) return;

        if (!customerMap.has(key)) {
            customerMap.set(key, {
                name: details.fullName || "Unknown",
                phone,
                email: details.email || order.email || "",
                orders: [],
                totalSpent: 0
            });
        }

        const customer = customerMap.get(key);

        customer.orders.push(order);

        if (order.orderStatus !== "Cancelled") {
            customer.totalSpent += Number(order.subtotal || 0);
        }
    });

    return Array.from(customerMap.values());
}

// Display customers
function renderCustomers() {
    const tableBody = document.getElementById("customersTableBody");

    const emptyMessage = document.getElementById("noCustomersMessage");

    if (!tableBody || !emptyMessage) return;

    const customers = getCustomers();

    tableBody.innerHTML = "";

    if (customers.length === 0) {
        emptyMessage.style.display = "block";
        return;
    }

    emptyMessage.style.display = "none";

    customers.forEach((customer, index) => {
        const row = document.createElement("tr");

        const values = [
            customer.name,
            customer.phone || "Not provided",
            customer.email || "Not provided",
            customer.orders.length,
            formatKES(customer.totalSpent)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");

            cell.textContent = String(value);

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.textContent = "View";
        viewButton.className = "btn btn-sm btn-dark";

        viewButton.addEventListener("click", () => {
            viewCustomerDetails(index);
        });

        actionCell.appendChild(viewButton);

        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

function displayCustomers() {
    renderCustomers();
}

// View customer details
function viewCustomerDetails(index) {
    const customer = getCustomers()[index];

    if (!customer) return;

    const content = document.getElementById("customerDetailsContent");

    if (!content) return;

    content.innerHTML = "";

    function addDetail(label, value) {
        const paragraph = document.createElement("p");

        const strong = document.createElement("strong");

        strong.textContent = `${label}: `;

        paragraph.append(
            strong,
            document.createTextNode(
                value === undefined || value === null || value === ""
                    ? "Not provided"
                    : String(value)
            )
        );

        content.appendChild(paragraph);
    }

    addDetail("Customer Name", customer.name);
    addDetail("Phone Number", customer.phone);
    addDetail("Email Address", customer.email);
    addDetail("Total Orders", customer.orders.length);
    addDetail("Total Order Value", formatKES(customer.totalSpent));

    const heading = document.createElement("h6");

    heading.className = "fw-bold mt-4 mb-3";
    heading.textContent = "Order History";

    content.appendChild(heading);

    customer.orders.forEach(order => {
        const box = document.createElement("div");

        box.className = "border rounded p-3 mb-3";

        const reference = document.createElement("p");

        reference.className = "mb-1";
        reference.textContent = `Order: ${order.reference || "Not available"}`;

        const amount = document.createElement("p");

        amount.className = "mb-1";
        amount.textContent = `Amount: ${formatKES(order.subtotal)}`;

        const status = document.createElement("p");

        status.className = "mb-0";
        status.textContent = `Status: ${order.orderStatus || "Received"}`;

        box.append(reference, amount, status);

        content.appendChild(box);
    });

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("customerDetailsModal")
    ).show();
}

// ------------------------------
// DASHBOARD STATISTICS
// ------------------------------

function updateDashboardStats() {
    const activeOrders = orders.filter(
        order => order.orderStatus !== "Cancelled"
    );

    const totalOrderValue = activeOrders.reduce(
        (sum, order) => sum + Number(order.subtotal || 0),
        0
    );

    const pending = orders.filter(order =>
        ["Received", "Processing"].includes(
            order.orderStatus || "Received"
        )
    ).length;

    setText("totalSales", formatKES(totalOrderValue));

    setText(
        "totalOrders",
        orders.length.toLocaleString("en-KE")
    );

    setText(
        "pendingOrders",
        pending.toLocaleString("en-KE")
    );

    setText(
        "totalProducts",
        products.length.toLocaleString("en-KE")
    );
}

// ------------------------------
// REPORTS
// ------------------------------

function renderReports() {
    const validOrders = orders.filter(
        order => order.orderStatus !== "Cancelled"
    );

    const totalOrderValue = validOrders.reduce(
        (sum, order) => sum + Number(order.subtotal || 0),
        0
    );

    const totalOrders = validOrders.length;

    const averageOrder = totalOrders
        ? totalOrderValue / totalOrders
        : 0;

    setText("reportTotalSales", formatKES(totalOrderValue));

    setText(
        "reportTotalOrders",
        totalOrders.toLocaleString("en-KE")
    );

    setText(
        "reportAverageOrder",
        formatKES(Math.round(averageOrder))
    );

    const categoryData = {};
    const productData = {};

    validOrders.forEach(order => {
        (order.products || []).forEach(product => {
            const name = product.name || "Unnamed Product";

            const category = product.category || "Uncategorized";

            const quantity = Math.max(
                0,
                Number(product.quantity || 1)
            );

            const price = Math.max(
                0,
                Number(product.price || 0)
            );

            if (!categoryData[category]) {
                categoryData[category] = {
                    units: 0,
                    value: 0
                };
            }

            categoryData[category].units += quantity;

            categoryData[category].value += price * quantity;

            productData[name] =
                (productData[name] || 0) + quantity;
        });
    });

    // Category report table
    const categoryBody = document.getElementById("categoryReportBody");

    if (categoryBody) {
        categoryBody.innerHTML = "";

        Object.entries(categoryData).forEach(([category, data]) => {
            const row = document.createElement("tr");

            const categoryCell = document.createElement("td");

            categoryCell.textContent = category;

            const unitsCell = document.createElement("td");

            unitsCell.textContent =
                data.units.toLocaleString("en-KE");

            const valueCell = document.createElement("td");

            valueCell.textContent = formatKES(data.value);

            row.append(
                categoryCell,
                unitsCell,
                valueCell
            );

            categoryBody.appendChild(row);
        });
    }

    const categories = Object.entries(categoryData);

    const bestProducts = Object.entries(productData)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    const noCategoryData = document.getElementById("noCategoryData");

    const categoryCanvas = document.getElementById("categoryChart");

    const noProductData = document.getElementById("noProductData");

    const productCanvas = document.getElementById("productChart");

    if (noCategoryData) {
        noCategoryData.style.display =
            categories.length ? "none" : "block";
    }

    if (categoryCanvas) {
        categoryCanvas.style.display =
            categories.length ? "block" : "none";
    }

    if (noProductData) {
        noProductData.style.display =
            bestProducts.length ? "none" : "block";
    }

    if (productCanvas) {
        productCanvas.style.display =
            bestProducts.length ? "block" : "none";
    }

    // Clear previous charts
    if (aureveCategoryChart) {
        aureveCategoryChart.destroy();
        aureveCategoryChart = null;
    }

    if (aureveProductChart) {
        aureveProductChart.destroy();
        aureveProductChart = null;
    }

    // Category chart
    if (
        categories.length &&
        categoryCanvas &&
        typeof Chart !== "undefined"
    ) {
        aureveCategoryChart = new Chart(categoryCanvas, {
            type: "doughnut",

            data: {
                labels: categories.map(item => item[0]),

                datasets: [{
                    data: categories.map(item => item[1].value)
                }]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }

    // Best-selling products chart
    if (
        bestProducts.length &&
        productCanvas &&
        typeof Chart !== "undefined"
    ) {
        aureveProductChart = new Chart(productCanvas, {
            type: "bar",

            data: {
                labels: bestProducts.map(item => item[0]),

                datasets: [{
                    label: "Units Sold",

                    data: bestProducts.map(item => item[1])
                }]
            },

            options: {
                responsive: true,

                indexAxis: "y",

                scales: {
                    x: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0
                        }
                    }
                },

                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
}

function displayReports() {
    renderReports();
}

// ------------------------------
// REFRESH AND INITIAL LOAD
// ------------------------------

async function refreshDashboard() {
    await Promise.all([
        displayProducts(),
        displayOrders()
    ]);

    updateDashboardStats();
}

// Admin logout
function adminLogout() {
    sessionStorage.removeItem("aureveAdminLoggedIn");

    window.location.href = "log-in.html";
}

// Load dashboard
refreshDashboard();