document.addEventListener("DOMContentLoaded", () => {
  const venue = venueById(param("id")) || JASHN.venues[0];
  document.title = venue.name + " | Jashn";
  let setupIndex = 0;

  // ---
  const fill = (key, value) =>
    document.querySelectorAll(`[data-v="${key}"]`).forEach((el) => {
      el.innerHTML = value;
    });
  fill("name", html.esc(venue.name));
  fill("kind", html.esc(venue.kind));
  fill("area", html.esc(venue.area));
  fill("rating", "★ " + venue.rating);
  fill("reviews", `from ${venue.reviewCount} reviews`);
  fill("tagline", html.esc(venue.tagline));
  fill("guests", `${venue.minGuests} to ${venue.capacity}`);
  fill("weekday", money(venue.basePrice));
  fill("weekend", money(venue.basePrice * (1 + venue.weekendPercent / 100)));
  fill("description", html.esc(venue.description));
  fill(
    "features",
    venue.features.map((f) => `<li>${html.esc(f)}</li>`).join(""),
  );

  let chosen = venue.events.includes(param("event"))
    ? param("event")
    : venue.events.includes(Plan.get().event)
      ? Plan.get().event
      : "";
  const paintChips = () =>
    document.querySelectorAll('[data-v="events"] [data-event]').forEach((b) => {
      b.classList.toggle("active", b.dataset.event === chosen);
      b.setAttribute("aria-pressed", b.dataset.event === chosen);
    });
  fill(
    "events",
    venue.events
      .map(
        (s) =>
          `<button type="button" class="chip" data-event="${s}" aria-pressed="false">${eventBySlug(s).name}</button>`,
      )
      .join(""),
  );
  paintChips();
  document.querySelectorAll('[data-v="events"]').forEach((box) =>
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-event]");
      if (!b) return;
      chosen = b.dataset.event;
      Plan.set({ event: chosen });
      paintChips();
    }),
  );

  // ---- Setup viewer ----
  const viewer = document.querySelector("[data-viewer]");
  const thumbs = document.querySelector("[data-thumbs]");
  viewer.insertAdjacentHTML(
    "afterbegin",
    venue.setups
      .map(
        (s, i) =>
          `<img class="img-cover${i === 0 ? " active" : ""}" src="${s.img}" alt="${html.esc(venue.name)}, ${html.esc(s.name)} setup">`,
      )
      .join(""),
  );
  thumbs.innerHTML = venue.setups
    .map(
      (s, i) => `
        <button type="button" class="thumb${i === 0 ? " active" : ""}" role="tab" aria-selected="${i === 0}" data-i="${i}">
            <div class="t-img"><img class="img-cover" src="${s.img}" alt="" loading="lazy"></div>
            <small>${html.esc(s.name)}<br><em>${s.price ? "+" + money(s.price) : "Included"}</em></small>
        </button>`,
    )
    .join("");

  function showSetup(i) {
    setupIndex = i;
    viewer
      .querySelectorAll("img")
      .forEach((img, k) => img.classList.toggle("active", k === i));
    thumbs.querySelectorAll(".thumb").forEach((t, k) => {
      t.classList.toggle("active", k === i);
      t.setAttribute("aria-selected", k === i);
    });
    const s = venue.setups[i];
    document.querySelector("[data-setup-name]").textContent = s.name;
    document.querySelector("[data-setup-desc]").textContent =
      s.desc + (s.price ? `, +${money(s.price)}` : ", included");
    document.querySelector("[data-viewer-count]").textContent =
      `${i + 1} / ${venue.setups.length}`;
  }
  thumbs.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (t) showSetup(Number(t.dataset.i));
  });

  thumbs.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next =
        (setupIndex + (e.key === "ArrowRight" ? 1 : -1) + venue.setups.length) %
        venue.setups.length;
      showSetup(next);
      thumbs.querySelectorAll(".thumb")[next].focus();
    }
  });

  viewer.addEventListener("click", () =>
    openLightbox(
      venue.setups.map((s) => s.img),
      setupIndex,
    ),
  );
  showSetup(0);

  const panel = document.querySelector("[data-day-panel]");
  createCalendar(
    document.querySelector("[data-calendar]"),
    venue,
    (iso) => {
      const lunch = slotFree(venue.id, iso, "lunch");
      const dinner = slotFree(venue.id, iso, "dinner");
      const price = venuePriceOn(venue, iso);
      panel.innerHTML = `<div class="day-panel">
            <div class="d-flex justify-content-between flex-wrap gap-2">
                <strong>${niceDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong>
                <span class="from-price">${money(price)}${isWeekend(iso) ? ' <small class="muted fw-normal">weekend rate</small>' : ""}</span>
            </div>
            <div class="slot-choice">
                <button type="button" class="slot-btn" data-slot="lunch" ${lunch ? "" : "disabled"}><strong>Lunch</strong><small>12 to 4 pm, ${lunch ? "free" : "taken"}</small></button>
                <button type="button" class="slot-btn" data-slot="dinner" ${dinner ? "" : "disabled"}><strong>Dinner</strong><small>7 to 11 pm, ${dinner ? "free" : "taken"}</small></button>
            </div>
            <a class="btn btn-maroon w-100 mt-3 disabled" data-book aria-disabled="true">Choose lunch or dinner</a>
        </div>`;
      const book = panel.querySelector("[data-book]");
      panel.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) =>
        btn.addEventListener("click", () => {
          panel
            .querySelectorAll(".slot-btn")
            .forEach((b) => b.classList.toggle("on", b === btn));
          book.classList.remove("disabled");
          book.removeAttribute("aria-disabled");
          book.textContent = `Book ${btn.dataset.slot} with ${venue.setups[setupIndex].name}`;
          book.href =
            `booking.html?venue=${venue.id}&date=${iso}&slot=${btn.dataset.slot}&setup=${venue.setups[setupIndex].id}` +
            (chosen ? `&event=${chosen}` : "");
        }),
      );
    },
    param("date") || "",
  );

  const sample = [
    [
      "Rabia S.",
      5,
      "Everything looked exactly like the setup photos. The staff handled the rukhsati timing perfectly.",
    ],
    [
      "Faisal M.",
      5,
      "Food service was quick even with all our guests, and parking was never a problem.",
    ],
    [
      "Komal A.",
      4,
      "Beautiful decor and lighting. Booking a viewing first helped us choose the right setup.",
    ],
  ];
  document.querySelector("[data-reviews]").innerHTML = sample
    .map(
      ([name, stars, text], i) => `
        <div class="col-md-4" data-reveal style="--i:${i}"><div class="review-card">
            <span class="rating">${html.stars(stars)}</span>
            <p class="serif-italic fs-5 my-2">“${text}”</p>
            <small class="muted fw-bold">${name}</small>
        </div></div>`,
    )
    .join("");

  document.querySelector("[data-similar]").innerHTML = JASHN.venues
    .filter((v) => v.id !== venue.id)
    .map((v, i) => venueCardHTML(v, i))
    .join("");
  initHScroll();
  initReveal();

  // ---- Book a viewing ----
  const visitForm = document.querySelector("[data-visit-form]");
  const visitDate = visitForm.querySelector("[data-visit-date]");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const later = new Date();
  later.setDate(later.getDate() + 60);
  visitDate.min = isoDate(tomorrow);
  visitDate.max = isoDate(later);
  const user = Store.user();
  if (user) {
    visitForm.vName.value = user.name;
    visitForm.vPhone.value = user.phone;
  }
  visitForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(visitForm)) return;
    const visits = Store.get("visits", []);
    visits.push({
      venueId: venue.id,
      name: visitForm.vName.value,
      phone: visitForm.vPhone.value,
      date: visitDate.value,
      time: visitForm.vTime.value,
    });
    Store.set("visits", visits);
    bootstrap.Modal.getInstance(document.getElementById("visitModal")).hide();
    toast(
      `Viewing requested for ${niceDate(visitDate.value)}. We'll call ${visitForm.vPhone.value} to confirm.`,
      "success",
    );
    visitForm.reset();
    visitForm.classList.remove("was-validated");
  });
});
