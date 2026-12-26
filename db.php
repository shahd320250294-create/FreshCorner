<?php
// db.php: connects the Fresh Corner website to the database (XAMPP)


// ---------- 1. Database settings (XAMPP defaults) ----------
$host     = 'localhost';
$dbname   = 'fresh_corner';
$username = 'root';
$password = '';


// ---------- 2. Error handling ----------
// Don't print raw PHP errors on the page
ini_set('display_errors', '0');

// If something fails, send the error as JSON so JavaScript can show it
function showError(Throwable $error)
{
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Server error: ' . $error->getMessage()]);
}
set_exception_handler('showError');


// ---------- 3. Connect to MySQL ----------
try {
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
} 
catch (PDOException $error) {
    throw new Exception('Cannot connect to MySQL. Start MySQL in the XAMPP Control Panel. ' . $error->getMessage());
}

// Report database errors
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Return each row using column names, like $row['email']
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);


// ---------- 4. First run only: create the database ----------
// Does the "users" table already exist?
$check = $pdo->query(
    "SELECT 1 
     FROM information_schema.tables
     WHERE table_schema = '$dbname' 
     AND table_name = 'users'"
);
$usersTableExists = $check->fetch();

// If not, run all the commands inside database.sql
if (!$usersTableExists) {
    $sql = file_get_contents(__DIR__ . '/../database.sql');
    $setup = $pdo->query($sql);

    // Go through the result of every command, so no error is missed
    while ($setup->nextRowset()) {
        // nothing to do here
    }
    $setup->closeCursor();
}


// ---------- 5. Choose our database ----------
$pdo->exec("USE `$dbname`");


// ---------- 6. Make sure the cart table exists ----------
$pdo->exec(
    "CREATE TABLE IF NOT EXISTS cart_items (
        user_id    INT NOT NULL,
        product_id INT NOT NULL,
        quantity   INT NOT NULL,
        PRIMARY KEY (user_id, product_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )"
);


// ---------- 7. Helper functions used by the other PHP files ----------
// Gives back the database connection
function db(): PDO
{
    global $pdo;
    return $pdo;
}

// Runs an SQL command safely (protects against SQL injection)
function run(string $sql, array $args = []): PDOStatement
{
    $statement = db()->prepare($sql);
    $statement->execute($args);
    return $statement;
}
