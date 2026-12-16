import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { siteName } from "@/sites/select";
import { addressKey } from "./address-key";
import type { ListingRecord } from "./listing.repository";
import type { PatchListingInput } from "@/shared/schemas/listings";

type AddressIndex = Record<string, [number, number]>;
let index: Promise<AddressIndex> | undefined;

async function loadIndex(): Promise<AddressIndex> {
  const data = await readFile(path.join(process.cwd(), "sites", siteName, "addresses.json.gz"));
  return JSON.parse((await promisify(gunzip)(data)).toString());
}

export async function listingCoordinates(
  property: ListingRecord["property"],
  address: PatchListingInput["address"],
  published: boolean,
) {
  const street = address?.street ?? property.street1;
  const city = address?.city ?? property.city;
  const province = address?.province ?? property.province;
  const changed =
    street !== property.street1 ||
    city !== property.city ||
    province !== property.province ||
    (address?.postalCode ?? property.postalCode) !== property.postalCode;
  const latitude = changed ? null : property.latitude;
  const longitude = changed ? null : property.longitude;

  if (address?.latitude !== undefined || address?.longitude !== undefined) {
    return {
      latitude: address.latitude === undefined ? latitude : address.latitude,
      longitude: address.longitude === undefined ? longitude : address.longitude,
    };
  }
  if (!published || (latitude !== null && longitude !== null)) return { latitude, longitude };

  if (/^(on|ontario)$/i.test(province.trim()) && city && street) {
    index ??= loadIndex().catch((error: unknown) => {
      index = undefined;
      console.error("Could not load listing addresses", error);
      return {};
    });
    const point = (await index)[addressKey(city, street)];
    if (point) return { latitude: point[0], longitude: point[1] };
  }
  return { latitude, longitude };
}
