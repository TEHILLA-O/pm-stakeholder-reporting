import { NextResponse, type NextRequest } from "next/server";

import { applyCors } from "@/lib/cors";

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    applyCors(response.headers, origin);
    return response;
  }
  const response = NextResponse.next();
  applyCors(response.headers, origin);
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
