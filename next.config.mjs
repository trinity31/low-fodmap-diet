export default {
  experimental: { cpus: 1 },
  poweredByHeader: false,
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  async headers() {
    const headers = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; form-action 'self'; base-uri 'self'" },
    ];
    return [{ source: '/admin/:path*', headers }, { source: '/api/admin/:path*', headers }];
  },
};
