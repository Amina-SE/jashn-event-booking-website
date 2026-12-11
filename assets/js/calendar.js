function createCalendar(root, venue, onSelect, selectedIso = "") {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const first = new Date(today);
  first.setDate(first.getDate() + JASHN.rules.minNoticeDays);
  const months = Array.from(
    { length: 12 },
    (_, i) => new Date(today.getFullYear(), today.getMonth() + i, 1),
  );
  let index = 0;
  if (selectedIso) {
    const s = new Date(selectedIso + "T00:00:00");
    index = Math.max(
      0,
      months.findIndex(
        (m) =>
          m.getFullYear() === s.getFullYear() && m.getMonth() === s.getMonth(),
      ),
    );
  }
  let selected = selectedIso;

  root.innerHTML = `
        <div class="cal-top">
            <button type="button" class="cal-nav" data-prev aria-label="Previous month">‹</button>
            <h4 aria-live="polite" data-title></h4>
            <button type="button" class="cal-nav" data-next aria-label="Next month">›</button>
        </div>
        <div class="cal-months" data-months>${months
          .map(
            (m, i) =>
              `<button type="button" data-m="${i}">${m.toLocaleDateString("en-GB", { month: "short", year: "2-digit" })}</button>`,
          )
          .join("")}</div>
        <div class="cal-grid-wrap"><div class="cal-grid" data-grid></div></div>
        <div class="cal-legend"><span><i class="free"></i>Both slots free</span><span><i class="partial"></i>One slot left</span><span><i class="full"></i>Fully booked</span><span><i class="closed"></i>Closed</span></div>`;

  const grid = root.querySelector("[data-grid]");

  function draw(direction) {
    const month = months[index];
    root.querySelector("[data-title]").textContent = month.toLocaleDateString(
      "en-GB",
      { month: "long", year: "numeric" },
    );
    root.querySelector("[data-prev]").disabled = index === 0;
    root.querySelector("[data-next]").disabled = index === months.length - 1;
    root
      .querySelectorAll("[data-m]")
      .forEach((b) =>
        b.classList.toggle("active", Number(b.dataset.m) === index),
      );

    const chip = root.querySelector(`[data-m="${index}"]`),
      strip = chip.parentElement;
    strip.scrollTo({
      left: chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2,
      behavior: "auto",
    });

    const blanks = (month.getDay() + 6) % 7;
    const days = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    let cells = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      .map((d) => `<div class="cal-dow">${d}</div>`)
      .join("");
    cells += "<div></div>".repeat(blanks);

    for (let d = 1; d <= days; d++) {
      const date = new Date(month.getFullYear(), month.getMonth(), d);
      const iso = isoDate(date);
      const past = date < first;
      const closed = !past && sampleClosed(venue.id, iso);
      const lunch = !past && !closed && slotFree(venue.id, iso, "lunch");
      const dinner = !past && !closed && slotFree(venue.id, iso, "dinner");
      const state = past
        ? "past"
        : closed
          ? "closed"
          : lunch && dinner
            ? "free"
            : lunch || dinner
              ? "partial"
              : "full";
      const label = past
        ? ""
        : closed
          ? "closed"
          : state === "full"
            ? "fully booked"
            : (lunch ? "lunch free" : "lunch taken") +
              ", " +
              (dinner ? "dinner free" : "dinner taken");
      cells += `<button type="button" class="cal-day ${state}${isWeekend(iso) ? " weekend" : ""}${iso === selected ? " selected" : ""}"
                        data-iso="${iso}" ${past || closed ? "disabled" : ""} aria-label="${niceDate(iso)}${label ? ", " + label : ""}">
                        <span class="num">${d}</span>
                        ${
                          past
                            ? ""
                            : closed
                              ? '<span class="price">Closed</span>'
                              : `<span class="price">${shortPrice(venuePriceOn(venue, iso))}</span>
                        <span class="dots"><i class="${lunch ? "" : "taken"}"></i><i class="${dinner ? "" : "taken"}"></i></span>`
                        }
                     </button>`;
    }
    grid.innerHTML = cells;
    grid.classList.remove("slide-left", "slide-right");
    if (direction) {
      void grid.offsetWidth;
      grid.classList.add(direction > 0 ? "slide-left" : "slide-right");
    }
  }

  function go(to) {
    to = Math.max(0, Math.min(months.length - 1, to));
    if (to === index) return;
    const dir = to > index ? 1 : -1;
    index = to;
    draw(dir);
  }

  root
    .querySelector("[data-prev]")
    .addEventListener("click", () => go(index - 1));
  root
    .querySelector("[data-next]")
    .addEventListener("click", () => go(index + 1));
  root.querySelector("[data-months]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-m]");
    if (b) go(Number(b.dataset.m));
  });
  grid.addEventListener("click", (e) => {
    const day = e.target.closest(".cal-day");
    if (!day || day.disabled) return;
    selected = day.dataset.iso;
    grid
      .querySelectorAll(".cal-day.selected")
      .forEach((c) => c.classList.remove("selected"));
    day.classList.add("selected");
    onSelect(selected);
  });

  let startX = null;
  grid.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
  });
  grid.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 60) go(index + (dx < 0 ? 1 : -1));
    startX = null;
  });

  draw(0);
  if (selected) onSelect(selected);
}
