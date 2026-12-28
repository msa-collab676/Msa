<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function msa_smtp_read($fp): string
{
    $data = '';
    while ($line = fgets($fp, 515)) {
        $data .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    return $data;
}

function msa_smtp_cmd($fp, string $cmd, array $expectCodes): bool
{
    fwrite($fp, $cmd . "\r\n");
    $resp = msa_smtp_read($fp);
    $code = (int)substr($resp, 0, 3);
    return in_array($code, $expectCodes, true);
}

function msa_send_via_smtp(string $to, string $encodedSubject, string $rawHeaders, string $rawBody): bool
{
    $host = (MSA_SMTP_SECURE === 'ssl' ? 'ssl://' : '') . MSA_SMTP_HOST;
    $fp = @fsockopen($host, (int)MSA_SMTP_PORT, $errno, $errstr, 15);
    if (!$fp) {
        return false;
    }

    $greeting = msa_smtp_read($fp);
    if ((int)substr($greeting, 0, 3) !== 220) {
        fclose($fp);
        return false;
    }

    $serverName = $_SERVER['SERVER_NAME'] ?? 'mystoryabroad.com';
    if (!msa_smtp_cmd($fp, 'EHLO ' . $serverName, [250])) {
        fclose($fp);
        return false;
    }

    if (MSA_SMTP_SECURE === 'tls') {
        if (!msa_smtp_cmd($fp, 'STARTTLS', [220]) || !@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            fclose($fp);
            return false;
        }
        if (!msa_smtp_cmd($fp, 'EHLO ' . $serverName, [250])) {
            fclose($fp);
            return false;
        }
    }

    if (!msa_smtp_cmd($fp, 'AUTH LOGIN', [334]) ||
        !msa_smtp_cmd($fp, base64_encode(MSA_SMTP_USER), [334]) ||
        !msa_smtp_cmd($fp, base64_encode(MSA_SMTP_PASS), [235])) {
        fclose($fp);
        return false;
    }

    if (!msa_smtp_cmd($fp, 'MAIL FROM:<' . MSA_FROM_EMAIL . '>', [250]) ||
        !msa_smtp_cmd($fp, 'RCPT TO:<' . $to . '>', [250, 251]) ||
        !msa_smtp_cmd($fp, 'DATA', [354])) {
        fclose($fp);
        return false;
    }

    $msg = "To: <{$to}>\r\nSubject: {$encodedSubject}\r\n{$rawHeaders}\r\n\r\n{$rawBody}\r\n.";
    $msg = preg_replace('/^\./m', '..', $msg);
    $ok = msa_smtp_cmd($fp, $msg, [250]);
    msa_smtp_cmd($fp, 'QUIT', [221]);
    fclose($fp);
    return $ok;
}

function msa_html_to_plain(string $html): string
{
    $text = preg_replace('/<style\b[^>]*>.*?<\/style>/is', '', $html);
    $text = preg_replace('/<br\s*\/?>/i', "\n", $text);
    $text = preg_replace('/<\/(p|div|tr|h[1-6]|li)>/i', "\n", $text);
    $text = preg_replace('/<\/td>/i', ': ', $text);
    $text = strip_tags($text);
    $text = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = preg_replace("/[ \t]+/", ' ', $text);
    $text = preg_replace("/\n{3,}/", "\n\n", $text);
    return trim($text);
}

function msa_send_email(string $to, string $subject, string $htmlBody, ?string $icsContent = null, string $icsMethod = 'REQUEST'): bool
{
    $mixedBoundary = 'msa_mix_' . bin2hex(random_bytes(10));
    $altBoundary = 'msa_alt_' . bin2hex(random_bytes(10));
    $msgId = '<' . bin2hex(random_bytes(12)) . '@mystoryabroad.com>';
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $plainBody = msa_html_to_plain($htmlBody);

    $headers = [
        'Date: ' . date('r'),
        'Message-ID: ' . $msgId,
        'MIME-Version: 1.0',
        'From: =?UTF-8?B?' . base64_encode(MSA_FROM_NAME) . '?= <' . MSA_FROM_EMAIL . '>',
        'Reply-To: ' . MSA_REP_EMAIL,
        'Content-Type: multipart/mixed; boundary="' . $mixedBoundary . '"',
    ];

    $body = "--{$mixedBoundary}\r\n";
    $body .= "Content-Type: multipart/alternative; boundary=\"{$altBoundary}\"\r\n\r\n";

    // Plain-text part (improves inbox placement vs HTML-only)
    $body .= "--{$altBoundary}\r\n";
    $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    $body .= chunk_split(base64_encode($plainBody)) . "\r\n";

    // HTML part
    $body .= "--{$altBoundary}\r\n";
    $body .= "Content-Type: text/html; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    $body .= chunk_split(base64_encode($htmlBody)) . "\r\n";

    $body .= "--{$altBoundary}--\r\n";

    if ($icsContent !== null && $icsContent !== '') {
        $filename = ($icsMethod === 'CANCEL') ? 'meeting-cancelled.ics' : 'meeting-invite.ics';
        $body .= "--{$mixedBoundary}\r\n";
        $body .= "Content-Type: text/calendar; charset=UTF-8; method={$icsMethod}; name=\"{$filename}\"\r\n";
        $body .= "Content-Disposition: attachment; filename=\"{$filename}\"\r\n";
        $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
        $body .= chunk_split(base64_encode($icsContent)) . "\r\n";
    }

    $body .= "--{$mixedBoundary}--";

    if (MSA_SMTP_HOST !== '' && MSA_SMTP_USER !== '' && MSA_SMTP_PASS !== '') {
        if (msa_send_via_smtp($to, $encodedSubject, implode("\r\n", $headers), $body)) {
            return true;
        }
    }

    return @mail($to, $encodedSubject, $body, implode("\r\n", $headers), '-f ' . MSA_FROM_EMAIL);
}
