document.addEventListener("DOMContentLoaded", () => {
  const user = requireLogin();
  if (!user) return;
  ensureDemoAccount();

  const listEl = document.querySelector("[data-event-list]");
  const groupColours = [
    "#7A1533",
    "#C59A43",
    "#66792A",
    "#C2185B",
    "#24508A",
    "#A06A00",
  ];
  let filter = "upcoming";
  let current = null;
  let timer = null;

  const today = isoDate(new Date());

  const statusBadge = (b) => {
    if (["cancelled", "expired"].includes(b.status))
      return html.status(b.status);
    const fullyPaid = b.paid >= b.total;
    if (isOverdue(b))
      return '<span class="status status-overdue">Balance overdue</span>';
    if (b.status === "completed" || b.date < today)
      return fullyPaid
        ? html.status("completed")
        : '<span class="status status-pending">Balance unpaid</span>';
    if (fullyPaid && b.status === "advance_paid")
      return '<span class="status status-confirmed">Fully paid</span>';
    return html.status(b.status);
  };
  const groupOf = (b) =>
    ["cancelled", "expired"].includes(b.status)
      ? "cancelled"
      : b.status === "completed" || b.date < today
        ? "past"
        : "upcoming";
  const venueOf = (b) => venueById(b.venueId);
  const setupOf = (b) =>
    venueOf(b).setups.find((s) => s.id === b.setupId) || venueOf(b).setups[0];
  const save = (changes) => {
    current = Store.updateBooking(current.id, changes);
  };

  function bookings() {
    return Store.myBookings().sort((a, b) => a.date.localeCompare(b.date));
  }

  function drawList() {
    const all = bookings();
    document.querySelector("[data-no-events]").hidden = all.length > 0;
    document.querySelector("[data-no-upcoming]").hidden = true;
    document.querySelector("[data-empty-head]").hidden = all.length > 0;
    document.querySelector("[data-dash]").hidden = all.length === 0;

    const counts = { upcoming: 0, past: 0, cancelled: 0 };
    all.forEach((b) => counts[groupOf(b)]++);
    document.querySelectorAll("[data-filter]").forEach((c) => {
      c.innerHTML = `${c.dataset.label} <span class="chip-count">${counts[c.dataset.filter]}</span>`;
    });
    document.querySelector("[data-bell]").hidden = all.length === 0;
    const badge = document.querySelector("[data-bell-count]");
    badge.textContent = counts.upcoming;
    badge.hidden = counts.upcoming === 0;
    const shown = all.filter((b) => groupOf(b) === filter);
    listEl.innerHTML = shown.length
      ? shown
          .map(
            (b) => `
            <button type="button" class="event-tab${current && b.id === current.id ? " active" : ""}" data-id="${b.id}">
                <div class="e-img arch"><img class="img-cover" src="${setupOf(b).img}" alt=""></div>
                <span><strong>${html.esc(b.title)}</strong><small>${niceDate(b.date, { day: "numeric", month: "short", year: "numeric" })}, ${venueOf(b).name}</small><br>${statusBadge(b)}</span>
            </button>`,
          )
          .join("")
      : `<p class="muted small">No ${filter} events.</p>`;
  }
  listEl.addEventListener("click", (e) => {
    const t = e.target.closest("[data-id]");
    if (!t) return;
    open(t.dataset.id);
    const drawer = bootstrap.Offcanvas.getInstance(
      document.getElementById("eventsDrawer"),
    );
    if (drawer) drawer.hide();
    toTop();
  });

  const toTop = () => {
    const head = document.querySelector(".dash-head");
    const target = Math.max(
      0,
      head.getBoundingClientRect().top + window.scrollY - 110,
    );
    if (window.scrollY > target)
      window.scrollTo({ top: target, behavior: "instant" });
  };
  document
    .querySelectorAll('[data-bs-toggle="tab"]')
    .forEach((t) => t.addEventListener("show.bs.tab", toTop));

  let order = [];
  function drawSwitch() {
    order = bookings().filter((b) => groupOf(b) === groupOf(current));
    document.querySelector("[data-back-upcoming]").hidden =
      groupOf(current) === "upcoming";
    const box = document.querySelector("[data-switch]");
    box.hidden = order.length < 2;
    box.querySelector("[data-switch-label]").textContent =
      `${order.findIndex((b) => b.id === current.id) + 1} of ${order.length}`;
  }
  const step = (dir) => {
    toTop();
    const i = order.findIndex((b) => b.id === current.id);
    open(order[(i + dir + order.length) % order.length].id);
  };
  document
    .querySelector("[data-switch-prev]")
    .addEventListener("click", () => step(-1));
  document
    .querySelector("[data-switch-next]")
    .addEventListener("click", () => step(1));
  document.querySelectorAll("[data-filter]").forEach((btn) =>
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      document
        .querySelectorAll("[data-filter]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      drawList();
    }),
  );

  function open(id) {
    current = Store.booking(id);
    if (!current) return;
    filter = groupOf(current);
    document
      .querySelectorAll("[data-filter]")
      .forEach((b) =>
        b.classList.toggle("active", b.dataset.filter === filter),
      );
    history.replaceState(null, "", "dashboard.html?id=" + id);
    drawList();
    drawSwitch();
    drawHeader();
    drawDetails();
    drawOverview();
    drawChecklist();
    drawGuests();
    drawHistory();
    drawClosed();
    startCountdown();
  }

  function drawClosed() {
    const closed = ["cancelled", "expired"].includes(current.status);
    document.querySelector("[data-planning]").hidden = closed;
    document.querySelector("[data-closed-view]").hidden = !closed;
    document.querySelector(".dash-hero").classList.toggle("is-closed", closed);
    if (!closed) return;
    const last = current.log[current.log.length - 1];
    const when = new Date(last.at).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    document.querySelector("[data-closed-title]").textContent =
      current.status === "expired"
        ? "This booking expired"
        : "This booking was cancelled";
    document.querySelector("[data-closed-text]").textContent =
      current.status === "expired"
        ? `The advance wasn't paid within ${JASHN.rules.holdHours} hours, so the date was released on ${when}. Nothing was charged.`
        : `Cancelled on ${when}. ` +
          (current.refund
            ? `${money(current.refund)} is being refunded to your card and should arrive in 5 to 7 working days.`
            : "No refund was due under the cancellation policy.") +
          " The guest list and checklist are no longer needed, so they are hidden.";
    document.querySelector("[data-book-again]").href =
      "venue.html?id=" + current.venueId;
    document.querySelector("[data-closed-history]").innerHTML =
      document.querySelector("[data-history]").innerHTML;
  }
  document
    .querySelector("[data-remove-booking]")
    .addEventListener("click", async () => {
      const sure = await askConfirm({
        title: "Remove this booking?",
        text: `${current.title} and its history will be removed from My events. This can't be undone.`,
        ok: "Remove booking",
        cancel: "Keep it",
        danger: true,
      });
      if (!sure) return;

      Store.set("removed", [
        ...Store.get("removed", []),
        { id: current.id, title: current.title, at: new Date().toISOString() },
      ]);
      Store.saveBookings(Store.bookings().filter((b) => b.id !== current.id));
      toast("Booking removed from My events.", "success");
      const rest = bookings();
      if (rest.length)
        open((rest.find((b) => groupOf(b) === "upcoming") || rest[0]).id);
      else {
        current = null;
        drawList();
      }
    });

  const daysLeft = (b) =>
    Math.round(
      (new Date(b.date + "T00:00:00") - new Date(today + "T00:00:00")) /
        86400000,
    );
  const isOpen = (b) =>
    !["cancelled", "expired", "completed"].includes(b.status) &&
    b.date >= today;

  function drawPayAlert() {
    const box = document.querySelector("[data-pay-alert]");
    const b = current,
      due = balanceDueAt(b),
      balance = b.total - b.paid;
    const daysToDue = (due - new Date()) / 86400000;
    if (!owesBalance(b) || (daysToDue > 7 && !isOverdue(b))) {
      box.innerHTML = "";
      return;
    }
    const fee = lateFeeFor(b);
    const button = `<a class="btn btn-maroon btn-sm" href="payment.html?id=${b.id}">${fee ? "Pay " + money(balance + fee) + " now" : "Pay the balance"}</a>`;
    box.innerHTML = fee
      ? `<div class="pay-alert danger"><div><strong>Balance overdue</strong>The balance of ${money(balance)} was due by ${niceDue(b)}. An event can only go ahead once it is paid in full, and a ${JASHN.rules.lateFeePercent}% late fee (${money(fee)}) now applies.<br>${button}</div></div>`
      : `<div class="pay-alert warn"><div><strong>Balance of ${money(balance)} due by ${niceDue(b)}</strong>An event can only go ahead once it is paid in full. After that time a ${JASHN.rules.lateFeePercent}% late fee applies.<br>${button}</div></div>`;
  }

  function drawDetails() {
    const b = current,
      v = venueOf(b);
    const p = calculatePrice(
      v,
      b.date,
      b.setupId,
      b.menuId,
      b.guests,
      b.serviceIds,
    );
    const cell = (label, value, wide) =>
      `<div${wide ? ' class="wide"' : ""}><span>${label}</span><strong>${value}</strong></div>`;
    document.querySelector("[data-details]").innerHTML =
      cell(
        "Date",
        niceDate(b.date, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      ) +
      cell(
        "Time",
        b.slot === "lunch" ? "Lunch, 12 to 4 pm" : "Dinner, 7 to 11 pm",
      ) +
      cell("Venue", html.esc(v.name)) +
      cell("Celebration", eventBySlug(b.event).name) +
      cell("Guests", b.guests) +
      cell("Setup", html.esc(p.setup.name)) +
      cell(
        "Catering",
        `${p.menu.name}${p.menu.perHead ? ", " + money(p.menu.perHead) + " a head" : ""}`,
      ) +
      cell("Total", money(b.total)) +
      cell(
        "Extras",
        p.services.length ? p.services.map((x) => x.name).join(", ") : "None",
        true,
      ) +
      (b.notes ? cell("Notes", html.esc(b.notes), true) : "");

    const open = isOpen(b);
    const days = daysLeft(b);
    const buttons = document.querySelector("[data-edit-buttons]");
    buttons.querySelector('[data-bs-target="#rescheduleModal"]').hidden =
      !open || days < 7;
    buttons.querySelector('[data-bs-target="#editModal"]').hidden =
      !open || days < 3;
    document.querySelector("[data-edit-note]").textContent = !open
      ? "This booking can no longer be changed."
      : days < 3
        ? "Changes are closed 3 days before the event. Call the venue if something urgent comes up."
        : days < 7
          ? "The date can no longer be moved (that closes 7 days before), but you can still edit the details until 3 days before."
          : "These are locked in. To change them, use Change date or Edit details. You can move the date up to 7 days before, and edit details up to 3 days before.";
  }

  const rsModal = document.getElementById("rescheduleModal");
  const rsForm = document.querySelector("[data-reschedule-form]");
  const rsAvail = rsForm.querySelector("[data-rs-availability]");
  const rsSlot = () => rsForm.querySelector('[name="rsSlot"]:checked')?.value;

  rsModal.addEventListener("show.bs.modal", () => {
    rsForm.reset();
    rsForm.classList.remove("was-validated");
    rsForm.querySelector(`#rs-${current.slot}`).checked = true;
    rsForm.rsDate.value = "";
    rsForm.querySelector("[data-rs-current]").textContent =
      `Currently ${niceDate(current.date, { weekday: "long", day: "numeric", month: "long" })}, ${current.slot}, at ${venueOf(current).name}. Your setup, catering, extras and guests stay the same.`;
    rsAvail.className = "availability";
    rsForm.querySelector("[data-rs-price]").textContent = "";
  });
  function rsCheck() {
    const date = rsForm.rsDate.value,
      slot = rsSlot();
    rsForm.rsDate.setCustomValidity("");
    rsAvail.className = "availability";
    rsForm.querySelector("[data-rs-price]").textContent = "";
    if (!date || !rsForm.rsDate.checkValidity()) return false;
    const v = venueOf(current);
    let problem = "";
    if (date === current.date && slot === current.slot)
      problem = "That is your current date and time. Pick a different one.";
    else if (sampleClosed(v.id, date))
      problem = `${v.name} is closed that day.`;
    else if (!slotFree(v.id, date, slot, current.id))
      problem = `${slot === "lunch" ? "Lunch" : "Dinner"} on ${niceDate(date)} is already booked.`;
    if (problem) {
      rsAvail.classList.add("bad");
      rsAvail.textContent = problem;
      rsForm.rsDate.setCustomValidity("taken");
      return false;
    }
    rsAvail.classList.add("ok");
    rsAvail.textContent = `${slot === "lunch" ? "Lunch" : "Dinner"} on ${niceDate(date)} is free.`;
    const newTotal = applyDiscount(
      calculatePrice(
        v,
        date,
        current.setupId,
        current.menuId,
        current.guests,
        current.serviceIds,
      ),
      current.discount ? current.discount.percent : 0,
    ).total;
    const diff = newTotal - current.total;
    rsForm.querySelector("[data-rs-price]").textContent =
      diff === 0
        ? "The price stays the same."
        : diff > 0
          ? `The new date is a weekend, so the total goes up by ${money(diff)} to ${money(newTotal)}.`
          : `The new date is a weekday, so the total goes down by ${money(-diff)} to ${money(newTotal)}.`;
    return true;
  }
  rsForm.addEventListener("input", rsCheck);
  rsForm.addEventListener("change", rsCheck);
  rsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = rsCheck();
    if (!checkFields(rsForm) || !ok) return;
    const v = venueOf(current);
    const date = rsForm.rsDate.value,
      slot = rsSlot();
    const total = applyDiscount(
      calculatePrice(
        v,
        date,
        current.setupId,
        current.menuId,
        current.guests,
        current.serviceIds,
      ),
      current.discount ? current.discount.percent : 0,
    ).total;
    if (total < current.paid) {
      toast(
        `You've already paid ${money(current.paid)}, which is more than the new total. Please contact the venue.`,
        "error",
      );
      return;
    }
    const note =
      `Date changed from ${niceDate(current.date)} ${current.slot} to ${niceDate(date)} ${slot}` +
      (total !== current.total
        ? `. Total ${total > current.total ? "up" : "down"} by ${money(Math.abs(total - current.total))}`
        : "");
    current = Store.updateBooking(
      current.id,
      { date, slot, total, by: "You" },
      note,
    );
    bootstrap.Modal.getInstance(rsModal).hide();
    toast(
      `Your event is now on ${niceDate(date)}, ${slot}. Guests with links will see the new date.`,
      "success",
    );
    open(current.id);
  });

  const edModal = document.getElementById("editModal");
  const edForm = document.querySelector("[data-edit-form]");
  const edChange = edForm.querySelector("[data-ed-change]");
  const edServices = () =>
    [...edForm.querySelectorAll('[name="edService"]:checked')].map((c) =>
      Number(c.value),
    );
  const invitedPeople = () =>
    current.guestList
      .filter((g) => g.rsvp !== "declined" && !g.cancelled)
      .reduce((n, g) => n + g.size, 0);

  edModal.addEventListener("show.bs.modal", () => {
    const v = venueOf(current);
    edForm.classList.remove("was-validated");
    edForm.edTitleIn.value = current.title;
    edForm.edGuests.value = current.guests;
    edForm.edGuests.min = Math.max(v.minGuests, invitedPeople());
    edForm.edGuests.max = v.capacity;
    edForm.querySelector("[data-ed-guest-msg]").textContent =
      `${Math.max(v.minGuests, invitedPeople())} to ${v.capacity}` +
      (invitedPeople() > v.minGuests
        ? " (you have already invited " + invitedPeople() + " people)"
        : "");
    edForm.edSetup.innerHTML = v.setups
      .map(
        (x) =>
          `<option value="${x.id}" ${x.id === current.setupId ? "selected" : ""}>${x.name}${x.price ? ", +" + money(x.price) : ", included"}</option>`,
      )
      .join("");
    edForm.edMenu.innerHTML = JASHN.menus
      .map(
        (m) =>
          `<option value="${m.id}" ${m.id === current.menuId ? "selected" : ""}>${m.name}${m.perHead ? ", " + money(m.perHead) + " a head" : ""}</option>`,
      )
      .join("");
    edForm.querySelector("[data-ed-services]").innerHTML = JASHN.services
      .map(
        (x) =>
          `<label class="chip"><input type="checkbox" name="edService" value="${x.id}" ${current.serviceIds.includes(x.id) ? "checked" : ""}>${x.name}</label>`,
      )
      .join("");
    edForm.edNotes.value = current.notes || "";
    edPreview();
  });

  function edPreview() {
    const v = venueOf(current);
    const guests = Number(edForm.edGuests.value) || 0;
    const p = applyDiscount(
      calculatePrice(
        v,
        current.date,
        Number(edForm.edSetup.value),
        Number(edForm.edMenu.value),
        guests,
        edServices(),
      ),
      current.discount ? current.discount.percent : 0,
    );
    const changes = [];
    if (edForm.edTitleIn.value.trim() !== current.title)
      changes.push("event name");
    if (guests !== current.guests)
      changes.push(`guests ${current.guests} to ${guests}`);
    if (Number(edForm.edSetup.value) !== current.setupId) changes.push("setup");
    if (Number(edForm.edMenu.value) !== current.menuId)
      changes.push("catering");
    if (edServices().sort().join() !== [...current.serviceIds].sort().join())
      changes.push("extras");
    if (edForm.edNotes.value.trim() !== (current.notes || ""))
      changes.push("notes");
    edChange.className = "change-box mt-4";
    if (!changes.length) {
      edChange.textContent = "Nothing has changed yet.";
      return { p, changes };
    }
    const diff = p.total - current.total;
    if (p.total < current.paid) edChange.classList.add("bad");
    edChange.innerHTML =
      `<strong>Changing:</strong> ${changes.join(", ")}.<br>New total <strong>${money(p.total)}</strong>` +
      (diff
        ? ` (${diff > 0 ? "up" : "down"} by ${money(Math.abs(diff))})`
        : " (no change)") +
      (p.total < current.paid
        ? `. That is less than the ${money(current.paid)} you've already paid, so please keep at least that much.`
        : `. Balance to pay: ${money(Math.max(0, p.total - current.paid))}.`);
    return { p, changes };
  }
  edForm.addEventListener("input", edPreview);
  edForm.addEventListener("change", edPreview);
  edForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(edForm)) return;
    const { p, changes } = edPreview();
    if (!changes.length) {
      bootstrap.Modal.getInstance(edModal).hide();
      return;
    }
    if (p.total < current.paid) return;
    current = Store.updateBooking(
      current.id,
      {
        title: edForm.edTitleIn.value.trim(),
        guests: Number(edForm.edGuests.value),
        setupId: Number(edForm.edSetup.value),
        menuId: Number(edForm.edMenu.value),
        serviceIds: edServices(),
        notes: edForm.edNotes.value.trim(),
        total: p.total,
        by: "You",
      },
      `Details changed: ${changes.join(", ")}. New total ${money(p.total)}`,
    );
    bootstrap.Modal.getInstance(edModal).hide();
    toast("Booking details saved.", "success");
    open(current.id);
  });

  function drawHeader() {
    const b = current,
      v = venueOf(b);
    document.querySelector("[data-e-img]").src = setupOf(b).img;
    document.querySelector("[data-e-status]").innerHTML = statusBadge(b);
    document.querySelector("[data-e-id]").textContent = b.id;
    document.querySelector("[data-e-title]").textContent = b.title;
    document.querySelector("[data-e-what]").textContent =
      `${eventBySlug(b.event).name} at ${v.name}`;
    document.querySelector("[data-e-where]").textContent =
      `${niceDate(b.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · ${b.slot === "lunch" ? "12 to 4 pm" : "7 to 11 pm"}`;
    const open =
      !["cancelled", "expired", "completed"].includes(b.status) &&
      b.date >= today;
    const balance = b.total - b.paid;

    const main =
      (open || isOverdue(b)) && balance > 0
        ? `<a class="btn btn-gold" href="payment.html?id=${b.id}">${isOverdue(b) ? "Pay overdue balance" : b.paid ? "Pay balance" : "Pay the advance"}</a>`
        : "";
    const venue = `<a class="btn btn-glass" href="venue.html?id=${v.id}">Venue page</a>`;
    const cancel = open
      ? '<button class="btn btn-glass" type="button" data-bs-toggle="modal" data-bs-target="#cancelModal">Cancel booking</button>'
      : "";
    document.querySelector("[data-e-actions]").innerHTML =
      `<div class="hero-row">${main}${venue}${cancel}</div>`;
  }

  function startCountdown() {
    clearInterval(timer);
    const box = document.querySelector("[data-countdown]");
    const start = current.slot === "lunch" ? "T12:00:00" : "T19:00:00";
    const target = new Date(current.date + start).getTime();
    box.hidden =
      ["cancelled", "expired"].includes(current.status) || target < Date.now();
    const els = {};
    box.querySelectorAll("[data-cd]").forEach((el) => {
      els[el.dataset.cd] = el;
    });
    const tick = () => {
      const left = Math.max(0, target - Date.now()) / 1000;
      const v = {
        d: Math.floor(left / 86400),
        h: Math.floor((left % 86400) / 3600),
        m: Math.floor((left % 3600) / 60),
        s: Math.floor(left % 60),
      };
      Object.entries(v).forEach(([k, n]) => {
        const t = String(n).padStart(2, "0");
        if (els[k].textContent !== t) {
          els[k].textContent = t;
          els[k].classList.remove("tick");
          void els[k].offsetWidth;
          els[k].classList.add("tick");
        }
      });
    };
    tick();
    timer = setInterval(tick, 1000);
  }

  function drawOverview() {
    const g = current.guestList.filter((x) => !x.cancelled);
    const count = (s) => g.filter((x) => x.rsvp === s).length;
    const people = g
      .filter((x) => x.rsvp !== "declined")
      .reduce((n, x) => n + x.size, 0);
    const going = g
      .filter((x) => x.rsvp === "going")
      .reduce((n, x) => n + x.size, 0);
    document.querySelector("[data-rsvp]").innerHTML = `
            <div class="going"><strong>${count("going")}</strong><span>Going</span></div>
            <div class="maybe"><strong>${count("maybe")}</strong><span>Maybe</span></div>
            <div><strong>${count("pending")}</strong><span>No reply</span></div>
            <div class="declined"><strong>${count("declined")}</strong><span>Can't come</span></div>`;
    document.querySelector("[data-rsvp-note]").textContent = g.length
      ? `${going} people confirmed so far. ${people} invited out of ${current.guests} booked seats.`
      : "Add guests to send them invitation links.";

    const balance = current.total - current.paid;
    const fee = lateFeeFor(current);
    const showDue = owesBalance(current) && !isOverdue(current);
    document.querySelector("[data-payment]").innerHTML = `
            <div><dt>Total</dt><dd>${money(current.total)}</dd></div>
            ${current.discount ? `<div class="saving"><dt>${html.esc(current.discount.label)} (${current.discount.percent}% off)</dt><dd>−${money(current.discount.amount)}</dd></div>` : ""}
            <div><dt>Paid</dt><dd>${money(current.paid)}</dd></div>
            ${current.refund ? `<div><dt>Refunded</dt><dd>${money(current.refund)}</dd></div>` : ""}
            ${fee ? `<div class="late"><dt>Late fee (${JASHN.rules.lateFeePercent}%)</dt><dd>${money(fee)}</dd></div>` : ""}
            ${["cancelled", "expired"].includes(current.status) ? "" : `<div class="advance"><dt>${fee ? "To pay now" : "Balance"}</dt><dd>${money(balance + fee)}</dd></div>`}
            ${showDue ? `<div class="due"><dt>Pay by</dt><dd>${niceDue(current)}</dd></div>` : ""}`;
    drawPayAlert();

    const done = current.tasks.filter((t) => t.done).length;
    const pct = current.tasks.length
      ? Math.round((done / current.tasks.length) * 100)
      : 0;
    document.querySelector("[data-ring]").style.strokeDashoffset =
      226 - (226 * pct) / 100;
    document.querySelector("[data-ring-text]").textContent = pct + "%";
    document.querySelector("[data-ring-note]").textContent =
      `${done} of ${current.tasks.length} tasks done. Coming up next:`;
    document.querySelector("[data-next-tasks]").innerHTML =
      current.tasks
        .filter((t) => !t.done)
        .slice(0, 3)
        .map(taskHTML)
        .join("") || '<li class="muted">Everything is done. Mubarak!</li>';
  }

  function dueDate(phase) {
    const days = { two_months: 60, one_month: 30, one_week: 7, on_the_day: 0 }[
      phase
    ];
    const d = new Date(current.date + "T00:00:00");
    d.setDate(d.getDate() - days);
    return d;
  }
  function taskHTML(t) {
    return `<li class="task${t.done ? " done" : ""}" data-task="${t.id}">
            <button class="task-check" type="button" aria-label="${t.done ? "Mark not done" : "Mark done"}: ${html.esc(t.title)}" aria-pressed="${t.done}"></button>
            <span class="task-title">${html.esc(t.title)}</span>
            <button class="task-remove" type="button" aria-label="Remove ${html.esc(t.title)}">×</button>
        </li>`;
  }
  function drawChecklist() {
    document.querySelector("[data-checklist]").innerHTML = Object.entries(
      JASHN.phases,
    )
      .map(([key, label]) => {
        const tasks = current.tasks.filter((t) => t.phase === key);
        const due = dueDate(key);
        const late =
          key !== "on_the_day" &&
          due < new Date() &&
          tasks.some((t) => !t.done);
        return `<h3 class="phase-title">${label}<small class="${late ? "text-danger" : ""}">${key === "on_the_day" ? niceDate(current.date, { day: "numeric", month: "short" }) : "By " + due.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small></h3>
                <div class="panel py-2"><ul class="task-list">${tasks.map(taskHTML).join("") || '<li class="muted small py-2">No tasks here.</li>'}</ul></div>`;
      })
      .join("");
  }
  document.querySelector("[data-event]").addEventListener("click", (e) => {
    const row = e.target.closest("[data-task]");
    if (!row) return;
    const id = Number(row.dataset.task);
    if (e.target.closest(".task-check")) {
      const t = current.tasks.find((x) => x.id === id);
      t.done = !t.done;
      row.classList.toggle("done", t.done);
      save({ tasks: current.tasks });
      setTimeout(() => {
        drawOverview();
        if (!e.target.closest("#tab-checklist")) drawChecklist();
      }, 450);
      if (t.done && current.tasks.every((x) => x.done)) {
        confetti();
        toast("Every task is done. Mubarak ho!", "success");
      }
    }
    if (e.target.closest(".task-remove")) {
      save({ tasks: current.tasks.filter((x) => x.id !== id) });
      drawChecklist();
      drawOverview();
    }
  });
  const addTask = document.querySelector("[data-add-task]");
  addTask.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(addTask)) return;
    const id = Math.max(0, ...current.tasks.map((t) => t.id)) + 1;
    current.tasks.push({
      id,
      title: addTask.taskTitle.value.trim(),
      phase: addTask.taskPhase.value,
      done: false,
    });
    save({ tasks: current.tasks });
    drawChecklist();
    drawOverview();
    addTask.reset();
    addTask.classList.remove("was-validated");
    toast("Task added.", "success");
  });

  const replyLabel = {
    pending: "No reply yet",
    going: "Going",
    maybe: "Maybe",
    declined: "Can't come",
  };

  function inviteLink(g) {
    const base = location.href
      .split("?")[0]
      .split("#")[0]
      .replace(/dashboard\.html$/, "");
    return `${base}rsvp.html?invite=${encodeURIComponent(current.id + "-" + g.id)}`;
  }
  function inviteMessage(g) {
    return `Assalam o Alaikum ${g.name}! You're invited to ${current.title} on ${niceDate(current.date, { weekday: "long", day: "numeric", month: "long" })} at ${venueOf(current).name}. Please let us know if you can come: ${inviteLink(g)}`;
  }

  function drawGuests() {
    const box = document.querySelector("[data-guest-groups]");
    const groups = {};
    current.guestList.forEach((g) => {
      (groups[g.group] = groups[g.group] || []).push(g);
    });
    const names = Object.keys(groups);
    if (!names.length) {
      box.innerHTML =
        '<div class="empty"><span class="script">Invite them</span><h3 class="h4">No guests yet</h3><p class="muted mb-0">Start with family, then friends and office.</p></div>';
      return;
    }
    box.innerHTML = names
      .map(
        (name, i) => `
            <div class="group-card">
                <div class="group-head"><span class="group-dot" style="background:${groupColours[i % groupColours.length]}"></span><strong>${html.esc(name)}</strong>
                    <span class="count-pill">${groups[name].reduce((n, g) => n + g.size, 0)} people</span></div>
                ${groups[name]
                  .map(
                    (g) => `
                    <div class="guest-row${g.cancelled ? " is-cancelled" : ""}" data-guest="${g.id}">
                        <span class="name"><strong>${html.esc(g.name)}</strong><br>
                            <small class="muted">${g.size} ${g.size === 1 ? "person" : "people"}</small>
                            ${g.sentAt && !g.cancelled ? `<span class="sent-tick ms-2" title="Shared ${new Date(g.sentAt).toLocaleString("en-GB")}">✓ Link sent</span>` : ""}</span>
                        <div class="guest-actions">
                            ${
                              g.cancelled
                                ? '<span class="reply cancelled">Invite cancelled</span>'
                                : `<span class="reply ${g.rsvp}" data-reply>${replyLabel[g.rsvp]}</span>
                            <button class="icon-btn" type="button" data-copy-link title="Copy invitation link" aria-label="Copy invitation link for ${html.esc(g.name)}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button>
                            <a class="icon-btn wa" data-whatsapp target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(inviteMessage(g))}" title="Send on WhatsApp" aria-label="Send invitation to ${html.esc(g.name)} on WhatsApp">
                                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg></a>`
                            }
                            <div class="dropdown">
                                <button class="icon-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" data-bs-boundary="viewport" aria-expanded="false" aria-label="More for ${html.esc(g.name)}">⋯</button>
                                <ul class="dropdown-menu dropdown-menu-end">
                                    ${
                                      g.cancelled
                                        ? `
                                    <li><button class="dropdown-item" type="button" data-restore>Restore the invitation</button></li>`
                                        : `
                                    <li><a class="dropdown-item" href="${inviteLink(g)}" target="_blank" rel="noopener" data-view-card>View invitation card</a></li>
                                    <li><hr class="dropdown-divider"></li>
                                    <li><h6 class="dropdown-header">Replied by phone?</h6></li>
                                    ${["going", "maybe", "declined", "pending"].map((r) => `<li><button class="dropdown-item" type="button" data-mark="${r}">${r === "pending" ? "Clear the reply" : "Mark as " + replyLabel[r]}</button></li>`).join("")}
                                    <li><hr class="dropdown-divider"></li>
                                    <li><button class="dropdown-item" type="button" data-cancel-invite>Cancel the invitation</button></li>`
                                    }
                                    <li><button class="dropdown-item text-danger" type="button" data-remove-guest>Remove guest</button></li>
                                </ul>
                            </div>
                        </div>
                    </div>`,
                  )
                  .join("")}
            </div>`,
      )
      .join("");
  }

  function markSent(id) {
    const g = current.guestList.find((x) => x.id === id);
    if (!g.sentAt) {
      g.sentAt = new Date().toISOString();
      save({ guestList: current.guestList });
      drawGuests();
    }
  }

  document
    .querySelector("[data-guest-groups]")
    .addEventListener("click", async (e) => {
      const row = e.target.closest("[data-guest]");
      if (!row) return;
      const id = Number(row.dataset.guest);
      const g = current.guestList.find((x) => x.id === id);

      if (e.target.closest("[data-copy-link]")) {
        const link = inviteLink(g);
        try {
          await navigator.clipboard.writeText(link);
          toast(
            siteIsLocal()
              ? `Link for ${g.name} copied. While the site runs only on this computer, the link opens on this computer only.`
              : `Link for ${g.name} copied. Paste it in any chat.`,
            "success",
          );
        } catch {
          window.prompt("Copy this invitation link:", link);
        }
        markSent(id);
      }
      if (e.target.closest("[data-whatsapp]"))
        setTimeout(() => markSent(id), 300);
      const mark = e.target.closest("[data-mark]");
      if (mark) {
        g.rsvp = mark.dataset.mark;
        save({ guestList: current.guestList });
        drawGuests();
        drawOverview();
      }
      if (e.target.closest("[data-view-card]")) markSent(id);
      if (e.target.closest("[data-cancel-invite]")) {
        const sure = await askConfirm({
          title: `Cancel ${g.name}'s invitation?`,
          text: "Their invitation link will stop working and they won't be counted in your guest totals. You can restore it later from the same menu.",
          ok: "Cancel invitation",
          cancel: "Keep it",
          danger: true,
        });
        if (!sure) return;
        g.cancelled = true;
        save({ guestList: current.guestList });
        drawGuests();
        drawOverview();
        toast(
          `Invitation for ${g.name} cancelled. Their link no longer works.`,
          "success",
        );
      }
      if (e.target.closest("[data-restore]")) {
        g.cancelled = false;
        save({ guestList: current.guestList });
        drawGuests();
        drawOverview();
        toast(`Invitation for ${g.name} restored.`, "success");
      }
      if (e.target.closest("[data-remove-guest]")) {
        const sure = await askConfirm({
          title: `Remove ${g.name}?`,
          text: "They will be deleted from your guest list, along with their reply. This can't be undone.",
          ok: "Remove guest",
          cancel: "Keep them",
          danger: true,
        });
        if (!sure) return;

        const removed = [
          ...(current.removedGuests || []),
          { id, name: g.name, at: new Date().toISOString() },
        ];
        save({
          guestList: current.guestList.filter((x) => x.id !== id),
          removedGuests: removed,
        });
        drawGuests();
        drawOverview();
        toast(
          `${g.name} removed. Their invitation link now says it was withdrawn.`,
          "success",
        );
      }
    });

  window.addEventListener("storage", (e) => {
    if (e.key !== "jashn_bookings" || !current) return;
    const before = current.guestList;
    current = Store.booking(current.id);
    if (!current) return;
    current.guestList.forEach((g) => {
      const old = before.find((x) => x.id === g.id);
      if (old && old.rsvp !== g.rsvp)
        toast(`${g.name} replied: ${replyLabel[g.rsvp]}`, "success");
    });
    drawGuests();
    drawOverview();
    document
      .querySelectorAll(".reply")
      .forEach((r) => r.classList.add("fresh"));
  });

  const addGuest = document.querySelector("[data-add-guest]");
  addGuest.querySelectorAll("[data-size]").forEach((b) =>
    b.addEventListener("click", () => {
      addGuest.gSize.value = Math.max(
        1,
        Math.min(20, Number(addGuest.gSize.value) + Number(b.dataset.size)),
      );
    }),
  );
  addGuest.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = addGuest.querySelector("[data-guest-error]");
    err.textContent = "";
    if (!checkFields(addGuest)) return;
    const size = Number(addGuest.gSize.value);
    const invited = current.guestList
      .filter((g) => g.rsvp !== "declined" && !g.cancelled)
      .reduce((n, g) => n + g.size, 0);
    if (invited + size > current.guests) {
      err.textContent = `That makes ${invited + size} people, but you booked ${current.guests} seats.`;
      return;
    }
    const id = Math.max(0, ...current.guestList.map((g) => g.id)) + 1;
    current.guestList.push({
      id,
      name: addGuest.gName.value.trim(),
      group: addGuest.gGroup.value.trim(),
      size,
      rsvp: "pending",
    });
    save({ guestList: current.guestList });
    drawGuests();
    drawOverview();
    toast(
      `${addGuest.gName.value.trim()} added. Copy their link or send it on WhatsApp.`,
      "success",
    );
    const keepGroup = addGuest.gGroup.value;
    addGuest.reset();
    addGuest.gGroup.value = keepGroup;
    addGuest.classList.remove("was-validated");
  });

  function drawHistory() {
    document.querySelector("[data-history]").innerHTML = [...current.log]
      .reverse()
      .map(
        (l) => `
            <li><time>${new Date(l.at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}</time>
                <div class="fw-semibold">${html.esc(l.note)}</div>
                <small class="muted">${html.esc(l.by)}${l.to ? ", now " + html.status(l.to) : ""}</small></li>`,
      )
      .join("");
  }

  const cancelModal = document.getElementById("cancelModal");
  const cancelForm = document.querySelector("[data-cancel-form]");
  function refund() {
    const days = Math.round(
      (new Date(current.date + "T00:00:00") - new Date(today + "T00:00:00")) /
        86400000,
    );
    const percent = days >= 30 ? 100 : days >= 15 ? 50 : 0;
    return {
      days,
      percent,
      amount: Math.round((current.paid * percent) / 100),
    };
  }
  cancelModal.addEventListener("show.bs.modal", () => {
    const r = refund();
    cancelForm.querySelector("[data-policy]").innerHTML = [
      [100, "30+ days before"],
      [50, "15 to 29 days"],
      [0, "Under 15 days"],
    ]
      .map(
        ([p, l]) =>
          `<div class="option text-center ${p === r.percent ? "" : "opacity-50"}" style="${p === r.percent ? "border-color: var(--maroon)" : ""}"><strong class="d-block">${p ? p + "%" : "No"} refund</strong><small class="muted">${l}</small></div>`,
      )
      .join("");
    cancelForm.querySelector("[data-refund-text]").innerHTML =
      `Your event is <strong>${r.days} days</strong> away. You've paid ${money(current.paid)}, so you'd get back <strong>${money(r.amount)}</strong>.`;
  });
  cancelForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(cancelForm)) return;
    const r = refund();
    current = Store.updateBooking(
      current.id,
      { status: "cancelled", refund: r.amount, by: "You" },
      `Cancelled: ${cancelForm.cancelReason.value.trim()}. Refund ${money(r.amount)} (${r.percent}%)`,
    );
    bootstrap.Modal.getInstance(cancelModal).hide();
    cancelForm.reset();
    cancelForm.classList.remove("was-validated");
    toast("Booking cancelled. The date is free for others now.", "success");
    open(current.id);
  });

  document.querySelectorAll("[data-goto]").forEach((btn) =>
    btn.addEventListener("click", () => {
      bootstrap.Tab.getOrCreateInstance(
        document.querySelector(`[data-bs-target="${btn.dataset.goto}"]`),
      ).show();
    }),
  );

  function showNoUpcoming() {
    document.querySelector("[data-dash]").hidden = true;
    document.querySelector("[data-no-upcoming]").hidden = false;
    document.querySelector("[data-empty-head]").hidden = false;
    const done = bookings()
      .filter((b) => groupOf(b) !== "upcoming")
      .reverse();
    document.querySelector("[data-history-list]").innerHTML = done
      .map(
        (b) => `
            <button type="button" class="event-tab" data-id="${b.id}">
                <div class="e-img arch"><img class="img-cover" src="${setupOf(b).img}" alt=""></div>
                <span><strong>${html.esc(b.title)}</strong><small>${niceDate(b.date, { day: "numeric", month: "short", year: "numeric" })}, ${venueOf(b).name}</small><br>${statusBadge(b)}</span>
            </button>`,
      )
      .join("");
  }
  document
    .querySelector("[data-history-list]")
    .addEventListener("click", (e) => {
      const t = e.target.closest("[data-id]");
      if (t) {
        open(t.dataset.id);
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    });

  const all = bookings();
  const first =
    all.find((b) => b.id === param("id")) ||
    all.find((b) => groupOf(b) === "upcoming");
  if (first) open(first.id);
  else {
    drawList();
    if (all.length) showNoUpcoming();
  }
});
