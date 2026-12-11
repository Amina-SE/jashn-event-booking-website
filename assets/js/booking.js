document.addEventListener("DOMContentLoaded", () => {
  const venue = venueById(param("venue")) || JASHN.venues[0];
  const form = document.querySelector("[data-booking]");
  const steps = [...form.querySelectorAll(".wizard-step")];
  const bar = [...document.querySelectorAll("[data-steps] li")];
  const nextBtn = form.querySelector("[data-next]");
  const backBtn = form.querySelector("[data-back]");
  let step = 0;

  document.title = "Book " + venue.name + " | Jashn";
  document.querySelector("[data-venue-name]").textContent = venue.name;
  document.querySelector("[data-venue-img]").src = venue.setups[0].img;
  const link = document.querySelector("[data-venue-link]");
  link.textContent = venue.name;
  link.href = "venue.html?id=" + venue.id;

  form.event.innerHTML = venue.events
    .map((s) => `<option value="${s}">${eventBySlug(s).name}</option>`)
    .join("");
  form.guests.min = venue.minGuests;
  form.guests.max = venue.capacity;
  form.guests.value = Math.min(venue.capacity, Math.max(venue.minGuests, 200));
  document.querySelector("[data-guest-hint]").textContent =
    `${venue.minGuests} to ${venue.capacity}`;

  document.querySelector("[data-setups]").innerHTML = venue.setups
    .map(
      (s, i) => `
        <div class="col-md-6">
            <input class="btn-check" type="radio" name="setup" id="setup-${s.id}" value="${s.id}" ${i === 0 ? "checked" : ""}>
            <label class="option" for="setup-${s.id}">
                <div class="option-img"><img class="img-cover" src="${s.img}" alt="" loading="lazy"></div>
                <span class="option-title d-block">${html.esc(s.name)}</span>
                <span class="small muted d-block">${html.esc(s.desc)}</span>
                <span class="option-price">${s.price ? "+" + money(s.price) : "Included"}</span>
            </label>
        </div>`,
    )
    .join("");

  document.querySelector("[data-menus]").innerHTML = JASHN.menus
    .map(
      (m) => `
        <div class="col-md-6">
            <input class="btn-check" type="radio" name="menu" id="menu-${m.id}" value="${m.id}" ${m.id === 2 ? "checked" : ""}>
            <label class="option" for="menu-${m.id}">
                <span class="d-flex justify-content-between gap-2 pe-4"><span class="option-title">${m.name}</span>
                <span class="option-price">${m.perHead ? money(m.perHead) + " a head" : "Free"}</span></span>
                <span class="small muted d-block mt-1">${m.items}</span>
            </label>
        </div>`,
    )
    .join("");

  document.querySelector("[data-services]").innerHTML = JASHN.services
    .map(
      (s) => `
        <div class="col-md-6">
            <input class="btn-check" type="checkbox" name="services" id="svc-${s.id}" value="${s.id}">
            <label class="option" for="svc-${s.id}">
                <span class="d-flex justify-content-between gap-2 pe-4"><span class="option-title">${s.name}</span><span class="option-price">${money(s.price)}</span></span>
                <span class="small muted d-block mt-1">${s.desc}</span>
            </label>
        </div>`,
    )
    .join("");

  const draft = JSON.parse(sessionStorage.getItem("jashn_draft") || "null");
  const usedDraft = !!(draft && draft.venue === venue.id);
  if (usedDraft) {
    Object.entries(draft.values).forEach(([k, v]) => {
      if (k === "services")
        v.forEach((id) => {
          const c = form.querySelector(`#svc-${id}`);
          if (c) c.checked = true;
        });
      else if (form[k] instanceof RadioNodeList) {
        const r = form.querySelector(`[name="${k}"][value="${v}"]`);
        if (r) r.checked = true;
      } else if (form[k]) form[k].value = v;
    });
    sessionStorage.removeItem("jashn_draft");
  } else {
    if (param("date")) form.date.value = param("date");
    if (param("slot"))
      form.querySelector(`#slot-${param("slot")}`).checked = true;
    if (param("setup")) {
      const s = form.querySelector(`#setup-${param("setup")}`);
      if (s) s.checked = true;
    }
    if (venue.events.includes(param("event")))
      form.event.value = param("event");
  }

  const earlier = Plan.get();
  if (!usedDraft && !param("event") && venue.events.includes(earlier.event))
    form.event.value = earlier.event;
  if (!form.eventTitle.value && earlier.title)
    form.eventTitle.value = earlier.title;
  if (!usedDraft) {
    const g = Number(param("guests")) || Number(earlier.guests);
    if (g)
      form.guests.value = Math.max(
        venue.minGuests,
        Math.min(venue.capacity, g),
      );
  }

  form.querySelectorAll("[data-step-btn]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const v = (Number(form.guests.value) || 0) + Number(btn.dataset.stepBtn);
      form.guests.value = Math.max(
        venue.minGuests,
        Math.min(venue.capacity, v),
      );
      update();
    }),
  );

  const values = () => ({
    eventTitle: form.eventTitle.value.trim(),
    event: form.event.value,
    date: form.date.value,
    slot: form.querySelector('[name="slot"]:checked')?.value,
    guests: Number(form.guests.value) || 0,
    setup: Number(form.querySelector('[name="setup"]:checked').value),
    menu: Number(form.querySelector('[name="menu"]:checked').value),
    services: [...form.querySelectorAll('[name="services"]:checked')].map((c) =>
      Number(c.value),
    ),
    notes: form.notes.value.trim(),
  });

  const availability = form.querySelector("[data-availability]");
  function checkSlot() {
    const v = values();
    form.date.setCustomValidity("");
    availability.className = "availability";
    if (!v.date || !v.slot || !form.date.checkValidity()) return true;
    const pretty = niceDate(v.date, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    if (sampleClosed(venue.id, v.date)) {
      availability.classList.add("bad");
      availability.textContent = `${venue.name} is closed on ${pretty}. Please pick another date.`;
      form.date.setCustomValidity("closed");
      return false;
    }
    if (!slotFree(venue.id, v.date, v.slot)) {
      const other = v.slot === "lunch" ? "dinner" : "lunch";
      availability.classList.add("bad");
      availability.textContent =
        `${cap(v.slot)} on ${pretty} is already booked. ` +
        (slotFree(venue.id, v.date, other)
          ? `${cap(other)} is still free that day.`
          : "Both slots are taken that day.");
      form.date.setCustomValidity("taken");
      return false;
    }
    availability.classList.add("ok");
    availability.textContent = `${cap(v.slot)} on ${pretty} is free.${isWeekend(v.date) ? " Weekend rate applies." : ""}`;
    return true;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---- price summary ----
  const lines = {};
  document.querySelectorAll("[data-line]").forEach((el) => {
    lines[el.dataset.line] = el;
  });
  function setLine(name, value) {
    const text = money(value);
    if (lines[name].textContent !== text) {
      lines[name].textContent = text;
      lines[name].classList.remove("bump");
      void lines[name].offsetWidth;
      lines[name].classList.add("bump");
    }
  }
  function update() {
    const v = values();
    Plan.set({
      event: v.event,
      guests: v.guests,
      title: (form.eventTitle.value || "").trim(),
    });
    const offers = offerFor(venue.id, v.date);
    const p = applyDiscount(
      calculatePrice(venue, v.date, v.setup, v.menu, v.guests, v.services),
      offers.best ? offers.best.percent : 0,
    );
    p.offer = offers.best;
    setLine("venue", p.venuePrice);
    setLine("setup", p.setup.price);
    setLine("catering", p.catering);
    setLine("services", p.servicesTotal);
    setLine("tax", p.tax);
    setLine("total", p.total);
    setLine("advance", p.advance);
    // The offer
    const row = document.querySelector("[data-discount-row]");
    row.hidden = !p.discount;
    if (p.discount) {
      document.querySelector("[data-discount-label]").textContent =
        `${p.offer.label} (${p.offer.percent}% off)`;
      lines.discount.textContent = "−" + money(p.discount);
    }
    document.querySelector("[data-offer-list]").innerHTML = Object.values(
      JASHN.offers,
    )
      .map((o) => {
        const state =
          offers.best && offers.best.key === o.key
            ? "on"
            : offers.eligible.some((e) => e.key === o.key)
              ? "also"
              : "";
        const tag =
          state === "on"
            ? "<small>Applied to this booking</small>"
            : state === "also"
              ? "<small>You qualify, but the best offer is applied</small>"
              : "";
        return `<li class="${state}"><span><strong>${o.label}</strong>. ${o.text}${tag}</span></li>`;
      })
      .join("");
    document.querySelector('[data-label="setup"]').textContent =
      "Setup: " + p.setup.name;
    document.querySelector('[data-label="menu"]').textContent =
      `${p.menu.name}, ${v.guests} guests`;
    document.querySelector("[data-sum-when]").textContent = v.date
      ? `${niceDate(v.date)}, ${v.slot || ""}`
      : "Pick a date to see the venue price.";
    checkSlot();
    return p;
  }
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();

  function goTo(n) {
    steps[step].classList.remove("active");
    step = n;
    steps[step].classList.add("active");
    bar.forEach((li, i) => {
      li.classList.toggle("done", i < step);
      li.classList.toggle("current", i === step);
    });
    backBtn.hidden = step === 0;
    nextBtn.textContent =
      step === steps.length - 1 ? "Confirm booking" : "Continue";
    if (step === 3) fillReview();
    window.scrollTo({
      top: form.getBoundingClientRect().top + scrollY - 160,
      behavior: "smooth",
    });
  }
  backBtn.addEventListener("click", () => goTo(step - 1));
  nextBtn.addEventListener("click", () => {
    if (step === 0 && !checkSlot()) {
      checkFields(steps[0]);
      return;
    }
    if (!checkFields(steps[step])) return;
    if (step < steps.length - 1) goTo(step + 1);
    else confirmBooking();
  });

  function fillReview() {
    const v = values();
    const p = update();
    document.querySelector("[data-review]").innerHTML = `
            <dl class="lines">
                <div><dt>Event</dt><dd>${html.esc(v.eventTitle)} (${eventBySlug(v.event).name})</dd></div>
                <div><dt>When</dt><dd>${niceDate(v.date)}, ${v.slot === "lunch" ? "lunch, 12 to 4" : "dinner, 7 to 11"}</dd></div>
                <div><dt>Where</dt><dd>${venue.name}</dd></div>
                <div><dt>Guests</dt><dd>${v.guests}</dd></div>
                <div><dt>Setup</dt><dd>${p.setup.name}</dd></div>
                <div><dt>Catering</dt><dd>${p.menu.name}</dd></div>
                <div><dt>Extras</dt><dd class="text-wrap text-end">${p.services.map((s) => s.name).join(", ") || "None"}</dd></div>
                ${p.discount ? `<div class="saving"><dt>${p.offer.label} (${p.offer.percent}% off)</dt><dd>−${money(p.discount)}</dd></div>` : ""}
                <div class="total"><dt>Total</dt><dd>${money(p.total)}</dd></div>
            </dl>`;
  }

  function confirmBooking() {
    const v = values();
    const user = Store.user();
    if (!user) {
      sessionStorage.setItem(
        "jashn_draft",
        JSON.stringify({ venue: venue.id, values: v }),
      );
      requireLogin();
      return;
    }
    if (!slotFree(venue.id, v.date, v.slot)) {
      goTo(0);
      checkSlot();
      return;
    }
    const all = Store.bookings();
    const mine = all.filter((b) => b.userEmail === user.email);
    if (mine.filter((b) => b.status === "pending").length >= 3) {
      toast(
        "You already have 3 unpaid bookings. Pay or cancel one first.",
        "error",
      );
      return;
    }
    const offer = offerFor(venue.id, v.date).best;
    const p = applyDiscount(
      calculatePrice(venue, v.date, v.setup, v.menu, v.guests, v.services),
      offer ? offer.percent : 0,
    );
    const id =
      "JSN-" +
      new Date().getFullYear() +
      "-" +
      String(1000 + all.length + 1).slice(-4) +
      Math.floor(Math.random() * 90 + 10);
    const tasks = [
      ...JASHN.checklist.all,
      ...(JASHN.checklist[v.event] || []),
    ].map(([title, phase], i) => ({ id: i + 1, title, phase, done: false }));
    const now = new Date().toISOString();
    all.push({
      id,
      userEmail: user.email,
      venueId: venue.id,
      title: v.eventTitle,
      event: v.event,
      date: v.date,
      slot: v.slot,
      guests: v.guests,
      setupId: v.setup,
      menuId: v.menu,
      serviceIds: v.services,
      notes: v.notes,
      total: p.total,
      paid: 0,
      refund: 0,
      status: "pending",
      createdAt: now,
      discount: offer
        ? {
            key: offer.key,
            label: offer.label,
            percent: offer.percent,
            amount: p.discount,
          }
        : null,
      log: [
        {
          at: now,
          note: `Booked ${v.slot} on ${niceDate(v.date)} for ${v.guests} guests`,
          from: null,
          to: "pending",
          by: "You",
        },
      ],
      tasks,
      guestList: [],
    });
    Store.saveBookings(all);
    Plan.set({ title: "" });
    location.href = "payment.html?id=" + id;
  }
});
