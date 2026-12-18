import { randomBytes, randomUUID } from "node:crypto";
import { HttpError, unauthorized } from "../utils/errors.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { issueAccessToken, verifyAccessToken } from "../utils/tokens.js";

export function createAuthService({ repository, auth, password = { hash: hashPassword, verify: verifyPassword }, now = () => new Date() }) {
  let dummyHash;
  async function verifyMissingAccount(passwordValue) {
    dummyHash ??= password.hash(randomBytes(32).toString("hex"));
    try { await password.verify(await dummyHash,passwordValue); } catch { /* equalize the normal hash verification path */ }
  }
  return {
    async login(emailInput, passwordInput) {
      const email=typeof emailInput==="string"?emailInput.trim().toLowerCase():"";
      const passwordValue=typeof passwordInput==="string"?passwordInput:"";
      if(!email||!passwordValue||passwordValue.length>1024)throw unauthorized();
      const user=await repository.findUserByEmail(email);
      let valid=false;
      if(user?.password_hash){try{valid=await password.verify(user.password_hash,passwordValue);}catch{valid=false;}}
      else await verifyMissingAccount(passwordValue);
      if(!user||!user.active||!user.password_hash||!valid)throw unauthorized();
      const sessionId=randomUUID();
      const expiresAt=new Date(now().getTime()+auth.expiresInSeconds*1000);
      await repository.createSession(sessionId,user.id,expiresAt);
      const accessToken=await issueAccessToken({userId:user.id,sessionId,auth});
      return {accessToken,tokenType:"Bearer",expiresIn:auth.expiresInSeconds,user:publicUser(user)};
    },
    async authenticate(token) {
      let claims;
      try{claims=await verifyAccessToken(token,auth);}catch{throw new HttpError(401,"INVALID_TOKEN","Token tidak valid atau kedaluwarsa");}
      const user=await repository.findActiveIdentity(claims.sessionId,claims.userId);
      if(!user)throw new HttpError(401,"INVALID_TOKEN","Token tidak valid atau kedaluwarsa");
      return {...user,sessionId:claims.sessionId};
    },
    async logout(user){await repository.revokeSession(user.sessionId,user.id);},
  };
}
export function publicUser(user){return{id:user.id,name:user.name,email:user.email,role:user.role};}
