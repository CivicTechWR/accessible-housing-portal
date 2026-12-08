# Neighbourhood Data

This folder holds the two static data files behind the Neighbourhood card on listing detail pages. Both cover Waterloo Region and are read once per server process by `lib/neighbourhood/neighbourhood.data.ts`.

## Files

| File | Contents |
| --- | --- |
| `waterloo-blocks.json` | One entry per 2021 dissemination block in Waterloo Region (4,494 blocks): `dbuid`, centre point (`lat`, `lon`), and for each of `walking`, `transit_peak`, `transit_offpeak` and `cycling`, the minutes to the 1st, 3rd and 5th nearest grocery store (`grocery_minutes`) and seven access percentiles within Waterloo Region (`access`). |
| `waterloo-places.json` | One entry per OpenStreetMap place (7,262 places): `osm_id`, `category`, `kind` (the OSM tag, such as `amenity=library`), `name`, `lat`, `lon`, and, when present, `wheelchair`, `routes`, `shelter`, `bench`, `tactile_paving` and `opening_hours`. |

## Sources

| Source | Edition or export date | Used for |
| --- | --- | --- |
| Statistics Canada, [Spatial Access Measures](https://www150.statcan.gc.ca/n1/en/catalogue/27260001) (catalogue no. 27-26-0001), `sam-msa2024-eng.zip` | 2024 | Grocery travel times and access indices |
| Statistics Canada, [Dissemination Block 2021, Cartographic Boundary File](https://www12.statcan.gc.ca/census-recensement/2021/geo/sip-pis/boundary-limites/index2021-eng.cfm?year=21) | 2021 Census | Block centre points (representative points `DBRPLAMX`, `DBRPLAMY`) |
| [OpenStreetMap](https://www.openstreetmap.org), exported as GeoJSON with [overpass turbo](https://overpass-turbo.eu): `transit`, `health`, `schools`, `libraries`, `parks`, `community_space` | 2025-11-04 (`health`, `libraries`, `schools`, `community_space`), 2025-11-23 (`parks`, `transit`) | Nearby places |

## Licences

The repository code is MIT-licensed. These data files are not:

- `waterloo-places.json` contains data © OpenStreetMap contributors, available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [OpenStreetMap copyright page](https://www.openstreetmap.org/copyright).
- `waterloo-blocks.json`: Adapted from Statistics Canada, Spatial Access Measures (catalogue no. 27-26-0001), 2024, and Statistics Canada, Dissemination Block 2021, Cartographic Boundary File, 2021. This does not constitute an endorsement by Statistics Canada of this product. Used under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence).

## Missing Values

Statistics Canada writes `..` for a missing value. The script stores it as `null`:

| Field | `null` means |
| --- | --- |
| `grocery_minutes[n]` | No nth grocery store is reachable within the time limit: 30 minutes walking or cycling, 40 minutes by transit. |
| `access.*` | No value was computed, usually because the network cannot be reached from the block's representative point. |

Statistics Canada confirmed these meanings in November 2026.

## Refreshing The Data

The files are built by `scripts/prepare-neighbourhood-data.py` (Python 3, standard library only). It is run by hand, not by npm or CI.

1. Download `sam-msa2024-eng.zip` from the Spatial Access Measures page into an input folder.
2. Download the 2021 dissemination block cartographic boundary file. Keep the blocks whose `DBUID` starts with `3530` (the Waterloo census division) and save them as `StatCan boundaries Waterloo/waterloo_db_2021.dbf` inside the input folder.
3. Export the six OpenStreetMap categories from overpass turbo as GeoJSON into the input folder, named `transit.geojson`, `health.geojson`, `schools.geojson`, `libraries.geojson`, `parks.geojson` and `community_space.geojson`.
4. Run `python3 scripts/prepare-neighbourhood-data.py <input folder> data/neighbourhood`.
5. Check the printed counts of blocks, blocks with Spatial Access Measures values, and places, then run `npm test`.
