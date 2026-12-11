(() => {
  "use strict";
  const API = "api/index.php?action=";
  const rawAdd = document.addEventListener.bind(document);
  let releaseReady;
  const ready = new Promise((resolve) => {
    releaseReady = resolve;
  });

  document.addEventListener = function (type, listener, options) {
    if (type === "DOMContentLoaded" && typeof listener === "function") {
      const delayed = (event) =>
        ready.then(() => listener.call(document, event));
      return rawAdd(type, delayed, options);
    }
    return rawAdd(type, listener, options);
  };

  const request = async (action, payload = null, extra = {}) => {
    const url = API + action + (extra.query || "");
    const options = {
      method: payload ? "POST" : "GET",
      credentials: "same-origin",
      headers: {},
      ...extra.options,
    };
    if (payload) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(payload);
    }
    const response = await fetch(url, options);
    const result = await response
      .json()
      .catch(() => ({ ok: false, message: "Invalid server response." }));
    if (!response.ok || result.ok === false)
      throw new Error(result.message || "Request failed.");
    return result;
  };
  const setLocal = (key, value) =>
    localStorage.setItem("jashn_" + key, JSON.stringify(value));

  // demo account
  window.ensureDemoAccount = () => {};

  const invite = new URLSearchParams(location.search).get("invite");
  request("bootstrap", null, {
    query: invite ? "&invite=" + encodeURIComponent(invite) : "",
  })
    .then((data) => {
      if (data.user) {
        setLocal("user", data.user);
        setLocal("accounts", [data.user]);
        setLocal("bookings", data.bookings || []);
      } else if (invite) {
        setLocal("bookings", data.bookings || []);
      } else {
        setLocal("user", null);
        setLocal("bookings", []);
        setLocal("accounts", []);
      }
      window.JASHN_BACKEND_READY = true;
    })
    .catch((error) => {
      console.error("[Jashn backend]", error.message);
      window.JASHN_BACKEND_ERROR = error.message;
    })
    .finally(releaseReady);

  if (typeof Store !== "undefined") {
    const oldSaveBookings = Store.saveBookings.bind(Store);
    Store.saveBookings = function (list) {
      oldSaveBookings(list);
      request(
        "save_bookings",
        { bookings: list },
        { options: { keepalive: true } },
      ).catch((err) => console.error("[Jashn booking sync]", err.message));
    };

    const oldSaveAccount = Store.saveAccount.bind(Store);
    let lastAccountSave = Promise.resolve();
    Store.saveAccount = function (account) {
      oldSaveAccount(account);
      lastAccountSave = request("save_profile", account, {
        options: { keepalive: true },
      })
        .then((result) => {
          if (result.user) {
            const current = Store.user();
            if (current && current.email === account.email)
              setLocal("user", {
                ...result.user,
                cards: account.cards || current.cards || [],
              });
          }
          return result;
        })
        .catch((err) => {
          console.error("[Jashn profile sync]", err.message);
          if (location.pathname.endsWith("register.html")) alert(err.message);
          throw err;
        });
      return lastAccountSave;
    };

    const oldLogin = Store.login.bind(Store);
    Store.login = function (account) {
      oldLogin(account);
      lastAccountSave.catch(() => {});
    };

    const oldUpdateBooking = Store.updateBooking.bind(Store);
    Store.updateBooking = function (id, changes, note) {
      const result = oldUpdateBooking(id, changes, note);
      if (
        location.pathname.endsWith("/rsvp.html") ||
        location.pathname === "rsvp.html"
      ) {
        const code = new URLSearchParams(location.search).get("invite") || "";
        const guest =
          result &&
          (result.guestList || []).find((g) => code.endsWith("-" + g.id));
        if (guest)
          request(
            "guest_reply",
            { invite: code, reply: guest.rsvp },
            { options: { keepalive: true } },
          ).catch((err) => console.error("[Jashn RSVP sync]", err.message));
      }
      return result;
    };
  }

  rawAdd(
    "submit",
    async (event) => {
      const form = event.target;
      if (!form || !form.matches || !form.matches("[data-login]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const error = document.querySelector("[data-login-error]");
      if (error) error.hidden = true;
      if (!form.reportValidity()) return;
      try {
        const email = form.email.value.trim();
        const password =
          typeof window.demoHash === "function"
            ? window.demoHash(form.password.value)
            : form.password.value;
        const result = await request("login", { email, password });
        setLocal("user", result.user);
        setLocal("accounts", [result.user]);
        const to =
          sessionStorage.getItem("jashn_after_login") || "dashboard.html";
        sessionStorage.removeItem("jashn_after_login");
        sessionStorage.setItem(
          "jashn_toast",
          "Welcome back, " + result.user.name.split(" ")[0] + ".",
        );
        location.href = to;
      } catch (err) {
        if (error) {
          error.textContent = err.message;
          error.hidden = false;
        }
      }
    },
    true,
  );

  rawAdd(
    "click",
    (event) => {
      if (event.target.closest && event.target.closest("[data-logout]")) {
        request("logout", {}).catch(() => {});
      }
    },
    true,
  );
})();
