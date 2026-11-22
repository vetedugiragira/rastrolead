import { NextRequest, NextResponse } from "next/server";
import { getAccessConfiguration, hasValidSession, SESSION_COOKIE } from "@/lib/access";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic =
    pathname === "/acesso" ||
    pathname === "/api/session" ||
    pathname.startsWith("/preview/") ||
    (pathname.startsWith("/api/photos/") && ["GET", "HEAD"].includes(request.method)) ||
    (pathname === "/api/leads/photo" && ["GET", "HEAD"].includes(request.method));

  if (isPublic) return NextResponse.next();

  const access = getAccessConfiguration();
  if (access.mode === "demo") return NextResponse.next();

  if (
    access.mode === "protected" &&
    hasValidSession(request.cookies.get(SESSION_COOKIE)?.value, access.signingKey)
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error:
          access.mode === "invalid"
            ? "O acesso ao painel requer configuração."
            : "Entre no RastroLead para continuar.",
      },
      {
        status: access.mode === "invalid" ? 503 : 401,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/acesso";
  loginUrl.search = "";
  return NextResponse.redirect(loginUrl, { headers: { "Cache-Control": "no-store" } });
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image$|brand-icon\\.svg$|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$|images/|fonts/|brand/).*)"],
};
