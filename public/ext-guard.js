(function () {
  try {
    var isExtSrc = function (src) {
      return (
        typeof src === 'string' &&
        (src.indexOf('chrome-extension://') === 0 || src.indexOf('moz-extension://') === 0)
      );
    };

    window.addEventListener(
      'error',
      function (e) {
        if (e && (isExtSrc(e.filename) || (e.error && isExtSrc(e.error.stack)))) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    var patchFetchTarget = function (target, fallbackGetter) {
      var d = Object.getOwnPropertyDescriptor(target, 'fetch');
      if (d && !d.configurable) return false;
      if (d && (d.writable || typeof d.set === 'function')) return true;

      var getter = (d && typeof d.get === 'function' && d.get) || fallbackGetter;
      if (typeof getter !== 'function') return false;

      var overrideFetch = null;
      Object.defineProperty(target, 'fetch', {
        configurable: true,
        enumerable: d ? d.enumerable : true,
        get: function () {
          return overrideFetch || getter.call(this);
        },
        set: function (fn) {
          if (typeof fn === 'function') {
            overrideFetch = fn;
          }
        },
      });
      return true;
    };

    var winDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    var protoDesc =
      typeof Window !== 'undefined' && Window.prototype
        ? Object.getOwnPropertyDescriptor(Window.prototype, 'fetch')
        : undefined;

    if (protoDesc && !protoDesc.set && typeof protoDesc.get === 'function') {
      if (protoDesc.configurable) {
        patchFetchTarget(Window.prototype, protoDesc.get);
      }
      if (!winDesc || (!winDesc.set && !winDesc.writable && winDesc.configurable)) {
        patchFetchTarget(window, protoDesc.get);
      }
    } else if (winDesc && !winDesc.set && !winDesc.writable && winDesc.configurable) {
      patchFetchTarget(window, winDesc.get);
    }
  } catch (_) {
    // Ignore if browser forbids redefining fetch
  }
})();
