// ---------------------------------------------------------------------------
// Contador de visitas SIN cookies, con GoatCounter (https://www.goatcounter.com).
// No guarda nada en el celular, no usa identificadores y no manda direcciones,
// rutas ni ubicaciones: solo "alguien abrio la app" y algunos eventos sueltos
// (ruta calculada, navegacion iniciada, taller visto / llamado / "Ir aca").
//
// APAGADO hasta que pegues tu codigo de GoatCounter abajo. Con STATS_CODE
// vacio no se carga ningun script externo ni se manda nada.
//
// Como activarlo:
//   1. Crear una cuenta en goatcounter.com y elegir un codigo (ej: "mibici",
//      que da el panel https://mibici.goatcounter.com).
//   2. Poner ese codigo en STATS_CODE.
//   3. python tools/bump_version.py, commit y push.
// ---------------------------------------------------------------------------

const STATS_CODE = ""; // ej: "mibici"

(function () {
  const queue = [];
  // Pruebas en tu compu o en la red de tu casa no cuentan (IPv4 privadas, localhost e IPv6 locales).
  const isLocal =
    /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]|\[f[cd][0-9a-f]{0,2}:|\[fe80:)/i.test(location.hostname) ||
    /\.local$/i.test(location.hostname) ||
    location.protocol === "file:";
  const enabled = Boolean(STATS_CODE) && !isLocal;

  // Convierte un nombre en algo apto para el panel: "Bicicleteria Lo de Pepe" -> "bicicleteria-lo-de-pepe"
  function slug(text) {
    return String(text || "sin-nombre")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "sin-nombre";
  }

  function send(name, title) {
    window.goatcounter.count({ path: name, title: title || name, event: true });
  }

  // Registra un evento. Si el contador esta apagado no hace nada; si todavia
  // no termino de cargar, lo deja en cola y lo manda apenas este listo.
  function track(name, title) {
    if (!enabled || !name) return;
    if (window.goatcounter?.count) send(name, title);
    else if (queue.length < 50) queue.push([name, title]);
  }

  window.mibiciStats = { track, slug, enabled };

  if (!enabled) return;

  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  // La visita (abrir la app) se cuenta sola al cargar el script.
  s.dataset.goatcounter = `https://${STATS_CODE}.goatcounter.com/count`;
  s.addEventListener("load", () => {
    const wait = setInterval(() => {
      if (!window.goatcounter?.count) return;
      clearInterval(wait);
      queue.splice(0).forEach(([n, t]) => send(n, t));
    }, 200);
    setTimeout(() => clearInterval(wait), 10000);
  });
  document.head.appendChild(s);
})();

// Atajo para el resto de la app: mibiciTrack("ruta-calculada")
function mibiciTrack(name, title) {
  window.mibiciStats?.track(name, title);
}

// Eventos de un taller, con su nombre para poder mostrarle los numeros:
// "taller-visto-...", "taller-llamada-...", "taller-ir-...". Los talleres que
// el usuario guardo en su celular ("mio") no se mandan: son privados.
function mibiciTrackTaller(action, place) {
  if (!place || place.t === "mio") return;
  const stats = window.mibiciStats;
  if (!stats?.enabled) return;
  const title = [place.n, place.a].filter(Boolean).join(" · ");
  stats.track(`taller-${action}-${stats.slug(place.n)}`, title);
}
