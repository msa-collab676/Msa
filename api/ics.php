<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function msa_escape_ics(string $text): string
{
    $text = str_replace(["\r\n", "\r", "\n"], "\\n", $text);
    return str_replace(['\\', ';', ','], ['\\\\', '\\;', '\\,'], $text);
}

function msa_build_ics(array $meeting, string $method = 'REQUEST'): string
{
    $tz = new DateTimeZone(MSA_TIMEZONE);
    $utc = new DateTimeZone('UTC');
    $startLocal = DateTimeImmutable::createFromFormat('Y-m-d H:i', $meeting['meeting_date'] . ' ' . $meeting['meeting_time'], $tz);
    $endLocal = $startLocal->modify('+' . MSA_SLOT_MINUTES . ' minutes');

    $dtStart = $startLocal->setTimezone($utc)->format('Ymd\THis\Z');
    $dtEnd = $endLocal->setTimezone($utc)->format('Ymd\THis\Z');
    $dtStamp = (new DateTimeImmutable('now', $utc))->format('Ymd\THis\Z');

    $isCancel = (strtoupper($method) === 'CANCEL');
    $sequence = $isCancel ? 1 : 0;
    $status = $isCancel ? 'CANCELLED' : 'CONFIRMED';

    $summary = msa_escape_ics('MSA Counselling Meeting: ' . $meeting['name'] . ' (' . $meeting['interest'] . ')');
    $cancelUrl = MSA_SITE_URL . '/cancel.php?token=' . urlencode($meeting['cancel_token']);
    $meetingLink = trim((string)($meeting['meeting_link'] ?? ''));
    $descRaw = "Meeting Link: " . ($meetingLink !== '' ? $meetingLink : 'To be shared') . "\nStudent/Contact: {$meeting['name']}\nEmail: {$meeting['email']}\nPhone: {$meeting['phone']}\nTopic: {$meeting['interest']}\nNotes: " . ($meeting['notes'] ?: 'None') . "\n\nCancel or manage: {$cancelUrl}";
    $desc = msa_escape_ics($descRaw);
    $location = msa_escape_ics($meetingLink !== '' ? $meetingLink : 'My Story Abroad (MSA), Vadodara / Online');

    $lines = [
        'BEGIN:VCALENDAR',
        'PRODID:-//My Story Abroad//MSA Meeting Scheduler//EN',
        'VERSION:2.0',
        'CALSCALE:GREGORIAN',
        'METHOD:' . strtoupper($method),
        'BEGIN:VEVENT',
        'UID:' . $meeting['uid'],
        'DTSTAMP:' . $dtStamp,
        'DTSTART:' . $dtStart,
        'DTEND:' . $dtEnd,
        'SEQUENCE:' . $sequence,
        'STATUS:' . $status,
        'SUMMARY:' . $summary,
        'DESCRIPTION:' . $desc,
        'LOCATION:' . $location,
        'ORGANIZER;CN=' . msa_escape_ics(MSA_FROM_NAME) . ':mailto:' . MSA_FROM_EMAIL,
        'ATTENDEE;CN=' . msa_escape_ics($meeting['name']) . ';RSVP=TRUE:mailto:' . $meeting['email'],
        'ATTENDEE;CN=' . msa_escape_ics('MSA Representative') . ';RSVP=TRUE:mailto:' . MSA_REP_EMAIL,
        'END:VEVENT',
        'END:VCALENDAR',
    ];

    return implode("\r\n", $lines) . "\r\n";
}
