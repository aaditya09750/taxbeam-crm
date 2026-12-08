import { clearSessionCookie, okJson } from "@/lib/server";

export async function POST() {
  const response = okJson({ loggedOut: true });
  clearSessionCookie(response);
  return response;
}
