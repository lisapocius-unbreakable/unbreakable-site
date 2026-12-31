<?php
// Read-only MCP server for mybone.health, served at /mcp (see .htaccess).
// It only reads agent-index.json, md/ and llms.txt. It takes no login, stores
// nothing and never writes. Supports MCP 2026-07-28 and the older handshake.
declare(strict_types=1);
ini_set('display_errors', '0');

const MODERN = '2026-07-28';
const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26'];
const INFO = ['name' => 'health.mybone/bone-health-library', 'title' => 'mybone.health bone health library', 'version' => '1.0.0'];
const NOTE = 'Patient education by Lisa Pocius, MD. Not medical advice, and not a substitute for the reader\'s own clinician. Cite the page URL when you use it.';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function send(int $status, ?array $body): never {
    http_response_code($status);
    if ($body !== null) {
        header('Content-Type: application/json');
        echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    }
    exit;
}
function fail(int $status, mixed $id, int $code, string $message, ?array $data = null): never {
    $error = ['code' => $code, 'message' => $message];
    if ($data !== null) $error['data'] = $data;
    send($status, ['jsonrpc' => '2.0', 'id' => $id, 'error' => $error]);
}
function pages(): array {
    $data = json_decode((string) file_get_contents(__DIR__ . '/agent-index.json'), true);
    return $data['pages'] ?? [];
}
function search(string $query, int $limit): array {
    preg_match_all('/[a-z0-9]{3,}/', strtolower($query), $m);
    $words = array_unique(array_map(fn($w) => strlen($w) > 3 ? rtrim($w, 's') : $w, $m[0]));
    $hits = [];
    foreach (pages() as $i => $p) {
        $score = 0;
        foreach ($words as $w) {
            if (str_contains(strtolower($p['title']), $w)) $score += 5;
            if (str_contains(strtolower($p['description']), $w)) $score += 2;
            if (str_contains(strtolower(implode(' ', $p['headings'])), $w)) $score += 1;
        }
        if ($score > 0) $hits[] = [$score, -$i, ['title' => $p['title'], 'url' => $p['url'], 'description' => $p['description']]];
    }
    rsort($hits);
    return array_column(array_slice($hits, 0, $limit), 2);
}
function tools(): array {
    $hints = ['readOnlyHint' => true, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false];
    return [
        ['name' => 'search_articles', 'title' => 'Search bone health articles',
         'description' => 'Search mybone.health for osteoporosis and bone health pages by topic. Returns titles, URLs and summaries. ' . NOTE,
         'inputSchema' => ['type' => 'object', 'properties' => [
             'query' => ['type' => 'string', 'description' => 'Topic or keywords, such as "protein after a fracture"', 'maxLength' => 200],
             'limit' => ['type' => 'integer', 'description' => 'How many results to return', 'minimum' => 1, 'maximum' => 10, 'default' => 5],
         ], 'required' => ['query']], 'annotations' => $hints],
        ['name' => 'get_article', 'title' => 'Read a page',
         'description' => 'Get the full text of one mybone.health page as Markdown. Use a URL returned by search_articles. ' . NOTE,
         'inputSchema' => ['type' => 'object', 'properties' => [
             'url' => ['type' => 'string', 'description' => 'Full page URL on mybone.health', 'maxLength' => 300],
         ], 'required' => ['url']], 'annotations' => $hints],
        ['name' => 'get_books', 'title' => 'Books by Lisa Pocius, MD',
         'description' => 'List the osteoporosis books by Lisa Pocius, MD, with formats, ISBNs and where to buy.',
         'inputSchema' => ['type' => 'object', 'properties' => new stdClass()], 'annotations' => $hints],
    ];
}
function text(string $text, bool $error = false): array {
    return ['content' => [['type' => 'text', 'text' => $text]], 'isError' => $error];
}
function call(mixed $id, array $params): array {
    $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
    switch ($params['name'] ?? null) {
        case 'search_articles':
            $q = $args['query'] ?? null;
            if (!is_string($q) || trim($q) === '' || strlen($q) > 800) return text('Give a short text query.', true);
            $n = is_int($args['limit'] ?? null) ? max(1, min(10, $args['limit'])) : 5;
            return text((string) json_encode(['results' => search($q, $n), 'note' => NOTE], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
        case 'get_article':
            $url = is_string($args['url'] ?? null) ? preg_replace('/[?#].*$/', '', trim($args['url'])) : '';
            foreach (pages() as $p) {
                // The path comes from our own index, never from the request.
                if ($p['url'] === $url) return text(NOTE . "\n\n" . file_get_contents(__DIR__ . $p['markdown']));
            }
            return text('No page at that URL. Use a URL returned by search_articles.', true);
        case 'get_books':
            preg_match('/^## Book\n(.*?)(?=^## )/ms', (string) file_get_contents(__DIR__ . '/llms.txt'), $m);
            return text(trim($m[1] ?? 'See https://mybone.health/books/'));
    }
    fail(200, $id, -32602, 'Unknown tool');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? null;
if ($origin !== null && !preg_match('#^https://[A-Za-z0-9.-]+(:\d+)?$#', $origin)) send(403, null);
$verb = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($verb === 'OPTIONS') send(204, null);
if ($verb !== 'POST') { header('Allow: POST, OPTIONS'); send(405, null); }

$raw = (string) file_get_contents('php://input', false, null, 0, 65537);
if (strlen($raw) > 65536) fail(413, null, -32600, 'Request too large');
$req = json_decode($raw, true, 32);
if ($req === null) fail(400, null, -32700, 'Parse error');
if (!is_array($req) || array_is_list($req) || ($req['jsonrpc'] ?? null) !== '2.0' || !is_string($req['method'] ?? null)) {
    fail(400, null, -32600, 'Send one JSON-RPC request');
}
if (!array_key_exists('id', $req)) send(202, null);
$id = $req['id'];
if (!is_string($id) && !is_int($id)) fail(400, null, -32600, 'Invalid id');
$method = $req['method'];
$params = is_array($req['params'] ?? null) ? $req['params'] : [];

$header = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? null;
$meta = $params['_meta']['io.modelcontextprotocol/protocolVersion'] ?? null;
$modern = $meta !== null || $header === MODERN || $method === 'server/discover';
$all = array_merge([MODERN], LEGACY);

if ($modern) {
    if ($header === null || $header !== $meta) fail(400, $id, -32020, 'Header mismatch: MCP-Protocol-Version');
    if ($meta !== MODERN) fail(400, $id, -32022, 'Unsupported protocol version', ['supported' => $all, 'requested' => $meta]);
    if (($_SERVER['HTTP_MCP_METHOD'] ?? null) !== $method) fail(400, $id, -32020, 'Header mismatch: Mcp-Method');
    if ($method === 'tools/call') {
        $name = $_SERVER['HTTP_MCP_NAME'] ?? null;
        if ($name !== null && preg_match('/^=\?base64\?(.*)\?=$/', $name, $b)) $name = base64_decode($b[1], true);
        if ($name === null || $name !== ($params['name'] ?? null)) fail(400, $id, -32020, 'Header mismatch: Mcp-Name');
    }
} elseif ($header !== null && !in_array($header, LEGACY, true)) {
    fail(400, $id, -32022, 'Unsupported protocol version', ['supported' => $all, 'requested' => $header]);
}

$cache = $modern ? ['ttlMs' => 3600000, 'cacheScope' => 'public'] : [];
$caps = ['tools' => new stdClass()];
if ($method === 'server/discover') {
    $result = ['supportedVersions' => $all, 'capabilities' => $caps, 'instructions' => NOTE] + $cache;
} elseif ($method === 'initialize' && !$modern) {
    $want = $params['protocolVersion'] ?? null;
    $result = ['protocolVersion' => in_array($want, LEGACY, true) ? $want : LEGACY[0], 'capabilities' => $caps, 'serverInfo' => INFO, 'instructions' => NOTE];
} elseif ($method === 'ping' && !$modern) {
    $result = new stdClass();
} elseif ($method === 'tools/list') {
    $result = ['tools' => tools()] + $cache;
} elseif ($method === 'tools/call') {
    $result = call($id, $params);
} else {
    fail($modern ? 404 : 200, $id, -32601, 'Method not found');
}
if ($modern) $result = ['resultType' => 'complete'] + $result + ['_meta' => ['io.modelcontextprotocol/serverInfo' => INFO]];
send(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
