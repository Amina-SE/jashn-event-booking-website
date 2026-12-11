document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("[data-filters]");
  const grid = document.querySelector("[data-results]");
  const count = document.querySelector("[data-result-count]");
  const empty = document.querySelector("[data-empty]");
  const chips = document.querySelector("[data-kind-chips]");
  let kind = "";

  form.event.insertAdjacentHTML(
    "beforeend",
    JASHN.events
      .map((e) => `<option value="${e.slug}">${e.name}</option>`)
      .join(""),
  );
  const kinds = ["All", ...new Set(JASHN.venues.map((v) => v.kind))];
  chips.innerHTML = kinds
    .map(
      (k, i) =>
        `<button type="button" class="chip${i === 0 ? " active" : ""}" data-kind="${i === 0 ? "" : k}">${k}</button>`,
    )
    .join("");
  chips.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-kind]");
    if (!btn) return;
    kind = btn.dataset.kind;
    chips
      .querySelectorAll(".chip")
      .forEach((c) => c.classList.toggle("active", c === btn));
    render();
  });

  ["event", "guests", "date"].forEach((k) => {
    if (param(k)) form[k].value = param(k);
  });

  function render() {
    const ev = form.event.value;
    const guests = Number(form.guests.value) || 0;
    const date = form.date.value;
    let list = JASHN.venues.filter(
      (v) =>
        (!ev || v.events.includes(ev)) &&
        (!guests || (guests <= v.capacity && guests >= v.minGuests)) &&
        (!kind || v.kind === kind),
    );

    const sort = form.sort.value;
    list.sort((a, b) =>
      sort === "price"
        ? a.basePrice - b.basePrice
        : sort === "capacity"
          ? b.capacity - a.capacity
          : b.rating - a.rating,
    );

    if (date) {
      const free = (v) =>
        (slotFree(v.id, date, "lunch") ? 1 : 0) +
        (slotFree(v.id, date, "dinner") ? 1 : 0);
      list.sort((a, b) => free(b) - free(a));
    }

    grid.innerHTML = list.map((v, i) => venueCardHTML(v, i, date)).join("");
    empty.hidden = list.length > 0;
    const evName = ev ? eventBySlug(ev).name.toLowerCase() + " " : "";
    count.textContent = `${list.length} ${list.length === 1 ? "venue" : "venues"} for your ${evName || ""}celebration${date ? " on " + niceDate(date) : ""}`;

    const qs = new URLSearchParams();
    ["event", "guests", "date"].forEach(
      (k) => form[k].value && qs.set(k, form[k].value),
    );
    history.replaceState(
      null,
      "",
      "venues.html" + (qs.toString() ? "?" + qs : ""),
    );
    Plan.set({
      event: form.event.value,
      guests: Number(form.guests.value) || "",
    });
  }

  form.addEventListener("input", render);
  form.addEventListener("reset", () =>
    setTimeout(() => {
      kind = "";
      chips.querySelector(".chip").click();
    }, 0),
  );
  document
    .querySelector("[data-clear]")
    .addEventListener("click", () => form.reset());
  render();
});
