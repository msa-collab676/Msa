<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/db.php';

$date = trim((string)($_GET['date'] ?? ''));
[$ok, $err] = msa_is_working_date($date);
if (!$ok) {
    echo json_encode(['ok' => false, 'error' => $err, 'slots' => []]);
    exit;
}

$pdo = msa_get_db();
$stmt = $pdo->prepare("SELECT meeting_time FROM meetings WHERE meeting_date = :d AND status = 'confirmed'");
$stmt->execute([':d' => $date]);
$booked = array_flip($stmt->fetchAll(PDO::FETCH_COLUMN));

$tz = new DateTimeZone(MSA_TIMEZONE);
$now = new DateTimeImmutable('now', $tz);
$todayStr = $now->format('Y-m-d');

$slots = [];
foreach (msa_all_slots() as $time24) {
    $slotStart = DateTimeImmutable::createFromFormat('Y-m-d H:i', $date . ' ' . $time24, $tz);
    $isPast = ($date === $todayStr && $slotStart <= $now->modify('+5 minutes'));
    $isBooked = isset($booked[$time24]);

    $slots[] = [
        'time' => $time24,
        'label' => msa_format_slot_label($time24),
        'available' => (!$isPast && !$isBooked),
        'reason' => $isBooked ? 'booked' : ($isPast ? 'passed' : 'available'),
    ];
}

echo json_encode(['ok' => true, 'date' => $date, 'slots' => $slots]);
