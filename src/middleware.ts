import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const REF_COOKIE_NAME = "axpet_ref";
const REF_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias padrão

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);

  const rawRef = request.nextUrl.searchParams.get("ref");
  if (rawRef) {
    const cleanRef = rawRef
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 32);

    if (cleanRef.length >= 3) {
      response.cookies.set(REF_COOKIE_NAME, cleanRef, {
        path: "/",
        maxAge: REF_COOKIE_MAX_AGE_SECONDS,
        sameSite: "lax",
        httpOnly: false,
      });
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
