/* products.js
   Product cards, catalog search, offers and product details. */

// Builds and returns the HTML of one product card.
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

// Catalog page: shows the products, with search and category filtering.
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

    // Read the search word from the page address
    const params = new URLSearchParams(location.search);
    const initialSearch = params.get("search");

    if (initialSearch && searchInput) {
        searchInput.value = initialSearch;
    }

    displayProducts();

}

// Offers and Home pages: their cards are written in HTML, so this finds the matching
// product by name and gives the button that product's id.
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

// Product details page: shows the product whose id is in the address (?id=5).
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
