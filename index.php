<?php
// Fresh Corner API: api/index.php?action=...
// Connect to the database first
require __DIR__ . '/db.php';
// A session remembers who is logged in between requests
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);

// Server-side validation: a regular expression and message for each field
const RULES = [
    'name'     => ['/^[A-Za-z ]{3,120}$/', 'Name must contain 3 to 120 letters and spaces.'],
    'email'    => ['/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i', 'Enter a valid email address.'],
    'password' => ['/^.{6,72}$/', 'Password must be at least 6 characters.'],
    'address'  => ['/^.{5,150}$/u', 'Address must be 5-150 characters.'],
    'phone'    => ['/^[0-9+() -]{8,20}$/', 'Enter a valid phone number.'],
    'product'  => ['/^.{2,80}$/u', 'Product name must be 2-80 characters.'],
    'price'    => ['/^\d{1,5}(\.\d{1,2})?$/', 'Price must be a positive number.'],
    'stock'    => ['/^\d{1,5}$/', 'Stock must be a whole number.'],
    'category' => ['/^(Dairy & Eggs|Bakery|Juices & Drinks|Snacks|Pantry|Household|Sauces)$/', 'Choose a category.'],
    'image'    => ['#^(\.\./images/[\w &.-]+\.(png|jpe?g))?$#i', 'Image must look like ../images/name.png'],
    'offer'    => ['/^.{0,40}$/u', 'Offer text is too long.'],
];

// Send a PHP array back as JSON (json_encode) and stop
function reply($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}
// Send an error message with an HTTP status code
function fail(string $message, int $code = 400): void { reply(['error' => $message], $code); }

// Server-side validation of one input field
function field(array $in, string $key, ?string $rule = null): string {
    $value = is_scalar($in[$key] ?? '') ? trim((string)($in[$key] ?? '')) : '';
    [$regex, $message] = RULES[$rule ?? $key];
    if (!preg_match($regex, $value)) fail($message);
    return $value;
}
// The logged-in user, only if that account still exists in the database
function currentUser(): ?array {
    $u = $_SESSION['user'] ?? null;
    if ($u && !run('SELECT 1 FROM users WHERE id=? AND email=? AND role=?', [$u['id'], $u['email'], $u['role']])->fetch()) {
        unset($_SESSION['user']);
        return null;
    }
    return $u;
}
// Stop the request unless the user is logged in and has the right role
function need(?string $role = null): array {
    $u = currentUser();
    if (!$u) fail('Please log in first.', 401);
    if ($role && $u['role'] !== $role) fail('You are not allowed to do this.', 403);
    return $u;
}
// Save the user in the session (without the password)
function signIn(array $u): void {
    $u['id'] = (int)$u['id'];
    session_regenerate_id(true);
    unset($u['password']);
    $_SESSION['user'] = $u;
    reply(['user' => $u]);
}

// The action in the address chooses what to do
$action = $_GET['action'] ?? '';
// For POST, read the JSON body and turn it into a PHP array (json_decode)
$in = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // JSON only: another website's plain HTML form cannot send this type
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('JSON required.', 415);
    $in = json_decode(file_get_contents('php://input'), true);
    if (!is_array($in)) fail('Invalid JSON.');
} elseif (!in_array($action, ['products', 'me', 'orders', 'cart'])) {
    fail('Use POST.', 405);
}

// One case for each action that JavaScript can ask for
switch ($action) {
// Return all products that were not deleted
case 'products':
    $list = run('SELECT id,name,category,price,old_price AS oldPrice,stock,image,offer,is_new AS isNew FROM products WHERE active=1 ORDER BY id')->fetchAll();
    foreach ($list as &$p) {
        $p['id'] = (int)$p['id']; // older PHP returns numbers as text
        $p['stock'] = (int)$p['stock'];
        $p['price'] = (float)$p['price'];
        $p['oldPrice'] = $p['oldPrice'] === null ? null : (float)$p['oldPrice'];
    }
    reply($list);

// Return the logged-in user
case 'me':
    reply(['user' => currentUser()]);

// Create a customer account. The password is stored hashed, never as plain text
case 'signup':
    $name = field($in, 'name'); $email = strtolower(field($in, 'email'));
    $address = field($in, 'address'); $password = field($in, 'password');
    if (run('SELECT 1 FROM users WHERE email=?', [$email])->fetch()) fail('This email is already registered.');
    run("INSERT INTO users (name,email,password,role,address) VALUES (?,?,?,'customer',?)",
        [$name, $email, password_hash($password, PASSWORD_DEFAULT), $address]);
    signIn(run('SELECT * FROM users WHERE email=?', [$email])->fetch());

// password_verify compares the typed password with the stored hash
case 'login':
    $u = run('SELECT * FROM users WHERE email=?', [strtolower(field($in, 'email'))])->fetch();
    if (!$u || !password_verify((string)($in['password'] ?? ''), $u['password']) || $u['role'] !== ($in['role'] ?? ''))
        fail('Incorrect email, password, or account type.', 401);
    signIn($u);

// End the session
case 'logout':
    session_destroy();
    reply(['ok' => true]);

case 'cart': // the logged-in user's own cart
    $u = need();
    $items = run('SELECT c.product_id AS id, c.quantity FROM cart_items c JOIN products p ON p.id=c.product_id AND p.active=1 WHERE c.user_id=?', [$u['id']])->fetchAll();
    foreach ($items as &$i) { $i['id'] = (int)$i['id']; $i['quantity'] = (int)$i['quantity']; }
    reply(['items' => $items]);

// Replace the saved cart of this user with the new one
case 'save_cart':
    $u = need();
    // Another tab may have switched accounts: never save into the wrong cart
    if ((int)($in['userId'] ?? 0) !== (int)$u['id']) fail('The account changed. Please refresh the page.', 409);
    // Transaction: all of these queries succeed together or none do
    db()->beginTransaction();
    run('DELETE FROM cart_items WHERE user_id=?', [$u['id']]);
    foreach ((array)($in['items'] ?? []) as $item) {
        $id = (int)($item['id'] ?? 0); $q = (int)($item['quantity'] ?? 0);
        if ($q > 0) run('INSERT INTO cart_items (user_id,product_id,quantity) SELECT ?,id,LEAST(?,stock) FROM products WHERE id=? AND active=1 AND stock>0', [$u['id'], $q, $id]);
    }
    db()->commit();
    reply(['ok' => true]);

// Create an order. Only customers can order
case 'order':
    $u = need('customer');
    $method = $in['method'] ?? '';
    if (!in_array($method, ['Delivery to Location', 'Get it Ready for Pickup'], true)) fail('Choose an order method.');
    $delivery = $method === 'Delivery to Location';
    $name = field($in, 'name'); $phone = field($in, 'phone');
    $address = $delivery ? field($in, 'address') : '';
    $cart = $in['items'] ?? [];
    if (!is_array($cart) || !$cart) fail('Your cart is empty.');
    db()->beginTransaction(); // an error below rolls everything back
    run('INSERT INTO orders (user_id,customer_name,phone,address,order_method,total,status) VALUES (?,?,?,?,?,0,?)',
        [$u['id'], $name, $phone, $address, $method, $delivery ? 'Preparing' : 'Preparing for pickup']);
    $orderId = db()->lastInsertId();
    $total = 0;
    foreach ($cart as $item) {
        $id = (int)($item['id'] ?? 0); $q = (int)($item['quantity'] ?? 0);
        // Price and stock come from the database, never from the browser
        // Reduce the stock only if enough is left. The ? marks prevent SQL injection
        $taken = run('UPDATE products SET stock=stock-? WHERE id=? AND active=1 AND stock>=?', [$q, $id, $q]);
        if ($q < 1 || !$taken->rowCount()) fail('Not enough stock for one or more products.');
        $p = run('SELECT name,price FROM products WHERE id=?', [$id])->fetch();
        run('INSERT INTO order_items (order_id,product_id,product_name,unit_price,quantity) VALUES (?,?,?,?,?)', [$orderId, $id, $p['name'], $p['price'], $q]);
        $total += $p['price'] * $q;
    }
    run('UPDATE orders SET total=? WHERE id=?', [$total, $orderId]);
    run('DELETE FROM cart_items WHERE user_id=?', [$u['id']]);
    db()->commit();
    reply(['ok' => true, 'orderId' => $orderId]);

// Customers see their own orders, delivery sees delivery orders, owner sees all
case 'orders':
    $u = need();
    $where = ['customer' => 'user_id=' . (int)$u['id'], 'delivery' => "order_method='Delivery to Location'", 'owner' => '1'][$u['role']];
    $orders = run("SELECT id,user_id AS customerId,customer_name AS customerName,phone,address,order_method AS method,total,status,created_at AS date FROM orders WHERE $where ORDER BY id DESC")->fetchAll();
    foreach ($orders as &$o) {
        $o['id'] = (int)$o['id'];
        $o['customerId'] = (int)$o['customerId'];
        $o['items'] = run('SELECT product_name AS name,unit_price AS price,quantity FROM order_items WHERE order_id=?', [$o['id']])->fetchAll();
    }
    reply(['orders' => $orders]);

// Delivery person changes the status of an order
case 'status':
    need('delivery');
    if (!in_array($in['status'] ?? '', ['Preparing', 'Out for delivery', 'Delivered'], true)) fail('Invalid status.');
    run("UPDATE orders SET status=? WHERE id=? AND order_method='Delivery to Location'", [$in['status'], (int)($in['id'] ?? 0)]);
    reply(['ok' => true]);

// Owner adds a product (no id) or updates one (with id)
case 'save_product':
    need('owner');
    $v = [field($in, 'name', 'product'), field($in, 'category'), field($in, 'price'),
          field($in, 'stock'), field($in, 'image'), field($in, 'offer')];
    if (!empty($in['id'])) {
        run("UPDATE products SET name=?,category=?,price=?,stock=?,image=COALESCE(NULLIF(?,''),image),offer=? WHERE id=?",
            array_merge($v, [(int)$in['id']]));
    } else {
        run('INSERT INTO products (name,category,price,stock,image,offer) VALUES (?,?,?,?,?,?)', $v);
    }
    reply(['ok' => true]);

// Owner removes a product
case 'delete_product': // soft delete keeps old orders intact
    need('owner');
    run('UPDATE products SET active=0 WHERE id=?', [(int)($in['id'] ?? 0)]);
    reply(['ok' => true]);

// Any other action does not exist
default:
    fail('Unknown action.', 404);
}
