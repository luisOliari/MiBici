// ---------------------------------------------------------------------------
// Capa de ciclovias reales (OpenStreetMap / Overpass) sobre el mapa actual.
// Se pide bajo demanda (boton), en base al area que se esta viendo, para no
// sobrecargar Overpass con consultas de toda la ciudad.
// ---------------------------------------------------------------------------

function overpassBboxFromLeafletBounds(bounds) {
  // Overpass usa (south,west,north,east)
  return `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`;
}

// Capa oficial de la Intendencia de Montevideo (Bicicircuitos, Portal de Datos
// Abiertos). Archivo estatico en data/ (ya convertido a GeoJSON, solo tramos
// activos). Devuelve la misma forma que usaba Overpass: [{ geometry: [{lat, lon}] }].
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

async function fetchCycleways(bounds) {
  const bbox = overpassBboxFromLeafletBounds(bounds);
  const query = `[out:json][timeout:25];way["highway"="cycleway"](${bbox});out geom;`;
  const data = await queryOverpass(query);
  return data.elements.filter((w) => w.geometry?.length > 1);
}
