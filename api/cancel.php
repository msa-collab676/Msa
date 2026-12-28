<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ics.php';
require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/templates.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed.']);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '', true);
if (!is_array($input)) {
    $input = $_POST;
}

$token = trim((string)($input['token'] ?? ''));
$cancelledBy = trim((string)($input['cancelled_by'] ?? 'Participant'));
if ($cancelledBy === '') {
    $cancelledBy = 'Participant';
}

if ($token === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Missing cancellation token.']);
    exit;
}

$pdo = msa_get_db();
$stmt = $pdo->prepare('SELECT * FROM meetings WHERE cancel_token = :t LIMIT 1');
$stmt->execute([':t' => $token]);
$meeting = $stmt->fetch();

if (!$meeting) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'Meeting not found.']);
    exit;
}

if ($meeting['status'] === 'cancelled') {
    echo json_encode(['ok' => true, 'already_cancelled' => true]);
    exit;
}

$nowStr = (new DateTimeImmutable('now', new DateTimeZone(MSA_TIMEZONE)))->format('Y-m-d H:i:s');
$upd = $pdo->prepare("UPDATE meetings SET status = 'cancelled', cancelled_by = :by, cancelled_at = :at WHERE id = :id");
$upd->execute([':by' => $cancelledBy, ':at' => $nowStr, ':id' => $meeting['id']]);

$payload = json_encode([
    'ok' => true,
    'already_cancelled' => false,
]);

ignore_user_abort(true);
header('Connection: close');
header('Content-Length: ' . strlen($payload));
echo $payload;
if (function_exists('ob_get_level')) {
    while (ob_get_level() > 0) { @ob_end_flush(); }
}
@flush();
if (function_exists('litespeed_finish_request')) {
    litespeed_finish_request();
} elseif (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
}

$icsCancel = msa_build_ics($meeting, 'CANCEL');
$slotLabel = msa_format_slot_label($meeting['meeting_time']);
$note = "Cancelled by: {$cancelledBy}. This time slot has been cleared on the MSA calendar.";

$userHtml = msa_email_card(
    'Meeting Cancelled',
    'Your scheduled consultation with My Story Abroad (MSA) has been cancelled and removed from the calendar.',
    $meeting,
    true,
    $note
);
$repHtml = msa_email_card(
    'Meeting Cancelled',
    "The scheduled consultation with {$meeting['name']} has been cancelled. The calendar slot is now open again.",
    $meeting,
    true,
    $note
);

msa_send_email($meeting['email'], "MSA Meeting Cancelled: {$meeting['meeting_date']} at {$slotLabel}", $userHtml, $icsCancel, 'CANCEL');
msa_send_email(MSA_REP_EMAIL, "MSA Meeting Cancelled: {$meeting['name']} ({$meeting['meeting_date']} {$slotLabel})", $repHtml, $icsCancel, 'CANCEL');
