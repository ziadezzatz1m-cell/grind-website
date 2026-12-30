// Language: English by default, Arabic on request (remembered per visitor)
(() => {
  const root = document.documentElement;
  const nodes = [...document.querySelectorAll("[data-ar]")];
  nodes.forEach((n) => (n.dataset.en = n.innerHTML));
  const heads = [
    [document, "title", "Grind — بتبيع ومش عارف بتكسب ولا لأ؟"],
  ];
  const enTitle = document.title;
  const attrs = [...document.querySelectorAll("#popupForm [aria-label], #popupClose, .play-btn, .brands, [pattern]")];
  const AR = { "Email": "الإيميل", "Phone number": "رقم التليفون", "Close": "اقفل", "Play video": "شغّل الفيديو", "Brands we’ve worked with": "براندات اشتغلنا معاها", "Digits only, e.g. 01012345678": "اكتب الرقم بالأرقام، زي 01012345678" };
  const set = (lang) => {
    const ar = lang === "ar";
    root.lang = lang;
    root.dir = ar ? "rtl" : "ltr";
    document.title = ar ? heads[0][2] : enTitle;
    nodes.forEach((n) => (n.innerHTML = ar ? n.dataset.ar : n.dataset.en));
    attrs.forEach((n) => ["aria-label", "title"].forEach((a) => {
      if (!n.hasAttribute(a)) return;
      n.dataset["en" + a.replace("-", "")] ||= n.getAttribute(a);
      const en = n.dataset["en" + a.replace("-", "")];
      n.setAttribute(a, ar ? AR[en] || en : en);
    }));
    document.querySelectorAll(".lang-toggle").forEach((b) => {
      b.textContent = ar ? "English" : "العربية";
      b.lang = ar ? "en" : "ar";
    });
    try { localStorage.setItem("grind_lang", lang); } catch {}
  };
  document.querySelectorAll(".lang-toggle").forEach((b) => b.addEventListener("click", () => set(root.lang === "ar" ? "en" : "ar")));
  let saved = "";
  try { saved = localStorage.getItem("grind_lang"); } catch {}
  if (saved === "ar") set("ar");
})();

// ---------- Settings: paste the IDs here to switch each one on ----------
const CONFIG = {
  metaPixelId: "2971305116579291", // Meta Pixel ID (dataset "GRIND Leads")
  googleAnalyticsId: "", // e.g. "G-XXXXXXXXXX"
  clarityProjectId: "",  // e.g. "abcd1234ef"
  leadEndpoint: "https://store-analytics-two.vercel.app/api/webhooks/leads/GesYtdMu0PE0?k=B6kUtIaHIwCFYaKv0D3_skwO", // GOS: receives each application and tells Meta the next steps
  calendlyUrl: "https://calendly.com/ziadezzatb2b/30min",
  // Monthly-sales answers that count as a qualified lead
  qualifiedSales: ["100k_500k", "500k_2m", "over_2m"],
};

const addScript = (src) => {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  document.head.append(s);
  return s;
};

if (CONFIG.metaPixelId) {
  const fbq = (window.fbq = function () {
    fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
  });
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  addScript("https://connect.facebook.net/en_US/fbevents.js");
  fbq("init", CONFIG.metaPixelId);
  fbq("track", "PageView");
}
if (CONFIG.googleAnalyticsId) {
  addScript(`https://www.googletagmanager.com/gtag/js?id=${CONFIG.googleAnalyticsId}`);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", CONFIG.googleAnalyticsId);
}
if (CONFIG.clarityProjectId) {
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  addScript(`https://www.clarity.ms/tag/${CONFIG.clarityProjectId}`);
}

const track = (name, params = {}) => {
  if (window.gtag) gtag("event", name, params);
  if (window.clarity) clarity("event", name);
};
const pixel = (type, name, params = {}, options) => window.fbq && fbq(type, name, params, options);

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

document.querySelectorAll("[data-cta]").forEach((el) =>
  el.addEventListener("click", () => track("cta_click", { placement: el.dataset.cta }))
);

// Logo strip: duplicate once so the loop is seamless
const brands = $("brandsTrack");
[...brands.children].forEach((img) => {
  const copy = img.cloneNode();
  copy.alt = "";
  brands.append(copy);
});

// Floating button on phones: after the hero, hidden while the form is on screen
const floatCta = $("floatCta");
let applyInView = false;
let joinInView = false; // the closing section has its own button
const toggleFloat = () => floatCta.classList.toggle("show", !applyInView && !joinInView && window.scrollY > 500);
new IntersectionObserver((e) => {
  applyInView = e[0].isIntersecting;
  toggleFloat();
  if (applyInView) pixel("track", "ViewContent", { content_name: "apply_form" });
}).observe($("apply"));
new IntersectionObserver((e) => {
  joinInView = e[0].isIntersecting;
  toggleFloat();
}).observe($("join"));
window.addEventListener("scroll", toggleFloat, { passive: true });


// ---------- Application form -> booking ----------
const params = new URLSearchParams(location.search);
const utm = {};
["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach((k) => {
  if (params.get(k)) utm[k] = params.get(k);
});
// Keep the ad details if the visitor reloads or returns in the same tab
try {
  if (Object.keys(utm).length) sessionStorage.setItem("grind_utm", JSON.stringify(utm));
  else Object.assign(utm, JSON.parse(sessionStorage.getItem("grind_utm") || "{}"));
} catch {}

let leadPhone = "";
let leadEventId = ""; // one id for this lead: the Pixel and the GOS server send the same one, so Meta counts each event once
const cookie = (name) => (document.cookie.split("; ").find((c) => c.startsWith(name + "=")) || "").split("=").slice(1).join("=");
const form = $("leadForm");
form.addEventListener("focusin", () => track("form_start"), { once: true });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const lead = Object.fromEntries(new FormData(form));
  const eventId = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (CONFIG.leadEndpoint) {
    // text/plain avoids a CORS preflight, so simple webhooks accept it
    fetch(CONFIG.leadEndpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ ...lead, ...utm, eventId, fbp: cookie("_fbp"), fbc: cookie("_fbc"), submittedAt: new Date().toISOString() }),
    }).catch(() => {});
  }

  leadPhone = lead.phone;
  leadEventId = eventId;
  track("generate_lead");
  pixel("track", "Lead", {}, { eventID: eventId });
  if (CONFIG.qualifiedSales.includes(lead.sales)) pixel("trackCustom", "QualifiedLead", {}, { eventID: eventId });

  openBooking(lead);
});

function openBooking(lead) {
  const salesLabel = form.elements.sales.selectedOptions[0].textContent;
  const note = `Brand: ${lead.brand} | ${lead.link} | ${lead.niche} | Sales: ${salesLabel} | Problem: ${lead.problem} | WhatsApp: ${lead.phone}`;
  const url = new URL(CONFIG.calendlyUrl);
  url.searchParams.set("name", lead.name);
  if (recall("grind_email")) url.searchParams.set("email", recall("grind_email"));
  url.searchParams.set("a1", note);
  url.searchParams.set("primary_color", "0077b6");
  Object.entries(utm).forEach(([k, v]) => k.startsWith("utm_") && url.searchParams.set(k, v));

  form.hidden = true;
  $("booking").hidden = false;
  $("calendlyLink").href = url.href;
  $("apply").scrollIntoView();

  const init = () => Calendly.initInlineWidget({ url: url.href, parentElement: $("calendlyBox") });
  if (window.Calendly) return init();
  addScript("https://assets.calendly.com/assets/external/widget.js").onload = init;
}

window.addEventListener("message", (e) => {
  if (e.origin !== "https://calendly.com" || e.data?.event !== "calendly.event_scheduled") return;
  $("bookingNote").textContent = document.documentElement.lang === "ar" ? "تم الحجز. هتلاقي تفاصيل الميعاد على إيميلك." : "Booked. You’ll find the details in your email.";
  if (CONFIG.leadEndpoint && leadPhone) {
    fetch(CONFIG.leadEndpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ type: "booked", phone: leadPhone }),
    }).catch(() => {});
  }
  track("meeting_booked");
  pixel("track", "Schedule", {}, leadEventId ? { eventID: leadEventId } : undefined);
});

// ---------- Testimonials ----------
const reviews = $("reviews");
new IntersectionObserver((entries, observer) => {
  if (!entries[0].isIntersecting) return;
  observer.disconnect();
  addScript("https://www.instagram.com/embed.js");
}, { rootMargin: "800px 0px" }).observe(document.getElementById("how"));

const videoItem = reviews.querySelector(".video-item");
const video = videoItem.querySelector("video");
videoItem.querySelector(".play-btn").addEventListener("click", () => video.play());
video.addEventListener("play", () => videoItem.classList.add("playing"));
video.addEventListener("play", () => track("testimonial_video_play"), { once: true });

// Slides on its own, pauses while someone is interacting
let pausedUntil = 0;
let reviewsInView = false;
["pointerdown", "touchstart", "wheel", "mousemove"].forEach((ev) =>
  reviews.addEventListener(ev, () => (pausedUntil = Date.now() + 8000), { passive: true })
);
new IntersectionObserver((e) => (reviewsInView = e[0].isIntersecting), { threshold: 0.3 }).observe(reviews);
setInterval(() => {
  const busy = document.activeElement?.tagName === "IFRAME" || !video.paused || Date.now() < pausedUntil;
  if (!reviewsInView || document.hidden || busy) return;
  const atEnd = reviews.scrollLeft + reviews.clientWidth >= reviews.scrollWidth - 4;
  reviews.scrollTo({ left: atEnd ? 0 : reviews.scrollLeft + reviews.firstElementChild.offsetWidth + 16 });
}, 3500);

// ---------- Email popup: once per visitor, on arrival ----------
const popup = $("emailPopup");
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

// No popup until there is somewhere to save what people type in it
if (CONFIG.leadEndpoint && !recall("grind_popup_done")) {
  setTimeout(() => {
    // Don't interrupt someone who already started the application
    if (form.hidden || form.contains(document.activeElement)) return;
    popup.showModal();
    track("popup_view");
  }, 1200);
}
popup.addEventListener("close", () => remember("grind_popup_done", "1"));
$("popupClose").addEventListener("click", () => popup.close());
popup.addEventListener("click", (e) => e.target === popup && popup.close()); // click outside
$("popupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const { email, phone } = Object.fromEntries(new FormData(e.target));
  if (!form.elements.phone.value) form.elements.phone.value = phone;
  remember("grind_email", email);
  if (CONFIG.leadEndpoint) {
    fetch(CONFIG.leadEndpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ type: "popup_lead", email, phone, ...utm, submittedAt: new Date().toISOString() }),
    }).catch(() => {});
  }
  track("popup_lead");
  popup.close();
});

// Visit counter for the CRM funnel: a random id per browser, no personal data.
// "engaged" = scrolled past the top, stayed 20 seconds, or clicked a call button.
(() => {
  if (!CONFIG.leadEndpoint) return;
  let vid = "";
  try {
    vid = localStorage.getItem("grind_vid") || crypto.randomUUID();
    localStorage.setItem("grind_vid", vid);
  } catch {
    return;
  }
  const send = (engaged) =>
    fetch(CONFIG.leadEndpoint, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ type: "visit", vid, engaged }) }).catch(() => {});
  send(false);
  let done = false;
  const engage = () => {
    if (done) return;
    done = true;
    send(true);
  };
  addEventListener("scroll", () => scrollY > innerHeight && engage(), { passive: true });
  setTimeout(() => document.visibilityState === "visible" && engage(), 20000);
  document.querySelectorAll("[data-cta]").forEach((a) => a.addEventListener("click", engage));
})();

// The shark video is heavy: fetch it only when the visitor gets close to it
(() => {
  const clip = document.querySelector(".ocean-video");
  clip.muted = true; // required for autoplay
  let near = false;
  const play = () => near && clip.paused && clip.play().catch(() => {});
  new IntersectionObserver((entries) => {
    near = entries[0].isIntersecting;
    if (!near) return clip.pause();
    if (!clip.src) clip.src = clip.dataset.src;
    play();
  }, { rootMargin: "400px 0px" }).observe(clip);
  // Phones that block autoplay (battery saver) allow it after the first touch
  ["touchstart", "click"].forEach((ev) => addEventListener(ev, play, { passive: true }));
  document.addEventListener("visibilitychange", () => !document.hidden && play());
})();
