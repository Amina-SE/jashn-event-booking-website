document.addEventListener("DOMContentLoaded", () => {
  const card = document.querySelector("[data-invite]");

  const code = param("invite") || "";
  const cut = code.lastIndexOf("-");
  const booking = cut > 0 ? Store.booking(code.slice(0, cut)) : null;
  const guest =
    booking &&
    booking.guestList.find((g) => g.id === Number(code.slice(cut + 1)));
  const stop = (script, title, text) => {
    card.innerHTML = `<div class="invite-card text-center"><span class="script" style="font-size: 2.6rem">${script}</span>
            <h1 class="invite-title" style="font-size: clamp(1.9rem, 5vw, 2.5rem)">${title}</h1>
            <p class="muted mt-3 mb-0">${text}</p></div>`;
  };
  const hostOf = (b) =>
    (Store.accounts().find((a) => a.email === b.userEmail) || {}).name ||
    "the host";
  const longDate = (iso) =>
    niceDate(iso, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  if (!code || cut < 1) {
    stop(
      "Oh no",
      "This link is incomplete",
      "Part of the invitation link is missing. Ask the host to send it again.",
    );
    return;
  }
  if (!booking) {
    const gone = Store.get("removed", []).find(
      (r) => r.id === code.slice(0, cut),
    );
    if (gone) {
      stop(
        "Sorry",
        `${html.esc(gone.title)} is no longer listed`,
        "The host has removed this event, so the invitation is no longer active.",
      );
    } else {
      stop(
        "Hmm",
        "We can't find this invitation here",
        "While the site runs only on the host's computer, an invitation opens in the same browser the host used, at the same address (for example 127.0.0.1:5500, not localhost:5500). Once the site is online, it opens on any phone.",
      );
    }
    return;
  }
  const host = hostOf(booking);
  if (!guest) {
    const removed = (booking.removedGuests || []).find(
      (r) => r.id === Number(code.slice(cut + 1)),
    );
    if (removed)
      stop(
        "Sorry",
        `${html.esc(removed.name)}, this invitation was withdrawn`,
        `${html.esc(host)} has taken this invitation to ${html.esc(booking.title)} off the guest list. Please contact them if you think this is a mistake.`,
      );
    else
      stop(
        "Hmm",
        "This invitation doesn't exist",
        "The guest number in the link doesn't match anyone on the list. Ask the host to send it again.",
      );
    return;
  }
  if (booking.status === "cancelled") {
    stop(
      "Sorry",
      `${html.esc(booking.title)} has been cancelled`,
      `${html.esc(host)} has cancelled the event planned for ${longDate(booking.date)}, so replies are closed. Thank you for keeping the date free.`,
    );
    return;
  }
  if (booking.status === "expired") {
    stop(
      "Sorry",
      `${html.esc(booking.title)} isn't going ahead`,
      "The booking for this event was not completed, so replies are closed.",
    );
    return;
  }
  if (guest.cancelled) {
    stop(
      "Sorry",
      `${html.esc(guest.name)}, this invitation was cancelled`,
      `${html.esc(host)} has cancelled your invitation to ${html.esc(booking.title)}. Please contact them if you think this is a mistake.`,
    );
    return;
  }
  if (booking.date < isoDate(new Date())) {
    stop(
      "Shukriya",
      `${html.esc(booking.title)} has already taken place`,
      `It was held on ${longDate(booking.date)}. Thank you for being part of it.`,
    );
    return;
  }
  const v = venueById(booking.venueId);
  const info = {
    t: booking.title,
    d: booking.date,
    s: booking.slot,
    v: v.name,
    a: v.area,
    n: guest.name,
    p: guest.size,
    h: host,
  };

  document.title = info.t + " | Jashn";
  document.querySelector("[data-i-hello]").textContent =
    `${info.n}, you're invited`;
  document.querySelector("[data-i-title]").textContent = info.t;
  document.querySelector("[data-i-meta]").innerHTML =
    `${niceDate(info.d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}<br>${info.s === "lunch" ? "12 to 4 in the afternoon" : "7 in the evening onwards"}<br>${html.esc(info.v)}, ${html.esc(info.a)}`;
  document.querySelector("[data-i-host]").textContent =
    (info.h ? `Hosted by ${info.h}. ` : "") +
    `This invitation is for ${info.p} ${info.p === 1 ? "guest" : "guests"}.`;
  const already = card.querySelector(`[value="${guest.rsvp}"]`);
  if (already) already.checked = true;

  card.querySelector("[data-i-send]").addEventListener("click", () => {
    const pick = card.querySelector('[name="reply"]:checked');
    if (!pick) {
      toast("Choose Going, Maybe or Can't come first.", "error");
      return;
    }
    const words = {
      going: "You're coming. See you there!",
      maybe: "Thanks for letting us know.",
      declined: "Sorry you can't make it. Thank you for replying.",
    };
    guest.rsvp = pick.value;
    guest.repliedAt = new Date().toISOString();
    Store.updateBooking(booking.id, { guestList: booking.guestList });
    document.querySelector("[data-i-question]").textContent =
      "Reply sent. " + words[pick.value];
    card.querySelector("[data-i-send]").textContent = "Change my reply";
    if (pick.value === "going") confetti();
    toast("Shukriya! Your reply has been sent to the host.", "success");
  });
});
