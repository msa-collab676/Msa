<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Cancel Meeting | My Story Abroad (MSA)</title><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin=""/><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&amp;family=Manrope:wght@700;800&amp;display=swap" rel="stylesheet"/>
<style>
:root{--navy:#08285c;--deep:#061b43;--red:#c90012;--gold:#ffc12b;--cream:#fffaf4;--ink:#071b42;--muted:#526079;--line:#e9e7e3}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:'DM Sans',Arial,sans-serif;color:var(--ink);background:#fff}
a{text-decoration:none;color:inherit}
button,input,select,textarea{font:inherit}
.container{width:min(1280px,calc(100% - 48px));margin:auto}
.nav{background:#fff;box-shadow:0 2px 20px #0c31300c}
.navinner{width:min(1450px,calc(100% - 48px));margin:auto;min-height:96px;display:flex;align-items:center;gap:16px}
.navright{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:17px}
.navcontact{display:flex;align-items:center;gap:18px;font-size:11px;color:#071b42;font-weight:700}
.navcontact .small{padding:11px 15px;font-size:11px;line-height:1}
.links{display:flex;align-items:center;gap:19px;margin-left:0;white-space:nowrap;font-weight:700}
.links a{font-size:11px;color:#071b42}
.links a:hover,.links a.active{color:#c90012}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;background:linear-gradient(145deg,#f2081d,#b9000b);color:#fff;border:1px solid #c90012;padding:13px 22px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;transition:.2s}
.btn:hover{background:#a80010;transform:translateY(-1px)}
.btn:disabled{opacity:.55;cursor:not-allowed;transform:none}
.mobilemenu{display:none;margin-left:auto;border:0;background:transparent;font-size:26px;color:#071b42;cursor:pointer}
.mobilelinks{display:none}
@media(max-width:1300px){.navcontact{gap:10px}.links{gap:11px}.links a{font-size:10px}}
@media(max-width:1050px){.navcontact,.navright{display:none}.mobilemenu{display:block}.mobilelinks.open{display:flex;flex-direction:column;padding:15px 24px;gap:14px;border-top:1px solid #e9e7e3;font-weight:700;background:#fff}}

/* Scheduler Page Styles */
.sched-hero{background:linear-gradient(105deg,#061b43 0%,#08285c 62%,#12396f 100%);color:#fff;padding:48px 0}
.sched-hero .eyebrow{font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#ffc12b;margin-bottom:10px}
.sched-hero h1{font-family:Manrope,sans-serif;font-size:clamp(30px,3.6vw,48px);margin:0 0 10px;line-height:1.12}
.sched-hero h1 span{color:#ffc12b}
.sched-hero p{margin:0;color:#dce7f7;max-width:680px;font-size:15px;line-height:1.65}
.sched-sec{padding:52px 0;background:var(--cream)}
.sched-grid{display:grid;grid-template-columns:1.05fr 1fr;gap:28px;align-items:start}
.sched-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:28px;box-shadow:0 10px 28px rgba(8,40,92,.07)}
.sched-card h2{font-family:Manrope,sans-serif;font-size:21px;margin:0 0 6px;color:var(--navy)}
.sched-sub{font-size:13px;color:var(--muted);margin:0 0 18px}
.sched-date-input{width:100%;padding:12px 14px;border:1px solid #d5dce7;border-radius:9px;font-size:14px;color:var(--ink);background:#fff;margin-bottom:14px}
.slot-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-bottom:14px}
.slot-legend span{display:inline-flex;align-items:center;gap:6px}
.slot-dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.slots-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.slot-btn{border:1px solid #d5dce7;background:#fff;color:var(--navy);border-radius:9px;padding:10px 8px;font-size:12px;font-weight:700;cursor:pointer;transition:.15s;text-align:center}
.slot-btn:hover:not(:disabled){border-color:#c90012;background:#fff5f6;color:#c90012}
.slot-btn.selected{background:#08285c;border-color:#08285c;color:#fff}
.slot-btn:disabled{background:#f1f4f8;color:#9aa7b8;border-color:#e4e9f0;cursor:not-allowed;text-decoration:line-through}
.sched-form label{display:block;font-size:12px;font-weight:700;color:var(--navy);margin:12px 0 6px}
.sched-form label:first-of-type{margin-top:0}
.sched-form input,.sched-form select,.sched-form textarea{width:100%;padding:12px;border:1px solid #d5dce7;border-radius:8px;font-size:14px;color:var(--ink);background:#fff}
.sched-form input.is-invalid,.sched-form textarea.is-invalid{border-color:#c90012;background:#fff6f7}
.field-error{color:#c90012;font-size:12px;font-weight:700;margin-top:5px;display:block}
.sched-summary{background:#fff5e7;border:1px solid #f3dfa6;border-radius:10px;padding:12px 14px;font-size:13px;color:var(--navy);margin-bottom:16px}
.sched-status{margin-top:14px;padding:14px;border-radius:10px;font-size:13px;line-height:1.6;display:none}
.sched-status.ok{display:block;background:#eefaf2;border:1px solid #b6e3c6;color:#14532d}
.sched-status.err{display:block;background:#fff5f6;border:1px solid #f3b8bf;color:#9b0011}
@media(max-width:960px){.sched-grid{grid-template-columns:1fr}}
@media(max-width:520px){.slots-grid{grid-template-columns:repeat(2,1fr)}.sched-card{padding:20px}}
</style>
<style id="msa-shared-footer-css">
.site-footer{background:#061b43;color:#c7d8ed;padding:70px 0 28px;border-top:1px solid rgba(255,255,255,.08);font-family:'DM Sans',Arial,sans-serif}
.site-footer .footer-container{width:min(1280px,calc(100% - 48px));margin:0 auto}
.site-footer .footer-grid{display:grid;grid-template-columns:2fr 1.1fr 1.2fr 1.1fr;gap:40px;margin-bottom:45px}
.site-footer .footer-col h4{color:#fff;font-family:Manrope,sans-serif;font-size:16px;font-weight:800;letter-spacing:-.02em;margin:0 0 20px;position:relative}
.site-footer .footer-col h4::after{content:'';display:block;width:28px;height:2px;background-color:#ffc12b;margin-top:8px}
.site-footer .footer-links{display:flex;flex-direction:column;gap:10px}
.site-footer .footer-links a{display:block;margin:0;font-size:13px;color:#b5cbe6;text-decoration:none;transition:all .25s ease}
.site-footer .footer-links a:hover{color:#ffc12b;transform:translateX(3px)}
.site-footer .footer-brand{display:inline-flex;align-items:center;text-decoration:none;margin:0 0 16px}
.site-footer .footer-logo{width:76px;height:76px;object-fit:contain;background:transparent;border:none;padding:0;display:block;margin-bottom:0;transition:transform .2s ease}
.site-footer .footer-logo:hover{transform:scale(1.05)}
.site-footer .footer-about-text{font-size:13px;line-height:1.7;color:#a4bedc;margin:0 0 18px;max-width:none}
.site-footer .footer-contact-info{display:flex;flex-direction:column;gap:8px;font-size:13px;color:#d1e2f7}
.site-footer .footer-contact-info span,.site-footer .footer-contact-info a{display:inline-flex;align-items:center;gap:8px;color:inherit;text-decoration:none;margin:0;font-size:13px;transition:color .2s ease}
.site-footer .footer-contact-info a:hover{color:#ffc12b;text-decoration:underline}
.site-footer .footer-badge-strip{display:flex;justify-content:space-between;align-items:center;padding:20px 0;border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1);flex-wrap:wrap;gap:14px;font-size:12px;font-weight:700;color:#ffc12b}
.site-footer .msa-social{margin-top:26px;padding:22px 0 0;border-top:1px solid rgba(255,255,255,.18);background:transparent}
.site-footer .msa-social-links{display:flex;flex-wrap:wrap;gap:12px}
.site-footer .msa-social-links a{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;margin:0;border:1px solid rgba(255,255,255,.34);border-radius:9px;color:#fff;text-decoration:none;transition:background .2s ease,color .2s ease,border-color .2s ease}
.site-footer .msa-social-links a:hover,.site-footer .msa-social-links a:focus-visible{background:#ffc12b;border-color:#ffc12b;color:#08285c}
.site-footer .msa-social-links a:focus-visible{outline:2px solid #ffc12b;outline-offset:3px}
.site-footer .msa-social-links a svg{width:23px;height:23px;flex:none}
.site-footer .footer-bottom{display:flex;justify-content:space-between;align-items:center;padding-top:24px;font-size:12px;color:#8faecf;flex-wrap:wrap;gap:14px}
.site-footer .footer-bottom-links{display:flex;gap:18px;flex-wrap:wrap}
.site-footer .footer-bottom-links a{display:inline;margin:0;font-size:12px;color:#8faecf;text-decoration:none}
.site-footer .footer-bottom-links a:hover{color:#ffc12b}
@media (max-width:1280px){.site-footer .footer-container{width:min(1200px,calc(100% - 40px))}}
@media (max-width:1080px){.site-footer .footer-grid{grid-template-columns:1fr 1fr;gap:32px}}
@media (max-width:900px){.site-footer .footer-container{width:min(100% - 36px,860px)}}
@media (max-width:767px){
  .site-footer .footer-container{width:calc(100% - 30px)}
  .site-footer .footer-grid{grid-template-columns:1fr;gap:30px}
  .site-footer .footer-badge-strip{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
  .site-footer .footer-bottom{flex-direction:column;align-items:flex-start;gap:12px}
}
@media (max-width:480px){
  .site-footer .footer-container{width:calc(100% - 24px)}
  .site-footer .footer-badge-strip{grid-template-columns:1fr}
}
.contactbox .field-error{color:#c90012;font-size:12px;font-weight:600;margin-top:5px;display:block}.contactbox input.is-invalid,.contactbox select.is-invalid,.contactbox textarea.is-invalid{border-color:#c90012;background:#fff6f7}
</style>
<style id="msa-responsive-global-css">
html,body{overflow-x:hidden;max-width:100%}
img{max-width:100%}
@media(max-width:1050px){
  .brand,.msa-brand{min-width:0!important}
  .navinner,.msa-header-inner{min-height:82px!important}
}
@media(max-width:760px){
  .brand strong,.msa-brand strong{font-size:14px!important;white-space:normal!important;line-height:1.15}
  .brandlogo,.msa-brandlogo{width:58px!important;height:58px!important}
}
@media(max-width:480px){
  .checks,.journey,.destination-tiles,.service-teaser{grid-template-columns:1fr!important}
  .section{padding:48px 0}
}
</style>
<style id="msa-brand-font-css">
.brand strong,.msa-brand strong{font-family:'Manrope',sans-serif!important;font-weight:800!important;font-size:19px!important;line-height:1.1!important;letter-spacing:-.02em!important;color:#081e48!important;white-space:nowrap}
.brand strong em,.msa-brand strong em{font-style:normal!important;color:#c90012!important}
.brand small,.msa-brand small{display:block!important;font-family:'DM Sans',Arial,sans-serif!important;font-weight:500!important;font-size:12px!important;line-height:1.2!important;letter-spacing:0!important;text-transform:none!important;color:#071b42!important;margin-top:5px!important}
@media(max-width:1300px){.brand strong,.msa-brand strong{font-size:16px!important}}
@media(max-width:760px){.brand strong,.msa-brand strong{font-size:14px!important;white-space:normal!important;line-height:1.15!important}.brand small,.msa-brand small{font-size:10px!important}}
</style>
<style id="msa-fixed-header-css">
body{padding-top:112px!important}
.nav,.msa-header{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;z-index:1000!important;background:#fff!important}
.topbar,.msa-topbar{display:none!important}
@media(max-width:1050px){body{padding-top:82px!important}}
.msa-add{max-width:1200px;margin:auto;padding:48px 20px;font-family:'DM Sans',Arial,sans-serif;color:#0b1f4b}
.msa-add .msa-k{font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#d6001c}
.msa-add h2{font-family:Manrope,sans-serif;font-size:clamp(25px,3vw,38px);margin:8px 0 22px;letter-spacing:-.045em;line-height:1.16}
.msa-video-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.msa-video-controls{display:flex;align-items:center;gap:8px}
.msa-video-head button{background:#0b1f4b;color:#fff;border:0;border-radius:8px;padding:10px 14px;cursor:pointer;font:inherit;font-weight:700;line-height:1}
.msa-video-head button:hover{background:#12396f}
.msa-video-head .visit-btn{display:inline-flex;align-items:center;justify-content:center;background:#0b1f4b;color:#fff;border-radius:8px;padding:10px 16px;font-size:13px;font-weight:700;line-height:1;text-decoration:none;transition:background .2s}
.msa-video-head .visit-btn:hover{background:#c90012}
.msa-video-track{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:5px 0 15px}
.msa-video-track video{flex:0 0 calc((100% - 32px) / 3);width:calc((100% - 32px) / 3);min-width:0;aspect-ratio:16/9;object-fit:contain;background:#081430;border-radius:12px;scroll-snap-align:start}
@media(max-width:767px){.msa-add{padding:38px 15px}.msa-video-track video{flex-basis:85%;width:85%}}
</style>
<style id="msa-about-dropdown-css">
.msa-dropdown{position:relative;display:inline-flex;align-items:center}
.msa-dropdown>a{display:inline-flex;align-items:center;gap:4px}
.msa-dropdown-menu{position:absolute;top:100%;left:0;min-width:170px;background:#fff;border:1px solid #e9e7e3;border-radius:10px;box-shadow:0 12px 28px rgba(8,40,92,.14);padding:8px 0;display:none;flex-direction:column;z-index:1100}
.msa-dropdown:hover .msa-dropdown-menu,.msa-dropdown:focus-within .msa-dropdown-menu,.msa-dropdown.open .msa-dropdown-menu{display:flex}
.msa-dropdown-menu a{display:block;padding:9px 16px;font-size:12px!important;font-weight:700;color:#071b42;white-space:nowrap;border-bottom:0!important}
.msa-dropdown-menu a:hover{background:#fff5e7;color:#c90012!important}
.msa-sublink{padding-left:18px!important;font-size:12px!important;color:#526079!important}
</style>
<style id="msa-header-social-css">
.msa-header-social{display:inline-flex;align-items:center;gap:6px;margin-left:2px}
.msa-header-social a{display:inline-flex!important;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;border:1px solid #dce3ee;background:#f8fafd;color:#08285c!important;text-decoration:none;transition:background .2s,color .2s,border-color .2s,transform .2s}
.msa-header-social a:hover{background:#08285c;border-color:#08285c;color:#ffc12b!important;transform:translateY(-1px)}
.msa-header-social svg{width:14px;height:14px;display:block;flex:none}
.msa-mobile-social{display:flex;align-items:center;gap:10px;padding-top:8px;border-top:1px solid #e9e7e3;margin-top:4px}
.msa-mobile-social a{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:8px;border:1px solid #dce3ee;background:#f8fafd;color:#08285c!important;font-size:12px;font-weight:700;text-decoration:none}
.msa-mobile-social svg{width:15px;height:15px;flex:none}
</style>
<style id="msa-brand-stack-css">
.brand,.msa-brand{display:inline-flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;min-width:0!important;text-align:center!important}
.brandlogo,.msa-brandlogo{width:64px!important;height:64px!important;object-fit:contain!important;display:block!important;flex:none!important}
.brand small,.msa-brand small{display:block!important;font-family:'DM Sans',Arial,sans-serif!important;font-weight:700!important;font-size:11px!important;line-height:1.15!important;letter-spacing:.02em!important;color:#08285c!important;margin:0!important;white-space:nowrap!important}
.navinner,.msa-header-inner{min-height:96px!important}
body{padding-top:96px!important}
@media(max-width:1050px){
  .navinner,.msa-header-inner{min-height:82px!important}
  body{padding-top:82px!important}
  .brandlogo,.msa-brandlogo{width:54px!important;height:54px!important}
}
@media(max-width:760px){
  .brandlogo,.msa-brandlogo{width:48px!important;height:48px!important}
  .brand small,.msa-brand small{font-size:9.5px!important}
}
</style>

</head><body>
<header class="nav"><div class="container navinner"><a class="brand" href="index.html"><img alt="My Story Abroad MSA — Creating Success Stories" class="brandlogo" src="assets/msa-logo.png"/><small>Creating Success Stories</small></a><div class="navright"><div class="navcontact"><span>☎   +91 98765 43210</span><span>✉   connect@mystoryabroad.in</span><span>📍 Vadodara, Gujarat</span><span class="msa-header-social" aria-label="Social media"><a href="https://www.linkedin.com/in/my-story-abroad-88b215150" target="_blank" rel="noopener noreferrer" aria-label="MSA on LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h4v12H3zm6 0h4v2c1-2 3-2 4-2 3 0 4 2 4 5v7h-4v-7c0-2-1-2-2-2s-2 1-2 2v7H9z"/></svg></a><a href="https://www.instagram.com/mystoryabroad_india/" target="_blank" rel="noopener noreferrer" aria-label="MSA on Instagram" title="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a></span><a class="btn small" href="#contact">Book an Appointment ↗</a></div><nav class="links"><a class="active" href="index.html">Home</a><div class="msa-dropdown"><a href="about/index.html">About Us &#9662;</a><div class="msa-dropdown-menu" role="menu"><a href="about/index.html#our-team" role="menuitem">Our Team</a><a href="about/index.html#vision" role="menuitem">Vision</a><a href="about/index.html#mission" role="menuitem">Mission</a></div></div><a href="destinations/index.html">Destinations</a><a href="events/index.html">Events</a><a href="testimonials/index.html">Testimonials</a><a href="student-services/index.html">Student Services</a><a href="institutional-services/index.html">Institutional Services</a><a href="resources/index.html">Resources</a><a href="contact/index.html">Contact Us</a></nav></div><button aria-label="Toggle navigation" class="mobilemenu" onclick="document.querySelector('.mobilelinks').classList.toggle('open')">☰</button></div><div class="mobilelinks"><a class="active" href="index.html">Home</a><a href="about/index.html">About Us</a><a class="msa-sublink" href="about/index.html#our-team">&#8627; Our Team</a><a class="msa-sublink" href="about/index.html#vision">&#8627; Vision</a><a class="msa-sublink" href="about/index.html#mission">&#8627; Mission</a><a href="destinations/index.html">Destinations</a><a href="events/index.html">Events</a><a href="testimonials/index.html">Testimonials</a><a href="student-services/index.html">Student Services</a><a href="institutional-services/index.html">Institutional Services</a><a href="resources/index.html">Resources</a><a href="contact/index.html">Contact Us</a><div class="msa-mobile-social"><a href="https://www.linkedin.com/in/my-story-abroad-88b215150" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h4v12H3zm6 0h4v2c1-2 3-2 4-2 3 0 4 2 4 5v7h-4v-7c0-2-1-2-2-2s-2 1-2 2v7H9z"/></svg> LinkedIn</a><a href="https://www.instagram.com/mystoryabroad_india/" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg> Instagram</a></div></div></header>
<?php
require_once __DIR__ . '/api/db.php';
$token = trim((string)($_GET['token'] ?? ''));
$meeting = null;
if ($token !== '') {
    $pdo = msa_get_db();
    $stmt = $pdo->prepare('SELECT * FROM meetings WHERE cancel_token = :t LIMIT 1');
    $stmt->execute([':t' => $token]);
    $meeting = $stmt->fetch();
}
?>
<main>
  <section class="sched-hero">
    <div class="container">
      <div class="eyebrow">My Story Abroad · Appointment Management</div>
      <h1>Cancel <span>Scheduled Meeting</span></h1>
      <p>Cancelling notifies both the attendee and MSA representative (connect@mystoryabroad.com) and immediately clears the calendar slot.</p>
    </div>
  </section>
  <section class="sched-sec">
    <div class="container" style="max-width:680px">
      <div class="sched-card">
        <?php if (!$meeting): ?>
          <h2>Meeting Not Found</h2>
          <p class="sched-sub">This cancellation link is invalid or the meeting no longer exists.</p>
          <a class="btn" href="book-appointment.html">Book a New Appointment ↗</a>
        <?php elseif ($meeting['status'] === 'cancelled'): ?>
          <h2>Already Cancelled</h2>
          <p class="sched-sub">This meeting on <strong><?= htmlspecialchars($meeting['meeting_date']) ?></strong> at <strong><?= htmlspecialchars(msa_format_slot_label($meeting['meeting_time'])) ?> IST</strong> has already been cancelled and the slot is cleared.</p>
          <a class="btn" href="book-appointment.html">Schedule Another Time ↗</a>
        <?php else: ?>
          <h2>Confirm Cancellation</h2>
          <p class="sched-sub">Review the meeting details below before cancelling:</p>
          <div class="sched-summary">
            <strong>Date:</strong> <?= htmlspecialchars($meeting['meeting_date']) ?><br>
            <strong>Time:</strong> <?= htmlspecialchars(msa_format_slot_label($meeting['meeting_time'])) ?> IST<br>
            <strong>Name:</strong> <?= htmlspecialchars($meeting['name']) ?><br>
            <strong>Topic:</strong> <?= htmlspecialchars($meeting['interest']) ?>
          </div>
          <label for="cancelledBy" style="display:block;font-size:12px;font-weight:700;color:#08285c;margin-bottom:6px">Who is cancelling?</label>
          <select id="cancelledBy" class="sched-date-input">
            <option value="Attendee">Attendee (<?= htmlspecialchars($meeting['name']) ?>)</option>
            <option value="MSA Representative">MSA Representative</option>
          </select>
          <button id="confirmCancelBtn" class="btn" type="button" style="width:100%">Cancel Meeting &amp; Clear Calendar</button>
          <div id="cancelStatus" class="sched-status" role="status" aria-live="polite"></div>
          <script>
          document.getElementById('confirmCancelBtn').addEventListener('click', async function(){
            const btn = this;
            const st = document.getElementById('cancelStatus');
            const by = document.getElementById('cancelledBy').value;
            btn.disabled = true;
            btn.textContent = 'Cancelling...';
            try {
              const res = await fetch('api/cancel.php', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ token: <?= json_encode($token) ?>, cancelled_by: by })
              });
              const data = await res.json();
              if (data.ok) {
                st.className = 'sched-status ok';
                st.innerHTML = '<strong>Meeting Cancelled.</strong> Both the attendee and connect@mystoryabroad.com have been notified, and the calendar slot is now cleared.';
                btn.style.display = 'none';
              } else {
                st.className = 'sched-status err';
                st.textContent = data.error || 'Could not cancel meeting.';
                btn.disabled = false;
                btn.textContent = 'Cancel Meeting & Clear Calendar';
              }
            } catch (e) {
              st.className = 'sched-status err';
              st.textContent = 'Network error. Please try again.';
              btn.disabled = false;
              btn.textContent = 'Cancel Meeting & Clear Calendar';
            }
          });
          </script>
        <?php endif; ?>
      </div>
    </div>
  </section>
</main>
<footer class="site-footer">
  <div class="footer-container">
    <div class="footer-grid">
      <div class="footer-col">
        <a class="footer-brand" href="index.html" title="My Story Abroad - MSA">
          <img src="assets/msa-logo.png" alt="My Story Abroad Logo" class="footer-logo"/>
        </a>
        <p class="footer-about-text">
          Your Story. Your World. Your Future. Connecting ambitious students and forward-thinking institutions through ethical guidance, university admissions, and international academic expansion.
        </p>
        <div class="footer-contact-info">
          <a href="tel:+917600330170">☎ &nbsp;+91 7600 330 170</a>
          <a href="mailto:connect@mystoryabroad.com">✉ &nbsp;connect@mystoryabroad.com</a>
          <span>📍 &nbsp;Urban 2, 307-310, Vasna Bhayli Main Rd, opposite IIT Ashram, Bhayli, Vadodara, Gujarat 391410</span>
        </div>
      </div>

      <div class="footer-col">
        <h4>For Students</h4>
        <div class="footer-links">
          <a href="destinations/index.html">Study Destinations</a>
          <a href="student-services/index.html">Profile Assessment</a>
          <a href="student-services/index.html">University Shortlisting</a>
          <a href="student-services/index.html">Test Prep (IELTS / PTE)</a>
          <a href="student-services/index.html">Visa &amp; Travel Guidance</a>
          <a href="student-services/index.html">Pre-Departure Briefings</a>
        </div>
      </div>

      <div class="footer-col">
        <h4>For Institutions</h4>
        <div class="footer-links">
          <a href="institutional-services/index.html">In-Country Representation</a>
          <a href="institutional-services/index.html">India Campus Establishment</a>
          <a href="institutional-services/index.html">Online &amp; Hybrid Degrees</a>
          <a href="institutional-services/index.html">Academic Twinning &amp; MOUs</a>
          <a href="institutional-services/index.html">Market Entry &amp; Recruitment</a>
          <a href="contact/index.html">Partner With MSA</a>
        </div>
      </div>

      <div class="footer-col">
        <h4>Explore MSA</h4>
        <div class="footer-links">
          <a href="about/index.html">About Us</a>
          <a href="destinations/index.html">Top Global Hubs</a>
          <a href="events/index.html">Upcoming Events</a>
          <a href="resources/index.html">Student Resources</a>
          <a href="contact/index.html">Book Appointment</a>
          <a href="contact/index.html">Contact Office</a>
        </div>
      </div>
    </div>

    <div class="footer-badge-strip">
      <span>100% Free Profile Assessment</span>
      <span>Certified Education Counselors</span>
      <span>Global University Network</span>
      <span>Comprehensive Visa Guidance</span>
    </div>

    <section class="msa-social" aria-label="Social media">
      <div class="msa-social-links">
        <a href="https://www.linkedin.com/in/my-story-abroad-88b215150" target="_blank" rel="noopener noreferrer" aria-label="Follow MSA on LinkedIn (opens in a new tab)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h4v12H3zm6 0h4v2c1-2 3-2 4-2 3 0 4 2 4 5v7h-4v-7c0-2-1-2-2-2s-2 1-2 2v7H9z"></path></svg>
        </a>
        <a href="https://www.instagram.com/mystoryabroad_india/" target="_blank" rel="noopener noreferrer" aria-label="Follow MSA on Instagram (opens in a new tab)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"></circle></svg>
        </a>
      </div>
    </section>

    <div class="footer-bottom">
      <div>
        © <span id="year">2026</span> My Story Abroad (MSA). All rights reserved. Vadodara, Gujarat.
      </div>
      <div class="footer-bottom-links">
        <a href="about/index.html">Privacy Policy</a>
        <a href="about/index.html">Terms &amp; Conditions</a>
        <a href="about/index.html">Disclaimer</a>
        <a href="contact/index.html">Sitemap</a>
      </div>
    </div>
  </div>
</footer>
<script>if(document.getElementById('year'))document.getElementById('year').textContent=new Date().getFullYear();</script>
</body></html>