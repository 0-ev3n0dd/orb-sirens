/* Orb Sirens v3.1.1 - playing straight from a folder (file://).
   Browsers refuse to hand a file:// image to WebGL, but they will run a file:// script. The downloadable zip therefore carries
   a copy of the art as scripts in assets/local/ (made by tools/make-local.js). Web visitors never request any of it. */
window.OSLocal = (function () {
  'use strict';
  var file = location.protocol === 'file:', wait = {}, api = { file: file, pack: false };
  // blocked = pictures cannot reach WebGL here, so every renderer must take its non-WebGL path
  Object.defineProperty(api, 'blocked', { get: function () { return file && !api.pack; } });
  api.put = function (key, data) { var w = wait[key]; delete wait[key]; if (w) w.forEach(function (f) { f(data); }); };
  // calls back with an address WebGL accepts, or null when there is none
  api.resolve = function (src, cb) {
    if (!file || /^(data|blob):/.test(src)) { cb(src); return; }
    var key = src.replace(/[?#].*$/, ''), i = key.indexOf('assets/'); key = i > 0 ? key.slice(i) : key; if (!api.pack) { cb(null); return; }
    if (wait[key]) { wait[key].push(cb); return; } wait[key] = [cb];
    var s = document.createElement('script'); s.src = 'assets/local/' + key.slice(7).replace(/\//g, '__') + '.js';
    s.onload = function () { s.remove(); }; s.onerror = function () { s.remove(); api.pack = false; api.put(key, null); }; document.head.appendChild(s);
  };
  if (file) document.write('<script src="assets/local/index.js"><\/script>'); // sets OSLocal.pack when the zip's copy is present
  return api;
})();
