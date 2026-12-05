const defaultEndpoint = "https://photon.komoot.io/api/";

export async function geocodeAddress(address) {
  const url = new URL(process.env.GEOCODING_ENDPOINT || defaultEndpoint);
  url.search = new URLSearchParams({
    q: address, countrycode: "BR", limit: "4",
  }).toString();
  const response = await fetch(url, {
    headers: { Accept: "application/geo+json, application/json" },
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Geocoding provider unavailable");
  const result = await response.json();
  if (!Array.isArray(result.features)) throw new Error("Invalid geocoding response");

  for (const feature of result.features) {
    const props = feature.properties;
    if (feature.geometry?.type !== "Point" || props?.countrycode !== "BR" ||
      ["country", "state", "county", "city", "district", "locality"].includes(props.type) ||
      ["city", "town", "village", "suburb", "neighbourhood", "postcode"].includes(props.osm_value)) continue;
    const [longitude, latitude] = feature.geometry.coordinates ?? [];
    if (Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 85 && Math.abs(longitude) <= 180) {
      return { latitude, longitude };
    }
  }
  return null;
}
