// ---------------------------------------------------------------------------
// Capa de vias para bici sobre el mapa (OpenStreetMap / Overpass).
// Se pide bajo demanda (boton), en base al area que se esta viendo, para no
// sobrecargar Overpass con consultas de toda la ciudad.
//
// Tres tipos, del mas seguro al menos:
//  - "ciclovia":  pista exclusiva para bici (highway=cycleway)
//  - "carril":    calle con carril bici marcado (cycleway=lane/track/...)
//  - "permitida": calle donde la bici puede circular (bicycle=yes/designated/permissive)
// Limitacion: OSM solo muestra lo que alguien etiqueto. Una calle sin etiquetas
// no aparece, aunque sea transitable en bici.
// ---------------------------------------------------------------------------

const BIKE_LANE_VALUES = ["lane", "track", "opposite_lane", "opposite"];

const BIKE_STYLES = {
  ciclovia: { color: "#1a73e8", weight: 4, opacity: 0.8, dashArray: "1 8", label: "Ciclovía" },
  carril: { color: "#1a73e8", weight: 3, opacity: 0.8, dashArray: null, label: "Carril bici" },
  permitida: { color: "#5e5e5e", weight: 2, opacity: 0.6, dashArray: "6 4", label: "Calle apta para bici" },
};

function overpassBboxFromLeafletBounds(bounds) {
  // Overpass usa (south,west,north,east)
  return `${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()}`;
}

function bikeWaysQuery(bbox) {
  const lanes = `^(${BIKE_LANE_VALUES.join("|")})$`;
  return `[out:json][timeout:25];
    (
      way["highway"="cycleway"](${bbox});
      way["highway"]["cycleway"~"${lanes}"](${bbox});
      way["highway"]["cycleway:left"~"${lanes}"](${bbox});
      way["highway"]["cycleway:right"~"${lanes}"](${bbox});
      way["highway"]["bicycle"~"^(yes|designated|permissive)$"](${bbox});
    );
    out geom;`;
}

async function fetchBikeWays(bounds) {
  const data = await queryOverpass(bikeWaysQuery(overpassBboxFromLeafletBounds(bounds)));
  return data.elements.filter((w) => w.geometry?.length > 1);
}

function classifyBikeWay(tags = {}) {
  if (tags.highway === "cycleway") return "ciclovia";
  const sides = [tags.cycleway, tags["cycleway:left"], tags["cycleway:right"]];
  if (sides.some((v) => BIKE_LANE_VALUES.includes(v))) return "carril";
  return "permitida";
}

function buildBikeLayer(ways) {
  return L.layerGroup(
    ways.map((w) => {
      const style = BIKE_STYLES[classifyBikeWay(w.tags)];
      const line = L.polyline(
        w.geometry.map((p) => [p.lat, p.lon]),
        { color: style.color, weight: style.weight, opacity: style.opacity, dashArray: style.dashArray, lineCap: "round" }
      );
      const name = w.tags?.name ? `${w.tags.name} · ` : "";
      line.bindTooltip(`${name}${style.label}`, { sticky: true });
      return line;
    })
  );
}
