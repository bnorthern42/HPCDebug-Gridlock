export function GET() {
  return Response.json({hash: process.env.DEPLOYMENT_INPUT_HASH || null});
}
