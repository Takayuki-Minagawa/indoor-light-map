(function (root) {
  'use strict';

  function createWakeLockManager(deps) {
    var env = deps || {};
    var nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : null);
    var doc = env.document || (typeof document !== 'undefined' ? document : null);
    var onStatusChange = typeof env.onStatusChange === 'function' ? env.onStatusChange : function () {};

    var sentinel = null;
    var desired = false;
    var requestSeq = 0;
    var visibilityBound = false;

    function isSupported() {
      return Boolean(nav && nav.wakeLock && typeof nav.wakeLock.request === 'function');
    }

    function isActive() {
      return Boolean(sentinel && !sentinel.released);
    }

    function emitStatus() {
      onStatusChange({
        supported: isSupported(),
        desired: desired,
        active: isActive()
      });
    }

    async function requestNow() {
      if (!isSupported() || !desired) {
        emitStatus();
        return false;
      }
      if (doc && doc.visibilityState && doc.visibilityState !== 'visible') {
        emitStatus();
        return false;
      }
      if (isActive()) {
        emitStatus();
        return true;
      }

      var mySeq = ++requestSeq;
      try {
        var lock = await nav.wakeLock.request('screen');
        // Async race guard: if release() or a newer request happened while awaiting, immediately release stale lock
        if (!desired || mySeq !== requestSeq || (doc && doc.visibilityState && doc.visibilityState !== 'visible')) {
          if (lock && typeof lock.release === 'function' && !lock.released) {
            try {
              await lock.release();
            } catch (_e) {
              // ignore release errors on stale sentinel
            }
          }
          emitStatus();
          return false;
        }

        sentinel = lock;
        if (typeof sentinel.addEventListener === 'function') {
          sentinel.addEventListener('release', function () {
            if (sentinel === lock) {
              sentinel = null;
              emitStatus();
            }
          });
        }
        emitStatus();
        return true;
      } catch (_err) {
        emitStatus();
        return false;
      }
    }

    async function acquire() {
      desired = true;
      return requestNow();
    }

    async function release() {
      desired = false;
      requestSeq++;
      var current = sentinel;
      sentinel = null;
      if (current && typeof current.release === 'function' && !current.released) {
        try {
          await current.release();
        } catch (_err) {
          // ignore
        }
      }
      emitStatus();
      return true;
    }

    function handleVisibilityChange() {
      if (!doc) return;
      if (doc.visibilityState === 'visible') {
        if (desired) {
          requestNow();
        }
      } else {
        // Release active sentinel while hidden without clearing `desired`, so returning to tab re-acquires cleanly
        requestSeq++;
        var current = sentinel;
        sentinel = null;
        if (current && typeof current.release === 'function' && !current.released) {
          current.release().catch(function () {});
        }
        emitStatus();
      }
    }

    function attach() {
      if (doc && typeof doc.addEventListener === 'function' && !visibilityBound) {
        doc.addEventListener('visibilitychange', handleVisibilityChange);
        visibilityBound = true;
      }
    }

    function detach() {
      if (doc && typeof doc.removeEventListener === 'function' && visibilityBound) {
        doc.removeEventListener('visibilitychange', handleVisibilityChange);
        visibilityBound = false;
      }
    }

    return {
      isSupported: isSupported,
      isActive: isActive,
      isDesired: function () { return desired; },
      acquire: acquire,
      release: release,
      attach: attach,
      detach: detach,
      handleVisibilityChange: handleVisibilityChange
    };
  }

  var api = {
    createWakeLockManager: createWakeLockManager
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LumiWakeLock = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
