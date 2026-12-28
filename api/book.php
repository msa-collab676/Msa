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

$date = trim((string)($input['date'] ?? ''));
$time = trim((string)($input['time'] ?? ''));
$name = trim((string)($input['name'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$phone = preg_replace('/\D+/', '', (string)($input['phone'] ?? ''));
$interest = trim((string)($input['interest'] ?? 'Study abroad counselling'));
$notes = trim((string)($input['notes'] ?? ''));

[$dateOk, $dateErr] = msa_is_working_date($date);
if (!$dateOk) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => $dateErr]);
    exit;
}

if (!in_array($time, msa_all_slots(), true)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please select a valid 30-minute slot between 9:00 AM and 6:00 PM.']);
    exit;
}

$tz = new DateTimeZone(MSA_TIMEZONE);
$now = new DateTimeImmutable('now', $tz);
$slotStart = DateTimeImmutable::createFromFormat('Y-m-d H:i', $date . ' ' . $time, $tz);
if (!$slotStart || $slotStart <= $now->modify('+5 minutes')) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'This time slot has already passed. Please choose an upcoming slot.']);
    exit;
}

if (mb_strlen($name) < 2 || preg_match('/^\d+$/', $name)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid full name.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid email address.']);
    exit;
}

if (!preg_match('/^\d{10}$/', $phone)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid 10-digit mobile number.']);
    exit;
}

$uid = 'msa-mtg-' . bin2hex(random_bytes(8)) . '@mystoryabroad.com';
$cancelToken = bin2hex(random_bytes(24));
$meetingLink = (MSA_MEETING_LINK !== '') ? MSA_MEETING_LINK : ('https://meet.jit.si/MSA-' . strtoupper(bin2hex(random_bytes(5))));
$createdAt = $now->format('Y-m-d H:i:s');

$pdo = msa_get_db();
try {
    $stmt = $pdo->prepare(<<<SQL
INSERT INTO meetings (uid, cancel_token, meeting_date, meeting_time, name, email, phone, interest, notes, meeting_link, status, created_at)
VALUES (:uid, :token, :d, :t, :name, :email, :phone, :interest, :notes, :link, 'confirmed', :created_at)
SQL);
    $stmt->execute([
        ':uid' => $uid,
        ':token' => $cancelToken,
        ':d' => $date,
        ':t' => $time,
        ':name' => $name,
        ':email' => $email,
        ':phone' => $phone,
        ':interest' => $interest,
        ':notes' => $notes,
        ':link' => $meetingLink,
        ':created_at' => $createdAt,
    ]);
} catch (PDOException $e) {
    http_response_code(409);
    echo json_encode(['ok' => false, 'error' => 'That time slot was just booked. Please select another available slot.']);
    exit;
}

$meeting = [
    'uid' => $uid,
    'cancel_token' => $cancelToken,
    'meeting_date' => $date,
    'meeting_time' => $time,
    'name' => $name,
    'email' => $email,
    'phone' => $phone,
    'interest' => $interest,
    'notes' => $notes,
    'meeting_link' => $meetingLink,
];

$slotLabel = msa_format_slot_label($time);
$payload = json_encode([
    'ok' => true,
    'booking' => [
        'date' => $date,
        'time' => $time,
        'slot_label' => $slotLabel . ' IST',
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'interest' => $interest,
        'meeting_link' => $meetingLink,
        'cancel_url' => 'cancel.php?token=' . urlencode($cancelToken),
    ],
]);

// Flush HTTP response immediately so user doesn't wait for SMTP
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

$ics = msa_build_ics($meeting, 'REQUEST');
$userHtml = msa_email_card(
    'Meeting Confirmed',
    'Your 30-minute consultation with My Story Abroad (MSA) is confirmed. A calendar invite (.ics) is attached, and you will receive reminders 1 day and 30 minutes before the meeting.',
    $meeting
);
$repHtml = msa_email_card(
    'New Meeting Scheduled',
    "A new 30-minute consultation has been booked by {$name}. The calendar invite (.ics) is attached.",
    $meeting
);

msa_send_email($email, "MSA Meeting Confirmed: {$date} at {$slotLabel}", $userHtml, $ics, 'REQUEST');
msa_send_email(MSA_REP_EMAIL, "New MSA Meeting Booked: {$name} ({$date} {$slotLabel})", $repHtml, $ics, 'REQUEST');
