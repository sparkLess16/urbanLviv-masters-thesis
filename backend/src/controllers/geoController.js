import { buildGeoPoint, geoToLatLng } from "../utils/geo.js";
import { findDistrictId, getDistrictBorders } from "../utils/districtLookup.js";
import { geocodingService } from "../services/geocodingService.js";

const MIN_QUERY_LENGTH = 3;
const MAX_QUERY_LENGTH = 200;

export const reverseGeocode = async (req, res) => {
  const { geo, error } = buildGeoPoint(req.query.lat, req.query.lng);
  if (error) return res.status(400).json({ message: error });

  const { lat, lng } = geoToLatLng(geo);
  const display = await geocodingService.reverseGeocode(lat, lng);

  res.json({ display, district_id: findDistrictId(lat, lng) });
};

export const forwardGeocode = async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length < MIN_QUERY_LENGTH || query.length > MAX_QUERY_LENGTH) {
    return res.status(400).json({
      message: `Address must be ${MIN_QUERY_LENGTH}-${MAX_QUERY_LENGTH} characters`,
    });
  }

  const point = await geocodingService.forwardGeocode(query);
  const districtId = point && findDistrictId(point.lat, point.lng);
  if (!districtId) return res.json({ found: false });

  res.json({
    found: true,
    lat: point.lat,
    lng: point.lng,
    district_id: districtId,
  });
};

export const getDistrictBoundaries = (req, res) => {
  res.json({ type: "FeatureCollection", features: getDistrictBorders() });
};
