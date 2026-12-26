/* api.js
   The stored data and the AJAX (XMLHttpRequest + JSON) communication with PHP. */

// Name of the old cart in localStorage. The cart is now stored in the database;
// this name is only used to delete the old browser copy.
const CART_KEY = "freshCornerCart"; // old browser cart, no longer used

// The data received from PHP, kept in memory while the page is open.
const store = { products: [], orders: [], user: null, cart: [] }; // loaded from PHP

// Reads a JSON value from localStorage (returns defaultValue if missing or broken).
// Not used at the moment.
function getData(key, defaultValue) {
    try { return JSON.parse(localStorage.getItem(key)) || defaultValue; } catch (e) { return defaultValue; }
}

// A chain of Promises: each cart save waits for the previous one, so they keep their order.
let cartSaving = Promise.resolve(); // saves run one after another

// Updates the cart on screen memory, then sends it to PHP (action save_cart).
// The key parameter is not used. Guests have no saved cart.
function saveData(key, cart) { // the cart is saved in the database for this user
    store.cart = cart;
    if (!store.user) return;
    const data = { userId: store.user.id, items: cart };
    cartSaving = cartSaving.then(function () { return api("save_cart", data); }).catch(showError);
}

// Returns a COPY of the cart, so changing it does not change the store directly.
function getCart() { return store.cart.map(function (i) { return { id: i.id, quantity: i.quantity }; }); }

// Returns all products.
function getProducts() { return store.products; }

// Returns the orders this user is allowed to see.
function getOrders() { return store.orders; }

// Returns the logged-in user, or null for a guest.
function getCurrentUser() { return store.user; }

// AJAX with XMLHttpRequest: the only function that talks to the server.
// action = what PHP should do, data = object to send (leave it out to only read).
function api(action, data) {
    // A Promise lets the caller write .then(success).catch(error), or use await
    return new Promise(function (resolve, reject) {
        // PHP cannot run when the page is opened by double-clicking the file
        if (location.protocol === "file:") {
            reject(new Error("Open the site through XAMPP: http://localhost/... (do not double-click the file)."));
            return;
        }
        // 1) Create the AJAX object
        const xhttp = new XMLHttpRequest();

        // 2) Callback: runs when the server's response has arrived
        xhttp.onload = function () {
            let result;
            try {
                result = JSON.parse(this.responseText); // JSON text -> JavaScript object
            } catch (error) {
                reject(new Error("PHP problem: " + this.responseText.replace(/<[^>]*>/g, "").trim().slice(0, 300)));
                return;
            }
            // Status 200-299 means success, anything else is an error sent by PHP
            if (this.status >= 200 && this.status < 300) resolve(result);
            else reject(new Error(result.error || "Server error."));
        };
        // Runs only if the server could not be reached at all
        xhttp.onerror = function () {
            reject(new Error("Cannot reach the server. Check that Apache is running in XAMPP."));
        };

        // 3) Prepare the request: POST when we send data, GET when we only read
        xhttp.open(data ? "POST" : "GET", "../api/index.php?action=" + action);

        // 4) Send it (asynchronously, so the page does not freeze)
        if (data) {
            xhttp.setRequestHeader("Content-Type", "application/json");
            xhttp.send(JSON.stringify(data)); // JavaScript object -> JSON text
        } else {
            xhttp.send();
        }
    });
}

// Loads products, the logged-in user, orders and cart from PHP.
// async/await makes each request wait for the one before it.
async function reloadData() {
    store.products = await api("products");
    store.user = (await api("me")).user;
    store.orders = store.user ? (await api("orders")).orders : [];
    store.cart = store.user ? (await api("cart")).items : [];
    localStorage.removeItem(CART_KEY);
}
