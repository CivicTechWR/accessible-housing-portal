Home Hub matches Ontario street addresses against a local snapshot of the
[Region of Waterloo address points](https://www.arcgis.com/home/item.html?id=d4d0c6dedec14e59930688f3830776c6).
Run `node scripts/refresh-addresses.mts` from the repository root to refresh
`addresses.json.gz`. The index maps a municipality or settlement and street
address to latitude and longitude. It excludes ambiguous matches. Unit numbers
and postal codes are not needed for the lookup.

Contains information provided by the Regional Municipality of Waterloo under
[licence](https://www.regionofwaterloo.ca/government-and-council/transparency-and-accountability/open-data/).
