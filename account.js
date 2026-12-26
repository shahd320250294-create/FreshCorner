/* account.js
   Customer checkout and order history. */

// Checkout form: check login and cart, validate, then send the order.
// The address is only required for delivery.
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
    // Collect the form values and the cart into one object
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

// Account page: customer profile and order history.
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
