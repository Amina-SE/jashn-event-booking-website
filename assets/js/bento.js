document.addEventListener("DOMContentLoaded", () => {
  const grid = document.querySelector("[data-bento]");
  const dialog = document.querySelector("[data-bento-dialog]");
  if (!grid || !dialog) return;

  const tiles = [...grid.querySelectorAll(".bento-tile")];
  const player = dialog.querySelector("video");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  const hoverDevice = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;
  const previews = !reduce && !saveData;
  const play = (v) =>
    v.play().catch(() => {
      /* the poster stays visible */
    });
  const toPoster = (v) => {
    v.pause();
    v.load();
  };

  if (previews && hoverDevice) {
    tiles.forEach((tile) => {
      const v = tile.querySelector("video");
      let wait;
      const start = () => {
        clearTimeout(wait);
        wait = setTimeout(() => {
          if (!dialog.open) play(v);
        }, 120);
      };
      const stop = () => {
        clearTimeout(wait);
        toPoster(v);
      };
      tile.addEventListener("mouseenter", start);
      tile.addEventListener("mouseleave", stop);
      tile.addEventListener("focus", () => {
        if (tile.matches(":focus-visible")) start();
      });
      tile.addEventListener("blur", stop);
    });
  } else if (previews && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const v = entry.target.querySelector("video");
          if (entry.isIntersecting && !dialog.open) play(v);
          else v.pause();
        }),
      { threshold: 0.4 },
    );
    tiles.forEach((t) => io.observe(t));
  }

  let opener = null;
  tiles.forEach((tile) =>
    tile.addEventListener("click", () => {
      opener = tile;
      tiles.forEach((t) => toPoster(t.querySelector("video")));
      player.poster = tile.querySelector("video").poster;
      player.src = tile.dataset.video;
      dialog.querySelector(".bento-dialog-caption strong").textContent =
        tile.dataset.title;
      dialog.querySelector(".bento-dialog-caption span").textContent =
        tile.dataset.sub;
      dialog.showModal();
      player.play().catch(() => {
        /* the viewer can press play */
      });
    }),
  );

  const closeDialog = () => {
    if (dialog.open) dialog.close();
  };
  dialog
    .querySelector("[data-bento-close]")
    .addEventListener("click", closeDialog);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    if (opener) opener.focus();
    if (previews && !hoverDevice)
      tiles.forEach((t) => {
        const r = t.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) play(t.querySelector("video"));
      });
  });
});
