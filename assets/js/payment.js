document.addEventListener("DOMContentLoaded", () => {
  const user = requireLogin();
  if (!user) return;
  const booking = Store.myBookings().find((b) => b.id === param("id"));
  if (!booking) {
    location.href = "dashboard.html";
    return;
  }
  const venue = venueById(booking.venueId);
  const setup =
    venue.setups.find((s) => s.id === booking.setupId) || venue.setups[0];
  const price = calculatePrice(
    venue,
    booking.date,
    booking.setupId,
    booking.menuId,
    booking.guests,
    booking.serviceIds,
  );
  const balance = booking.total - booking.paid;
  const lateFee = lateFeeFor(booking);
  const advance = Math.round(
    (booking.total * JASHN.rules.advancePercent) / 100,
  );

  if (
    balance <= 0 ||
    ["cancelled", "expired", "completed"].includes(booking.status)
  ) {
    sessionStorage.setItem(
      "jashn_toast",
      "This booking has nothing left to pay.",
    );
    location.href = "dashboard.html?id=" + booking.id;
    return;
  }

  const hoursLeft = Math.max(
    0,
    JASHN.rules.holdHours -
      Math.floor((Date.now() - new Date(booking.createdAt)) / 3600000),
  );
  document.querySelector("[data-hold-note]").textContent =
    booking.status === "pending"
      ? `${booking.id}. Pay within ${hoursLeft} hours to keep ${niceDate(booking.date)} for yourself.`
      : lateFee
        ? `${booking.id}. The balance was due by ${niceDue(booking)}, so a ${JASHN.rules.lateFeePercent}% late fee of ${money(lateFee)} has been added.`
        : `${booking.id}. Pay the rest before ${niceDue(booking)}. After that a ${JASHN.rules.lateFeePercent}% late fee applies.`;

  const options =
    booking.paid === 0
      ? [
          [
            "advance",
            `Pay the ${JASHN.rules.advancePercent}% advance`,
            advance,
            "Holds your date",
          ],
          ["full", "Pay the full amount", balance, "Nothing more to pay later"],
        ]
      : [
          [
            "balance",
            "Pay the remaining balance",
            balance + lateFee,
            lateFee
              ? `Includes ${money(lateFee)} late fee`
              : "Settles the booking",
          ],
        ];
  document.querySelector("[data-pay-options]").innerHTML = options
    .map(
      ([key, label, amount, note], i) => `
        <div class="col-sm-6">
            <input class="btn-check" type="radio" name="option" id="opt-${key}" value="${key}" data-amount="${amount}" ${i === 0 ? "checked" : ""}>
            <label class="option" for="opt-${key}">
                <span class="d-block fw-bold">${label}</span>
                <span class="d-block serif-italic" style="font-size: 2rem; color: var(--maroon)">${money(amount)}</span>
                <span class="small muted">${note}</span>
            </label>
        </div>`,
    )
    .join("");
  const form = document.querySelector("[data-pay-form]");
  const payBtn = form.querySelector("[data-pay-btn]");
  const amountNow = () =>
    Number(form.querySelector('[name="option"]:checked').dataset.amount);
  const setPayText = () => {
    payBtn.textContent = "Pay " + money(amountNow());
  };
  form
    .querySelectorAll('[name="option"]')
    .forEach((r) => r.addEventListener("change", setPayText));
  setPayText();

  const savedBox = form.querySelector("[data-saved]");
  const newBox = form.querySelector("[data-new-card]");
  const savedCvv = form.querySelector("#savedCvv");
  const picker = form.querySelector("[data-card-picker]");
  const newCard = createBankCard(
    newBox.querySelector("[data-new-stage]"),
    newBox,
  );
  const saved = createBankCard(
    savedBox.querySelector("[data-saved-stage]"),
    null,
  );
  const back = savedBox.querySelector("[data-card-cvv]");
  let chosen = Store.defaultCard();
  let useSaved = Store.cards().length > 0;

  function drawPicker() {
    const cards = Store.cards();
    if (!chosen || !chosen.verified) chosen = Store.defaultCard();
    picker.innerHTML = cards
      .map(
        (c) => `
            <input class="btn-check" type="radio" name="savedCard" id="sc-${c.id}" value="${c.id}" ${chosen && c.id === chosen.id ? "checked" : ""} ${c.verified ? "" : "disabled"}>
            <label class="wallet-item" for="sc-${c.id}">
                ${miniCardHTML(c)}
                <span class="info"><strong>${c.brand} ending ${c.last4}</strong><br>
                    <small class="muted">Expires ${c.expiry}</small>
                    ${c.isDefault ? ' <span class="badge-soft def">Default</span>' : ""}
                    ${c.verified ? "" : ' <span class="badge-soft wait">Awaiting verification</span>'}</span>
                ${c.verified ? "" : `<button type="button" class="btn-link-plain small" data-verify="${c.id}">Verify now</button>`}
            </label>`,
      )
      .join("");
    if (chosen) saved.showSaved(chosen);
  }
  picker.addEventListener("change", (e) => {
    chosen = Store.cards().find((c) => c.id === Number(e.target.value));
    saved.showSaved(chosen);
    savedCvv.value = "";
    back.textContent = "•••";
  });
  picker.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-verify]");
    if (!btn) return;
    e.preventDefault();
    const card = Store.cards().find((c) => c.id === Number(btn.dataset.verify));
    askToVerify(card, user.email, () => {
      Store.saveCards(
        Store.cards().map((c) =>
          c.id === card.id ? { ...c, verified: true } : c,
        ),
      );
      chosen = Store.cards().find((c) => c.id === card.id);
      drawPicker();
      toast("Card verified. You can pay with it now.", "success");
    });
  });
  savedCvv.addEventListener("focus", () => saved.flip(true));
  savedCvv.addEventListener("blur", () => saved.flip(false));
  savedCvv.addEventListener("input", () => {
    savedCvv.value = savedCvv.value.replace(/\D/g, "");
    back.textContent = "•".repeat(savedCvv.value.length).padEnd(3, "○");
  });
  savedBox
    .querySelector("[data-card]")
    .addEventListener("click", () => savedCvv.focus());

  function mode(useSavedCard) {
    useSaved = useSavedCard;
    savedBox.hidden = !useSavedCard;
    newBox.hidden = useSavedCard;

    savedCvv.disabled = !useSavedCard;
    newBox.querySelectorAll("input").forEach((i) => {
      i.disabled = useSavedCard;
    });
    form.querySelector("[data-use-saved]").hidden = Store.cards().length === 0;
    form.classList.remove("was-validated");
  }
  form
    .querySelector("[data-use-new]")
    .addEventListener("click", () => mode(false));
  form
    .querySelector("[data-use-saved]")
    .addEventListener("click", () => mode(true));
  mode(useSaved);
  drawPicker();

  document.querySelector("[data-pay-summary]").innerHTML = `
        <div class="arch-round mb-3" style="aspect-ratio: 16/10"><img class="img-cover" src="${setup.img}" alt=""></div>
        <h2 class="h3 mb-1">${html.esc(booking.title)}</h2>
        <p class="muted">${venue.name}, ${niceDate(booking.date)}, ${booking.slot}. ${booking.guests} guests.</p>
        <dl class="lines">
            <div><dt>Venue</dt><dd>${money(price.venuePrice)}</dd></div>
            <div><dt>Setup: ${setup.name}</dt><dd>${money(setup.price)}</dd></div>
            <div><dt>${price.menu.name} catering</dt><dd>${money(price.catering)}</dd></div>
            ${price.services.map((s) => `<div><dt>${s.name}</dt><dd>${money(s.price)}</dd></div>`).join("")}
            ${booking.discount ? `<div class="saving"><dt>${html.esc(booking.discount.label)} (${booking.discount.percent}% off)</dt><dd>−${money(booking.discount.amount)}</dd></div>` : ""}
            <div><dt>Tax (5%)</dt><dd>${money(booking.discount ? Math.round(((price.venuePrice + setup.price + price.catering + price.servicesTotal - booking.discount.amount) * JASHN.rules.taxPercent) / 100) : price.tax)}</dd></div>
            ${booking.lateFee ? `<div class="late"><dt>Late fee already charged</dt><dd>${money(booking.lateFee)}</dd></div>` : ""}
            <div class="total"><dt>Total</dt><dd>${money(booking.total)}</dd></div>
            ${booking.paid ? `<div><dt>Already paid</dt><dd>−${money(booking.paid)}</dd></div>` : ""}
            ${lateFee ? `<div class="late"><dt>Late fee (${JASHN.rules.lateFeePercent}%)</dt><dd>${money(lateFee)}</dd></div>` : ""}
            <div class="advance"><dt>Left to pay</dt><dd>${money(balance + lateFee)}</dd></div>
        </dl>`;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (useSaved && !chosen) {
      toast("Verify one of your cards first, or use a new card.", "error");
      return;
    }
    if (!checkFields(form)) return;
    const amount = amountNow();
    const option = form.querySelector('[name="option"]:checked').value;
    const used = useSaved ? chosen : newCard.safeDetails();
    payBtn.disabled = true;
    document.querySelector("[data-processing]").classList.add("show");

    setTimeout(() => {
      const fresh = Store.booking(booking.id);
      const newStatus =
        fresh.status === "pending" ? "advance_paid" : fresh.status;
      const label = {
        advance: "Advance",
        full: "Full payment",
        balance: "Balance",
      }[option];

      const fee = option === "balance" ? lateFeeFor(fresh) : 0;
      Store.updateBooking(
        booking.id,
        {
          paid: fresh.paid + amount,
          status: newStatus,
          total: fresh.total + fee,
          lateFee: (fresh.lateFee || 0) + fee,
        },
        `${label} of ${money(amount)} paid with ${used.brand} ending ${used.last4}` +
          (fee ? ` (includes a ${money(fee)} late fee)` : ""),
      );

      document.querySelector("[data-processing]").classList.remove("show");
      document.querySelector("[data-pay-view]").hidden = true;
      document.querySelector("[data-success]").hidden = false;

      const eventDone = booking.date < isoDate(new Date());
      const paidWith = `${money(amount)} paid with ${used.brand} ending ${used.last4}`;
      let script = "Mubarak ho",
        title = "Your date is held",
        text = `${paidWith}. The venue team will confirm your booking shortly.`;
      if (option === "balance" && eventDone) {
        script = "Shukriya";
        title = "Thank you for settling your payment";
        text = `${paidWith}${fee ? `, including a ${money(fee)} late fee` : ""}. Your booking is now fully paid. We hope your event went wonderfully, and we would love to host you again.`;
      } else if (option === "balance") {
        script = "Shukriya";
        title = "Your booking is fully paid";
        text = `${paidWith}. Nothing more to pay. We look forward to hosting your event.`;
      }
      document.querySelector("[data-success-script]").textContent = script;
      document.querySelector("[data-success-title]").textContent = title;
      document.querySelector("[data-success-text]").textContent = text;
      document.querySelector("[data-slip-id]").textContent = booking.id;
      document.querySelector("[data-slip-title]").textContent = booking.title;
      document.querySelector("[data-slip-when]").textContent =
        `${venue.name}, ${niceDate(booking.date)}, ${booking.slot}`;
      const slipLink = document.querySelector("[data-slip-link]");

      slipLink.href = eventDone
        ? "dashboard.html"
        : "dashboard.html?id=" + booking.id;
      slipLink.textContent = eventDone
        ? "Back to my events"
        : "Open your event dashboard";
      window.scrollTo({ top: 0 });
      if (!eventDone) confetti();
    }, 2100);
  });
});
