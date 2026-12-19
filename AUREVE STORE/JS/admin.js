
// AUREVÉ ADMIN PRODUCT MANAGEMENT

let products = JSON.parse(
    localStorage.getItem("aureveAdminProducts")
) || [
    {
        id: 1,
        name: "Luxury Body Jelly",
        category: "Body Care",
        price: 650,
        image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=300"
    },
    {
        id: 2,
        name: "Signature Body Splash",
        category: "Fragrance",
        price: 850,
        image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=300"
    },
    {
        id: 3,
        name: "Premium Face Serum",
        category: "Skincare",
        price: 1200,
        image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=300"
    }
];

const productModal = new bootstrap.Modal(
    document.getElementById("productModal")
);

const productForm = document.getElementById("productForm");
const productsTableBody = document.getElementById("productsTableBody");


// SAVE PRODUCTS
function saveProducts() {
    localStorage.setItem(
        "aureveAdminProducts",
        JSON.stringify(products)
    );
}


// DISPLAY PRODUCTS
function displayProducts() {

    productsTableBody.innerHTML = "";

    products.forEach(product => {

        const row = document.createElement("tr");

        const imageCell = document.createElement("td");
        const image = document.createElement("img");

        image.src = product.image;
        image.alt = product.name;
        image.width = 50;
        image.height = 50;
        image.style.objectFit = "cover";
        image.style.borderRadius = "6px";

        imageCell.appendChild(image);

        const nameCell = document.createElement("td");
        nameCell.textContent = product.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = product.category;

        const priceCell = document.createElement("td");
        priceCell.textContent =
            "KSh " + Number(product.price).toLocaleString("en-KE");

        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "btn btn-sm btn-outline-dark me-2";

        editButton.addEventListener("click", () => {
            editProduct(product.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn btn-sm btn-outline-danger";

        deleteButton.addEventListener("click", () => {
            deleteProduct(product.id);
        });

        actionsCell.append(editButton, deleteButton);

        row.append(
            imageCell,
            nameCell,
            categoryCell,
            priceCell,
            actionsCell
        );

        productsTableBody.appendChild(row);

    });

}


// OPEN ADD PRODUCT FORM
document.getElementById("addProductBtn").addEventListener("click", () => {

    productForm.reset();

    document.getElementById("productId").value = "";

    document.getElementById("productModalTitle").textContent =
        "Add New Product";

    productModal.show();

});


// ADD OR UPDATE PRODUCT
productForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const id = document.getElementById("productId").value;

    const product = {
        id: id ? Number(id) : Date.now(),
        name: document.getElementById("productName").value.trim(),
        category: document.getElementById("productCategory").value,
        price: Number(document.getElementById("productPrice").value),
        image: document.getElementById("productImage").value.trim()
    };

    if (!product.name || !product.image ||
        !Number.isFinite(product.price) || product.price <= 0) {
        alert("Please enter valid product details.");
        return;
    }

    if (id) {

        products = products.map(item =>
            item.id === Number(id) ? product : item
        );

    } else {

        products.push(product);

    }

    saveProducts();
    displayProducts();

    productModal.hide();
    productForm.reset();

});


// EDIT PRODUCT
function editProduct(id) {

    const product = products.find(item => item.id === id);

    if (!product) return;

    document.getElementById("productId").value = product.id;
    document.getElementById("productName").value = product.name;
    document.getElementById("productCategory").value = product.category;
    document.getElementById("productPrice").value = product.price;
    document.getElementById("productImage").value = product.image;

    document.getElementById("productModalTitle").textContent =
        "Edit Product";

    productModal.show();

}


// DELETE PRODUCT
function deleteProduct(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) return;

    products = products.filter(item => item.id !== id);

    saveProducts();
    displayProducts();

}


// INITIAL DISPLAY
saveProducts();
displayProducts();

// ===================================
// AUREVÉ ORDER MANAGEMENT
// ===================================

// Display all saved orders
function displayOrders() {

    const orders = JSON.parse(
        localStorage.getItem("aureveOrders")
    ) || [];

    const tableBody = document.getElementById("ordersTableBody");
    const noOrdersMessage = document.getElementById("noOrdersMessage");

    tableBody.innerHTML = "";

    if (orders.length === 0) {
        noOrdersMessage.style.display = "block";
        return;
    }

    noOrdersMessage.style.display = "none";

    orders.forEach((order, index) => {

        const row = document.createElement("tr");

        const reference = order.reference || "AUR-" + (index + 1);
        const customer = order.customer?.fullName || "Unknown";
        const amount = Number(order.subtotal || 0);
        const payment = order.paymentMethod || "Not specified";
        const status = order.orderStatus || "Received";

        const values = [
            reference,
            customer,
            "KSh " + amount.toLocaleString("en-KE"),
            payment
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // Order status selector
        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        statusSelect.className = "form-select form-select-sm";

        const statuses = [
            "Received",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        statuses.forEach(item => {
            const option = document.createElement("option");
            option.value = item;
            option.textContent = item;
            statusSelect.appendChild(option);
        });

        statusSelect.value = statuses.includes(status)
            ? status
            : "Received";

        statusSelect.addEventListener("change", () => {
            updateOrderStatus(index, statusSelect.value);
        });

        statusCell.appendChild(statusSelect);
        row.appendChild(statusCell);

        // View details button
        const actionCell = document.createElement("td");
        const viewButton = document.createElement("button");

        viewButton.textContent = "View";
        viewButton.className = "btn btn-sm btn-dark";

        viewButton.addEventListener("click", () => {
            viewOrderDetails(index);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// Update order status
function updateOrderStatus(index, newStatus) {

    const orders = JSON.parse(
        localStorage.getItem("aureveOrders")
    ) || [];

    if (!orders[index]) return;

    orders[index].orderStatus = newStatus;

    localStorage.setItem(
        "aureveOrders",
        JSON.stringify(orders)
    );

    alert("Order status updated successfully!");

}


// View complete order details
function viewOrderDetails(index) {

    const orders = JSON.parse(
        localStorage.getItem("aureveOrders")
    ) || [];

    const order = orders[index];

    if (!order) return;

    const content = document.getElementById("orderDetailsContent");

    content.innerHTML = "";

    function addDetail(label, value) {

        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(value || "Not provided")
        );

        content.appendChild(paragraph);
    }

    addDetail("Order Reference", order.reference);
    addDetail("Customer", order.customer?.fullName);
    addDetail("Phone", order.customer?.phone);
    addDetail("Email", order.customer?.email);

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
            product.name +
            " × " + quantity +
            " — KSh " +
            (price * quantity).toLocaleString("en-KE");

        content.appendChild(item);

    });

    const total = document.createElement("h5");

    total.className = "fw-bold mt-3";
    total.textContent =
        "Order Total: KSh " +
        Number(order.subtotal || 0).toLocaleString("en-KE");

    content.appendChild(total);

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("orderDetailsModal")
    );

    modal.show();

}


// Load orders when dashboard opens
displayOrders();


// ===================================
// AUREVÉ CUSTOMER MANAGEMENT
// ===================================

// Get customers from saved orders
function getCustomers() {

    const orders = JSON.parse(
        localStorage.getItem("aureveOrders")
    ) || [];

    const customers = {};

    orders.forEach(order => {

        const customer = order.customer || {};

        const name = customer.fullName || "Unknown";
        const phone = customer.phone || "";
        const email = customer.email || "";

        // Use email first, then phone, to identify customers
        const key = (email || phone).trim().toLowerCase();

        if (!key) return;

        if (!customers[key]) {

            customers[key] = {
                name: name,
                phone: phone,
                email: email,
                orders: [],
                totalSpent: 0
            };

        }

        customers[key].orders.push(order);

        // Exclude cancelled orders from total spending
        if (order.orderStatus !== "Cancelled") {
            customers[key].totalSpent += Number(order.subtotal || 0);
        }

    });

    return Object.values(customers);
}


// Display customers in the dashboard
function displayCustomers() {

    const customers = getCustomers();

  const tableBody = document.getElementById("customersTableBody");
const noCustomersMessage = document.getElementById("noCustomersMessage");

// Check that the customer elements exist
if (!tableBody || !noCustomersMessage) {
    console.error("Customer table or empty message element is missing.");
    return;
}

tableBody.innerHTML = "";
    if (customers.length === 0) {
        noCustomersMessage.style.display = "block";
        return;
    }

    noCustomersMessage.style.display = "none";

    customers.forEach((customer, index) => {

        const row = document.createElement("tr");

        const values = [
            customer.name,
            customer.phone || "Not provided",
            customer.email || "Not provided",
            customer.orders.length,
            "KSh " + customer.totalSpent.toLocaleString("en-KE")
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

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


// View customer profile and order history
function viewCustomerDetails(index) {

    const customer = getCustomers()[index];

    if (!customer) return;

    const content = document.getElementById("customerDetailsContent");

    content.innerHTML = "";

    function addDetail(label, value) {

        const paragraph = document.createElement("p");

        const strong = document.createElement("strong");
        strong.textContent = label + ": ";

        paragraph.appendChild(strong);
        paragraph.appendChild(
            document.createTextNode(value || "Not provided")
        );

        content.appendChild(paragraph);

    }

    addDetail("Customer Name", customer.name);
    addDetail("Phone Number", customer.phone);
    addDetail("Email Address", customer.email);
    addDetail("Total Orders", customer.orders.length);
    addDetail(
        "Total Spent",
        "KSh " + customer.totalSpent.toLocaleString("en-KE")
    );

    const heading = document.createElement("h6");

    heading.className = "fw-bold mt-4 mb-3";
    heading.textContent = "Order History";

    content.appendChild(heading);

    customer.orders.forEach(order => {

        const orderBox = document.createElement("div");

        orderBox.className = "border rounded p-3 mb-3";

        const reference = document.createElement("p");
        reference.className = "mb-1";

        reference.textContent =
            "Order: " + (order.reference || "Not available");

        const amount = document.createElement("p");
        amount.className = "mb-1";

        amount.textContent =
            "Amount: KSh " +
            Number(order.subtotal || 0).toLocaleString("en-KE");

        const status = document.createElement("p");
        status.className = "mb-0";

        status.textContent =
            "Status: " + (order.orderStatus || "Received");

        orderBox.append(reference, amount, status);

        content.appendChild(orderBox);

    });

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("customerDetailsModal")
    );

    modal.show();

}


// Load customers when dashboard opens
displayCustomers();

// ===================================
// AUREVÉ SALES REPORTS
// ===================================

var aureveCategoryChart = null;
var aureveProductChart = null;


// Display sales reports
function displayReports() {

    const orders = JSON.parse(
        localStorage.getItem("aureveOrders")
    ) || [];

    // Exclude cancelled orders
    const validOrders = orders.filter(
        order => order.orderStatus !== "Cancelled"
    );

    // Calculate summary figures
    const totalSales = validOrders.reduce(
        (total, order) => total + Number(order.subtotal || 0),
        0
    );

    const totalOrders = validOrders.length;

    const averageOrder = totalOrders > 0
        ? totalSales / totalOrders
        : 0;

    document.getElementById("reportTotalSales").textContent =
        "KSh " + totalSales.toLocaleString("en-KE");

    document.getElementById("reportTotalOrders").textContent =
        totalOrders.toLocaleString("en-KE");

    document.getElementById("reportAverageOrder").textContent =
        "KSh " + Math.round(averageOrder).toLocaleString("en-KE");


    // Collect category and product performance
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

            const itemValue = price * quantity;

            if (!categoryData[category]) {
                categoryData[category] = {
                    units: 0,
                    value: 0
                };
            }

            categoryData[category].units += quantity;
            categoryData[category].value += itemValue;

            if (!productData[name]) {
                productData[name] = 0;
            }

            productData[name] += quantity;

        });

    });


    // Update category performance table
    const categoryBody = document.getElementById(
        "categoryReportBody"
    );

    categoryBody.innerHTML = "";

    Object.entries(categoryData).forEach(([category, data]) => {

        const row = document.createElement("tr");

        const categoryCell = document.createElement("td");
        categoryCell.textContent = category;

        const unitsCell = document.createElement("td");
        unitsCell.textContent = data.units;

        const valueCell = document.createElement("td");
        valueCell.textContent =
            "KSh " + data.value.toLocaleString("en-KE");

        row.append(categoryCell, unitsCell, valueCell);

        categoryBody.appendChild(row);

    });


    // Show empty message if there is no category data
    const categories = Object.entries(categoryData);

    const noCategoryData = document.getElementById("noCategoryData");
    const categoryCanvas = document.getElementById("categoryChart");

    noCategoryData.style.display =
        categories.length ? "none" : "block";

    categoryCanvas.style.display =
        categories.length ? "block" : "none";


    // Show empty message if there is no product data
    const products = Object.entries(productData)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    const noProductData = document.getElementById("noProductData");
    const productCanvas = document.getElementById("productChart");

    noProductData.style.display =
        products.length ? "none" : "block";

    productCanvas.style.display =
        products.length ? "block" : "none";


    // Destroy old charts before creating new ones
    if (aureveCategoryChart) {
        aureveCategoryChart.destroy();
        aureveCategoryChart = null;
    }

    if (aureveProductChart) {
        aureveProductChart.destroy();
        aureveProductChart = null;
    }


    // Category chart
    if (categories.length && typeof Chart !== "undefined") {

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
    if (products.length && typeof Chart !== "undefined") {

        aureveProductChart = new Chart(productCanvas, {

            type: "bar",

            data: {
                labels: products.map(item => item[0]),

                datasets: [{
                    label: "Units Sold",
                    data: products.map(item => item[1])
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


// Load reports when dashboard opens
displayReports();
function adminLogout() {
    sessionStorage.removeItem("aureveAdminLoggedIn");
    window.location.href = "log-in.html";
}
