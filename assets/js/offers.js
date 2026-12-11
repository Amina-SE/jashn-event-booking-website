JASHN.rules.lateFeePercent = 5;
JASHN.rules.balanceDueHour = { lunch: 10, dinner: 18 };

JASHN.offers = {
  first: {
    key: "first",
    label: "Welcome offer",
    percent: 10,
    text: "10% off your first event",
  },
  third: {
    key: "third",
    label: "Every third event",
    percent: 15,
    text: "15% off your 3rd event, and every 3rd one after that",
  },
  combo: {
    key: "combo",
    label: "Two functions together",
    percent: 8,
    text: "8% off a function at the same venue within 3 days of another one",
  },
};

const isClosedBooking = (b) => ["cancelled", "expired"].includes(b.status);

function offerFor(venueId, iso, exceptId) {
  const mine = (Store.user() ? Store.myBookings() : []).filter(
    (b) => !isClosedBooking(b) && b.id !== exceptId,
  );
  const eligible = [];
  if (mine.length === 0) eligible.push(JASHN.offers.first);
  if (mine.length > 0 && (mine.length + 1) % 3 === 0)
    eligible.push(JASHN.offers.third);
  if (
    iso &&
    mine.some(
      (b) =>
        b.venueId === venueId &&
        Math.abs((new Date(b.date) - new Date(iso)) / 86400000) <= 3,
    )
  )
    eligible.push(JASHN.offers.combo);
  eligible.sort((a, b) => b.percent - a.percent);
  return { best: eligible[0] || null, eligible };
}

function applyDiscount(p, percent) {
  const subtotal = p.venuePrice + p.setup.price + p.catering + p.servicesTotal;
  const discount = percent ? Math.round((subtotal * percent) / 100) : 0;
  const tax = Math.round(
    ((subtotal - discount) * JASHN.rules.taxPercent) / 100,
  );
  const total = subtotal - discount + tax;
  return {
    ...p,
    subtotal,
    discount,
    tax,
    total,
    advance: Math.round((total * JASHN.rules.advancePercent) / 100),
  };
}

// ---- Paying the balance in time ----
function balanceDueAt(b) {
  const d = new Date(b.date + "T00:00:00");
  d.setHours(JASHN.rules.balanceDueHour[b.slot] ?? 18, 0, 0, 0);
  return d;
}

const owesBalance = (b) =>
  !isClosedBooking(b) && b.status !== "pending" && b.paid < b.total;
const isOverdue = (b) => owesBalance(b) && new Date() > balanceDueAt(b);
const lateFeeFor = (b) =>
  isOverdue(b)
    ? Math.round(((b.total - b.paid) * JASHN.rules.lateFeePercent) / 100)
    : 0;
const niceDue = (b) =>
  balanceDueAt(b).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }) +
  ", " +
  (b.slot === "lunch" ? "10 am" : "6 pm");
