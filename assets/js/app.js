const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

const Plan = {
  get() {
    try {
      return JSON.parse(sessionStorage.getItem("jashn_plan") || "{}");
    } catch (err) {
      return {};
    }
  },
  set(values) {
    const next = { ...this.get(), ...values };
    try {
      sessionStorage.setItem("jashn_plan", JSON.stringify(next));
    } catch (err) {
      /* private mode */
    }
    return next;
  },
};

// Every page opens at the top
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });

document.addEventListener("DOMContentLoaded", () => {
  expireUnpaid();
  initNav();
  initScrollSpy();
  initReveal();
  initIntro();
  document.querySelectorAll("canvas[data-petals]").forEach(initPetals);
  initCounters();
  initParallax();
  initPasswordTools();
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});

/** Unpaid bookings older than 48 hours released */
function expireUnpaid() {
  const limit = JASHN.rules.holdHours * 3600000;
  Store.bookings().forEach((b) => {
    if (
      b.status === "pending" &&
      b.paid === 0 &&
      Date.now() - new Date(b.createdAt) > limit
    ) {
      Store.updateBooking(
        b.id,
        { status: "expired", by: "Automatic" },
        `Advance not paid within ${JASHN.rules.holdHours} hours, so the date was released`,
      );
    }
  });
}

function param(name) {
  return new URLSearchParams(location.search).get(name);
}

/* ---------- Navigation and login state ---------- */
function initNav() {
  const nav = document.querySelector(".site-nav");
  if (nav) {
    const onScroll = () =>
      nav.classList.toggle("scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const user = Store.user();
  document.querySelectorAll('[data-auth="in"]').forEach((el) => {
    el.hidden = !user;
  });
  document.querySelectorAll('[data-auth="out"]').forEach((el) => {
    el.hidden = !!user;
  });
  if (user) {
    document.querySelectorAll("[data-user-name]").forEach((el) => {
      el.textContent = user.name.split(" ")[0];
    });
    document.querySelectorAll("[data-user-initial]").forEach((el) => {
      el.textContent = user.name.charAt(0).toUpperCase();
    });
  }
  initNavSpy();
  document.querySelectorAll("[data-logout]").forEach((btn) =>
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      localStorage.removeItem("jashn_user");
      sessionStorage.setItem("jashn_toast", "You're logged out. See you soon.");
      location.href = "index.html";
    }),
  );

  const msg = sessionStorage.getItem("jashn_toast");
  if (msg) {
    sessionStorage.removeItem("jashn_toast");
    setTimeout(() => toast(msg, "success"), 400);
  }
}

/**the gold underline follows the section */
function initNavSpy() {
  const links = {
    events: document.querySelector(
      '.site-nav .nav-link[href="index.html#events"]',
    ),
    venues: document.querySelector('.site-nav .nav-link[href="venues.html"]'),
    gallery: document.querySelector(
      '.site-nav .nav-link[href="index.html#gallery"]',
    ),
  };
  const home = document.querySelector('.site-nav .nav-link[href="index.html"]');
  const sections = Object.keys(links)
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!home || !home.classList.contains("active") || !sections.length) return;

  const all = [home, ...Object.values(links)].filter(Boolean);
  function update() {
    const line = innerHeight * 0.4;
    let current = null;
    sections.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = sec.id;
    });
    const active = current ? links[current] : home;
    all.forEach((a) => {
      a.classList.toggle("active", a === active);
      if (a === active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function initScrollSpy() {
  const sections = {
    events: "events",
    venues: "venues",
    how: "",
    gallery: "gallery",
  };
  const targets = Object.keys(sections)
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!targets.length || !document.querySelector('[data-nav="home"]')) return;
  const links = document.querySelectorAll(".site-nav [data-nav]");
  const setActive = (key) =>
    links.forEach((a) => {
      const on = a.dataset.nav === key;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  const update = () => {
    const line = innerHeight * 0.35;
    let current = "home";
    targets.forEach((sec) => {
      if (sec.getBoundingClientRect().top <= line) current = sections[sec.id];
    });
    setActive(current);
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function requireLogin() {
  const user = Store.user();
  if (!user) {
    sessionStorage.setItem(
      "jashn_after_login",
      location.pathname.split("/").pop() + location.search,
    );
    sessionStorage.setItem("jashn_toast", "Log in to continue.");
    location.href = "login.html";
  }
  return user;
}

/* ---------- Elements fade and rise ---------- */
function initReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window) || reduceMotion) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
  );
  items.forEach((el) => io.observe(el));
}

function revealNew(container) {
  container
    .querySelectorAll("[data-reveal]:not(.is-visible)")
    .forEach((el, i) => {
      el.style.setProperty("--i", i % 8);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => el.classList.add("is-visible")),
      );
    });
}

/* ---------- Home intro ---------- */
function initIntro() {
  const intro = document.querySelector(".intro");
  if (!intro) return;
  if (sessionStorage.getItem("jashn_intro") || reduceMotion) {
    intro.classList.add("done");
    return;
  }
  sessionStorage.setItem("jashn_intro", "1");
  document.body.style.overflow = "hidden";
  const open = () => {
    intro.classList.add("open");
    document.body.style.overflow = "";
    setTimeout(() => intro.classList.add("done"), 1500);
  };
  const timer = setTimeout(open, 2300);
  intro.addEventListener(
    "click",
    () => {
      clearTimeout(timer);
      open();
    },
    { once: true },
  );
}

/* ---------- Rose petals ---------- */
function initPetals(canvas) {
  if (reduceMotion) return;
  const ctx = canvas.getContext("2d");
  const colours = ["#F3B7C3", "#E88AA0", "#F7D3DA", "#EED9A2", "#D9667F"];
  let petals = [];
  let w, h;

  function resize() {
    w = canvas.width = canvas.offsetWidth * devicePixelRatio;
    h = canvas.height = canvas.offsetHeight * devicePixelRatio;
    const count = Math.min(38, Math.round(canvas.offsetWidth / 36));
    petals = Array.from({ length: count }, () => newPetal(true));
  }
  function newPetal(anywhere) {
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -20,
      size: (6 + Math.random() * 9) * devicePixelRatio,
      speed: (0.4 + Math.random() * 0.9) * devicePixelRatio,
      drift: Math.random() * 2 * Math.PI,
      spin: Math.random() * Math.PI,
      colour: colours[Math.floor(Math.random() * colours.length)],
    };
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    petals.forEach((p, i) => {
      p.y += p.speed;
      p.drift += 0.012;
      p.spin += 0.02;
      p.x += Math.sin(p.drift) * 0.6 * devicePixelRatio;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.scale(1, Math.abs(Math.cos(p.spin)) * 0.6 + 0.4);
      ctx.fillStyle = p.colour;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size, -p.size, p.size * 0.8, p.size * 0.6, 0, p.size);
      ctx.bezierCurveTo(
        -p.size * 0.8,
        p.size * 0.6,
        -p.size,
        -p.size,
        0,
        -p.size,
      );
      ctx.fill();
      ctx.restore();
      if (p.y > h + 20) petals[i] = newPetal(false);
    });
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener("resize", resize);
  frame();
}

/* ---------- Numbers that count up when they appear ---------- */
function initCounters() {
  const els = document.querySelectorAll("[data-count]");
  if (!els.length) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        const decimals = (el.dataset.count.split(".")[1] || "").length;
        const suffix = el.dataset.suffix || "";
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / 1600);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent =
            (target * eased).toLocaleString("en-US", {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            }) + suffix;
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        io.unobserve(el);
      }),
    { threshold: 0.5 },
  );
  els.forEach((el) => io.observe(el));
}

/* ---------- Background photo ---------- */
function initParallax() {
  const els = document.querySelectorAll("[data-parallax]");
  if (!els.length || reduceMotion) return;
  const update = () =>
    els.forEach((el) => {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > innerHeight + 200) return;
      const offset = Math.max(
        -80,
        Math.min(80, (rect.top + rect.height / 2 - innerHeight / 2) * -0.15),
      );
      el.style.setProperty("--parallax", offset + "px");
    });
  update();
  window.addEventListener("scroll", update, { passive: true });
}

/* ---------- pop-up messages ---------- */
function toast(message, type = "") {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = "toast-msg " + type;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add("hide");
    setTimeout(() => el.remove(), 400);
  }, 3600);
}

/* ---------- Confetti burst for celebrations ---------- */
function confetti() {
  if (reduceMotion) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const colours = [
    "#C59A43",
    "#EED9A2",
    "#7A1533",
    "#C2185B",
    "#F3B7C3",
    "#66792A",
  ];
  const bits = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2,
    y: innerHeight * 0.38,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 15 - 4,
    size: 5 + Math.random() * 7,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3,
    colour: colours[Math.floor(Math.random() * colours.length)],
  }));
  const start = performance.now();
  (function frame(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    bits.forEach((b) => {
      b.vy += 0.35;
      b.vx *= 0.99;
      b.x += b.vx;
      b.y += b.vy;
      b.rot += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.colour;
      ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      ctx.restore();
    });
    if (now - start < 3200) requestAnimationFrame(frame);
    else canvas.remove();
  })(start);
}

/* ---------- Form checks ---------- */
function checkFields(container) {
  let ok = true;
  container.querySelectorAll("input, select, textarea").forEach((field) => {
    if (field.dataset.match) {
      const other = document.querySelector(field.dataset.match);
      field.setCustomValidity(field.value === other.value ? "" : "mismatch");
    }
    if (!field.checkValidity()) ok = false;
  });
  container.classList.add("was-validated");
  if (!ok) {
    const first = container.querySelector(":invalid");
    if (first) first.focus();
  }
  return ok;
}

/* ---------- Password ---------- */
function initPasswordTools() {
  const eye =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeOff =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  document
    .querySelectorAll('input[type="password"]:not([data-no-eye])')
    .forEach((input) => {
      if (input.parentElement.classList.contains("pw-wrap")) return; // already has one
      const wrap = document.createElement("div");
      wrap.className = "pw-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pw-eye";
      btn.innerHTML = eye;
      btn.setAttribute("aria-label", "Show password");
      btn.setAttribute("aria-pressed", "false");
      wrap.appendChild(btn);
      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.innerHTML = show ? eyeOff : eye;
        btn.setAttribute(
          "aria-label",
          show ? "Hide password" : "Show password",
        );
        btn.setAttribute("aria-pressed", String(show));
        input.focus();
      });

      input.form?.addEventListener("reset", () => {
        input.type = "password";
        btn.innerHTML = eye;
        btn.setAttribute("aria-pressed", "false");
      });
    });
  document.querySelectorAll("[data-strength]").forEach((input) => {
    const meter = document.querySelector(input.dataset.strength);
    const labels = ["", "Weak", "Fair", "Good", "Strong"];
    input.addEventListener("input", () => {
      const v = input.value;
      let level = 0;
      if (v.length >= 8) level++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) level++;
      if (/\d/.test(v)) level++;
      if (/[^A-Za-z0-9]/.test(v)) level++;
      meter.dataset.level = v ? Math.max(1, level) : 0;
      meter.querySelector("small").textContent = v
        ? labels[Math.max(1, level)]
        : "";
    });
  });
}

/* ---------- Gallery lightbox ---------- */
function openLightbox(images, index) {
  let box = document.querySelector(".lightbox");
  if (!box) {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Photo viewer");
    box.innerHTML =
      '<img alt=""><button class="lb-close" aria-label="Close">×</button>' +
      '<button class="lb-prev" aria-label="Previous photo">‹</button><button class="lb-next" aria-label="Next photo">›</button>';
    document.body.appendChild(box);
  }
  const img = box.querySelector("img");
  const show = (i) => {
    index = (i + images.length) % images.length;
    img.src = images[index];
  };
  const close = () => {
    box.classList.remove("show");
    document.removeEventListener("keydown", keys);
  };
  const keys = (e) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
  };
  box.querySelector(".lb-close").onclick = close;
  box.querySelector(".lb-prev").onclick = () => show(index - 1);
  box.querySelector(".lb-next").onclick = () => show(index + 1);
  box.onclick = (e) => {
    if (e.target === box) close();
  };
  document.addEventListener("keydown", keys);
  show(index);
  box.classList.add("show");
  box.querySelector(".lb-close").focus();
}

/** Small reusable bits of HTML */
const html = {
  stars: (n) => "★".repeat(Math.round(n)),
  status: (s) =>
    `<span class="status status-${s}">${{ pending: "Awaiting payment", advance_paid: "Advance paid", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", expired: "Expired" }[s] || s}</span>`,
  esc: (text) =>
    String(text).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
};

document.addEventListener("DOMContentLoaded", () => {
  const first = new Date();
  first.setDate(first.getDate() + JASHN.rules.minNoticeDays);
  const last = new Date();
  last.setDate(last.getDate() + JASHN.rules.maxAheadDays);
  document.querySelectorAll("[data-min-date]").forEach((input) => {
    input.min = isoDate(first);
    input.max = isoDate(last);
  });
});

/** One venue card */
function venueCardHTML(v, i = 0, date = "") {
  const second = v.setups[1] || v.setups[0];
  const slots = date
    ? `<div class="slot-tags">${["lunch", "dinner"]
        .map((s) => {
          const free = slotFree(v.id, date, s);
          return `<span class="slot-tag ${free ? "free" : "taken"}">${s === "lunch" ? "Lunch" : "Dinner"} ${free ? "free" : "taken"}</span>`;
        })
        .join("")}</div>`
    : "";
  return `<a class="venue-card" href="venue.html?id=${v.id}${date ? "&date=" + date : ""}" style="--i:${i}">
        <div class="venue-card-media">
            <span class="venue-badge">${html.esc(v.kind)}</span>
            <img class="img-cover" src="${v.setups[0].img}" alt="${html.esc(v.name)}, ${html.esc(v.setups[0].name)}" loading="lazy">
            <img class="img-cover" src="${second.img}" alt="" loading="lazy">
        </div>
        <div class="venue-card-body">
            <div class="d-flex justify-content-between align-items-baseline gap-2">
                <h3>${html.esc(v.name)}</h3><span class="rating">★ ${v.rating}</span>
            </div>
            <div class="venue-meta"><span>${html.esc(v.area)}</span><span>${v.minGuests} to ${v.capacity} guests</span></div>
            <div class="mt-1">From <span class="from-price">${money(v.basePrice)}</span> a slot</div>
            ${slots}
        </div>
    </a>`;
}

/* ---------- Horizontal scroll ---------- */
function initHScroll() {
  document.querySelectorAll("[data-hscroll]").forEach((track) => {
    if (track.dataset.ready) return;
    track.dataset.ready = "1";
    const sel = "#" + track.id;
    const prev = document.querySelector(`[data-hs-prev="${sel}"]`);
    const next = document.querySelector(`[data-hs-next="${sel}"]`);
    const bar = document.querySelector(`[data-hs-progress="${sel}"] span`);
    const step = () => (track.firstElementChild?.offsetWidth || 300) + 24;

    prev?.addEventListener("click", () =>
      track.scrollBy({ left: -step(), behavior: "smooth" }),
    );
    next?.addEventListener("click", () =>
      track.scrollBy({ left: step(), behavior: "smooth" }),
    );

    function update() {
      const max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
      if (bar) {
        bar.style.width =
          Math.min(100, (track.clientWidth / track.scrollWidth) * 100) + "%";
        bar.style.marginLeft =
          (max > 0 ? (track.scrollLeft / track.scrollWidth) * 100 : 0) + "%";
      }
    }
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    let startX = 0,
      startScroll = 0,
      dragging = false,
      moved = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startScroll = track.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) {
        moved = true;
        track.classList.add("dragging");
      }
      track.scrollLeft = startScroll - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("dragging");
    });

    track.addEventListener(
      "click",
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      },
      true,
    );
    track.addEventListener("dragstart", (e) => e.preventDefault());
  });
}

function askConfirm({
  title,
  text,
  ok = "Yes",
  cancel = "Go back",
  danger = false,
}) {
  let el = document.getElementById("confirmModal");
  if (!el) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="modal fade" id="confirmModal" tabindex="-1" aria-labelledby="confirmTitle" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered"><div class="modal-content confirm-box">
                <div class="modal-body p-4 text-center">
                    <div class="confirm-icon" aria-hidden="true"></div>
                    <h2 class="modal-title mb-2" id="confirmTitle"></h2>
                    <p class="muted mb-4" data-confirm-text></p>
                    <div class="d-flex flex-wrap justify-content-center gap-2">
                        <button class="btn btn-line" type="button" data-confirm-no></button>
                        <button class="btn" type="button" data-confirm-yes></button>
                    </div>
                </div>
            </div></div>
        </div>`,
    );
    el = document.getElementById("confirmModal");
  }
  el.querySelector("#confirmTitle").textContent = title;
  el.querySelector("[data-confirm-text]").textContent = text;
  el.querySelector(".confirm-icon").textContent = danger ? "!" : "?";
  el.querySelector(".confirm-icon").classList.toggle("danger", danger);
  const yes = el.querySelector("[data-confirm-yes]");
  const no = el.querySelector("[data-confirm-no]");
  yes.textContent = ok;
  yes.className = "btn " + (danger ? "btn-danger-soft" : "btn-maroon");
  no.textContent = cancel;
  const modal = bootstrap.Modal.getOrCreateInstance(el);
  return new Promise((resolve) => {
    let answer = false;
    yes.onclick = () => {
      answer = true;
      modal.hide();
    };
    no.onclick = () => modal.hide();
    el.addEventListener("hidden.bs.modal", () => resolve(answer), {
      once: true,
    });
    modal.show();
    el.addEventListener("shown.bs.modal", () => no.focus(), { once: true });
  });
}

function siteIsLocal() {
  return (
    location.protocol === "file:" ||
    ["127.0.0.1", "localhost", "::1"].includes(location.hostname)
  );
}
