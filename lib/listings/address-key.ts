const abbreviations: Record<string, string> = {
  STREET: "ST",
  ROAD: "RD",
  DRIVE: "DR",
  CRESCENT: "CRES",
  AVENUE: "AVE",
  COURT: "CRT",
  CT: "CRT",
  PLACE: "PL",
  BOULEVARD: "BLVD",
  CIRCLE: "CIR",
  PARKWAY: "PKY",
  PKWY: "PKY",
  TERRACE: "TERR",
  SQUARE: "SQ",
  HIGHWAY: "HWY",
  LN: "LANE",
  TRL: "TRAIL",
  NORTH: "N",
  SOUTH: "S",
  EAST: "E",
  WEST: "W",
};

export function addressKey(city: string, street: string) {
  const clean = (text: string) =>
    text.trim().toUpperCase().replace(/[.']/g, "").replace(/\s+/g, " ");
  const parts = clean(street).split(" ");
  return clean(city) + "|" + parts.map((part) => abbreviations[part] ?? part).join(" ");
}
