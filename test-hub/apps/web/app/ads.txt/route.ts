// Serves ads.txt from the configured AdSense publisher ID. No ID configured = no fake line.
export function GET() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '';
  const pub = client.replace(/^ca-/, '');
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# AdSense publisher ID not configured yet. Set NEXT_PUBLIC_ADSENSE_CLIENT_ID.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
}
