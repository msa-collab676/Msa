<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function msa_email_card(string $heading, string $intro, array $meeting, bool $isCancelled = false, string $cancelNote = ''): string
{
    $dateFmt = DateTimeImmutable::createFromFormat('!Y-m-d', $meeting['meeting_date'], new DateTimeZone(MSA_TIMEZONE));
    $dateLabel = $dateFmt ? $dateFmt->format('l, d M Y') : $meeting['meeting_date'];
    $slotLabel = msa_format_slot_label($meeting['meeting_time']) . ' IST';
    $cancelUrl = MSA_SITE_URL . '/cancel.php?token=' . urlencode($meeting['cancel_token']);

    $accent = $isCancelled ? '#c90012' : '#08285c';
    $badgeBg = $isCancelled ? '#ffe6e8' : '#fff3d6';
    $badgeColor = $isCancelled ? '#c90012' : '#08285c';
    $badgeText = $isCancelled ? 'CANCELLED' : 'CONFIRMED';

    $safeName = htmlspecialchars($meeting['name'], ENT_QUOTES, 'UTF-8');
    $safeEmail = htmlspecialchars($meeting['email'], ENT_QUOTES, 'UTF-8');
    $safePhone = htmlspecialchars($meeting['phone'], ENT_QUOTES, 'UTF-8');
    $safeInterest = htmlspecialchars($meeting['interest'], ENT_QUOTES, 'UTF-8');
    $safeNotes = htmlspecialchars($meeting['notes'] ?: 'None', ENT_QUOTES, 'UTF-8');
    $meetingLink = trim((string)($meeting['meeting_link'] ?? ''));
    $safeLink = htmlspecialchars($meetingLink, ENT_QUOTES, 'UTF-8');

    $linkRowHtml = '';
    $joinBtnHtml = '';
    if (!$isCancelled && $meetingLink !== '') {
        $linkRowHtml = "<tr><td style=\"padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;\"><strong>Meeting Link</strong></td><td style=\"padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;\"><a href=\"{$safeLink}\" style=\"color:#08285c;font-weight:700;word-break:break-all;\">{$safeLink}</a></td></tr>";
        $joinBtnHtml = "<a href=\"{$safeLink}\" style=\"display:inline-block;margin:10px 10px 0 0;padding:10px 18px;background:#08285c;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:13px;\">Join Meeting</a>";
    }

    $actionHtml = '';
    if (!$isCancelled) {
        $actionHtml = <<<HTML
        <p style="margin:20px 0 0;font-size:13px;color:#526079;">
          Use the button below to join at your scheduled time, or cancel anytime:<br>
          {$joinBtnHtml}<a href="{$cancelUrl}" style="display:inline-block;margin-top:10px;padding:10px 18px;background:#c90012;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:13px;">Cancel Meeting</a>
        </p>
HTML;
    } elseif ($cancelNote !== '') {
        $safeNote = htmlspecialchars($cancelNote, ENT_QUOTES, 'UTF-8');
        $actionHtml = "<p style=\"margin:16px 0 0;font-size:13px;color:#c90012;font-weight:700;\">{$safeNote}</p>";
    }

    return <<<HTML
<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#071b42;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e9e7e3;">
    <div style="background:{$accent};padding:22px 26px;color:#ffffff;">
      <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#ffc12b;font-weight:700;">My Story Abroad (MSA)</div>
      <h2 style="margin:6px 0 0;font-size:22px;color:#ffffff;">{$heading}</h2>
    </div>
    <div style="padding:24px 26px;">
      <span style="display:inline-block;padding:4px 10px;border-radius:6px;background:{$badgeBg};color:{$badgeColor};font-size:11px;font-weight:800;letter-spacing:0.8px;">{$badgeText}</span>
      <p style="margin:14px 0 18px;font-size:15px;line-height:1.6;color:#2c3e5a;">{$intro}</p>
      <table style="width:100%;border-collapse:collapse;background:#fffaf4;border:1px solid #e9e7e3;border-radius:10px;">
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Date</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$dateLabel}</td></tr>
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Time</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$slotLabel}</td></tr>
        {$linkRowHtml}
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Name</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$safeName}</td></tr>
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Email</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$safeEmail}</td></tr>
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Mobile</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$safePhone}</td></tr>
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;border-bottom:1px solid #eee;"><strong>Topic</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;border-bottom:1px solid #eee;">{$safeInterest}</td></tr>
        <tr><td style="padding:10px 14px;font-size:13px;color:#526079;"><strong>Notes</strong></td><td style="padding:10px 14px;font-size:13px;color:#071b42;">{$safeNotes}</td></tr>
      </table>
      {$actionHtml}
    </div>
    <div style="padding:14px 26px;background:#f8fafc;border-top:1px solid #e9e7e3;font-size:12px;color:#64748b;">
      My Story Abroad (MSA) · Urban 2, 307-310, Bhayli, Vadodara · +91 7600 330 170
    </div>
  </div>
</body>
</html>
HTML;
}
