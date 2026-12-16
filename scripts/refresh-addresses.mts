import { writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { addressKey } from "../lib/listings/address-key.ts";

const url =
  "https://utility.arcgis.com/usrsvcs/servers/d4d0c6dedec14e59930688f3830776c6/rest/services/OpenData/OpenData/MapServer/1/query";
const points = new Map<string, [number, number] | null>();
type Feature = {
  properties: { FullAddress: string; Municipality: string; Settlement: string | null };
  geometry: { coordinates: [number, number] };
};

async function page(offset: number): Promise<Feature[]> {
  const params = new URLSearchParams({
    where: "IsPrimary='Yes'",
    outFields: "FullAddress,Municipality,Settlement",
    outSR: "4326",
    f: "geojson",
    orderByFields: "OBJECTID",
    resultOffset: String(offset),
    resultRecordCount: "1000",
  });
  const response = await fetch(url + "?" + params);
  if (!response.ok) throw new Error(response.statusText);
  const { features } = await response.json();
  if (!Array.isArray(features)) throw new Error("Missing address records");
  return features;
}

for (let offset = 0; ; offset += 1000) {
  const records = await page(offset);
  for (const { properties, geometry } of records) {
    const [lng, lat] = geometry.coordinates;
    const point: [number, number] = [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
    for (const city of new Set([properties.Municipality, properties.Settlement])) {
      if (!city) continue;
      const key = addressKey(city, properties.FullAddress);
      const existing = points.get(key);
      // An ambiguous address should never send a renter to an arbitrary building.
      if (existing === undefined) points.set(key, point);
      else if (existing?.[0] !== point[0] || existing[1] !== point[1]) points.set(key, null);
    }
  }
  if (records.length < 1000) break;
}

const entries = [...points].filter(([, point]) => point).sort(([a], [b]) => (a < b ? -1 : 1));
if (!entries.length) throw new Error("Empty address index");
await writeFile(
  "sites/homehub/addresses.json.gz",
  gzipSync(JSON.stringify(Object.fromEntries(entries)), { level: 9 }),
);
console.log(entries.length, "address keys");
