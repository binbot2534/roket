// Canli ekran (canli.html) telefonda saklanir: sonraki acilislar GitHub'i beklemez (13.12: GitHub'a baglanmak ~10 sn suruyordu).
// - Saklanan kopya hemen acilir; GitHub'daki guncel kopya arkada indirilip saklanir (bir sonraki acilis icin).
// - Anahtar: sayfa + ?v= numarasi. 'canli adres ...?v=N' degisince yeni sayfa kesin agdan iner.
// - Pozisyon bilgisi linkin # kisminda (istege gitmez, saklanmaz); fiyatlar yine Binance'ten. Baska hicbir istege dokunmaz.
var DEPO = 'canli-sayfa-1';
var EN_COK = 5;   // en fazla 5 surum saklanir

// clients.claim yok: ilk acilan sayfa kendini tarayici onbelleginden saklar (aga gitmeden); sonraki acilislari bu yardimci karsilar.
self.addEventListener('install', function () { self.skipWaiting(); });

function anahtarBul(u) {
  return u.origin + u.pathname + '?v=' + (u.searchParams.get('v') || '');
}

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u;
  try { u = new URL(r.url); } catch (x) { return; }
  if (u.origin !== self.location.origin || !/\/canli\.html$/.test(u.pathname)) return;
  var anahtar = anahtarBul(u);
  var depo = caches.open(DEPO);
  var ag = depo.then(function (d) {
    return fetch(anahtar, { cache: 'no-cache', credentials: 'same-origin' }).then(function (y) {
      if (!y || y.status !== 200 || y.type !== 'basic') return y;
      return d.put(anahtar, y.clone()).then(function () {
        return d.keys().then(function (l) {
          var fazla = l.length - EN_COK, i;
          for (i = 0; i < fazla; i++) if (l[i].url !== anahtar) d.delete(l[i]);
        });
      }).then(function () { return y; }, function () { return y; });
    });
  });
  e.waitUntil(ag.catch(function () {}));
  e.respondWith(depo.then(function (d) { return d.match(anahtar); }).then(function (eski) {
    if (eski) {
      var h = new Headers(eski.headers); h.set('Server-Timing', 'kaynak;desc="telefon"');
      return eski.blob().then(function (b) { return new Response(b, { status: 200, statusText: 'OK', headers: h }); });
    }
    return ag.catch(function () { return fetch(r); });
  }));
});
