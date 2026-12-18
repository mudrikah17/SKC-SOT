import { SignJWT, jwtVerify } from "jose";
const encoder = new TextEncoder();
export async function issueAccessToken({ userId, sessionId, auth }) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(auth.issuer).setAudience(auth.audience).setSubject(userId)
    .setIssuedAt().setExpirationTime(`${auth.expiresInSeconds}s`)
    .sign(encoder.encode(auth.jwtSecret));
}
export async function verifyAccessToken(token, auth) {
  const { payload } = await jwtVerify(token, encoder.encode(auth.jwtSecret), {
    algorithms: ["HS256"], issuer: auth.issuer, audience: auth.audience,
  });
  if (typeof payload.sub !== "string" || typeof payload.sid !== "string") throw new Error("Invalid token claims");
  return { userId: payload.sub, sessionId: payload.sid };
}
