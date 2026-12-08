/*
 * MOTION NAME
 * One global, one mount(root, options) function that returns { destroy }.
 * Content (text, images) comes in through options, not hardcoded here.
 */
(function (global) {
  "use strict";

  function mount(root, options) {
    var o = Object.assign({}, options);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    return {
      destroy: function () { /* remove listeners, observers, rAF */ }
    };
  }

  global.MotionName = { mount: mount };
})(window);
