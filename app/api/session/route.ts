import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  getAccessConfiguration,
  hasValidSession,
  matchesPassword,
  SESSION_COOKIE,
  SESSION_DURATION,
} from "@/lib/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store" };

function cookieOptions(request: NextRequest) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production",
  };
}

export function GET(request: NextRequest) {
  const access = getAccessConfiguration();
  const authenticated =
    access.mode === "protected" &&
    hasValidSession(request.cookies.get(SESSION_COOKIE)?.value, access.signingKey);

  return NextResponse.json(
    { required: access.mode !== "demo", authenticated },
    { headers: noStore },
  );
}

export async function POST(request: NextRequest) {
  const access = getAccessConfiguration();
  if (access.mode !== "protected") {
    return NextResponse.json(
      { error: "A autenticação está indisponível." },
      { status: access.mode === "demo" ? 404 : 503, headers: noStore },
    );
  }

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json(
      { error: "Envie a senha em formato JSON." },
      { status: 415, headers: noStore },
    );
  }

  const data = await request.json().catch(() => null);
  if (typeof data?.password !== "string" || !data.password || data.password.length > 1024) {
    return NextResponse.json(
      { error: "Informe a senha de acesso." },
      { status: 400, headers: noStore },
    );
  }

  if (!matchesPassword(data.password, access.password)) {
    return NextResponse.json(
      { error: "Senha incorreta. Confira e tente novamente." },
      { status: 401, headers: noStore },
    );
  }

  const response = NextResponse.json({ authenticated: true }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, createSession(access.signingKey), {
    ...cookieOptions(request),
    maxAge: SESSION_DURATION,
  });
  return response;
}

export function DELETE(request: NextRequest) {
  const response = new NextResponse(null, { status: 204, headers: noStore });
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(request), maxAge: 0 });
  return response;
}
