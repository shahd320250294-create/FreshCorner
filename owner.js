/* owner.js
   Store owner dashboard. */

// Owner dashboard: product form, product table and orders.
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

// Adds a new product (empty id) or updates an existing one.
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

// Copies a product into the form so the owner can edit it.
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

// Asks for confirmation, then removes the product (PHP only hides it).
function deleteOwnerProduct(productId) {
    if (!confirm("Are you sure you want to delete this product?")) return;
    api("delete_product", { id: productId }).then(reloadData).then(function () {
        saveData(CART_KEY, getCart().filter(function (i) { return i.id !== Number(productId); }));
        renderOwner();
        updateCartCounter();
    }).catch(showError);
}
