<?php
declare(strict_types=1);

// Intended to be executed via cPanel Cron every 5 minutes:
// */5 * * * * /usr/local/bin/php -q /home/mystoryabroadcom/public_html/api/send-reminders.php
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only');
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ics.php';
require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/templates.php';

$tz = new DateTimeZone(MSA_TIMEZONE);
$now = new DateTimeImmutable('now', $tz);
$nowTs = $now->getTimestamp();

$pdo = msa_get_db();
$rows = $pdo->query("SELECT * FROM meetings WHERE status = 'confirmed' AND (reminder_24h_sent = 0 OR reminder_30m_sent = 0)")->fetchAll();

$sent24h = 0;
$sent30m = 0;

foreach ($rows as $meeting) {
    $start = DateTimeImmutable::createFromFormat('Y-m-d H:i', $meeting['meeting_date'] . ' ' . $meeting['meeting_time'], $tz);
    if (!$start) {
        continue;
    }
    $diff = $start->getTimestamp() - $nowTs;
    if ($diff <= 0) {
        continue; // Already started/passed
    }

    $slotLabel = msa_format_slot_label($meeting['meeting_time']);
    $ics = msa_build_ics($meeting, 'PUBLISH');

    // 1) 24-hour reminder: send when <= 24h30m (88200s) and > 2h (7200s) before start
    if ((int)$meeting['reminder_24h_sent'] === 0 && $diff <= 88200 && $diff > 7200) {
        $uHtml = msa_email_card(
            'Reminder: Meeting Tomorrow',
            'This is a friendly reminder that your My Story Abroad (MSA) consultation is scheduled within the next 24 hours.',
            $meeting
        );
        $rHtml = msa_email_card(
            'Reminder: Upcoming Meeting (24h)',
            "Reminder: You have a consultation with {$meeting['name']} within the next 24 hours.",
            $meeting
        );
        msa_send_email($meeting['email'], "Reminder (1 Day Left): MSA Meeting on {$meeting['meeting_date']} at {$slotLabel}", $uHtml, $ics, 'PUBLISH');
        msa_send_email(MSA_REP_EMAIL, "Reminder (1 Day Left): {$meeting['name']} on {$meeting['meeting_date']} at {$slotLabel}", $rHtml, $ics, 'PUBLISH');
        $pdo->prepare('UPDATE meetings SET reminder_24h_sent = 1 WHERE id = :id')->execute([':id' => $meeting['id']]);
        $sent24h++;
    }

    // 2) 30-minute reminder: send when <= 35m (2100s) before start
    if ((int)$meeting['reminder_30m_sent'] === 0 && $diff <= 2100) {
        $uHtml = msa_email_card(
            'Reminder: Meeting in 30 Minutes',
            'Your My Story Abroad (MSA) consultation starts in about 30 minutes.',
            $meeting
        );
        $rHtml = msa_email_card(
            'Reminder: Meeting in 30 Minutes',
            "Reminder: Your consultation with {$meeting['name']} starts in about 30 minutes.",
            $meeting
        );
        msa_send_email($meeting['email'], "Starting Soon (30 Mins): MSA Meeting at {$slotLabel}", $uHtml, $ics, 'PUBLISH');
        msa_send_email(MSA_REP_EMAIL, "Starting Soon (30 Mins): {$meeting['name']} at {$slotLabel}", $rHtml, $ics, 'PUBLISH');
        $pdo->prepare('UPDATE meetings SET reminder_30m_sent = 1 WHERE id = :id')->execute([':id' => $meeting['id']]);
        $sent30m++;
    }
}

echo "Reminders processed: 24h={$sent24h}, 30m={$sent30m}\n";
