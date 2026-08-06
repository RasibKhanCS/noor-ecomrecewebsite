<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/config.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = ['http://127.0.0.1:4173', 'http://localhost:4173'];
if (in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
}
header('Vary: Origin');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

session_name('nure_admin_session');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'httponly' => true,
    'secure' => false,
    'samesite' => 'Lax',
]);
session_start();

function respond(mixed $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        respond(['message' => 'Invalid JSON request body.'], 400);
    }
    return $decoded;
}

function cleanString(mixed $value): string
{
    return trim((string) ($value ?? ''));
}

function currentAdmin(PDO $pdo): ?array
{
    $adminId = (int) ($_SESSION['admin_id'] ?? 0);
    if ($adminId < 1) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id, username, display_name FROM admin_users WHERE id = ? AND is_active = 1');
    $stmt->execute([$adminId]);
    $admin = $stmt->fetch();
    if (!$admin) {
        unset($_SESSION['admin_id']);
        return null;
    }
    $admin['id'] = (int) $admin['id'];
    return $admin;
}

function requireAdmin(PDO $pdo): array
{
    $admin = currentAdmin($pdo);
    if (!$admin) {
        respond(['message' => 'Please sign in to continue.', 'code' => 'AUTH_REQUIRED'], 401);
    }
    return $admin;
}

function slugify(string $value): string
{
    $value = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value) ?: $value;
    $value = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $value) ?? '');
    return trim($value, '-') ?: 'product';
}

function uniqueSlug(PDO $pdo, string $name, ?int $ignoreId = null): string
{
    $base = slugify($name);
    $slug = $base;
    $suffix = 2;
    while (true) {
        $sql = 'SELECT id FROM products WHERE slug = ?';
        $params = [$slug];
        if ($ignoreId !== null) {
            $sql .= ' AND id <> ?';
            $params[] = $ignoreId;
        }
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        if (!$stmt->fetch()) {
            return $slug;
        }
        $slug = $base . '-' . $suffix++;
    }
}

function loadProducts(PDO $pdo, bool $activeOnly = false): array
{
    $where = $activeOnly ? " WHERE p.status = 'active'" : '';
    $products = $pdo->query(
        'SELECT p.id, p.category_id, p.name, p.slug, p.subcategory, p.description, p.price, p.cost_price, p.stock_qty, p.image_url, p.status, p.created_at, p.updated_at, c.name category '
        . 'FROM products p JOIN categories c ON c.id = p.category_id' . $where . ' ORDER BY p.id'
    )->fetchAll();

    $sizes = [];
    foreach ($pdo->query('SELECT product_id, size FROM product_sizes ORDER BY id')->fetchAll() as $row) {
        $sizes[(int) $row['product_id']][] = $row['size'];
    }
    $colours = [];
    foreach ($pdo->query('SELECT product_id, name, hex_value FROM product_colours ORDER BY id')->fetchAll() as $row) {
        $colours[(int) $row['product_id']][] = ['name' => $row['name'], 'value' => $row['hex_value']];
    }

    foreach ($products as &$product) {
        $id = (int) $product['id'];
        $product['id'] = $id;
        $product['category_id'] = (int) $product['category_id'];
        $product['price'] = (float) $product['price'];
        $product['cost_price'] = (float) $product['cost_price'];
        $product['stock_qty'] = (int) $product['stock_qty'];
        $product['image'] = $product['image_url'];
        $product['sizes'] = $sizes[$id] ?? [];
        $product['colours'] = $colours[$id] ?? [];
        $product['imageClass'] = 'variation-' . (($id - 1) % 4);
        if ($activeOnly) {
            unset($product['cost_price']);
        }
    }
    unset($product);
    return $products;
}

function loadCategories(PDO $pdo): array
{
    $categories = $pdo->query(
        'SELECT c.id, c.name, c.description, c.image_url, COUNT(p.id) product_count '
        . 'FROM categories c LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.id'
    )->fetchAll();
    $subStmt = $pdo->prepare('SELECT DISTINCT subcategory FROM products WHERE category_id = ? AND subcategory <> ? ORDER BY subcategory');
    foreach ($categories as &$category) {
        $category['id'] = (int) $category['id'];
        $category['product_count'] = (int) $category['product_count'];
        $category['image'] = $category['image_url'];
        $subStmt->execute([$category['id'], '']);
        $subcategories = array_column($subStmt->fetchAll(), 'subcategory');
        $category['subcategories'] = $subcategories ? ['All ' . $category['name'], ...$subcategories] : [];
    }
    unset($category);
    return $categories;
}

function saveVariants(PDO $pdo, int $productId, array $sizes, array $colours): void
{
    $pdo->prepare('DELETE FROM product_sizes WHERE product_id = ?')->execute([$productId]);
    $pdo->prepare('DELETE FROM product_colours WHERE product_id = ?')->execute([$productId]);
    $sizeStmt = $pdo->prepare('INSERT INTO product_sizes (product_id, size) VALUES (?, ?)');
    foreach (array_values(array_unique(array_filter(array_map('cleanString', $sizes)))) as $size) {
        $sizeStmt->execute([$productId, $size]);
    }
    $colourStmt = $pdo->prepare('INSERT INTO product_colours (product_id, name, hex_value) VALUES (?, ?, ?)');
    foreach ($colours as $colour) {
        $name = cleanString($colour['name'] ?? '');
        $value = strtolower(cleanString($colour['value'] ?? $colour['hex_value'] ?? ''));
        if ($name !== '' && preg_match('/^#[0-9a-f]{6}$/i', $value)) {
            $colourStmt->execute([$productId, $name, $value]);
        }
    }
}

function productInput(array $input): array
{
    $name = cleanString($input['name'] ?? '');
    $categoryId = (int) ($input['category_id'] ?? 0);
    $price = (float) ($input['price'] ?? -1);
    $costPrice = (float) ($input['cost_price'] ?? -1);
    if ($name === '' || $categoryId < 1 || $price < 0 || $costPrice < 0) {
        respond(['message' => 'Product name, category, sale price and cost price are required.'], 422);
    }
    return [
        'name' => $name,
        'category_id' => $categoryId,
        'subcategory' => cleanString($input['subcategory'] ?? ''),
        'description' => cleanString($input['description'] ?? ''),
        'price' => $price,
        'cost_price' => $costPrice,
        'stock_qty' => max(0, (int) ($input['stock_qty'] ?? 0)),
        'image_url' => cleanString($input['image_url'] ?? $input['image'] ?? ''),
        'status' => in_array($input['status'] ?? '', ['active', 'draft', 'archived'], true) ? $input['status'] : 'active',
        'sizes' => is_array($input['sizes'] ?? null) ? $input['sizes'] : [],
        'colours' => is_array($input['colours'] ?? null) ? $input['colours'] : [],
    ];
}

function loadOrders(PDO $pdo, ?int $limit = null): array
{
    $sql = 'SELECT o.id, o.order_number, o.subtotal, o.shipping, o.total, o.status, o.payment_method, o.payment_status, o.amount_paid, o.payment_reference, o.created_at, '
        . 'c.id customer_id, c.full_name customer_name, c.phone, c.email, c.address, c.city '
        . 'FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.created_at DESC, o.id DESC';
    if ($limit !== null) {
        $sql .= ' LIMIT ' . max(1, $limit);
    }
    $orders = $pdo->query($sql)->fetchAll();
    if (!$orders) {
        return [];
    }
    $ids = array_map(fn(array $row): int => (int) $row['id'], $orders);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare('SELECT id, order_id, product_id, product_name, size, colour_name, colour_hex, quantity, unit_price, unit_cost, line_total FROM order_items WHERE order_id IN (' . $placeholders . ') ORDER BY id');
    $stmt->execute($ids);
    $items = [];
    foreach ($stmt->fetchAll() as $item) {
        $item['id'] = (int) $item['id'];
        $item['product_id'] = $item['product_id'] === null ? null : (int) $item['product_id'];
        $item['quantity'] = (int) $item['quantity'];
        $item['unit_price'] = (float) $item['unit_price'];
        $item['unit_cost'] = (float) $item['unit_cost'];
        $item['line_total'] = (float) $item['line_total'];
        $item['profit'] = ($item['unit_price'] - $item['unit_cost']) * $item['quantity'];
        $items[(int) $item['order_id']][] = $item;
    }
    foreach ($orders as &$order) {
        $order['id'] = (int) $order['id'];
        $order['customer_id'] = (int) $order['customer_id'];
        foreach (['subtotal', 'shipping', 'total', 'amount_paid'] as $moneyField) {
            $order[$moneyField] = (float) $order[$moneyField];
        }
        $order['items'] = $items[$order['id']] ?? [];
        $order['gross_profit'] = array_sum(array_column($order['items'], 'profit'));
    }
    unset($order);
    return $orders;
}

function financialSummary(PDO $pdo): array
{
    $summary = $pdo->query(
        "SELECT (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status <> 'cancelled') revenue, "
        . "(SELECT COALESCE(SUM(oi.unit_cost * oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'cancelled') cost_of_goods, "
        . "(SELECT COALESCE(SUM((oi.unit_price - oi.unit_cost) * oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'cancelled') gross_profit, "
        . "(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'cancelled') items_sold, "
        . "(SELECT COALESCE(SUM(amount_paid), 0) FROM orders WHERE status <> 'cancelled') paid_amount, "
        . "(SELECT COUNT(*) FROM orders WHERE payment_status = 'pending' AND status <> 'cancelled') pending_payments"
    )->fetch() ?: [];
    foreach ($summary as $key => $value) {
        $summary[$key] = in_array($key, ['items_sold', 'pending_payments'], true) ? (int) $value : (float) $value;
    }
    $summary['margin_percent'] = ($summary['revenue'] ?? 0) > 0 ? round((($summary['gross_profit'] ?? 0) / $summary['revenue']) * 100, 1) : 0;
    return $summary;
}

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'];
    $resource = cleanString($_GET['resource'] ?? 'health');
    $action = cleanString($_GET['action'] ?? '');
    $id = isset($_GET['id']) ? (int) $_GET['id'] : null;

    if ($resource === 'health') {
        $pdo->query('SELECT 1');
        respond(['ok' => true, 'database' => 'nure_store']);
    }

    if ($resource === 'auth') {
        if ($method === 'GET') {
            $admin = currentAdmin($pdo);
            respond(['authenticated' => (bool) $admin, 'user' => $admin]);
        }
        if ($method === 'POST' && $action === 'login') {
            $input = body();
            $username = cleanString($input['username'] ?? '');
            $password = (string) ($input['password'] ?? '');
            $stmt = $pdo->prepare('SELECT id, username, display_name, password_hash FROM admin_users WHERE username = ? AND is_active = 1');
            $stmt->execute([$username]);
            $admin = $stmt->fetch();
            if (!$admin || !password_verify($password, $admin['password_hash'])) {
                usleep(350000);
                respond(['message' => 'Incorrect username or password.'], 401);
            }
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int) $admin['id'];
            $pdo->prepare('UPDATE admin_users SET last_login = NOW() WHERE id = ?')->execute([$admin['id']]);
            respond(['message' => 'Signed in.', 'user' => ['id' => (int) $admin['id'], 'username' => $admin['username'], 'display_name' => $admin['display_name']]]);
        }
        if ($method === 'POST' && $action === 'logout') {
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params['path'], '', false, true);
            }
            session_destroy();
            respond(['message' => 'Signed out.']);
        }
        respond(['message' => 'Authentication route not found.'], 404);
    }

    $publicRequest = ($resource === 'categories' && $method === 'GET')
        || ($resource === 'products' && $method === 'GET' && ($_GET['storefront'] ?? '') === '1')
        || ($resource === 'orders' && $method === 'POST');
    if (!$publicRequest) {
        requireAdmin($pdo);
    }

    if ($resource === 'upload' && $method === 'POST') {
        if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            respond(['message' => 'Please choose a valid image file.'], 422);
        }
        $file = $_FILES['image'];
        if ((int) $file['size'] > 5 * 1024 * 1024) {
            respond(['message' => 'Image must be smaller than 5 MB.'], 422);
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        if (!isset($extensions[$mime])) {
            respond(['message' => 'Only JPG, PNG and WebP images are allowed.'], 422);
        }
        $uploadDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
        if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true) && !is_dir($uploadDir)) {
            throw new RuntimeException('Could not create the uploads folder.');
        }
        $filename = date('Ymd-His') . '-' . bin2hex(random_bytes(6)) . '.' . $extensions[$mime];
        if (!move_uploaded_file($file['tmp_name'], $uploadDir . DIRECTORY_SEPARATOR . $filename)) {
            throw new RuntimeException('Could not save the uploaded image.');
        }
        respond(['message' => 'Image uploaded.', 'url' => 'http://127.0.0.1/nure-api/uploads/' . $filename], 201);
    }

    if ($resource === 'categories') {
        if ($method === 'GET') {
            respond(['data' => loadCategories($pdo)]);
        }
        if ($method === 'POST') {
            $input = body();
            $name = cleanString($input['name'] ?? '');
            if ($name === '') {
                respond(['message' => 'Category name is required.'], 422);
            }
            $stmt = $pdo->prepare('INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)');
            $stmt->execute([$name, cleanString($input['description'] ?? ''), cleanString($input['image_url'] ?? '')]);
            respond(['message' => 'Category created.', 'id' => (int) $pdo->lastInsertId()], 201);
        }
        if ($method === 'PUT' && $id) {
            $input = body();
            $name = cleanString($input['name'] ?? '');
            if ($name === '') {
                respond(['message' => 'Category name is required.'], 422);
            }
            $pdo->prepare('UPDATE categories SET name = ?, description = ?, image_url = ? WHERE id = ?')
                ->execute([$name, cleanString($input['description'] ?? ''), cleanString($input['image_url'] ?? ''), $id]);
            respond(['message' => 'Category updated.']);
        }
        if ($method === 'DELETE' && $id) {
            $count = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
            $count->execute([$id]);
            if ((int) $count->fetchColumn() > 0) {
                respond(['message' => 'Move or delete this category’s products first.'], 409);
            }
            $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
            respond(['message' => 'Category deleted.']);
        }
    }

    if ($resource === 'products') {
        if ($method === 'GET') {
            $storefront = ($_GET['storefront'] ?? '') === '1';
            respond(['data' => loadProducts($pdo, $storefront)]);
        }
        if ($method === 'POST') {
            $input = productInput(body());
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('INSERT INTO products (category_id, name, slug, subcategory, description, price, cost_price, stock_qty, image_url, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([$input['category_id'], $input['name'], uniqueSlug($pdo, $input['name']), $input['subcategory'], $input['description'], $input['price'], $input['cost_price'], $input['stock_qty'], $input['image_url'], $input['status']]);
            $productId = (int) $pdo->lastInsertId();
            saveVariants($pdo, $productId, $input['sizes'], $input['colours']);
            $pdo->commit();
            respond(['message' => 'Product created.', 'id' => $productId], 201);
        }
        if ($method === 'PUT' && $id) {
            $input = productInput(body());
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('UPDATE products SET category_id = ?, name = ?, slug = ?, subcategory = ?, description = ?, price = ?, cost_price = ?, stock_qty = ?, image_url = ?, status = ? WHERE id = ?');
            $stmt->execute([$input['category_id'], $input['name'], uniqueSlug($pdo, $input['name'], $id), $input['subcategory'], $input['description'], $input['price'], $input['cost_price'], $input['stock_qty'], $input['image_url'], $input['status'], $id]);
            saveVariants($pdo, $id, $input['sizes'], $input['colours']);
            $pdo->commit();
            respond(['message' => 'Product updated.']);
        }
        if ($method === 'DELETE' && $id) {
            $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
            respond(['message' => 'Product deleted.']);
        }
    }

    if ($resource === 'dashboard' && $method === 'GET') {
        $summary = financialSummary($pdo);
        $counts = $pdo->query('SELECT (SELECT COUNT(*) FROM orders) orders, (SELECT COUNT(*) FROM customers) customers, (SELECT COUNT(*) FROM products) products')->fetch() ?: [];
        $summary['orders'] = (int) ($counts['orders'] ?? 0);
        $summary['customers'] = (int) ($counts['customers'] ?? 0);
        $summary['products'] = (int) ($counts['products'] ?? 0);
        $sales = $pdo->query("SELECT DATE(created_at) sale_date, SUM(total) total FROM orders WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY) AND status <> 'cancelled' GROUP BY DATE(created_at) ORDER BY sale_date")->fetchAll();
        foreach ($sales as &$sale) {
            $sale['total'] = (float) $sale['total'];
        }
        unset($sale);
        $top = $pdo->query(
            "SELECT oi.product_id id, oi.product_name name, COALESCE(p.image_url, '') image, SUM(oi.quantity) sold, SUM(oi.line_total) revenue, SUM((oi.unit_price - oi.unit_cost) * oi.quantity) profit "
            . "FROM order_items oi JOIN orders o ON o.id = oi.order_id LEFT JOIN products p ON p.id = oi.product_id WHERE o.status <> 'cancelled' GROUP BY oi.product_id, oi.product_name, p.image_url ORDER BY sold DESC, revenue DESC LIMIT 5"
        )->fetchAll();
        foreach ($top as &$item) {
            $item['id'] = $item['id'] === null ? null : (int) $item['id'];
            $item['sold'] = (int) $item['sold'];
            $item['revenue'] = (float) $item['revenue'];
            $item['profit'] = (float) $item['profit'];
        }
        unset($item);
        respond(['summary' => $summary, 'sales' => $sales, 'top_products' => $top, 'recent_orders' => loadOrders($pdo, 5)]);
    }

    if ($resource === 'sales' && $method === 'GET') {
        $records = $pdo->query(
            "SELECT oi.id, o.id order_id, o.order_number, o.created_at, o.status order_status, o.payment_method, o.payment_status, o.amount_paid, "
            . "c.full_name customer_name, c.phone, oi.product_id, oi.product_name, oi.size, oi.colour_name, oi.colour_hex, oi.quantity, oi.unit_price, oi.unit_cost, oi.line_total, "
            . "((oi.unit_price - oi.unit_cost) * oi.quantity) profit FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN customers c ON c.id = o.customer_id ORDER BY o.created_at DESC, oi.id DESC"
        )->fetchAll();
        foreach ($records as &$record) {
            foreach (['id', 'order_id', 'product_id', 'quantity'] as $intField) {
                $record[$intField] = $record[$intField] === null ? null : (int) $record[$intField];
            }
            foreach (['amount_paid', 'unit_price', 'unit_cost', 'line_total', 'profit'] as $moneyField) {
                $record[$moneyField] = (float) $record[$moneyField];
            }
        }
        unset($record);
        respond(['summary' => financialSummary($pdo), 'data' => $records]);
    }

    if ($resource === 'orders') {
        if ($method === 'GET') {
            respond(['data' => loadOrders($pdo)]);
        }
        if ($method === 'PUT' && $id) {
            $input = body();
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                respond(['message' => 'Order not found.'], 404);
            }
            $status = $input['status'] ?? $existing['status'];
            $paymentMethod = $input['payment_method'] ?? $existing['payment_method'];
            $paymentStatus = $input['payment_status'] ?? $existing['payment_status'];
            $paymentReference = cleanString($input['payment_reference'] ?? $existing['payment_reference']);
            $amountPaid = isset($input['amount_paid']) ? max(0, (float) $input['amount_paid']) : (float) $existing['amount_paid'];
            if (!in_array($status, ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], true)
                || !in_array($paymentMethod, ['cash_on_delivery', 'bank_transfer'], true)
                || !in_array($paymentStatus, ['pending', 'paid', 'failed', 'refunded'], true)) {
                respond(['message' => 'Invalid order or payment status.'], 422);
            }
            if ($status === 'delivered' && $paymentMethod === 'cash_on_delivery' && !isset($input['payment_status'])) {
                $paymentStatus = 'paid';
                $amountPaid = (float) $existing['total'];
            }
            if ($paymentStatus === 'paid' && !isset($input['amount_paid'])) {
                $amountPaid = (float) $existing['total'];
            }
            $pdo->beginTransaction();
            $pdo->prepare('UPDATE orders SET status = ?, payment_method = ?, payment_status = ?, amount_paid = ?, payment_reference = ? WHERE id = ?')
                ->execute([$status, $paymentMethod, $paymentStatus, $amountPaid, $paymentReference, $id]);
            $pdo->prepare(
                'INSERT INTO payments (order_id, method, status, amount, reference, paid_at) VALUES (?, ?, ?, ?, ?, ?) '
                . 'ON DUPLICATE KEY UPDATE method = VALUES(method), status = VALUES(status), amount = VALUES(amount), reference = VALUES(reference), paid_at = VALUES(paid_at)'
            )->execute([$id, $paymentMethod, $paymentStatus, $amountPaid, $paymentReference, $paymentStatus === 'paid' ? date('Y-m-d H:i:s') : null]);
            $pdo->commit();
            respond(['message' => 'Order and payment updated.']);
        }
        if ($method === 'POST') {
            $input = body();
            $customer = is_array($input['customer'] ?? null) ? $input['customer'] : [];
            $items = is_array($input['items'] ?? null) ? $input['items'] : [];
            $name = cleanString($customer['full_name'] ?? '');
            $phone = cleanString($customer['phone'] ?? '');
            $address = cleanString($customer['address'] ?? '');
            $city = cleanString($customer['city'] ?? '');
            $paymentMethod = cleanString($input['payment_method'] ?? 'cash_on_delivery');
            if ($name === '' || $phone === '' || $address === '' || $city === '' || !$items) {
                respond(['message' => 'Name, phone, delivery address, city and at least one item are required.'], 422);
            }
            if (!in_array($paymentMethod, ['cash_on_delivery', 'bank_transfer'], true)) {
                respond(['message' => 'Please choose a valid payment method.'], 422);
            }

            $pdo->beginTransaction();
            $customerStmt = $pdo->prepare(
                'INSERT INTO customers (full_name, phone, email, address, city) VALUES (?, ?, ?, ?, ?) '
                . 'ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), full_name = VALUES(full_name), email = VALUES(email), address = VALUES(address), city = VALUES(city)'
            );
            $customerStmt->execute([$name, $phone, cleanString($customer['email'] ?? '') ?: null, $address, $city]);
            $customerId = (int) $pdo->lastInsertId();

            $prepared = [];
            $subtotal = 0.0;
            $productStmt = $pdo->prepare("SELECT id, name, price, cost_price, stock_qty FROM products WHERE id = ? AND status = 'active' FOR UPDATE");
            $sizeStmt = $pdo->prepare('SELECT size FROM product_sizes WHERE product_id = ? AND size = ?');
            $colourStmt = $pdo->prepare('SELECT name, hex_value FROM product_colours WHERE product_id = ? AND name = ?');
            foreach ($items as $item) {
                $productId = (int) ($item['product_id'] ?? $item['id'] ?? 0);
                $quantity = max(1, (int) ($item['quantity'] ?? 1));
                $productStmt->execute([$productId]);
                $product = $productStmt->fetch();
                if (!$product) {
                    throw new RuntimeException('One of the selected products is no longer available.');
                }
                if ((int) $product['stock_qty'] < $quantity) {
                    throw new RuntimeException($product['name'] . ' does not have enough stock.');
                }
                $size = cleanString($item['size'] ?? '');
                $sizeStmt->execute([$productId, $size]);
                if (!$sizeStmt->fetch()) {
                    throw new RuntimeException('Please select a valid size for ' . $product['name'] . '.');
                }
                $colourInput = is_array($item['colour'] ?? null) ? $item['colour'] : [];
                $colourName = cleanString($colourInput['name'] ?? $item['colour_name'] ?? '');
                $colourStmt->execute([$productId, $colourName]);
                $colour = $colourStmt->fetch();
                if (!$colour) {
                    throw new RuntimeException('Please select a valid colour for ' . $product['name'] . '.');
                }
                $lineTotal = (float) $product['price'] * $quantity;
                $subtotal += $lineTotal;
                $prepared[] = [
                    'product_id' => $productId,
                    'product_name' => $product['name'],
                    'size' => $size,
                    'colour_name' => $colour['name'],
                    'colour_hex' => $colour['hex_value'],
                    'quantity' => $quantity,
                    'unit_price' => (float) $product['price'],
                    'unit_cost' => (float) $product['cost_price'],
                    'line_total' => $lineTotal,
                ];
            }

            $shipping = $subtotal >= 10000 ? 0.0 : 350.0;
            $total = $subtotal + $shipping;
            $temporary = 'TMP-' . bin2hex(random_bytes(8));
            $orderStmt = $pdo->prepare('INSERT INTO orders (order_number, customer_id, subtotal, shipping, total, status, payment_method, payment_status, amount_paid, payment_reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $orderStmt->execute([$temporary, $customerId, $subtotal, $shipping, $total, 'pending', $paymentMethod, 'pending', 0, '']);
            $orderId = (int) $pdo->lastInsertId();
            $orderNumber = 'NUR-' . str_pad((string) (10000 + $orderId), 5, '0', STR_PAD_LEFT);
            $pdo->prepare('UPDATE orders SET order_number = ? WHERE id = ?')->execute([$orderNumber, $orderId]);

            $itemStmt = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, size, colour_name, colour_hex, quantity, unit_price, unit_cost, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stockStmt = $pdo->prepare('UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?');
            foreach ($prepared as $item) {
                $itemStmt->execute([$orderId, $item['product_id'], $item['product_name'], $item['size'], $item['colour_name'], $item['colour_hex'], $item['quantity'], $item['unit_price'], $item['unit_cost'], $item['line_total']]);
                $stockStmt->execute([$item['quantity'], $item['product_id']]);
            }
            $pdo->prepare('INSERT INTO payments (order_id, method, status, amount, reference) VALUES (?, ?, ?, ?, ?)')
                ->execute([$orderId, $paymentMethod, 'pending', 0, '']);
            $pdo->commit();
            respond([
                'message' => 'Order placed successfully.',
                'order_number' => $orderNumber,
                'total' => $total,
                'payment_method' => $paymentMethod,
                'payment_status' => 'pending',
            ], 201);
        }
    }

    if ($resource === 'customers' && $method === 'GET') {
        $customers = $pdo->query(
            'SELECT c.id, c.full_name, c.phone, c.email, c.address, c.city, c.created_at, COUNT(o.id) total_orders, '
            . 'COALESCE(SUM(CASE WHEN o.status <> "cancelled" THEN o.total ELSE 0 END), 0) total_spent, MAX(o.created_at) last_order '
            . 'FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id ORDER BY last_order DESC, c.id DESC'
        )->fetchAll();
        foreach ($customers as &$customer) {
            $customer['id'] = (int) $customer['id'];
            $customer['total_orders'] = (int) $customer['total_orders'];
            $customer['total_spent'] = (float) $customer['total_spent'];
        }
        unset($customer);
        respond(['data' => $customers]);
    }

    respond(['message' => 'Route not found.'], 404);
} catch (PDOException $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    $status = $error->getCode() === '23000' ? 409 : 500;
    $message = $status === 409 ? 'That record already exists or is currently in use.' : 'Database request failed.';
    respond(['message' => $message, 'detail' => $error->getMessage()], $status);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    respond(['message' => $error->getMessage()], 422);
}
