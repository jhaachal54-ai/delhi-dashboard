// Zero-cost monetization helpers. Links work as plain outbound links with no
// IDs configured; adding the env vars below (all free programs) turns the same
// links into commissionable ones. Keys are inlined at build time (NEXT_PUBLIC_).
//
//   NEXT_PUBLIC_AMAZON_TAG   — Amazon Associates India tracking id (e.g. "netra0d-21")
//   NEXT_PUBLIC_BOOKING_AID  — Booking.com affiliate partner id
//
// Disclosure: any component using these must render <AffiliateNote/> nearby.

const AMZ_TAG = process.env.NEXT_PUBLIC_AMAZON_TAG ?? "";
const BOOKING_AID = process.env.NEXT_PUBLIC_BOOKING_AID ?? "";

export const AFFILIATES_CONFIGURED = Boolean(AMZ_TAG || BOOKING_AID);

export function amazonSearch(query: string): string {
  const u = new URL("https://www.amazon.in/s");
  u.searchParams.set("k", query);
  if (AMZ_TAG) u.searchParams.set("tag", AMZ_TAG);
  return u.toString();
}

export function bookingSearch(area: string): string {
  const u = new URL("https://www.booking.com/searchresults.html");
  u.searchParams.set("ss", `${area}, New Delhi, India`);
  if (BOOKING_AID) u.searchParams.set("aid", BOOKING_AID);
  return u.toString();
}
