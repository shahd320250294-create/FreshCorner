/* cart.js
   Shopping cart: add, change quantity, show the cart. */

// Shows the total number of items next to Cart in the top bar.
function updateCartCounter() {

    const counter = document.getElementById("cart-count");

    if (!counter) return;

    let totalItems = 0;

    getCart().forEach(function (item) {
        totalItems += item.quantity;
    });

    counter.textContent = totalItems;
}

// Adds one unit of a product. Guests are sent to the login page, and the
// quantity cannot be more than the stock.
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

    // Make sure ids and quantities are numbers
    const cart = getCart().map(function (item) {
        return { id: Number(item.id), quantity: Number(item.quantity) || 0 };
    });
    saveData(CART_KEY, cart);

    const existingItem = cart.find(function (item) {
        return Number(item.id) === Number(product.id);
    });

    // Already in the cart: increase the quantity, otherwise add it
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

// Redraws every product card after the cart changes, switching between the
// Add to Cart button and the - quantity + control.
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

// Cart page: builds the table rows and calculates subtotals and the total.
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

        // map() turns each cart item into one table row, join() glues them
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

// Handles +, - and Remove (action is increase, decrease or remove).
function changeCartItem(productId, action) {

    // Make sure ids and quantities are numbers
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
