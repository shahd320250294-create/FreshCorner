FRESH CORNER - PHASE II SETUP (XAMPP)

1. Copy the Online Grocery_Store folder into:
   C:\xampp\htdocs\

2. Open XAMPP Control Panel and start Apache and MySQL.

3. Open this address in your browser:
   http://localhost/Online%20Grocery_Store/home_page/index.html

4. Set up the database:
   - Open http://localhost/phpmyadmin
   - Click Import
   - Choose database.sql from the Online Grocery_Store folder
   - Click Import / Go

   The SQL script creates the fresh_corner database and the products,
   orders, and order_items tables and inserts the site's 23 sample products.

5. The PHP database connection is in api/db.php. It uses the default XAMPP
   account (username root, blank password). If you set a MySQL password,
   update that file to match it.

Import database.sql again for this version (it resets the tables).
Demo logins: owner@freshcorner.com / owner123 and delivery@freshcorner.com / delivery123.
