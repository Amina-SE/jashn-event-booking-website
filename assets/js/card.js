function createBankCard(root, form) {
  const card = root.querySelector("[data-card]");
  const tilt = root.querySelector("[data-card-tilt]");
  const out = {
    number: card.querySelector("[data-card-number]"),
    holder: card.querySelector("[data-card-holder]"),
    expiry: card.querySelector("[data-card-expiry]"),
    cvv: card.querySelector("[data-card-cvv]"),
    brand: card.querySelector("[data-card-brand]"),
  };
  const input = form
    ? {
        number: form.querySelector('[data-card-in="number"]'),
        holder: form.querySelector('[data-card-in="holder"]'),
        expiry: form.querySelector('[data-card-in="expiry"]'),
        cvv: form.querySelector('[data-card-in="cvv"]'),
      }
    : {};
  let digits = "";

  const brandOf = (d) =>
    /^4/.test(d)
      ? "VISA"
      : /^(5[1-5]|2[2-7])/.test(d)
        ? "MASTERCARD"
        : /^3[47]/.test(d)
          ? "AMEX"
          : "CARD";
  const lengthFor = (d) => (brandOf(d) === "AMEX" ? 15 : 16);

  function drawNumber(newDigits, masked = false) {
    const len = lengthFor(newDigits);
    const groups = len === 15 ? [4, 6, 5] : [4, 4, 4, 4];
    let pos = 0;
    out.number.innerHTML = groups
      .map((size) => {
        let g = '<span class="grp">';
        for (let k = 0; k < size; k++, pos++) {
          const ch = newDigits[pos];
          const show =
            ch === undefined ? "•" : masked && pos < len - 4 ? "•" : ch;

          const fresh = ch !== undefined && pos >= digits.length && !masked;
          g += `<span class="d${ch !== undefined ? " on" : ""}" style="${fresh ? "" : "animation:none"}">${show}</span>`;
        }
        return g + "</span>";
      })
      .join("");
    digits = newDigits;
    const b = brandOf(newDigits);
    if (out.brand.textContent !== b) {
      out.brand.style.opacity = 0;
      setTimeout(() => {
        out.brand.textContent = b;
        out.brand.style.opacity = 1;
      }, 150);
    }
  }

  const flip = (on) => card.classList.toggle("flipped", on);
  card.addEventListener("click", () => {
    const toBack = !card.classList.contains("flipped");
    flip(toBack);
    if (toBack && input.cvv) input.cvv.focus();
  });

  if (form) {
    input.number.addEventListener("input", () => {
      const raw = input.number.value.replace(/\D/g, "");
      const clean = raw.slice(0, lengthFor(raw));
      input.number.value =
        lengthFor(clean) === 15
          ? clean.replace(/^(\d{4})(\d{0,6})(\d{0,5}).*/, (m, a, b, c) =>
              [a, b, c].filter(Boolean).join(" "),
            )
          : clean.replace(/(\d{4})(?=\d)/g, "$1 ");
      input.number.setCustomValidity(
        clean.length === lengthFor(clean) ? "" : "short",
      );
      input.cvv.maxLength = lengthFor(clean) === 15 ? 4 : 3;
      drawNumber(clean);
    });
    input.holder.addEventListener("input", () => {
      out.holder.textContent =
        input.holder.value.trim().toUpperCase() || "YOUR NAME";
    });
    input.expiry.addEventListener("input", (e) => {
      let v = input.expiry.value.replace(/\D/g, "").slice(0, 4);
      if (v.length === 1 && Number(v) > 1) v = "0" + v; //

      if (
        v.length >= 2 &&
        (Number(v.slice(0, 2)) > 12 || Number(v.slice(0, 2)) === 0)
      )
        v = v.slice(0, 1) + v.slice(2);
      if (
        v.length >= 3 ||
        (v.length === 2 && e.inputType !== "deleteContentBackward")
      )
        v = v.slice(0, 2) + "/" + v.slice(2);
      input.expiry.value = v;
      out.expiry.textContent = v || "MM/YY";
      const problem = expiryProblem(v);
      input.expiry.setCustomValidity(problem ? "bad" : "");
      const fb = input.expiry.parentElement.querySelector(".invalid-feedback");
      if (fb) fb.textContent = problem || "Enter a future date as MM/YY.";

      input.expiry.classList.toggle("is-invalid", v.length === 5 && !!problem);
    });
    input.cvv.addEventListener("input", () => {
      input.cvv.value = input.cvv.value.replace(/\D/g, "");
      out.cvv.textContent = "•"
        .repeat(input.cvv.value.length)
        .padEnd(input.cvv.maxLength, "○");
      input.cvv.setCustomValidity(
        input.cvv.value.length === input.cvv.maxLength ? "" : "short",
      );
    });

    input.cvv.addEventListener("focus", () => flip(true));
    input.cvv.addEventListener("blur", () => flip(false));
    ["number", "holder", "expiry"].forEach((k) =>
      input[k].addEventListener("focus", () => flip(false)),
    );

    form.querySelectorAll('[name="tone"]').forEach((r) =>
      r.addEventListener("change", () => {
        card.dataset.tone = r.value;
      }),
    );
  }

  root.addEventListener("pointermove", (e) => {
    if (reduceMotion || e.pointerType === "touch") return;
    const r = root.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tilt.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 12}deg)`;
    card.style.setProperty("--shine", x * 80 + "%");
  });
  root.addEventListener("pointerleave", () => {
    tilt.style.transform = "";
    card.style.setProperty("--shine", "-30%");
  });

  drawNumber("");

  return {
    showSaved(saved) {
      card.dataset.tone = saved.tone || "maroon";
      const fake =
        (saved.brand === "AMEX"
          ? "37"
          : saved.brand === "MASTERCARD"
            ? "51"
            : "4"
        ).padEnd(lengthFor(saved.brand === "AMEX" ? "37" : "4") - 4, "0") +
        saved.last4;
      digits = fake;
      drawNumber(fake, true);
      out.brand.textContent = saved.brand;
      out.holder.textContent = saved.holder.toUpperCase();
      out.expiry.textContent = saved.expiry;
    },

    safeDetails() {
      return {
        brand: brandOf(digits),
        last4: digits.slice(-4),
        holder: input.holder.value.trim(),
        expiry: input.expiry.value,
        tone: card.dataset.tone,
      };
    },
    flip,
  };
}

function expiryProblem(v) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return "Enter the expiry as MM/YY, for example 08/29.";
  const month = Number(m[1]),
    year = 2000 + Number(m[2]);
  const now = new Date();
  if (month < 1 || month > 12)
    return "Month error: the month must be between 01 and 12.";
  if (year < now.getFullYear())
    return (
      "Year error: " +
      year +
      " has already passed. Enter " +
      now.getFullYear() +
      " or later."
    );
  if (year === now.getFullYear() && month < now.getMonth() + 1)
    return "Month error: that month has already passed this year. Enter this month or a later one.";
  return "";
}
function expiryValid(v) {
  return expiryProblem(v) === "";
}

function askToVerify(card, email, onVerified) {
  let el = document.getElementById("verifyModal");
  if (!el) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="modal fade" id="verifyModal" tabindex="-1" aria-labelledby="verifyTitle" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered"><div class="modal-content text-center">
                <div class="modal-body p-4 p-md-5">
                    <div class="mail-icon" aria-hidden="true">
                        <svg viewBox="0 0 64 64"><rect x="6" y="14" width="52" height="38" rx="6"/><path d="M8 18L32 36L56 18"/></svg>
                    </div>
                    <h2 class="modal-title mb-2" id="verifyTitle">Check your email</h2>
                    <p data-verify-text></p>
                    <p class="small muted mb-4">The card shows as <strong>awaiting verification</strong> until you confirm it, and can't be used for payments before then.</p>
                    <div class="d-grid gap-2">
                        <button class="btn btn-maroon" type="button" data-verify-yes>I've confirmed it</button>
                        <button class="btn btn-line" type="button" data-verify-resend>Resend the email</button>
                        <button class="btn btn-link-plain mt-1" type="button" data-bs-dismiss="modal">I'll do it later</button>
                    </div>
                    <p class="small muted mt-3 mb-0">Demo: no real email is sent yet. In the PHP version the server sends it.</p>
                </div>
            </div></div>
        </div>`,
    );
    el = document.getElementById("verifyModal");
  }
  el.querySelector("[data-verify-text]").innerHTML =
    `We've sent a verification email to <strong>${html.esc(email)}</strong> to link your <strong>${card.brand} card ending ${card.last4}</strong> to your Jashn account. Open it and press <em>Confirm this card</em>.`;
  const modal = bootstrap.Modal.getOrCreateInstance(el);
  el.querySelector("[data-verify-yes]").onclick = () => {
    modal.hide();
    onVerified && onVerified();
  };
  el.querySelector("[data-verify-resend]").onclick = () =>
    toast("Verification email sent again to " + email + ".", "success");
  modal.show();
}

function miniCardHTML(c, extra = "") {
  return `<div class="mini-card" data-tone="${c.tone}">
        <span class="mc-brand">${c.brand}</span>
        <span class="mc-num">•••• ${c.last4}</span>
        <span class="mc-exp">${c.expiry}</span>
        ${extra}
    </div>`;
}
