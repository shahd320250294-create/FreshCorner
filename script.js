
/* ==========================================
   FRESH CORNER - MAIN JAVASCRIPT
   ========================================== */


/* ==========================================
   1. LOCAL STORAGE
   ========================================== */

// These names identify the data saved in the browser.

const CART_KEY = "freshCornerCart"; // old browser cart, no longer used
const store = { products: [], orders: [], user: null, cart: [] }; // loaded from PHP

function getData(key, defaultValue) {
    try { return JSON.parse(localStorage.getItem(key)) || defaultValue; } catch (e) { return defaultValue; }
}
let cartSaving = Promise.resolve(); // saves run one after another
function saveData(key, cart) { // the cart is saved in the database for this user
    store.cart = cart;
    if (!store.user) return;
    const data = { userId: store.user.id, items: cart };
    cartSaving = cartSaving.then(function () { return api("save_cart", data); }).catch(showError);
}
function getCart() { return store.cart.map(function (i) { return { id: i.id, quantity: i.quantity }; }); }
function getProducts() { return store.products; }
function getOrders() { return store.orders; }

// AJAX: GET when there is no data, otherwise POST the data as JSON
async function api(action, data) {
    if (location.protocol === "file:") {
        throw new Error("Open the site through XAMPP: http://localhost/... (do not double-click the file).");
    }
    let response;
    try {
        response = await fetch("../api/index.php?action=" + action, data ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            keepalive: true
        } : undefined);
    } catch (error) {
        throw new Error("Cannot reach the server. Check that Apache is running in XAMPP.");
    }
    const text = await response.text();
    let result;
    try {
        result = JSON.parse(text);
    } catch (error) {
        throw new Error("PHP problem: " + text.replace(/<[^>]*>/g, "").trim().slice(0, 300));
    }
    if (!response.ok) throw new Error(result.error || "Server error.");
    return result;
}
async function reloadData() {
    store.products = await api("products");
    store.user = (await api("me")).user;
    store.orders = store.user ? (await api("orders")).orders : [];
    store.cart = store.user ? (await api("cart")).items : [];
    localStorage.removeItem(CART_KEY);
}
function showError(error) { alert(error.message); }

// Regular-expression validation (PHP checks the same rules again)
const RULES = {
    name: [/^[A-Za-z ]{3,120}$/, "Name must contain 3 to 120 letters and spaces."],
    email: [/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, "Enter a valid email address."],
    password: [/^.{6,72}$/, "Password must be at least 6 characters."],
    address: [/^.{5,150}$/, "Address must be 5 to 150 characters."],
    phone: [/^[0-9+() -]{8,20}$/, "Enter a valid phone number."]
};
function validate(values) {
    const errors = Object.keys(values)
        .filter(function (key) { return !RULES[key][0].test(values[key]); })
        .map(function (key) { return RULES[key][1]; });
    if (errors.length) alert(errors.join("\n"));
    return errors.length === 0;
}
function fieldValue(id) { return document.getElementById(id).value.trim(); }

function formatPrice(price) {
    return Number(price).toFixed(2) + " EGP";
}


function getCurrentUser() { return store.user; }


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}


// Convert an image path depending on the current page.

function getImagePath(image) {
    if (!image) return "";

    const inPages = location.pathname.includes("/pages/");

    if (inPages && image.startsWith("../")) {
        return image;
    }

    if (!inPages && image.startsWith("../")) {
        return image.substring(3);
    }

    return image;
}


/* ==========================================
   4. CART COUNTER IN NAVIGATION
   ========================================== */

function updateCartCounter() {

    const counter = document.getElementById("cart-count");

    if (!counter) return;

    let totalItems = 0;

    getCart().forEach(function (item) {
        totalItems += item.quantity;
    });

    counter.textContent = totalItems;
}


/* ==========================================
   5. ADD PRODUCT TO CART
   ========================================== */

function addToCart(productId) {
    if (!getCurrentUser()) { // guests can browse only
        alert("Please log in to add products to your cart.");
        window.location.href = location.pathname.includes("/pages/") ? "log_in.html" : "../pages/log_in.html";
        return;
    }

    const productsList = getProducts();

    const product = productsList.find(function (p) {
        return p.id === Number(productId);
    });

    if (!product) {
        alert("Product not found.");
        return;
    }

    if (product.stock <= 0) {
        alert("Sorry, this product is out of stock.");
        return;
    }

    // Normalize saved cart values (older localStorage entries may contain string IDs/quantities).
    const cart = getCart().map(function (item) {
        return { id: Number(item.id), quantity: Number(item.quantity) || 0 };
    });
    saveData(CART_KEY, cart);

    const existingItem = cart.find(function (item) {
        return Number(item.id) === Number(product.id);
    });

    if (existingItem) {

        if (existingItem.quantity >= product.stock) {
            alert("You cannot add more than the available stock.");
            return;
        }

        existingItem.quantity++;

    } else {

        cart.push({
            id: product.id,
            quantity: 1
        });

    }

    saveData(CART_KEY, cart);

    updateCartCounter();
    refreshCartControls();
}



function refreshCartControls() {
    // Re-render JavaScript-generated catalog/details cards first.
    renderProducts();
    renderProductDetails();

    // Update every product card on every page (Home, Offers, New Arrivals,
    // Catalog and any other page using .product-card). Older static cards
    // may not have data-product-id on the card, so read the ID from its control.
    document.querySelectorAll(".product-card").forEach(function (card) {
        let control = card.querySelector(".add-to-cart-btn, .quantity-control");
        let id = Number(card.dataset.productId || (control && control.dataset.id));
        if (!id) return;

        const product = getProducts().find(function (item) {
            return Number(item.id) === id;
        });
        if (!product) return;

        const cartItem = getCart().find(function (item) {
            return Number(item.id) === id;
        });

        if (cartItem) {
            const markup = `<div class="quantity-control" data-id="${id}">
                <button type="button" data-cart-action="decrease" data-id="${id}" aria-label="Decrease quantity">−</button>
                <span class="quantity-value" aria-live="polite">${Number(cartItem.quantity)}</span>
                <button type="button" data-cart-action="increase" data-id="${id}" aria-label="Increase quantity">+</button>
            </div>`;
            if (control) control.outerHTML = markup;
            else card.insertAdjacentHTML("beforeend", markup);
        } else if (control && control.classList.contains("quantity-control")) {
            control.outerHTML = `<button class="btn-green add-to-cart-btn" data-id="${id}" type="button">Add to Cart</button>`;
        }
    });

    updateCartCounter();
}

/* ==========================================
   6. DISPLAY PRODUCT CARDS
   ========================================== */

function createProductCard(product) {
    const offerHTML = product.offer ? `<span class="offer-tag">${escapeHTML(product.offer)}</span>` : "";
    const priceHTML = product.oldPrice ? `<p class="price"><span class="old-price">${formatPrice(product.oldPrice)}</span> ${formatPrice(product.price)}</p>` : `<p class="price">${formatPrice(product.price)}</p>`;
    const cartItem = getCart().find(function (item) { return item.id === product.id; });
    const cartControl = cartItem
        ? `<div class="quantity-control"><button type="button" data-cart-action="decrease" data-id="${product.id}" aria-label="Decrease">−</button><span>${cartItem.quantity}</span><button type="button" data-cart-action="increase" data-id="${product.id}" aria-label="Increase">+</button></div>`
        : `<button class="btn-green add-to-cart-btn" type="button" data-id="${product.id}">Add to Cart</button>`;

    return `<div class="product-card" data-product-id="${product.id}">${offerHTML}
        <div class="product-preview" role="button" tabindex="0" aria-label="Show details for ${escapeHTML(product.name)}" data-product-preview="${product.id}">
            <img class="product-img" src="${escapeHTML(getImagePath(product.image))}" alt="${escapeHTML(product.name)}">
            <h3>${escapeHTML(product.name)}</h3>
        </div>
        <p class="product-category">${escapeHTML(product.category)} • In Stock: ${product.stock}</p>
        ${priceHTML}${cartControl}</div>`;
}

/* ==========================================
   7. PRODUCT CATALOG, SEARCH & CATEGORIES
   ========================================== */

function renderProducts() {

    const grid = document.getElementById("catalog-grid");

    if (!grid) return;

    const searchInput = document.getElementById("search-input");
    const searchButton = document.getElementById("search-btn");

    const categoryButtons =
        document.querySelectorAll("[data-category]");

    // Cart updates call renderProducts() again. Preserve the active category
    // instead of resetting the catalog to All Products after every add/+/−.
    const activeCategoryButton = document.querySelector("[data-category].active");
    let selectedCategory = activeCategoryButton
        ? activeCategoryButton.dataset.category
        : "All";


    function displayProducts() {

        const searchText = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        let productsList = getProducts();

        // Hide empty product templates until they are completed.

        productsList = productsList.filter(function (product) {

        return (
             product.name &&
             product.name.trim() !== "" &&
             product.category
        );

});

        // Filter by category.

        if (selectedCategory !== "All") {

            productsList = productsList.filter(function (product) {

                if (
                    selectedCategory === "Juices and Drinks" ||
                    selectedCategory === "Juices & Drinks"
                ) {
                    return product.category === "Juices & Drinks";
                }

                return product.category === selectedCategory;

            });

        }


        // Filter by search text.

        productsList = productsList.filter(function (product) {

            return (
                product.name.toLowerCase().includes(searchText) ||
                product.category.toLowerCase().includes(searchText)
            );

        });


        // Display the results.

        if (productsList.length === 0) {

            grid.innerHTML = `
                <div class="card-box">
                    <h3>No products found.</h3>
                    <p>Try another product name or category.</p>
                </div>
            `;

        } else {

            grid.innerHTML = productsList.map(createProductCard).join("");

        }

    }


    // Search when the Search button is clicked.

    if (searchButton) {

        searchButton.addEventListener("click", function () {
            displayProducts();
        });

    }


    // Search while typing.

    if (searchInput) {

        searchInput.addEventListener("input", function () {
            displayProducts();
        });

    }


    // Search when Enter is pressed.

    if (searchInput) {

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Enter") {
                event.preventDefault();
                displayProducts();
            }

        });

    }


    // Category filtering.

    categoryButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            selectedCategory = button.dataset.category;

            categoryButtons.forEach(function (b) {
                b.classList.remove("active");
            });

            button.classList.add("active");

            displayProducts();

        });

    });


    // Read search text passed from the homepage.

    const params = new URLSearchParams(location.search);
    const initialSearch = params.get("search");

    if (initialSearch && searchInput) {
        searchInput.value = initialSearch;
    }

    displayProducts();

}


/* ==========================================
   8. OFFERS PAGE
   ========================================== */

function renderOffers() {

    const cards = document.querySelectorAll(".product-card");

    if (cards.length === 0) return;

    const productsList = getProducts();

    cards.forEach(function (card) {

        const nameElement = card.querySelector("h3");

        if (!nameElement) return;

        const name = nameElement.textContent.trim().toLowerCase();

        const product = productsList.find(function (p) {

            return (
                p.name.toLowerCase() === name ||
                p.name.toLowerCase().includes(name) ||
                name.includes(p.name.toLowerCase())
            );

        });

        const button = card.querySelector(".btn-green");

        if (product && button) {

            button.classList.add("add-to-cart-btn");
            button.dataset.id = product.id;

        }

    });

}


/* ==========================================
   9. CART PAGE
   ========================================== */

function renderCart() {

    const tableBody = document.getElementById("cart-items-body");

    if (!tableBody) return;

    const cart = getCart();
    const productsList = getProducts();

    let total = 0;


    if (cart.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">
                    Your shopping cart is empty.
                </td>
            </tr>
        `;

    } else {

        tableBody.innerHTML = cart.map(function (item) {

            const product = productsList.find(function (p) {
                return p.id === item.id;
            });

            if (!product) return "";

            const subtotal = product.price * item.quantity;

            total += subtotal;

            return `
                <tr>

                    <td>
                        <img class="cart-thumb"
                             src="${escapeHTML(getImagePath(product.image))}"
                             alt="${escapeHTML(product.name)}">

                        ${escapeHTML(product.name)}
                    </td>

                    <td>${formatPrice(product.price)}</td>

                    <td>
                        <button type="button"
                                data-cart-action="decrease"
                                data-id="${product.id}">-</button>

                        ${item.quantity}

                        <button type="button"
                                data-cart-action="increase"
                                data-id="${product.id}">+</button>
                    </td>

                    <td>${formatPrice(subtotal)}</td>

                    <td>
                        <button type="button"
                                data-cart-action="remove"
                                data-id="${product.id}">
                            Remove
                        </button>
                    </td>

                </tr>
            `;

        }).join("");

    }


    const totalElement = document.getElementById("cart-total");

    if (totalElement) {
        totalElement.textContent = formatPrice(total);
    }

    updateCartCounter();

}


/* ==========================================
   10. CHANGE CART QUANTITY
   ========================================== */

function changeCartItem(productId, action) {

    // Always work with numeric IDs and numeric quantities so +/− reliably changes
    // the displayed count, even if localStorage contains older string values.
    const cart = getCart().map(function (x) {
        return { id: Number(x.id), quantity: Number(x.quantity) || 0 };
    });
    const item = cart.find(function (x) {
        return Number(x.id) === Number(productId);
    });

    if (!item) return;


    if (action === "increase") {

        const product = getProducts().find(function (p) {
            return p.id === Number(productId);
        });

        if (!product || item.quantity >= product.stock) {
            alert("Available stock limit reached.");
            return;
        }

        item.quantity++;

    }


    if (action === "decrease") {

        item.quantity--;

        if (item.quantity <= 0) {
            const index = cart.indexOf(item);
            cart.splice(index, 1);
        }

    }


    if (action === "remove") {

        const index = cart.indexOf(item);
        cart.splice(index, 1);

    }


    saveData(CART_KEY, cart);

    // Rebuild every visible product quantity control from the updated cart.
    renderCart();
    updateCartCounter();
    refreshCartControls();

}


/* ==========================================
   11. SIGN UP
   ========================================== */


function handleSignup(event) {
    event.preventDefault();
    const data = { name: fieldValue("signup-name"), email: fieldValue("signup-email"),
        address: fieldValue("signup-address"), password: fieldValue("signup-password") };
    if (!validate(data)) return;
    api("signup", data).then(function () {
        alert("Your account has been created successfully!");
        window.location.href = "../home_page/index.html";
    }).catch(showError);
}



/* ==========================================
   12. LOGIN
   ========================================== */

function handleLogin(event) {
    event.preventDefault();
    const data = { role: fieldValue("login-role"), email: fieldValue("login-email"),
        password: fieldValue("login-password") };
    if (!validate({ email: data.email })) return;
    api("login", data).then(function (result) {
        const pages = { owner: "owner.html", delivery: "delivery.html", customer: "account.html" };
        alert("Welcome, " + result.user.name + "!");
        window.location.href = pages[result.user.role];
    }).catch(showError);
}


/* ==========================================
   13. DEMONSTRATION OWNER AND DELIVERY USERS
   ========================================== */

// These accounts are for testing the frontend only.
// Change the passwords before demonstrating the project.



/* ==========================================
   14. CHECKOUT AND CONFIRM ORDER
   ========================================== */

function handleCheckout(event) {
    event.preventDefault();
    if (!getCurrentUser()) {
        alert("Please log in before placing an order.");
        window.location.href = "auth.html";
        return;
    }
    const cart = getCart();
    if (cart.length === 0) {
        alert("Your cart is empty.");
        return;
    }
    const data = { method: fieldValue("delivery-method"), name: fieldValue("order-name"),
        phone: fieldValue("order-phone"), address: fieldValue("order-address"), items: cart };
    const checks = { name: data.name, phone: data.phone };
    if (data.method === "Delivery to Location") checks.address = data.address;
    if (!validate(checks)) return;
    api("order", data).then(function () {
        saveData(CART_KEY, []);
        alert("Your order has been placed successfully!");
        window.location.href = "account.html";
    }).catch(showError);
}


/* ==========================================
   15. CUSTOMER ACCOUNT
   ========================================== */

function renderAccount() {

    const container = document.getElementById("account-content");

    if (!container) return;

    const user = getCurrentUser();


    if (!user || user.role !== "customer") {

        container.innerHTML = `
            <div class="card-box">
                <h2>Please log in to view your account.</h2>
                <a href="auth.html">Go to Login</a>
            </div>
        `;

        return;

    }


    const orders = getOrders().filter(function (order) {
        return order.customerId === user.id;
    });


    let ordersHTML = "";


    if (orders.length === 0) {

        ordersHTML = "<p>You haven't placed any orders yet.</p>";

    } else {

        ordersHTML = orders.map(function (order) {

            const itemsHTML = order.items.map(function (item) {

                return `
                    <li>
                        ${escapeHTML(item.name)}
                        × ${item.quantity}
                    </li>
                `;

            }).join("");


            return `
                <div class="card-box">

                    <h3>Order #${order.id}</h3>

                    <p>Date: ${escapeHTML(order.date)}</p>

                    <p>Order method: ${escapeHTML(order.method)}</p>

                    <p>Status: <strong>${escapeHTML(order.status)}</strong></p>

                    <ul>${itemsHTML}</ul>

                    <p><strong>Total: ${formatPrice(order.total)}</strong></p>

                </div>
            `;

        }).join("");

    }


    container.innerHTML = `

        <div class="card-box">

            <h2>My Profile</h2>

            <p><strong>Name:</strong> ${escapeHTML(user.name)}</p>

            <p><strong>Email:</strong> ${escapeHTML(user.email)}</p>

            <p><strong>Address:</strong> ${escapeHTML(user.address)}</p>

            <p><strong>Phone:</strong> ${escapeHTML(user.phone || "Not provided")}</p>

            <button type="button" id="logout-btn" class="btn-green">
                Log Out
            </button>

        </div>

        <h2 class="section-title">My Orders</h2>

        ${ordersHTML}

    `;

}


/* ==========================================
   16. OWNER DASHBOARD
   ========================================== */

function renderOwner() {

    const container = document.getElementById("owner-content");

    if (!container) return;

    const user = getCurrentUser();

    if (!user || user.role !== "owner") {

        container.innerHTML = `
            <div class="card-box">
                <h2>Owner login required.</h2>
                <a href="log_in.html">Go to Login</a>
            </div>
        `;

        return;

    }


    const productsList = getProducts();

    const orders = getOrders();


    const productRows = productsList.map(function (product) {

        return `
            <tr>

                <td>${escapeHTML(product.name)}</td>

                <td>${escapeHTML(product.category)}</td>

                <td>${formatPrice(product.price)}</td>

                <td>${product.stock}</td>

                <td>

                    <button type="button"
                            data-owner-action="edit"
                            data-id="${product.id}">
                        Edit
                    </button>

                    <button type="button"
                            data-owner-action="delete"
                            data-id="${product.id}">
                        Delete
                    </button>

                </td>

            </tr>
        `;

    }).join("");


    const orderRows = orders.map(function (order) {

        return `
            <tr>

                <td>#${order.id}</td>

                <td>${escapeHTML(order.customerName)}</td>

                <td>${escapeHTML(order.method)}</td>

                <td>${formatPrice(order.total)}</td>

                <td>${escapeHTML(order.status)}</td>

            </tr>
        `;

    }).join("");


    container.innerHTML = `

        <div class="card-box">

            <h2>Welcome, ${escapeHTML(user.name)}</h2>

            <p>Manage your products and customer orders.</p>

            <button type="button" id="logout-btn" class="btn-green">
                Log Out
            </button>

        </div>


        <div class="card-box">

            <h2>Add / Edit Product</h2>

            <form id="owner-product-form">

                <input type="hidden" id="edit-product-id">

                <div class="form-group">
                    <label for="owner-product-name">Product Name</label>
                    <input type="text" id="owner-product-name" required>
                </div>

                <div class="form-group">
                    <label for="owner-product-category">Category</label>

                    <select id="owner-product-category" required>
                        <option value="Dairy & Eggs">Dairy & Eggs</option>
                        <option value="Bakery">Bakery</option>
                        <option value="Juices & Drinks">Juices & Drinks</option>
                        <option value="Snacks">Snacks</option>
                        <option value="Pantry">Pantry</option>
                        <option value="Household">Household</option>
                        <option value="Sauces">Sauces</option>
                    </select>

                </div>

                <div class="form-group">
                    <label for="owner-product-price">Price (EGP)</label>
                    <input type="number" id="owner-product-price"
                           min="0" step="0.01" required>
                </div>

                <div class="form-group">
                    <label for="owner-product-stock">Stock Quantity</label>
                    <input type="number" id="owner-product-stock"
                           min="0" step="1" required>
                </div>

                <div class="form-group">
                    <label for="owner-product-image">Image Path</label>
                    <input type="text" id="owner-product-image"
                           placeholder="../images/product.png">
                </div>

                <div class="form-group">
                    <label for="owner-product-offer">Offer (optional)</label>
                    <input type="text" id="owner-product-offer">
                </div>

                <button type="submit" class="btn-green">
                    Save Product
                </button>

                <button type="button" id="cancel-edit-btn">
                    Cancel Edit
                </button>

            </form>

        </div>


        <h2 class="section-title">Manage Products</h2>

        <div class="card-box">

            <table class="cart-table">

                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>${productRows}</tbody>

            </table>

        </div>


        <h2 class="section-title">Customer Orders</h2>

        <div class="card-box">

            <table class="cart-table">

                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${orderRows || "<tr><td colspan='5'>No orders yet.</td></tr>"}
                </tbody>

            </table>

        </div>

    `;

}


/* ==========================================
   17. SAVE / EDIT / DELETE PRODUCTS
   ========================================== */

function saveOwnerProduct(event) {
    event.preventDefault();
    const data = { id: fieldValue("edit-product-id") };
    ["name", "category", "price", "stock", "image", "offer"].forEach(function (key) {
        data[key] = fieldValue("owner-product-" + key);
    });
    api("save_product", data).then(reloadData).then(function () {
        alert("Product saved.");
        renderOwner();
    }).catch(showError);
}


/* ==========================================
   18. EDIT PRODUCT
   ========================================== */

function editOwnerProduct(productId) {

    const product = getProducts().find(function (p) {
        return p.id === Number(productId);
    });

    if (!product) return;


    document.getElementById("edit-product-id").value = product.id;

    document.getElementById("owner-product-name").value = product.name;

    document.getElementById("owner-product-category").value = product.category;

    document.getElementById("owner-product-price").value = product.price;

    document.getElementById("owner-product-stock").value = product.stock;

    document.getElementById("owner-product-image").value = product.image;

    document.getElementById("owner-product-offer").value = product.offer || "";


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* ==========================================
   19. DELETE PRODUCT
   ========================================== */

function deleteOwnerProduct(productId) {
    if (!confirm("Are you sure you want to delete this product?")) return;
    api("delete_product", { id: productId }).then(reloadData).then(function () {
        saveData(CART_KEY, getCart().filter(function (i) { return i.id !== Number(productId); }));
        renderOwner();
        updateCartCounter();
    }).catch(showError);
}


/* ==========================================
   20. DELIVERY DASHBOARD
   ========================================== */

function renderDelivery() {

    const container = document.getElementById("delivery-content");

    if (!container) return;

    const user = getCurrentUser();

    if (!user || user.role !== "delivery") {

        container.innerHTML = `
            <div class="card-box">
                <h2>Delivery person login required.</h2>
                <a href="log_in.html">Go to Login</a>
            </div>
        `;

        return;

    }


    // Only orders requiring location delivery appear here.

    const orders = getOrders().filter(function (order) {

        return order.method === "Delivery to Location";

    });


    let ordersHTML = "";


    if (orders.length === 0) {

        ordersHTML = `
            <div class="card-box">
                <h3>No delivery orders available.</h3>
            </div>
        `;

    } else {

        ordersHTML = orders.map(function (order) {

            const itemsHTML = order.items.map(function (item) {

                return `
                    <li>
                        ${escapeHTML(item.name)}
                        × ${item.quantity}
                    </li>
                `;

            }).join("");


            return `

                <div class="card-box">

                    <h2>Order #${order.id}</h2>

                    <p><strong>Customer:</strong>
                        ${escapeHTML(order.customerName)}
                    </p>

                    <p><strong>Phone:</strong>
                        ${escapeHTML(order.phone)}
                    </p>

                    <p><strong>Address:</strong>
                        ${escapeHTML(order.address)}
                    </p>

                    <p><strong>Order Date:</strong>
                        ${escapeHTML(order.date)}
                    </p>

                    <h3>Products</h3>

                    <ul>${itemsHTML}</ul>

                    <p><strong>Total:</strong>
                        ${formatPrice(order.total)}
                    </p>

                    <p><strong>Status:</strong>
                        ${escapeHTML(order.status)}
                    </p>

                    <div class="form-group">

                        <label for="status-${order.id}">
                            Update Delivery Status
                        </label>

                        <select id="status-${order.id}"
                                class="delivery-status-select">

                            <option value="Preparing"
                                ${order.status === "Preparing" ? "selected" : ""}>
                                Preparing
                            </option>

                            <option value="Out for delivery"
                                ${order.status === "Out for delivery" ? "selected" : ""}>
                                Out for delivery
                            </option>

                            <option value="Delivered"
                                ${order.status === "Delivered" ? "selected" : ""}>
                                Delivered
                            </option>

                        </select>

                    </div>

                    <button type="button"
                            class="btn-green"
                            data-delivery-update="${order.id}">
                        Save Status
                    </button>

                </div>

            `;

        }).join("");

    }


    container.innerHTML = `

        <div class="card-box">

            <h2>Welcome, ${escapeHTML(user.name)}</h2>

            <p>Orders requiring location delivery are displayed below.</p>

            <button type="button" id="logout-btn" class="btn-green">
                Log Out
            </button>

        </div>

        ${ordersHTML}

    `;

}


/* ==========================================
   21. UPDATE DELIVERY STATUS
   ========================================== */

function updateDeliveryStatus(orderId) {
    const status = fieldValue("status-" + orderId);
    api("status", { id: orderId, status: status }).then(reloadData).then(function () {
        alert("Delivery status updated.");
        renderDelivery();
    }).catch(showError);
}


/* ==========================================
   22. LOG OUT
   ========================================== */

function logout() {
    cartSaving.then(function () { return api("logout", {}); }).then(function () {
        alert("You have logged out.");
        window.location.href = location.pathname.includes("/pages/") ? "../home_page/index.html" : "index.html";
    }).catch(showError);
}


/* ==========================================
   23. EVENT LISTENERS
   ========================================== */

// This function connects buttons and forms to their functions.

function setupEventListeners() {


    // Add to Cart buttons.
    // This works on product cards generated by JavaScript
    // and on the existing homepage/offers cards.

    document.addEventListener("click", function (event) {

        const addButton = event.target.closest(".add-to-cart-btn");

        if (addButton) {
            // Cart actions must never trigger a parent link/card navigation or form submit.
            event.preventDefault();
            event.stopPropagation();
            addToCart(addButton.dataset.id);
            return;
        }

        // Show/hide a small product description inside the same catalog page.
        // This does not navigate away and has no Add to Cart button.
        const preview = event.target.closest("[data-product-preview]");
        if (preview) {
            const productId = Number(preview.dataset.productPreview);
            const card = preview.closest(".product-card");
            const existingDetails = card.querySelector(".inline-product-details");
            if (existingDetails) {
                existingDetails.remove();
            } else {
                document.querySelectorAll(".inline-product-details").forEach(function (details) { details.remove(); });
                const product = getProducts().find(function (item) { return item.id === productId; });
                if (product) {
                    const description = product.description || (product.name + " is a " + product.category.toLowerCase() + " product available at Fresh Corner.");
                    const details = document.createElement("div");
                    details.className = "inline-product-details";
                    details.innerHTML = `<img src="${escapeHTML(getImagePath(product.image))}" alt="${escapeHTML(product.name)}"><h4>${escapeHTML(product.name)}</h4><p>${escapeHTML(description)}</p><p class="price">${formatPrice(product.price)}</p>`;
                    card.appendChild(details);
                }
            }
            return;
        }

        // Change quantity or remove cart products.

        const cartButton = event.target.closest("[data-cart-action]");

        if (cartButton) {

            // Keep +/- clicks on the current category page; don't follow a wrapping link.
            event.preventDefault();
            event.stopPropagation();
            changeCartItem(
                cartButton.dataset.id,
                cartButton.dataset.cartAction
            );

            return;

        }


        // Owner edit/delete buttons.

        const ownerButton = event.target.closest("[data-owner-action]");

        if (ownerButton) {

            if (ownerButton.dataset.ownerAction === "edit") {
                editOwnerProduct(ownerButton.dataset.id);
            }

            if (ownerButton.dataset.ownerAction === "delete") {
                deleteOwnerProduct(ownerButton.dataset.id);
            }

            return;

        }


        // Delivery status button.

        const deliveryButton = event.target.closest("[data-delivery-update]");

        if (deliveryButton) {

            updateDeliveryStatus(deliveryButton.dataset.deliveryUpdate);

            return;

        }


        // Logout button.

        if (event.target.closest("#logout-btn, .logout-btn")) {
            logout();
        }

    });


    // Signup form.

    const signupForm = document.getElementById("signup-form");

    if (signupForm) {
        signupForm.addEventListener("submit", handleSignup);
    }


    // Login form.

    const loginForm = document.getElementById("login-form");

    if (loginForm) {
        loginForm.addEventListener("submit", handleLogin);
    }


    // Checkout form.

    const checkoutForm = document.getElementById("checkout-form");

    if (checkoutForm) {
        checkoutForm.addEventListener("submit", handleCheckout);
    }


    // Owner product form.

    document.addEventListener("submit", function (event) {

        if (event.target.id === "owner-product-form") {
            saveOwnerProduct(event);
        }

    });


    // Cancel product editing.

    document.addEventListener("click", function (event) {

        if (event.target.id === "cancel-edit-btn") {
            renderOwner();
        }

    });


    // Require an address only for delivery orders.

    const methodSelect = document.getElementById("delivery-method");

    const addressInput = document.getElementById("order-address");

    if (methodSelect && addressInput) {

        function updateAddressRequirement() {

            addressInput.required =
                methodSelect.value === "Delivery to Location";

        }

        methodSelect.addEventListener("change", updateAddressRequirement);

        updateAddressRequirement();

    }

}



/* ==========================================
   PRODUCT DETAILS PAGE
   ========================================== */
function renderProductDetails() {
    const holder = document.getElementById("product-details");
    if (!holder) return;

    const id = Number(new URLSearchParams(location.search).get("id"));
    const product = getProducts().find(function (item) { return item.id === id; });
    if (!product) {
        holder.innerHTML = "<p>Product not found. <a href='products.html'>Back to products</a></p>";
        return;
    }

    const description = product.description || (product.name + " is a " + product.category.toLowerCase() + " item available at Fresh Corner. Check the price and add it to your shopping cart.");
    const cartItem = getCart().find(function (item) { return item.id === product.id; });
    const control = cartItem ? `<div class="quantity-control"><button data-cart-action="decrease" data-id="${product.id}" type="button">−</button><span>${cartItem.quantity}</span><button data-cart-action="increase" data-id="${product.id}" type="button">+</button></div>` : `<button class="btn-green add-to-cart-btn" data-id="${product.id}" type="button">Add to Cart</button>`;

    holder.innerHTML = `<div class="product-detail-card"><img src="${escapeHTML(getImagePath(product.image))}" alt="${escapeHTML(product.name)}"><div><p class="product-category">${escapeHTML(product.category)}</p><h1>${escapeHTML(product.name)}</h1><p class="price">${formatPrice(product.price)}</p><p>${escapeHTML(description)}</p><p>Available stock: ${product.stock}</p>${control}<p><a href="products.html">Back to products</a></p></div></div>`;
}

/* ==========================================
   24. START THE WEBSITE
   ========================================== */

// Match the top bar to who is logged in
function updateNav() {
    const user = getCurrentUser();
    const nav = document.querySelector("#top-nav .nav-right");
    if (user && nav) {
        nav.querySelectorAll('a[href$="log_in.html"], a[href$="sign_up.html"]').forEach(function (link) { link.remove(); });
        if (!nav.querySelector("#logout-btn, .logout-btn")) {
            nav.insertAdjacentHTML("beforeend", '<button type="button" class="btn-dark logout-btn">Log Out</button>');
        }
    }
    // The owner manages the store and has no cart
    if (user && user.role === "owner") {
        document.body.classList.add("is-owner");
        if (location.pathname.endsWith("/cart.html")) location.replace("owner.html");
    }
    document.body.classList.add("nav-ready");
}

function startWebsite() {
    setupEventListeners();
    updateCartCounter();
    reloadData().then(function () {
        // Drop products that no longer exist from the cart
        saveData(CART_KEY, getCart().filter(function (item) {
            return getProducts().some(function (p) { return p.id === item.id; });
        }));
        updateCartCounter();
        renderProducts();
        renderOffers();
        renderCart();
        renderAccount();
        renderOwner();
        renderDelivery();
        renderProductDetails();
        updateNav();
    }).catch(function (error) {
        document.body.classList.add("nav-ready");
        showError(error);
    });
}

// Wait until the HTML has loaded before running JavaScript.

document.addEventListener("DOMContentLoaded", startWebsite);

// Going "Back" after logging in or out must not show the old top bar
window.addEventListener("pageshow", function (event) { if (event.persisted) location.reload(); });
