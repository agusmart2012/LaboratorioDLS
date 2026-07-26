export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/",
    "/trabajos/:path*",
    "/doctores/:path*",
    "/tipos/:path*",
    "/notificaciones/:path*",
    "/api/doctors/:path*",
    "/api/work-types/:path*",
    "/api/jobs/:path*",
    "/api/notifications/:path*",
    "/api/export/:path*",
    "/api/dashboard/:path*",
    "/api/push/:path*",
  ],
};
