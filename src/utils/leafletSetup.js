import L from "leaflet";
import { LVIV_BOUNDS } from "./geo";

export const lvivMaxBounds = (margin = 0.05) => [
  [LVIV_BOUNDS.minLat - margin, LVIV_BOUNDS.minLng - margin],
  [LVIV_BOUNDS.maxLat + margin, LVIV_BOUNDS.maxLng + margin],
];

export const MIN_ZOOM = 11;

export const addOsmTiles = (map) =>
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  }).addTo(map);
