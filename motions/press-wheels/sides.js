/*
 * Press Wheels — drawings for "Dip school": eight things to dip, six pots of sauce. Flat SVG with an ink outline.
 *
 *   PressWheelsSides.side(id)      → <svg>, hangs from its top edge; `.is-coated` on a parent shows the sauce (--sauce)
 *   PressWheelsSides.potBack(s)    → the open mouth of a pot, drawn behind whatever is dipped
 *   PressWheelsSides.potFront(s)   → the near half of the sauce and the wall, drawn in front of it
 */
(function (global) {
  "use strict";

  var INK = "#2b1610", uid = 0;

  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  /* crumb coating: small light and dark flakes over the box x, y, w, h (the silhouette clips them) */
  function crumbs(x, y, w, h, n, seed, light, dark) {
    var r = rnd(seed), s = "";
    for (var i = 0; i < n; i++) {
      s += '<ellipse cx="' + (x + r() * w).toFixed(1) + '" cy="' + (y + r() * h).toFixed(1) + '" rx="' + (2 + r() * 4.5).toFixed(1) + '" ry="' + (1.5 + r() * 2.6).toFixed(1) +
        '" fill="' + (i % 3 ? light : dark) + '" transform="rotate(' + Math.round(r() * 180) + ' 80 80)"/>';
    }
    return s;
  }

  var FRIES = [[19, 62, 116], [-19, 73, 120], [10, 64, 136], [-9, 71, 130], [0, 67, 146]];   // tilt, x, length

  /* sil = the outline (also the clip for the sauce), art = what is inside it, drip = [x, y] where sauce runs off */
  var SIDES = {
    fries: {
      sil: FRIES.map(function (f) { return '<rect x="' + f[1] + '" y="8" width="25" height="' + f[2] + '" rx="4" transform="rotate(' + f[0] + ' 80 0)"/>'; }).join(""),
      art: FRIES.map(function (f) {
        return '<g transform="rotate(' + f[0] + ' 80 0)"><rect x="' + f[1] + '" y="8" width="25" height="' + f[2] + '" rx="4" fill="#f7c948" stroke="' + INK + '" stroke-width="3"/>' +
          '<path d="M' + (f[1] + 17) + ' 11h6v' + (f[2] - 6) + 'h-6z" fill="#df9a22"/><path d="M' + (f[1] + 6) + ' 22v' + (f[2] - 40) + '" stroke="#ffe59a" stroke-width="4" stroke-linecap="round"/></g>';
      }).join(""),
      drip: [[52, 136], [79, 150], [106, 134]]
    },
    ring: {
      sil: '<path fill-rule="evenodd" clip-rule="evenodd" d="M80 14C120 12 146 44 143 82C142 122 114 150 78 148C40 148 15 118 17 80C18 42 44 15 80 14ZM80 52C64 52 52 64 52 81C52 98 64 111 80 111C97 111 108 98 108 81C108 64 96 52 80 52Z"/>',
      art: '<rect width="160" height="160" fill="#d98a2b"/>' + crumbs(14, 12, 132, 138, 90, 71, "#f0b04a", "#b0651b") + '<circle cx="80" cy="81" r="31" fill="none" stroke="#fff3df" stroke-width="7"/>',
      drip: [[52, 136], [80, 144], [106, 136]]
    },
    bun: {
      sil: '<path d="M30 26Q80 2 130 26Q150 88 128 136Q80 164 32 136Q10 88 30 26Z"/>',
      art: '<rect width="160" height="170" fill="#c4711f"/><path d="M41 38Q80 20 119 38Q134 88 117 124Q80 144 43 124Q26 88 41 38Z" fill="#fbe6b8"/>' +
        '<path d="M46 60L112 48M42 84L118 70M44 108L118 94" stroke="#b9722c" stroke-width="7" stroke-linecap="round"/>' +
        '<g fill="#fff0c9"><ellipse cx="50" cy="139" rx="5" ry="3"/><ellipse cx="66" cy="145" rx="5" ry="3"/><ellipse cx="84" cy="147" rx="5" ry="3"/><ellipse cx="102" cy="143" rx="5" ry="3"/><ellipse cx="24" cy="80" rx="3" ry="5"/><ellipse cx="137" cy="78" rx="3" ry="5"/><ellipse cx="27" cy="112" rx="3" ry="5"/></g>',
      drip: [[52, 138], [82, 147], [108, 138]]
    },
    burger: {
      sil: '<path transform="rotate(-34 80 78)" d="M24 74Q26 20 80 20Q134 20 136 74L140 80V104L134 108V118Q132 134 116 134H44Q28 134 26 118V108L20 104V80Z"/>',
      art: '<g transform="rotate(-34 80 78)"><path d="M24 72Q26 20 80 20Q134 20 136 72Z" fill="#d9882f"/><path d="M40 48Q50 30 74 28" stroke="#f3b563" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<g fill="#fff0c9"><ellipse cx="70" cy="42" rx="5" ry="3"/><ellipse cx="94" cy="36" rx="5" ry="3"/><ellipse cx="112" cy="52" rx="5" ry="3"/><ellipse cx="90" cy="54" rx="5" ry="3"/></g>' +
        '<path d="M14 72H146V84Q136 92 126 84T106 84T86 84T66 84T46 84T26 84L14 88Z" fill="#7fa33a"/><path d="M14 84H146V108H14Z" fill="#5b2c18"/><path d="M14 84H146V90L118 90L104 104L90 90H60L48 100L36 90H14Z" fill="#f2b705"/>' +
        '<path d="M14 108H146V140H14Z" fill="#e3a04a"/><path d="M14 72H146M14 108H146" stroke="' + INK + '" stroke-width="3"/></g>',
      drip: [[84, 144], [104, 146], [124, 130]]
    },
    pickle: {
      sil: '<path d="M62 12Q80 0 98 12Q118 80 98 142Q80 164 62 142Q42 80 62 12Z"/>',
      art: '<rect width="160" height="170" fill="#6d8a2c"/><path d="M70 16Q80 8 90 16Q102 80 90 138Q80 150 70 138Q58 80 70 16Z" fill="#c9d57c"/>' +
        '<g fill="#f2f4c4" stroke="#93a648" stroke-width="1.5"><ellipse cx="77" cy="36" rx="3.5" ry="7"/><ellipse cx="84" cy="56" rx="3.5" ry="7"/><ellipse cx="76" cy="76" rx="3.5" ry="7"/><ellipse cx="85" cy="96" rx="3.5" ry="7"/><ellipse cx="77" cy="116" rx="3.5" ry="7"/></g>' +
        '<g fill="#4d6620"><circle cx="58" cy="44" r="3"/><circle cx="103" cy="58" r="3"/><circle cx="56" cy="88" r="3"/><circle cx="104" cy="104" r="3"/><circle cx="60" cy="122" r="3"/></g>',
      drip: [[66, 140], [82, 150], [97, 138]]
    },
    chicken: {
      sil: '<path d="M54 16Q70 0 88 12Q112 8 112 34Q126 54 112 74Q128 98 110 120Q108 148 84 150Q58 156 52 130Q34 112 48 92Q34 68 48 48Q42 26 54 16Z"/>',
      art: '<rect width="160" height="170" fill="#cf7b26"/>' + crumbs(32, 6, 96, 150, 80, 133, "#eeaa48", "#a5581a") + '<path d="M62 34Q56 70 66 100" stroke="#f7c978" stroke-width="6" stroke-linecap="round" fill="none"/>',
      drip: [[62, 138], [82, 148], [102, 134]]
    },
    tots: {
      sil: '<rect x="76" y="-6" width="8" height="166" rx="4"/><rect x="42" y="10" width="76" height="42" rx="17" transform="rotate(-5 80 31)"/><rect x="42" y="56" width="76" height="42" rx="17" transform="rotate(4 80 77)"/><rect x="42" y="102" width="76" height="42" rx="17" transform="rotate(-3 80 123)"/>',
      art: '<rect y="-10" width="160" height="180" fill="#e2a03a"/>' + crumbs(38, 8, 84, 138, 84, 29, "#f9cf70", "#bd7420") + '<path d="M40 56Q80 62 120 50M40 97Q80 106 120 101" stroke="' + INK + '" stroke-width="4" fill="none"/><path d="M80 -8V10M80 146V164" stroke="#d8b483" stroke-width="8"/>',
      drip: [[56, 134], [80, 140], [104, 132]]
    },
    cheese: {
      sil: '<path d="M54 26Q56 6 80 6Q104 6 106 26L108 126Q104 150 80 150Q56 150 52 126Z"/>',
      art: '<rect width="160" height="170" fill="#dd9430"/>' + crumbs(48, 4, 64, 150, 70, 57, "#f6bf5c", "#b3691d") + '<path d="M46 116L62 108L76 118L92 106L114 116V156H46Z" fill="#fff1c4" stroke="#e8c877" stroke-width="3"/>',
      drip: [[62, 138], [80, 146], [98, 138]]
    }
  };

  function side(id) {
    var s = SIDES[id], n = "ds" + (++uid);
    var wave = "M-20 88Q0 74 22 86T62 84T104 88T144 82T180 88";
    return '<svg viewBox="0 0 160 180" aria-hidden="true" focusable="false"><defs><clipPath id="' + n + 's">' + s.sil + '</clipPath><clipPath id="' + n + 'w"><path d="' + wave + 'V220H-20Z"/></clipPath></defs>' +
      '<path d="M80 -260V6" stroke="' + INK + '" stroke-width="9"/>' +
      '<g fill="' + INK + '" stroke="' + INK + '" stroke-width="10" stroke-linejoin="round">' + s.sil + '</g>' +
      '<g clip-path="url(#' + n + 's)">' + s.art + '</g>' +
      '<g class="ds-coat">' +
        '<g class="ds-drips">' + s.drip.map(function (d, i) { return '<rect x="' + (d[0] - 6) + '" y="' + (d[1] - 6) + '" width="12" height="' + [30, 40, 24][i] + '" rx="6" stroke="' + INK + '" stroke-width="4"/>'; }).join("") + '</g>' +
        '<g clip-path="url(#' + n + 'w)" stroke-linejoin="round"><g stroke="' + INK + '" stroke-width="19">' + s.sil + '</g><g class="ds-sauce" stroke-width="11">' + s.sil + '</g></g>' +
        '<g clip-path="url(#' + n + 's)"><path d="' + wave + '" fill="none" stroke="' + INK + '" stroke-width="4"/></g>' +
        '<path d="M' + (s.drip[0][0] + 2) + ' 104Q' + (s.drip[0][0] - 3) + ' 118 ' + (s.drip[0][0] + 6) + ' 130" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round" fill="none"/>' +
      '</g>' +
      '<path d="M66 -8H94L90 16H70Z" fill="#cfc6bb" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/></svg>';
  }

  function potBack(s) {
    return '<svg viewBox="0 0 200 130" aria-hidden="true" focusable="false"><ellipse cx="100" cy="28" rx="94" ry="25" fill="#fffaf0" stroke="' + INK + '" stroke-width="5"/>' +
      '<ellipse cx="100" cy="31" rx="83" ry="19" fill="' + s.color + '" stroke="' + INK + '" stroke-width="4"/>' +
      '<path d="M52 27Q74 18 104 21" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" fill="none"/></svg>';
  }
  function potFront(s) {
    return '<svg viewBox="0 0 200 130" aria-hidden="true" focusable="false">' +
      '<path d="M8 31A92 22 0 0 0 192 31Z" fill="#fffaf0"/>' +
      '<path d="M6 28A94 25 0 0 0 194 28L176 112Q170 128 152 128H48Q30 128 24 112Z" fill="#fffaf0"/>' +
      '<path d="M17 31A83 19 0 0 0 183 31" fill="' + s.color + '" stroke="' + INK + '" stroke-width="4"/>' +
      '<path d="M6 28A94 25 0 0 0 194 28L176 112Q170 128 152 128H48Q30 128 24 112Z" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M150 62L144 112" stroke="#e9d8bd" stroke-width="12" stroke-linecap="round"/>' +
      '<text x="100" y="98" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="' + (s.label.length > 7 ? 21 : 25) + '" fill="' + INK + '">' + s.label + '</text></svg>';
  }

  global.PressWheelsSides = { side: side, potBack: potBack, potFront: potFront };
})(window);
