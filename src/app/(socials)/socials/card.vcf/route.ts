import { connection } from "next/server";
import { vcardResponse } from "@/lib/vcard";

/**
 * The vCard behind the Socials page's "Add to contacts". The vCard lives in
 * `src/lib/vcard.ts` so the old address can serve the same bytes.
 */
export async function GET() {
  await connection();
  return vcardResponse();
}
