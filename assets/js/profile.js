document.addEventListener("DOMContentLoaded", () => {
  let user = requireLogin();
  if (!user) return;
  const account = () => Store.findAccount(user.email);

  function persist(changes, oldEmail = user.email) {
    const updated = { ...Store.findAccount(oldEmail), ...changes };
    if (changes.email && changes.email !== oldEmail) {
      Store.set(
        "accounts",
        Store.accounts().filter(
          (a) => a.email.toLowerCase() !== oldEmail.toLowerCase(),
        ),
      );
    }
    Store.saveAccount(updated);
    Store.login(updated);
    user = Store.user();
  }
  const header = () => {
    document.querySelector("[data-p-name]").textContent = user.name;
    const linked = (user.providers || []).map((p) =>
      p === "google" ? "Google" : "Facebook",
    );
    document.querySelector("[data-p-email]").textContent =
      user.email +
      (user.city ? ", " + user.city : "") +
      (linked.length ? ". Signs in with " + linked.join(" and ") : "");
    initNav();
  };
  header();

  async function passwordIsRight(plain) {
    const hash = account().passwordHash;
    if (hash) return hash === demoHash(plain);
    try {
      const r = await fetch("api/index.php?action=verify_password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: demoHash(plain) }),
      });
      return !!(await r.json()).valid;
    } catch (err) {
      return false;
    }
  }

  function passwordMode() {
    const has = !!(account().passwordHash || account().hasPassword);
    const hideField = (input, hide) => {
      input.disabled = hide;

      input.form.querySelectorAll(`[for="${input.id}"]`).forEach((l) => {
        l.hidden = hide;
      });
      const wrap = input.closest(".pw-wrap") || input;
      wrap.hidden = hide;
      const fb = wrap.nextElementSibling;
      if (fb && fb.classList.contains("invalid-feedback")) fb.hidden = hide;
    };
    hideField(document.getElementById("oldPassword"), !has);
    hideField(document.getElementById("emailPassword"), !has);

    const emailPw = document.getElementById("emailPassword");
    let eNote = document.querySelector("[data-email-pw-note]");
    if (!has && !eNote)
      emailPw.form
        .querySelector("button[type=submit]")
        .insertAdjacentHTML(
          "beforebegin",
          '<p class="small muted mt-3 mb-0" data-email-pw-note>You signed in with Google or Facebook, so there is no current password to enter. Set a password below if you want one.</p>',
        );
    else if (has && eNote) eNote.remove();
    document.querySelector("[data-password-form] h2").textContent = has
      ? "Change password"
      : "Set a password";
    document.querySelector(
      "[data-password-form] button[type=submit]",
    ).textContent = has ? "Change password" : "Set password";
    let note = document.querySelector("[data-pw-note]");
    if (!has && !note) {
      document
        .querySelector("[data-password-form] h2")
        .insertAdjacentHTML(
          "afterend",
          '<p class="small muted" data-pw-note>You sign in with Google or Facebook. Set a password if you would also like to log in with your email.</p>',
        );
    } else if (has && note) note.remove();
  }
  passwordMode();

  const details = document.querySelector("[data-profile-form]");
  details.pName.value = user.name;
  details.pPhone.value = user.phone;
  details.pCity.value = user.city;
  details.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(details)) return;
    persist({
      name: details.pName.value.trim(),
      phone: details.pPhone.value.trim(),
      city: details.pCity.value,
    });
    header();
    toast("Profile saved.", "success");
  });

  const emailForm = document.querySelector("[data-email-form]");
  emailForm.newEmail.placeholder = user.email;
  emailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailForm.newEmail.value.trim();
    const taken =
      Store.findAccount(email) &&
      email.toLowerCase() !== user.email.toLowerCase();
    const same = email.toLowerCase() === user.email.toLowerCase();
    emailForm.newEmail.setCustomValidity(taken || same ? "bad" : "");
    document.querySelector("[data-email-msg]").textContent = taken
      ? "Another account already uses this email."
      : same
        ? "That is already your email."
        : "Enter a valid email.";
    const needsPw = !!(account().passwordHash || account().hasPassword);
    const wrong =
      needsPw &&
      !!emailForm.emailPassword.value &&
      !(await passwordIsRight(emailForm.emailPassword.value));
    emailForm.emailPassword.setCustomValidity(wrong ? "wrong" : "");
    document.querySelector("[data-email-pass-msg]").textContent = wrong
      ? "That password is wrong."
      : "Enter your current password.";
    if (!checkFields(emailForm)) return;

    const oldEmail = user.email;
    persist({ email }, oldEmail);

    Store.saveBookings(
      Store.bookings().map((b) =>
        b.userEmail === oldEmail ? { ...b, userEmail: email } : b,
      ),
    );
    header();
    emailForm.reset();
    emailForm.classList.remove("was-validated");
    emailForm.newEmail.placeholder = email;
    toast(
      "Email changed to " + email + ". Use it the next time you log in.",
      "success",
    );
  });
  ["newEmail", "emailPassword"].forEach((id) =>
    emailForm[id].addEventListener("input", () =>
      emailForm[id].setCustomValidity(""),
    ),
  );

  const passForm = document.querySelector("[data-password-form]");
  passForm.oldPassword.addEventListener("input", () =>
    passForm.oldPassword.setCustomValidity(""),
  );
  passForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const needsPw = !!(account().passwordHash || account().hasPassword);
    const wrong =
      needsPw &&
      !!passForm.oldPassword.value &&
      !(await passwordIsRight(passForm.oldPassword.value));
    passForm.oldPassword.setCustomValidity(wrong ? "wrong" : "");
    document.querySelector("[data-old-msg]").textContent = wrong
      ? "Your current password is wrong."
      : "Enter your current password.";
    if (!checkFields(passForm)) return;
    persist({
      passwordHash: demoHash(passForm.newPassword.value),
      hasPassword: true,
    });
    passForm.reset();
    passForm.classList.remove("was-validated");
    document.querySelector("#pStrength").dataset.level = 0;
    document.querySelector("#pStrength small").textContent = "";
    const wasSet = !!document.querySelector("[data-pw-note]");
    passwordMode();
    toast(
      wasSet
        ? "Password set. You can now also log in with your email."
        : "Password changed.",
      "success",
    );
  });

  const wallet = document.querySelector("[data-wallet]");
  const previewWrap = document.querySelector("[data-preview-wrap]");
  const preview = createBankCard(previewWrap, null);
  const noCard = document.querySelector("[data-no-card]");
  let selected = null;

  function drawWallet() {
    const cards = Store.cards();
    noCard.hidden = cards.length > 0;
    previewWrap.hidden = cards.length === 0;
    if (!cards.find((c) => c.id === selected))
      selected = (cards.find((c) => c.isDefault) || cards[0] || {}).id;
    const sel = cards.find((c) => c.id === selected);
    if (sel) preview.showSaved(sel);

    wallet.innerHTML = cards
      .map(
        (c) => `
            <div class="wallet-item${c.id === selected ? " selected" : ""}" data-card-id="${c.id}">
                <button type="button" class="border-0 bg-transparent p-0" data-select aria-label="Show ${c.brand} ending ${c.last4}">${miniCardHTML(c)}</button>
                <div class="info">
                    <strong>${c.brand} ending ${c.last4}</strong>
                    <div class="small muted">${html.esc(c.holder || user.name)}, expires ${c.expiry}</div>
                    <div class="d-flex flex-wrap gap-1 mt-1">
                        ${c.verified ? '<span class="badge-soft ok">Verified</span>' : '<span class="badge-soft wait">Awaiting verification</span>'}
                        ${c.isDefault ? '<span class="badge-soft def">Default</span>' : ""}
                    </div>
                </div>
                <div class="d-flex flex-column align-items-end gap-1">
                    ${c.verified ? "" : '<button class="btn-link-plain small" type="button" data-verify>Verify</button>'}
                    ${c.isDefault || !c.verified ? "" : '<button class="btn-link-plain small" type="button" data-default>Make default</button>'}
                    <button class="btn-link-plain small text-danger" type="button" data-remove>Remove</button>
                </div>
            </div>`,
      )
      .join("");
  }

  wallet.addEventListener("click", async (e) => {
    const item = e.target.closest("[data-card-id]");
    if (!item) return;
    const id = Number(item.dataset.cardId);
    let cards = Store.cards();
    const card = cards.find((c) => c.id === id);
    if (e.target.closest("[data-select]")) {
      selected = id;
      drawWallet();
      return;
    }
    if (e.target.closest("[data-default]")) {
      cards = cards.map((c) => ({ ...c, isDefault: c.id === id }));
      Store.saveCards(cards);
      drawWallet();
      toast(
        `${card.brand} ending ${card.last4} is now your default card.`,
        "success",
      );
    }
    if (e.target.closest("[data-verify]")) verify(card);
    if (e.target.closest("[data-remove]")) {
      const sure = await askConfirm({
        title: `Remove ${card.brand} ending ${card.last4}?`,
        text: "You can add it again later, but it will need to be verified again.",
        ok: "Remove card",
        cancel: "Keep it",
        danger: true,
      });
      if (!sure) return;
      cards = cards.filter((c) => c.id !== id);
      if (card.isDefault && cards.length) {
        const next = cards.find((c) => c.verified) || cards[0];
        next.isDefault = true;
      }
      Store.saveCards(cards);
      drawWallet();
      toast("Card removed.", "success");
    }
  });

  function verify(card) {
    askToVerify(card, user.email, () => {
      const cards = Store.cards().map((c) =>
        c.id === card.id ? { ...c, verified: true } : c,
      );

      if (!cards.some((c) => c.isDefault && c.verified))
        cards.forEach((c) => {
          c.isDefault = c.id === card.id;
        });
      Store.saveCards(cards);
      drawWallet();
      toast(
        `${card.brand} ending ${card.last4} is verified and ready to use.`,
        "success",
      );
    });
  }

  const cardForm = document.querySelector("[data-card-form]");
  const newCard = createBankCard(
    cardForm.querySelector("[data-new-stage]"),
    cardForm,
  );
  const addBtn = document.querySelector("[data-add-card]");
  addBtn.addEventListener("click", () => {
    cardForm.hidden = false;
    addBtn.hidden = true;
    cardForm.cardHolder.value = user.name;
    cardForm.cardHolder.dispatchEvent(new Event("input"));
    cardForm.makeDefault.checked = Store.cards().length === 0;
    cardForm.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => cardForm.cardNumber.focus(), 400);
  });
  const closeForm = () => {
    cardForm.hidden = true;
    addBtn.hidden = false;
    cardForm.reset();
    cardForm.classList.remove("was-validated");
  };
  cardForm
    .querySelector("[data-cancel-card]")
    .addEventListener("click", closeForm);
  cardForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkFields(cardForm)) return;
    const details = newCard.safeDetails();
    const cards = Store.cards();
    if (
      cards.some(
        (c) =>
          c.last4 === details.last4 &&
          c.brand === details.brand &&
          c.expiry === details.expiry,
      )
    ) {
      toast("This card is already saved.", "error");
      return;
    }
    const id = Math.max(0, ...cards.map((c) => c.id)) + 1;
    const card = {
      id,
      ...details,
      verified: false,
      isDefault: false,
      wantsDefault: cardForm.makeDefault.checked,
    };
    cards.push(card);
    Store.saveCards(cards);
    selected = id;
    closeForm();
    drawWallet();

    askToVerify(card, user.email, () => {
      const list = Store.cards().map((c) =>
        c.id === id ? { ...c, verified: true } : c,
      );
      if (card.wantsDefault || !list.some((c) => c.isDefault))
        list.forEach((c) => {
          c.isDefault = c.id === id;
        });
      Store.saveCards(list);
      drawWallet();
      toast(
        `${card.brand} ending ${card.last4} is verified and ready to use.`,
        "success",
      );
    });
  });

  drawWallet();
});
