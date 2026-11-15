import type {AppData,DemoUser} from './types';
export const LOCAL_TEST_PASSWORD='SKC!2026';
export const MIN_LOCAL_PASSWORD_LENGTH=8;
export async function hashLocalPassword(userId:string,password:string):Promise<string>{
 const bytes=new TextEncoder().encode(`skc-local-prototype:${userId}:${password}`);
 const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export async function verifyLocalPassword(data:AppData,userId:string,password:string):Promise<boolean>{
 const credential=data.credentials.find(x=>x.userId===userId);if(!credential)return false;
 return credential.passwordHash===await hashLocalPassword(userId,password);
}
export async function authenticateLocalUser(data:AppData,email:string,password:string):Promise<DemoUser|null>{
 const user=data.users.find(x=>x.active&&x.email.trim().toLowerCase()===email.trim().toLowerCase());
 return user&&await verifyLocalPassword(data,user.id,password)?user:null;
}
export async function ensureLocalCredentials(data:AppData):Promise<AppData>{
 const existing=new Set(data.credentials.map(x=>x.userId));const missing=data.users.filter(x=>!existing.has(x.id));if(!missing.length)return data;
 const additions=await Promise.all(missing.map(async user=>({userId:user.id,passwordHash:await hashLocalPassword(user.id,LOCAL_TEST_PASSWORD)})));
 return {...data,credentials:[...data.credentials,...additions]};
}
export async function changeLocalPassword(data:AppData,userId:string,password:string):Promise<AppData>{
 if(password.length<MIN_LOCAL_PASSWORD_LENGTH)throw new Error(`Kata sandi minimal ${MIN_LOCAL_PASSWORD_LENGTH} karakter.`);
 if(!data.users.some(x=>x.id===userId))throw new Error('Akun lokal tidak ditemukan.');
 const credential={userId,passwordHash:await hashLocalPassword(userId,password)};
 return {...data,credentials:[...data.credentials.filter(x=>x.userId!==userId),credential]};
}
