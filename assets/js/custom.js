

// Register before the theme's DOM-ready handler so clicks use the site's offset.
new SmoothScroll('a[href*="#"]', {
  speed: 400,
  offset: () => 80 + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0),
  speedAsDuration: true,
  durationMax: 500,
});

function setupMasthead(nav) {
  const visible = nav.querySelector(".visible-links");
  const overflow = nav.querySelector(".hidden-links");
  const toggle = nav.querySelector(".greedy-nav__toggle");
  const items = Array.from(visible.children);
  let frame;
  let closeTimer;

  function setExpanded(expanded) {
    clearTimeout(closeTimer);
    overflow.classList.toggle("hidden", !expanded);
    toggle.classList.toggle("close", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
  }

  function fitLinks() {
    frame = undefined;
    const focused = document.activeElement;
    const firstOverflow = overflow.firstElementChild;

    // Measure every item in the top row, including those styled differently in the dropdown.
    visible.append(...overflow.children);
    const widths = items.map(item => item.getBoundingClientRect().width);
    const total = widths.reduce((sum, width) => sum + width, 0);
    const available = visible.getBoundingClientRect().width + toggle.getBoundingClientRect().width;
    const needsToggle = total > available;
    toggle.classList.toggle("hidden", !needsToggle);

    if (needsToggle) {
      let remaining = visible.getBoundingClientRect().width;
      for (let i = 0; i < items.length; i++) {
        remaining -= widths[i];
        if (remaining < 0) {
          overflow.append(...items.slice(i));
          break;
        }
      }
    } else {
      setExpanded(false);
    }

    // Moving a focused link between lists can drop keyboard focus.
    let target = focused;
    if (focused === toggle && !needsToggle) {
      target = firstOverflow?.querySelector("a");
    } else if (overflow.contains(focused) && overflow.classList.contains("hidden")) {
      target = toggle;
    }
    if (target && nav.contains(target) && document.activeElement !== target) {
      target.focus({preventScroll: true});
    }
  }

  function scheduleFit() {
    if (frame === undefined) frame = requestAnimationFrame(fitLinks);
  }

  toggle.addEventListener("click", () => setExpanded(overflow.classList.contains("hidden")));
  overflow.addEventListener("click", event => {
    if (event.target.closest("a")) setExpanded(false);
  });
  overflow.addEventListener("mouseleave", () => {
    closeTimer = setTimeout(() => {
      if (!overflow.contains(document.activeElement)) setExpanded(false);
    }, 1000);
  });
  overflow.addEventListener("mouseenter", () => clearTimeout(closeTimer));
  nav.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overflow.classList.contains("hidden")) {
      setExpanded(false);
      toggle.focus();
    }
  });

  fitLinks();
  const observer = new ResizeObserver(scheduleFit);
  observer.observe(visible);
  for (const item of items) observer.observe(item);
  document.fonts.ready.then(scheduleFit);
  document.fonts.addEventListener("loadingdone", scheduleFit);
}

const siteNav = document.getElementById("site-nav");
if (siteNav) setupMasthead(siteNav);
