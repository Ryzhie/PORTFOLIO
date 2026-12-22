import { connection } from "next/server";
import { vcardResponse } from "@/lib/vcard";

/**
 * The vCard at the address printed on the physical card.
 *
 * The page that lived at /links moved to /socials and the old address
 * redirects there, but the card he hands out carries `/links/card.vcf` — so
 * this route keeps serving the same bytes at the same address, and its twin
 * serves them at `/socials/card.vcf`.
 */
export async function GET() {
  await connection();
  return vcardResponse();
}
