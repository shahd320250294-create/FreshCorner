/* delivery.js
   Delivery person dashboard. */

// Delivery page: lists delivery orders with a status menu.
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

// Sends the new status of one order to PHP.
function updateDeliveryStatus(orderId) {
    const status = fieldValue("status-" + orderId);
    api("status", { id: orderId, status: status }).then(reloadData).then(function () {
        alert("Delivery status updated.");
        renderDelivery();
    }).catch(showError);
}
