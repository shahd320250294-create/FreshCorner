<?php
// Database connection for Fresh Corner (XAMPP MariaDB/MySQL).
// Settings needed to reach MySQL (XAMPP defaults)
$host = 'localhost';
$dbname = 'fresh_corner';
$username = 'root';
$password = '';
// Any PHP error is sent back as readable JSON instead of an HTML error page
// Hide raw PHP errors from the page
ini_set('display_errors', '0');
// Any uncaught error is returned as JSON, so JavaScript can show it
set_exception_handler(function (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
});

// PDO is the PHP object that talks to the database
try {
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
} catch (PDOException $e) {
    throw new Exception('Cannot connect to MySQL. Start MySQL in the XAMPP Control Panel. ' . $e->getMessage());
}
// Throw an exception on SQL errors, and return rows as named arrays
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

// First run, or the old database without users: build it from database.sql
// Check whether the users table already exists
$ready = $pdo->query("SELECT 1 FROM information_schema.tables WHERE table_schema='$dbname' AND table_name='users'")->fetch();
if (!$ready) {
    $setup = $pdo->query(file_get_contents(__DIR__ . '/../database.sql'));
    while ($setup->nextRowset()); // run every statement and report any error
    $setup->closeCursor();
}
$pdo->exec("USE `$dbname`");
// One saved cart per user (added without touching existing data)
$pdo->exec("CREATE TABLE IF NOT EXISTS cart_items (user_id INT NOT NULL, product_id INT NOT NULL, quantity INT NOT NULL,
  PRIMARY KEY (user_id, product_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)");

// Prepared statement helper (prevents SQL injection)
// db() returns the connection
function db(): PDO { global $pdo; return $pdo; }
function run(string $sql, array $args = []): PDOStatement {
    $s = db()->prepare($sql);
    $s->execute($args);
    return $s;
}
