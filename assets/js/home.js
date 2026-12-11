document.addEventListener("DOMContentLoaded", () => {
  heroSlideshow();
  setupShowcase();
  journeyLine();
  demoCountdown();

  // Featured venues
  const featured = document.querySelector("[data-featured]");
  featured.innerHTML = JASHN.venues.map((v, i) => venueCardHTML(v, i)).join("");
  initHScroll();

  // Testimonials
  const quotes = document.querySelector("[data-quotes]");
  quotes.innerHTML = JASHN.testimonials
    .map(
      (t, i) => `
        <blockquote class="quote${i === 0 ? " active" : ""}">
            <span class="quote-mark" aria-hidden="true">“</span>
            <p>${html.esc(t.text)}</p>
            <footer><strong>${html.esc(t.name)}</strong>, ${html.esc(t.event)}</footer>
        </blockquote>`,
    )
    .join("");
  let q = 0;
  const all = quotes.querySelectorAll(".quote");
  setInterval(() => {
    all[q].classList.remove("active");
    q = (q + 1) % all.length;
    all[q].classList.add("active");
  }, 6000);

  // Gallery
  const gallery = document.querySelector("[data-gallery]");
  gallery.innerHTML = JASHN.gallery
    .map(
      (src, i) =>
        `<button type="button" data-reveal style="--i:${i % 4}" aria-label="Open photo ${i + 1}"><img src="${src}" alt="" loading="lazy"></button>`,
    )
    .join("");
  gallery
    .querySelectorAll("button")
    .forEach((btn, i) =>
      btn.addEventListener("click", () => openLightbox(JASHN.gallery, i)),
    );
  initReveal();
});

function heroSlideshow() {
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".hero-dots button");
  const caption = document.querySelector("[data-hero-caption]");
  let current = 0;
  let timer;
  function show(n) {
    slides[current].classList.remove("active");
    dots[current].classList.remove("active");
    current = (n + slides.length) % slides.length;
    slides[current].classList.add("active");
    dots[current].classList.add("active");
    caption.style.opacity = 0;
    setTimeout(() => {
      caption.textContent = slides[current].dataset.caption;
      caption.style.opacity = 1;
    }, 400);
  }
  const start = () => {
    clearInterval(timer);
    timer = setInterval(() => show(current + 1), 7000);
  };
  dots.forEach((dot, i) =>
    dot.addEventListener("click", () => {
      show(i);
      start();
    }),
  );
  start();
}

function setupShowcase() {
  const box = document.querySelector("[data-showcase]");
  const imgs = box.querySelectorAll(".showcase-img");
  const pills = box.querySelectorAll(".setup-pill");
  const name = box.querySelector("[data-showcase-name]");
  let current = 0;
  let auto;
  function show(i) {
    if (i === current) return;
    imgs[current].classList.remove("active");
    pills[current].classList.remove("active");
    pills[current].setAttribute("aria-selected", "false");
    current = i;
    imgs[i].classList.add("active");
    pills[i].classList.add("active");
    pills[i].setAttribute("aria-selected", "true");
    name.classList.add("swap");
    setTimeout(() => {
      name.textContent = pills[i].dataset.name;
      name.classList.remove("swap");
    }, 300);
  }
  pills.forEach((pill, i) =>
    pill.addEventListener("click", () => {
      clearInterval(auto);
      show(i);
    }),
  );
  auto = setInterval(() => show((current + 1) % imgs.length), 5000);
}

function journeyLine() {
  const journey = document.querySelector("[data-journey]");
  const update = () => {
    const r = journey.getBoundingClientRect();
    const progress = Math.min(
      100,
      Math.max(0, ((innerHeight * 0.6 - r.top) / r.height) * 100),
    );
    journey.style.setProperty("--progress", progress + "%");
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function demoCountdown() {
  const target = Date.now() + ((19 * 24 + 7) * 60 + 42) * 60000;
  const els = {
    d: '[data-cd="d"]',
    h: '[data-cd="h"]',
    m: '[data-cd="m"]',
    s: '[data-cd="s"]',
  };
  Object.keys(els).forEach((k) => {
    els[k] = document.querySelector(els[k]);
  });
  setInterval(() => {
    let left = Math.max(0, target - Date.now()) / 1000;
    const values = {
      d: Math.floor(left / 86400),
      h: Math.floor((left % 86400) / 3600),
      m: Math.floor((left % 3600) / 60),
      s: Math.floor(left % 60),
    };
    Object.entries(values).forEach(([k, v]) => {
      const text = String(v).padStart(2, "0");
      if (els[k].textContent !== text) {
        els[k].textContent = text;
        els[k].classList.remove("tick");
        void els[k].offsetWidth;
        els[k].classList.add("tick");
      }
    });
  }, 1000);
}
