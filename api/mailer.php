<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function msa_mail_log(string $msg): void
{
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    $line = '[' . date('Y-m-d H:i:s') . '] ' . $msg . "\n";
    @file_put_contents($dir . '/mail.log', $line, FILE_APPEND);
}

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

function msa_smtp_cmd($fp, string $cmd, array $expectCodes, string &$lastResp = ''): bool
{
    fwrite($fp, $cmd . "\r\n");
    $lastResp = trim(msa_smtp_read($fp));
    $code = (int)substr($lastResp, 0, 3);
    return in_array($code, $expectCodes, true);
}

function msa_send_via_smtp(string $to, string $encodedSubject, string $rawHeaders, string $rawBody, string &$error = ''): bool
{
    $host = (MSA_SMTP_SECURE === 'ssl' ? 'ssl://' : '') . MSA_SMTP_HOST . ':' . (int)MSA_SMTP_PORT;
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
        ],
    ]);

    $fp = @stream_socket_client($host, $errno, $errstr, 5, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        $error = "Connect failed ({$host}): {$errstr} ({$errno})";
        return false;
    }
    stream_set_timeout($fp, 5);

    $greeting = trim(msa_smtp_read($fp));
    if ((int)substr($greeting, 0, 3) !== 220) {
        $error = "Bad greeting: {$greeting}";
        fclose($fp);
        return false;
    }

    $serverName = $_SERVER['SERVER_NAME'] ?? 'mystoryabroad.com';
    $resp = '';
    if (!msa_smtp_cmd($fp, 'EHLO ' . $serverName, [250], $resp)) {
        $error = "EHLO failed: {$resp}";
        fclose($fp);
        return false;
    }

    if (MSA_SMTP_SECURE === 'tls') {
        if (!msa_smtp_cmd($fp, 'STARTTLS', [220], $resp) || !@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            $error = "STARTTLS failed: {$resp}";
            fclose($fp);
            return false;
        }
        if (!msa_smtp_cmd($fp, 'EHLO ' . $serverName, [250], $resp)) {
            $error = "EHLO after TLS failed: {$resp}";
            fclose($fp);
            return false;
        }
    }

    if (MSA_SMTP_USER !== '' && MSA_SMTP_PASS !== '') {
        if (!msa_smtp_cmd($fp, 'AUTH LOGIN', [334], $resp) ||
            !msa_smtp_cmd($fp, base64_encode(MSA_SMTP_USER), [334], $resp) ||
            !msa_smtp_cmd($fp, base64_encode(MSA_SMTP_PASS), [235], $resp)) {
            $error = "SMTP Auth failed: {$resp}";
            fclose($fp);
            return false;
        }
    }

    if (!msa_smtp_cmd($fp, 'MAIL FROM:<' . MSA_FROM_EMAIL . '>', [250], $resp) ||
        !msa_smtp_cmd($fp, 'RCPT TO:<' . $to . '>', [250, 251], $resp) ||
        !msa_smtp_cmd($fp, 'DATA', [354], $resp)) {
        $error = "SMTP envelope failed: {$resp}";
        fclose($fp);
        return false;
    }

    $msg = "To: <{$to}>\r\nSubject: {$encodedSubject}\r\n{$rawHeaders}\r\n\r\n{$rawBody}";
    $msg = preg_replace("/\r\n|\r|\n/", "\r\n", $msg);
    $msg = preg_replace('/^\./m', '..', $msg) . "\r\n.";
    stream_set_timeout($fp, 15);
    $ok = msa_smtp_cmd($fp, $msg, [250], $resp);
    if (!$ok) {
        $error = "SMTP DATA failed: {$resp}";
    }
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

function msa_send_via_resend(string $to, string $subject, string $htmlBody, string $plainBody, ?string $icsContent, string $icsMethod, string &$error = ''): bool
{
    if (!function_exists('curl_init')) {
        $error = 'cURL not available';
        return false;
    }
    $payload = [
        'from' => MSA_FROM_NAME . ' <' . MSA_FROM_EMAIL . '>',
        'to' => [$to],
        'reply_to' => MSA_REP_EMAIL,
        'subject' => $subject,
        'html' => $htmlBody,
        'text' => $plainBody,
    ];
    if ($icsContent !== null && $icsContent !== '') {
        $filename = ($icsMethod === 'CANCEL') ? 'meeting-cancelled.ics' : 'meeting-invite.ics';
        $payload['attachments'] = [[
            'filename' => $filename,
            'content' => base64_encode($icsContent),
            'content_type' => 'text/calendar; method=' . $icsMethod,
        ]];
    }
    $ch = curl_init('https://api.resend.com/emails');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . MSA_RESEND_API_KEY,
            'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
    ]);
    $resp = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);
    if ($code >= 200 && $code < 300) {
        return true;
    }
    $error = "HTTP {$code}: " . ($curlErr ?: (string)$resp);
    return false;
}

function msa_send_via_brevo(string $to, string $subject, string $htmlBody, string $plainBody, ?string $icsContent, string $icsMethod, string &$error = ''): bool
{
    if (!function_exists('curl_init')) {
        $error = 'cURL not available';
        return false;
    }
    $payload = [
        'sender' => ['name' => MSA_FROM_NAME, 'email' => MSA_FROM_EMAIL],
        'to' => [['email' => $to]],
        'replyTo' => ['email' => MSA_REP_EMAIL, 'name' => MSA_FROM_NAME],
        'subject' => $subject,
        'htmlContent' => $htmlBody,
        'textContent' => $plainBody,
    ];
    if ($icsContent !== null && $icsContent !== '') {
        $filename = ($icsMethod === 'CANCEL') ? 'meeting-cancelled.ics' : 'meeting-invite.ics';
        $payload['attachment'] = [[
            'name' => $filename,
            'content' => base64_encode($icsContent),
        ]];
    }
    $ch = curl_init('https://api.brevo.com/v3/smtp/email');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_HTTPHEADER => [
            'api-key: ' . MSA_BREVO_API_KEY,
            'Content-Type: application/json',
            'Accept: application/json',
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
    ]);
    $resp = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);
    if ($code >= 200 && $code < 300) {
        return true;
    }
    $error = "HTTP {$code}: " . ($curlErr ?: (string)$resp);
    return false;
}

function msa_send_email(string $to, string $subject, string $htmlBody, ?string $icsContent = null, string $icsMethod = 'REQUEST'): bool
{
    $plainBody = msa_html_to_plain($htmlBody);

    if (defined('MSA_RESEND_API_KEY') && MSA_RESEND_API_KEY !== '') {
        $apiErr = '';
        if (msa_send_via_resend($to, $subject, $htmlBody, $plainBody, $icsContent, $icsMethod, $apiErr)) {
            msa_mail_log("RESEND OK to {$to} ({$icsMethod})");
            return true;
        }
        msa_mail_log("RESEND FAIL to {$to}: {$apiErr}");
    }

    if (defined('MSA_BREVO_API_KEY') && MSA_BREVO_API_KEY !== '') {
        $apiErr = '';
        if (msa_send_via_brevo($to, $subject, $htmlBody, $plainBody, $icsContent, $icsMethod, $apiErr)) {
            msa_mail_log("BREVO OK to {$to} ({$icsMethod})");
            return true;
        }
        msa_mail_log("BREVO FAIL to {$to}: {$apiErr}");
    }

    $mixedBoundary = 'msa_mix_' . bin2hex(random_bytes(10));
    $altBoundary = 'msa_alt_' . bin2hex(random_bytes(10));
    $msgId = '<' . bin2hex(random_bytes(12)) . '@mystoryabroad.com>';
    $encodedSubject = preg_match('/[^\x20-\x7E]/', $subject) ? ('=?UTF-8?B?' . base64_encode($subject) . '?=') : $subject;

    $headers = [
        'Date: ' . date('r'),
        'Message-ID: ' . $msgId,
        'MIME-Version: 1.0',
        'From: ' . MSA_FROM_NAME . ' <' . MSA_FROM_EMAIL . '>',
        'Reply-To: ' . MSA_REP_EMAIL,
        'Content-Type: multipart/mixed; boundary="' . $mixedBoundary . '"',
    ];

    $body = "--{$mixedBoundary}\r\n";
    $body .= "Content-Type: multipart/alternative; boundary=\"{$altBoundary}\"\r\n\r\n";

    $body .= "--{$altBoundary}\r\n";
    $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    $body .= chunk_split(base64_encode($plainBody)) . "\r\n";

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

    if (MSA_SMTP_HOST !== '') {
        $smtpErr = '';
        if (msa_send_via_smtp($to, $encodedSubject, implode("\r\n", $headers), $body, $smtpErr)) {
            msa_mail_log("SMTP OK to {$to} ({$icsMethod})");
            return true;
        }
        msa_mail_log("SMTP FAIL to {$to}: {$smtpErr}");
    } else {
        msa_mail_log("SMTP not configured, using PHP mail() to {$to}");
    }

    $ok = @mail($to, $encodedSubject, $body, implode("\r\n", $headers), '-f ' . MSA_FROM_EMAIL);
    msa_mail_log("mail() " . ($ok ? 'OK' : 'FAIL') . " to {$to}");
    return $ok;
}
