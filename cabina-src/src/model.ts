/** Modelo real de Beemo Air: la tarifa la elige el cliente y el asiento tiene un cargo según su zona. */
export type Fam = "light" | "basic" | "classic" | "plus" | "flex" | "bc";
export type ZoneKey = "biz" | "pref" | "front" | "exit" | "mid" | "rear";

export interface FamInfo {
  key: Fam;
  name: string;
  services: string[];
}
export const FAMS: FamInfo[] = [
  { key: "light", name: "Light", services: ["Artículo personal de 6 kg", "Sin cambios"] },
  { key: "basic", name: "Basic", services: ["Artículo personal y equipaje de mano de 10 kg", "Cambio con cargo de US$175"] },
  { key: "classic", name: "Classic", services: ["Equipaje de mano de 10 kg", "Maleta de 23 kg", "Cambio con cargo de US$175"] },
  { key: "plus", name: "Plus", services: ["Maleta de 23 kg", "Asiento estándar incluido", "1 cambio sin cargo"] },
  { key: "flex", name: "Flex", services: ["Maleta de 30 kg", "Asiento estándar incluido", "Cambios sin cargo"] },
  { key: "bc", name: "Flex BC", services: ["Business Class", "2 maletas de 30 kg", "Cambios sin cargo", "Embarque prioritario"] },
];
export const FAM: Record<Fam, FamInfo> = Object.fromEntries(FAMS.map((f) => [f.key, f])) as Record<Fam, FamInfo>;
const SEAT_INC = new Set<Fam>(["plus", "flex", "bc"]);
export const NO_BAG = new Set<Fam>(["light", "basic"]);

export interface Zone {
  key: ZoneKey;
  name: string;
  rows: [number, number];
  /** número de zona del sistema (0 = Business) */
  z: number;
  color: string;
  about: string;
}
export const ZONES: Zone[] = [
  { key: "biz", name: "Business Class", rows: [1, 3], z: 0, color: "#B9E331", about: "Asientos reclinables con espacio adicional. Solo con la tarifa Flex BC." },
  { key: "pref", name: "Preferente", rows: [4, 6], z: 1, color: "#4FC3B0", about: "Las primeras filas de economía: sales primero del avión." },
  { key: "front", name: "Delantera", rows: [7, 12], z: 3, color: "#6FA8F5", about: "Cerca de la puerta delantera." },
  { key: "exit", name: "Salida de emergencia", rows: [13, 14], z: 2, color: "#C9A7F0", about: "Más espacio para las piernas. Solo para adultos que puedan ayudar en una evacuación." },
  { key: "mid", name: "Central", rows: [15, 22], z: 4, color: "#F2A65A", about: "La parte central de la cabina, sobre el ala." },
  { key: "rear", name: "Trasera", rows: [23, 26], z: 5, color: "#DCE3EE", about: "Sin cargo por elegir asiento." },
];
export const ZONE: Record<ZoneKey, Zone> = Object.fromEntries(ZONES.map((z) => [z.key, z])) as Record<ZoneKey, Zone>;
const ZONE_P: Record<number, number> = { 1: 25, 2: 30, 3: 15, 4: 12, 5: 0 };

export const ROWS = 26;
export const BIZ_ROWS = 3;
export const BIZ_LETTERS = ["A", "C", "D", "F"];
export const ECO_LETTERS = ["A", "B", "C", "D", "E", "F"];

export interface Seat {
  id: string;
  row: number;
  letter: string;
  zone: ZoneKey;
  window: boolean;
  aisle: boolean;
}

export const zoneOfRow = (row: number): ZoneKey => (ZONES.find((z) => row >= z.rows[0] && row <= z.rows[1]) ?? ZONES[5]).key;
export const cabinOk = (fam: Fam, row: number) => (fam === "bc" ? row <= BIZ_ROWS : row > BIZ_ROWS);

/** Cargo por elegir el asiento, igual que el servidor. */
export function seatPrice(fam: Fam, row: number): number {
  const z = ZONE[zoneOfRow(row)].z;
  if (!z || (SEAT_INC.has(fam) && z > 2)) return 0;
  return ZONE_P[z] ?? 0;
}

export function buildSeats(): Seat[] {
  const out: Seat[] = [];
  for (let row = 1; row <= ROWS; row++) {
    for (const letter of row <= BIZ_ROWS ? BIZ_LETTERS : ECO_LETTERS) {
      out.push({ id: `${row}${letter}`, row, letter, zone: zoneOfRow(row), window: letter === "A" || letter === "F", aisle: letter === "C" || letter === "D" });
    }
  }
  return out;
}

export const r2 = (n: number) => Math.round(n * 100) / 100;
const nf2 = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
export const usd = (n: number) => "US$" + (Number.isInteger(n) ? nf0.format(n) : nf2.format(n));
export const seatKind = (s: Seat) => (s.window ? "ventanilla" : s.aisle ? "pasillo" : "centro");

/** Lo que entrega /api/flights por fecha. */
export interface Flight {
  date: string;
  route: string;
  no: string;
  dep: string;
  arr: string;
  season: string;
  prices: Record<Fam, number>;
  tax: number;
  avail: { eco: number; biz: number };
  left: Record<Fam, number>;
}

/** Extras al reservar, con las mismas reglas que el servidor. */
export const EXTRA_P = { hand: 18, bag: 55, bag2: 55, prio: 8 } as const;
export type ExtraKey = keyof typeof EXTRA_P;
export const EXTRA_LABEL: Record<ExtraKey, string> = {
  hand: "Equipaje de mano de 10 kg",
  bag: "Maleta de bodega de 23 kg",
  bag2: "Segunda maleta de 23 kg",
  prio: "Embarque prioritario",
};
export function extrasFor(fam: Fam): ExtraKey[] {
  if (fam === "bc") return [];
  const out: ExtraKey[] = [];
  if (fam === "light") out.push("hand");
  if (NO_BAG.has(fam)) out.push("bag");
  out.push("bag2", "prio");
  return out;
}
export function cleanExtras(fam: Fam, x: Partial<Record<ExtraKey, boolean>>): Partial<Record<ExtraKey, boolean>> {
  const ok = new Set(extrasFor(fam));
  const o: Partial<Record<ExtraKey, boolean>> = {};
  (Object.keys(x) as ExtraKey[]).forEach((k) => {
    if (x[k] && ok.has(k)) o[k] = true;
  });
  if (NO_BAG.has(fam) && o.bag2 && !o.bag) delete o.bag2;
  return o;
}

/**
 * «Mejor disponible»: los asientos juntos más adelante que caben en la cabina
 * de la tarifa y en el presupuesto por persona (tarifa con tasas + asiento).
 */
export function bestAvailable(
  seats: Seat[],
  taken: Set<string>,
  pax: number,
  fam: Fam,
  famPrice: number,
  maxPrice: number,
): string[] | null {
  const ok = (id: string) => {
    const r = parseInt(id, 10);
    return !taken.has(id) && cabinOk(fam, r) && famPrice + seatPrice(fam, r) <= maxPrice;
  };
  for (let row = 1; row <= ROWS; row++) {
    if (!cabinOk(fam, row)) continue;
    const biz = row <= BIZ_ROWS;
    const blocks = biz ? [["A", "C"], ["F", "D"]] : [["A", "B", "C"], ["F", "E", "D"]];
    for (const b of blocks) {
      for (let i = 0; i + pax <= b.length; i++) {
        const ids = b.slice(i, i + pax).map((l) => `${row}${l}`);
        if (ids.every(ok)) return ids;
      }
    }
    const letters = biz ? BIZ_LETTERS : ECO_LETTERS;
    for (let i = 0; i + pax <= letters.length; i++) {
      const ids = letters.slice(i, i + pax).map((l) => `${row}${l}`);
      if (ids.every(ok)) return ids;
    }
  }
  for (let row = 1; row < ROWS; row++) {
    const pool = seats.filter((s) => (s.row === row || s.row === row + 1) && ok(s.id)).map((s) => s.id);
    if (pool.length >= pax) return pool.slice(0, pax);
  }
  return null;
}
