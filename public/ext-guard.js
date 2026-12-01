(function () {
  try {
    window.addEventListener(
      'error',
      function (e) {
        if (
          e &&
          typeof e.filename === 'string' &&
          (e.filename.indexOf('chrome-extension://') === 0 ||
            e.filename.indexOf('moz-extension://') === 0)
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    var desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc && typeof Window !== 'undefined' && Window.prototype) {
      var protoDesc = Object.getOwnPropertyDescriptor(Window.prototype, 'fetch');
      if (protoDesc && !protoDesc.set && typeof protoDesc.get === 'function') {
        desc = protoDesc;
      }
    }

    if (desc && desc.configurable && !desc.set && typeof desc.get === 'function') {
      var originalGetter = desc.get;
      var overrideFetch = null;
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        enumerable: true,
        get: function () {
          return overrideFetch || originalGetter.call(this);
        },
        set: function (fn) {
          if (typeof fn === 'function') {
            overrideFetch = fn;
          }
        },
      });
    }
  } catch (_) {
    // Ignore if environment forbids redefining fetch
  }
})();
