(() => {
  const pages = [...document.querySelectorAll(".panel")];
  const picker = document.querySelector("#day");
  const prev = document.querySelector("#prev"),
    next = document.querySelector("#next");
  let current = 0;
  function focusHeading() {
    const heading = pages[current].querySelector("h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  document.querySelector(".skip").addEventListener("click", (event) => {
    event.preventDefault();
    focusHeading();
    pages[current].scrollIntoView();
  });
  function showPage() {
    const previous = pages[current];
    const focusInside = previous.contains(document.activeElement);
    const hash = location.hash.slice(1);
    current = Math.max(
      0,
      pages.findIndex((page) => page.id === hash),
    );
    pages.forEach((page, i) => {
      page.hidden = i !== current;
    });
    for (const b of document.querySelectorAll("[data-step]")) b.disabled = !pages[current + Number(b.dataset.step)];
    picker.value = pages[current].id;
    prev.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    document.querySelector("#announcement").textContent = current
      ? "Day " + current + " of 40. " + pages[current].querySelector("h2").textContent
      : "Course summary";
    if (previous !== pages[current] && focusInside) focusHeading();
    if (hash && hash !== "main") window.scrollTo(0, 0);
  }
  function change(step) {
    const page = pages[current + step];
    if (page) location.hash = page.id;
  }
  for (const b of document.querySelectorAll("[data-step]")) b.addEventListener("click", () => change(Number(b.dataset.step)));
  prev.addEventListener("click", () => change(-1));
  next.addEventListener("click", () => change(1));
  picker.addEventListener("change", () => {
    location.hash = picker.value;
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.target.closest("select,input,textarea,[contenteditable=true]")
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      change(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const code = button.parentElement.nextElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Selected · copy with keyboard";
    }
  });
  window.addEventListener("hashchange", showPage);
  showPage();
  // On initial deep links the browser may scroll to the fragment after the reader initializes.
  window.addEventListener(
    "load",
    () => {
      if (location.hash.startsWith("#day-")) requestAnimationFrame(() => window.scrollTo(0, 0));
    },
    { once: true },
  );
})();
