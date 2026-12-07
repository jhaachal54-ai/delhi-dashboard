// Hand-traced reference geography for the stylised city maps: the Yamuna's
// course through Delhi and a few well-known areas for orientation. Approximate
// by design — it's a backdrop, not survey data.

export const YAMUNA: [number, number][] = [
  [28.89, 77.2],
  [28.84, 77.208],
  [28.79, 77.216],
  [28.745, 77.224],
  [28.712, 77.232],
  [28.69, 77.238],
  [28.672, 77.246],
  [28.652, 77.252],
  [28.632, 77.258],
  [28.612, 77.262],
  [28.594, 77.264],
  [28.575, 77.276],
  [28.56, 77.292],
  [28.545, 77.307],
  [28.525, 77.318],
  [28.5, 77.328],
  [28.47, 77.342],
  [28.43, 77.352],
  [28.38, 77.36],
];

export const AREAS: { name: string; lat: number; lng: number }[] = [
  { name: "Narela", lat: 28.852, lng: 77.092 },
  { name: "Rohini", lat: 28.735, lng: 77.105 },
  { name: "Old Delhi", lat: 28.664, lng: 77.215 },
  { name: "Connaught Place", lat: 28.632, lng: 77.205 },
  { name: "Janakpuri", lat: 28.62, lng: 77.075 },
  { name: "Dwarka", lat: 28.578, lng: 77.04 },
  { name: "East Delhi", lat: 28.645, lng: 77.3 },
  { name: "Saket", lat: 28.522, lng: 77.205 },
  { name: "Vasant Kunj", lat: 28.53, lng: 77.15 },
  { name: "Noida", lat: 28.57, lng: 77.345 },
  { name: "Gurugram", lat: 28.455, lng: 77.04 },
];
