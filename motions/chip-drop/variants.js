/*
 * Chip Drop — concept variants (demo data).
 * Same silk, different garment: the falling-chip preloader and the rigid-body pile stay; what falls, where it
 * lands and what the pile MEANS change.
 *   original  studio service tags pile up beside the headline                     (left column, decorative)
 *   food      nine photographed burger layers fall into an open takeaway box and close into a burger; a ticket
 *             reads the stack height and judges it                                 (box at the right, build game)
 *   fashion   photos of folded garments rain onto an oak shelf with three cubbies; you drag each into KEEP / MEND /
 *             RESELL and the counts update                                         (full-width shelf, sorting)
 * The body of a chip is smaller than its photo: layers and folds overlap like the real thing.
 *
 * window.ChipDropVariants = [{ id, label, concept, business, vsBg, fonts, options, setup(root, api) }]
 */
(function (global) {
  "use strict";

  // poll the bodies a few times a second (the engine already exposes them)
  function poll(fn) {
    var id = setInterval(fn, 250);
    return function () { clearInterval(id); };
  }

  function sortNote(mend, resell) {
    return mend === 0 ? "Nothing in the mend cubby yet. Anything with a hole or a loose button goes there."
      : mend + (mend === 1 ? " piece goes" : " pieces go") + " to the repair bench on Tuesday · " + resell + " back on the rail.";
  }

  global.ChipDropVariants = [
    {
      id: "original", label: "Original",
      concept: "Studio service tags pile up beside the headline",
      business: "Small design studio — services, two hero projects",
      vsBg: "rgba(28,23,18,.84)",
      fonts: ["300 40px 'Nata Sans'"]
    },
    {
      id: "food", label: "Food",
      concept: "Burger layers fall into an open takeaway box and close into a burger",
      business: "Patty Club — smash burgers, built your way",
      vsBg: "rgba(43,22,16,.88)",
      fonts: ["40px 'Archivo Black'", "400 16px 'Space Mono'", "700 16px 'Space Mono'"],
      options: {
        spawnAngle: 0.12,
        upright: 60,
        spawnSpread: 0.05,       // drop almost straight down the middle of the box
        gravity: { x: 0, y: 2000 },
        restitution: 0.15,       // food lands with a slap, not a bounce
        friction: 0.7,
        pileDelay: 2350
      },
      setup: function (root, api) {
        var hEl = root.querySelector("[data-height]"), verdict = root.querySelector("[data-verdict]");
        var pile = root.querySelector("[data-cd-pile]");
        if (root.classList.contains("cd--static")) {        // no physics: CSS stacks the layers, the burger is done
          hEl.textContent = 10; verdict.textContent = "Order up. That is a proper smash."; root.classList.add("cdf--done"); return null;
        }
        return poll(function () {
          var b = api.bodies; if (!b || !b.length) return;
          var H = pile.offsetHeight, top = H, tilt = 0;
          if (b.some(function (x) { return x.y < -x.cw / 4; })) {      // still falling
            hEl.textContent = 0; verdict.textContent = "Waiting for the bun…"; root.classList.remove("cdf--done"); return;
          }
          b.forEach(function (x) { top = Math.min(top, x.y - x.ch / 2); tilt = Math.max(tilt, Math.abs(Math.sin(x.a))); });
          var cm = Math.max(0, Math.round((H - top) / b[0].cw * 11));      // the bun is 11 cm wide
          hEl.textContent = cm;
          var bunOnTop = b[b.length - 1].y - b[b.length - 1].ch / 2 <= top + 2;
          verdict.textContent = !bunOnTop ? "The top bun is not on top yet." : tilt > 0.18 ? "Leaning. Straighten it before it goes out." : "Order up. That is a proper smash.";
          root.classList.toggle("cdf--done", bunOnTop && tilt <= 0.18);
        });
      }
    },
    {
      id: "fashion", label: "Fashion",
      concept: "Folded clothes rain onto an oak shelf with three cubbies; you sort them",
      business: "Second Seam — circular fashion: buy, mend, resell",
      vsBg: "rgba(31,29,27,.86)",
      fonts: ["italic 40px 'Instrument Serif'", "400 16px 'IBM Plex Mono'", "500 16px 'IBM Plex Mono'"],
      options: {
        spawnX: [0.18, 0.51, 0.83, 0.16, 0.5, 0.82, 0.19, 0.49],       // one cubby each, so the folds land in stacks
        spawnAngle: 0.14,
        upright: 60,
        gravity: { x: 0, y: 2000 },
        restitution: 0.12,
        friction: 0.7,
        dividers: [{ x: 1 / 3, h: 0.62, w: 22 }, { x: 2 / 3, h: 0.62, w: 22 }]
      },
      setup: function (root, api) {
        var counts = root.querySelectorAll("[data-count]"), status = root.querySelector("[data-status]");
        var pile = root.querySelector("[data-cd-pile]");
        if (root.classList.contains("cd--static")) {        // no physics: three bays, already sorted
          [["jumper", "jeans", "cords"], ["rust-shirt", "cardigan", "tee"], ["tartan", "blanket"]].forEach(function (names, i) {
            var bay = document.createElement("div"); bay.className = "cdk-bay";
            names.forEach(function (n) { bay.appendChild(pile.querySelector('[data-cloth="' + n + '"]')); });
            var label = counts[i].parentNode; counts[i].textContent = names.length; label.className = "cdk-lip"; bay.appendChild(label);
            pile.appendChild(bay);
          });
          status.textContent = sortNote(3, 2); return null;
        }
        return poll(function () {
          var b = api.bodies; if (!b || !b.length) return;
          var W = pile.offsetWidth, n = [0, 0, 0];
          b.forEach(function (x) { n[Math.max(0, Math.min(2, Math.floor(x.x / (W / 3))))]++; });
          counts.forEach(function (c, i) { c.textContent = n[i]; });
          status.textContent = sortNote(n[1], n[2]);
        });
      }
    }
  ];
})(window);
