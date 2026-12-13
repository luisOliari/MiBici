// ---------------------------------------------------------------------------
// Capa de ciclovias oficiales de Montevideo (Bicicircuitos, Intendencia de
// Montevideo, Portal de Datos Abiertos) sobre el mapa.
// Es un archivo estatico completo en data/ (solo tramos activos): se carga una
// vez al activar el boton, sin consultas a Overpass ni recargas al mover el mapa.
// ---------------------------------------------------------------------------

// Devuelve la misma forma que usaba Overpass: [{ geometry: [{lat, lon}] }].
async function fetchOfficialCycleways() {
  const res = await fetch("data/bicicircuitos.geojson");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const geo = await res.json();
  return geo.features
    .filter((f) => f.geometry?.coordinates?.length > 1)
    .map((f) => ({
      geometry: f.geometry.coordinates.map(([lon, lat]) => ({ lat, lon })),
    }));
}
