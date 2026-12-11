/* Orb Sirens - pather Web Worker */
importScripts('pather-core.js?v=1.0');
self.onmessage = function (e) {
  var r;
  try { r = self.OSPather.solve(e.data.input); } catch (err) { r = { ok: false, error: String(err) }; }
  r.id = e.data.id;
  self.postMessage(r);
};
