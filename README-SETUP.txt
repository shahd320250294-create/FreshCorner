FRESH CORNER - NEIGHBORHOOD GROCERY STORE (CNC111, PHASE II)

SETUP (XAMPP)
1. Copy the "Online Grocery_Store" folder into C:\xampp\htdocs\
2. Start Apache and MySQL from the XAMPP Control Panel.
3. Open http://localhost/Online%20Grocery_Store/
   (Do not open the files by double-clicking them; PHP needs the server.)
4. The database is created automatically on the first visit.
   To reset it, open http://localhost/phpmyadmin and import database.sql.
   Warning: importing it again deletes all existing data.
5. The connection settings are in api/db.php (default: user root, blank password).

DATABASE (fresh_corner)
users, products, orders, order_items, cart_items
It includes 24 sample products.

DEMO LOGINS
Owner:    owner@freshcorner.com / owner123
Delivery: delivery@freshcorner.com / delivery123
Customers create their own account on the Sign up page.

PROJECT STRUCTURE
home_page/, pages/   HTML pages
css/style.css        Styles
images/              Product images
api/index.php        Server actions (returns JSON)
api/db.php           Database connection
database.sql         Tables and sample data
JS/utils.js          Helpers and validation
JS/api.js            AJAX (XMLHttpRequest) and stored data
JS/cart.js           Shopping cart
JS/products.js       Catalog, search, offers, product details
JS/auth.js           Sign up, log in, log out, top bar
JS/account.js        Checkout and order history
JS/owner.js          Owner dashboard
JS/delivery.js       Delivery dashboard
JS/main.js           Events and startup (loaded last)

HOW A REQUEST WORKS
Click -> JavaScript -> XMLHttpRequest -> api/index.php?action=... -> MySQL
      -> PHP replies with JSON -> JSON.parse -> the page updates without reloading
