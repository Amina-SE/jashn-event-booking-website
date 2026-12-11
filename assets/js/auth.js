document.addEventListener("DOMContentLoaded", () => {
  ensureDemoAccount();
  const next = () => {
    const to = sessionStorage.getItem("jashn_after_login") || "dashboard.html";
    sessionStorage.removeItem("jashn_after_login");
    return to;
  };

  const login = document.querySelector("[data-login]");
  if (login) {
    const error = document.querySelector("[data-login-error]");
    login.addEventListener("submit", (e) => {
      e.preventDefault();
      error.hidden = true;
      if (!checkFields(login)) return;
      const account = Store.findAccount(login.email.value.trim());
      if (!account) {
        error.innerHTML =
          'No account uses this email. <a href="register.html">Create one</a> to continue.';
        error.hidden = false;
      } else if (!account.passwordHash) {
        const via = account.provider === "facebook" ? "Facebook" : "Google";
        error.textContent = `This account signs in with ${via}. Use the ${via} button below.`;
        error.hidden = false;
      } else if (account.passwordHash !== demoHash(login.password.value)) {
        error.textContent = "That password is wrong. Try again.";
        error.hidden = false;
      } else {
        Store.login(account);
        sessionStorage.setItem(
          "jashn_toast",
          `Welcome back, ${account.name.split(" ")[0]}.`,
        );
        location.href = next();
      }
    });
  }

  document
    .querySelectorAll("[data-social]")
    .forEach((btn) =>
      btn.addEventListener("click", () =>
        socialSignIn(btn.dataset.social, next),
      ),
    );

  const reg = document.querySelector("[data-register]");
  if (!reg) return;
  const steps = reg.querySelectorAll(".wizard-step");
  const bar = document.querySelectorAll("[data-reg-steps] li");
  const nextBtn = reg.querySelector("[data-next]");
  const backBtn = reg.querySelector("[data-back]");
  const skipBtn = reg.querySelector("[data-skip]");
  const card = createBankCard(reg.querySelector("[data-card-stage]"), reg);
  let step = 0;

  function goTo(n) {
    steps[step].classList.remove("active");
    step = n;
    steps[step].classList.add("active");
    bar.forEach((li, i) => {
      li.classList.toggle("done", i < step);
      li.classList.toggle("current", i === step);
    });
    backBtn.hidden = skipBtn.hidden = step === 0;
    nextBtn.textContent = step === 1 ? "Create account" : "Continue";
    if (step === 1) {
      initReveal();

      if (!reg.cardHolder.value) {
        reg.cardHolder.value = reg.fullName.value.trim();
        reg.cardHolder.dispatchEvent(new Event("input"));
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  reg.email.addEventListener("input", () => reg.email.setCustomValidity(""));
  backBtn.addEventListener("click", () => goTo(0));
  nextBtn.addEventListener("click", () => {
    if (step === 0) {
      const taken = Store.findAccount(reg.email.value.trim());
      reg.email.setCustomValidity(taken ? "taken" : "");
      document.querySelector("[data-email-error]").textContent = taken
        ? "An account already uses this email. Log in instead."
        : "Enter a valid email.";
      if (checkFields(steps[0])) goTo(1);
    } else if (checkFields(steps[1])) {
      finish(card.safeDetails());
    }
  });
  skipBtn.addEventListener("click", () => {
    const terms = reg.terms;
    if (!terms.checked) {
      terms.focus();
      steps[1].classList.add("was-validated");
      return;
    }
    finish(null);
  });

  function finish(savedCard) {
    const cards = savedCard
      ? [{ id: 1, ...savedCard, verified: false, isDefault: true }]
      : [];
    const account = {
      name: reg.fullName.value.trim(),
      email: reg.email.value.trim(),
      phone: reg.phone.value.trim(),
      city: reg.city.value,
      passwordHash: demoHash(reg.password.value),
      cards,
    };
    Store.saveAccount(account);
    Store.login(account);
    document.querySelector("[data-welcome-name]").textContent =
      "Welcome, " + account.name.split(" ")[0];
    document.querySelector("[data-welcome-note]").textContent = savedCard
      ? "Your account is ready. One more thing about your card…"
      : "Your account is ready. Taking you to your events…";
    document.querySelector("[data-welcome]").classList.add("show");
    confetti();
    if (!savedCard) {
      setTimeout(() => {
        location.href = next();
      }, 2600);
      return;
    }

    setTimeout(() => {
      document.querySelector("[data-welcome]").classList.remove("show");
      const goOn = () => {
        location.href = next();
      };
      document
        .getElementById("verifyModal")
        ?.removeEventListener("hidden.bs.modal", goOn);
      askToVerify(cards[0], account.email, () => {
        Store.saveCards(Store.cards().map((c) => ({ ...c, verified: true })));
        sessionStorage.setItem("jashn_toast", "Card verified. You're all set.");
      });
      document
        .getElementById("verifyModal")
        .addEventListener("hidden.bs.modal", goOn, { once: true });
    }, 2200);
  }
});

function socialSignIn(provider, next) {
  const brand =
    provider === "google"
      ? {
          name: "Google",
          colour: "#1a73e8",
          logo: document.querySelector('[data-social="google"] svg').outerHTML,
          gets: "name, email address and profile picture",
        }
      : {
          name: "Facebook",
          colour: "#1877F2",
          logo: document.querySelector('[data-social="facebook"] svg')
            .outerHTML,
          gets: "name, email address and profile picture",
        };
  const remembered = Store.get("social_" + provider, []);

  let el = document.getElementById("socialModal");
  if (!el) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="modal fade" id="socialModal" tabindex="-1" aria-labelledby="socialTitle" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered"><div class="modal-content social-sheet">
                <div class="modal-body p-4 p-md-5"></div>
            </div></div>
        </div>`,
    );
    el = document.getElementById("socialModal");
  }
  const body = el.querySelector(".modal-body");
  const modal = bootstrap.Modal.getOrCreateInstance(el);
  const head = (
    title,
    sub,
  ) => `<button type="button" class="btn-close position-absolute top-0 end-0 m-3" data-bs-dismiss="modal" aria-label="Close"></button>
        <div class="text-center mb-4"><div class="social-logo">${brand.logo}</div>
        <h2 class="modal-title mb-1" id="socialTitle">${title}</h2><p class="muted mb-0">${sub}</p></div>`;

  function choose() {
    body.innerHTML =
      head(`Sign in with ${brand.name}`, "to continue to Jashn") +
      `
            <div class="d-grid gap-2">
                ${remembered
                  .map(
                    (
                      a,
                      i,
                    ) => `<button type="button" class="account-row" data-pick="${i}">
                    <span class="avatar">${html.esc(a.name.charAt(0).toUpperCase())}</span>
                    <span class="text-start"><strong class="d-block">${html.esc(a.name)}</strong><small class="muted">${html.esc(a.email)}</small></span></button>`,
                  )
                  .join("")}
                <button type="button" class="account-row" data-other><span class="avatar plus">+</span><span class="text-start"><strong>Use another account</strong></span></button>
            </div>`;
    body
      .querySelectorAll("[data-pick]")
      .forEach((b) =>
        b.addEventListener("click", () =>
          consent(remembered[Number(b.dataset.pick)]),
        ),
      );
    body.querySelector("[data-other]").addEventListener("click", other);
  }

  function other() {
    body.innerHTML =
      head(`Sign in with ${brand.name}`, `Enter your ${brand.name} account`) +
      `
            <form novalidate data-social-form>
                <label class="form-label" for="sEmail">Email</label>
                <input class="form-control" type="email" id="sEmail" required placeholder="${provider === "google" ? "you@gmail.com" : "you@example.com"}">
                <div class="invalid-feedback">Enter a valid email.</div>
                <label class="form-label mt-3" for="sName">Full name</label>
                <input class="form-control" id="sName" required minlength="3" maxlength="60">
                <div class="invalid-feedback">Enter your full name.</div>
                <div class="d-flex justify-content-between mt-4">
                    <button type="button" class="btn btn-line" data-back>${remembered.length ? "Back" : "Cancel"}</button>
                    <button type="submit" class="btn btn-maroon">Next</button>
                </div>
            </form>`;
    const form = body.querySelector("[data-social-form]");
    form.sEmail.focus();
    form.sEmail.addEventListener("change", () => {
      const known = Store.findAccount(form.sEmail.value.trim());
      if (known && !form.sName.value) form.sName.value = known.name;
    });
    body
      .querySelector("[data-back]")
      .addEventListener("click", () =>
        remembered.length ? choose() : modal.hide(),
      );
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!checkFields(form)) return;
      consent({
        name: form.sName.value.trim(),
        email: form.sEmail.value.trim(),
      });
    });
  }

  function consent(person) {
    const existing = Store.findAccount(person.email);
    body.innerHTML =
      head(
        `Continue as ${html.esc(person.name.split(" ")[0])}?`,
        html.esc(person.email),
      ) +
      `
            <div class="consent-box">
                <p class="fw-bold mb-2">${brand.name} will share your ${brand.gets} with Jashn.</p>
                <p class="small muted mb-0">${existing ? "This email already has a Jashn account, so it will be linked to your " + brand.name + " sign-in." : "A new Jashn account will be created for you."}
                Your ${brand.name} password is never shared with Jashn.</p>
            </div>
            <div class="d-flex justify-content-between mt-4">
                <button type="button" class="btn btn-line" data-cancel>Cancel</button>
                <button type="button" class="btn btn-maroon" data-go>Continue</button>
            </div>`;
    body
      .querySelector("[data-cancel]")
      .addEventListener("click", () => modal.hide());
    body.querySelector("[data-go]").addEventListener("click", () => {
      const list = Store.get("social_" + provider, []).filter(
        (a) => a.email.toLowerCase() !== person.email.toLowerCase(),
      );
      Store.set("social_" + provider, [person, ...list].slice(0, 4));

      let account = existing;
      if (account) {
        account = {
          ...account,
          providers: [...new Set([...(account.providers || []), provider])],
        };
      } else {
        account = {
          name: person.name,
          email: person.email,
          phone: "",
          city: "Rawalpindi",
          passwordHash: null,
          provider,
          providers: [provider],
          cards: [],
        };
      }
      Store.saveAccount(account);
      Store.login(account);
      sessionStorage.setItem(
        "jashn_toast",
        existing
          ? `Welcome back, ${account.name.split(" ")[0]}. Your ${brand.name} sign-in is now linked.`
          : `Welcome, ${account.name.split(" ")[0]}. Add your mobile number in Profile so the venue can reach you.`,
      );
      body.innerHTML = `<div class="text-center py-4"><div class="spinner-border" style="color:${brand.colour}" role="status"></div><p class="muted mt-3 mb-0">Signing you in…</p></div>`;
      setTimeout(() => {
        location.href = next();
      }, 900);
    });
  }

  remembered.length ? choose() : other();
  modal.show();
}
