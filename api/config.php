<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Kolkata');

define('MSA_SITE_NAME', 'My Story Abroad (MSA)');
define('MSA_SITE_URL', 'https://www.mystoryabroad.com');
define('MSA_REP_EMAIL', 'connect@mystoryabroad.com');
define('MSA_FROM_EMAIL', 'connect@mystoryabroad.com');
define('MSA_FROM_NAME', 'My Story Abroad (MSA)');
define('MSA_TIMEZONE', 'Asia/Kolkata');

// Slot configuration: Mon-Sat (1=Mon .. 6=Sat), 9:00 AM to 6:00 PM (last 30-min slot starts 17:30)
define('MSA_SLOT_MINUTES', 30);
define('MSA_START_HOUR', 9);
define('MSA_END_HOUR', 18);
define('MSA_MAX_DAYS_AHEAD', 60);

// Optional SMTP credentials (create api/config.local.php on server to enable authenticated SMTP)
$localConfig = __DIR__ . '/config.local.php';
if (file_exists($localConfig)) {
    require_once $localConfig;
}

if (!defined('MSA_SMTP_HOST')) define('MSA_SMTP_HOST', '');
if (!defined('MSA_SMTP_PORT')) define('MSA_SMTP_PORT', 465);
if (!defined('MSA_SMTP_SECURE')) define('MSA_SMTP_SECURE', 'ssl'); // 'ssl' (465) or 'tls' (587)
if (!defined('MSA_SMTP_USER')) define('MSA_SMTP_USER', '');
if (!defined('MSA_SMTP_PASS')) define('MSA_SMTP_PASS', '');
if (!defined('MSA_RESEND_API_KEY')) define('MSA_RESEND_API_KEY', ''); // Optional Resend.com API key (HTTPS port 443)
if (!defined('MSA_BREVO_API_KEY')) define('MSA_BREVO_API_KEY', '');   // Optional Brevo.com API key (HTTPS port 443)
if (!defined('MSA_MEETING_LINK')) define('MSA_MEETING_LINK', ''); // Optional fixed Google Meet / Zoom URL; leave empty to auto-generate a unique Jitsi Meet link per booking
