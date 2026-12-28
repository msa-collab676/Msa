<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function msa_get_db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $dataDir = __DIR__ . '/data';
    if (!is_dir($dataDir)) {
        mkdir($dataDir, 0750, true);
    }

    $dbPath = $dataDir . '/meetings.sqlite';
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000;');
    $pdo->exec('PRAGMA journal_mode = WAL;');

    $pdo->exec(<<<SQL
CREATE TABLE IF NOT EXISTS meetings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uid TEXT NOT NULL UNIQUE,
    cancel_token TEXT NOT NULL UNIQUE,
    meeting_date TEXT NOT NULL,
    meeting_time TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    interest TEXT NOT NULL,
    notes TEXT DEFAULT '',
    meeting_link TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'confirmed',
    cancelled_by TEXT DEFAULT NULL,
    cancelled_at TEXT DEFAULT NULL,
    reminder_24h_sent INTEGER NOT NULL DEFAULT 0,
    reminder_30m_sent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_slot
    ON meetings (meeting_date, meeting_time)
    WHERE status = 'confirmed';
SQL);

    $cols = $pdo->query('PRAGMA table_info(meetings)')->fetchAll(PDO::FETCH_COLUMN, 1);
    if (!in_array('meeting_link', $cols, true)) {
        $pdo->exec("ALTER TABLE meetings ADD COLUMN meeting_link TEXT DEFAULT ''");
    }

    return $pdo;
}

function msa_all_slots(): array
{
    $slots = [];
    for ($h = MSA_START_HOUR; $h < MSA_END_HOUR; $h++) {
        for ($m = 0; $m < 60; $m += MSA_SLOT_MINUTES) {
            $slots[] = sprintf('%02d:%02d', $h, $m);
        }
    }
    return $slots;
}

function msa_is_working_date(string $dateStr): array
{
    $tz = new DateTimeZone(MSA_TIMEZONE);
    $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $dateStr, $tz);
    if (!$dt || $dt->format('Y-m-d') !== $dateStr) {
        return [false, 'Invalid date format.'];
    }

    $today = new DateTimeImmutable('today', $tz);
    $maxDate = $today->modify('+' . MSA_MAX_DAYS_AHEAD . ' days');

    if ($dt < $today) {
        return [false, 'Please select today or an upcoming date.'];
    }
    if ($dt > $maxDate) {
        return [false, 'Meetings can be booked up to ' . MSA_MAX_DAYS_AHEAD . ' days in advance.'];
    }
    if ((int)$dt->format('N') === 7) {
        return [false, 'MSA is closed on Sundays. Please choose Monday to Saturday.'];
    }
    return [true, ''];
}

function msa_format_slot_label(string $time24): string
{
    $tz = new DateTimeZone(MSA_TIMEZONE);
    $start = DateTimeImmutable::createFromFormat('!H:i', $time24, $tz);
    if (!$start) {
        return $time24;
    }
    $end = $start->modify('+' . MSA_SLOT_MINUTES . ' minutes');
    return $start->format('g:i A') . ' – ' . $end->format('g:i A');
}
