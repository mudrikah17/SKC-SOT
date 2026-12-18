import { stdin, stdout, stderr } from "node:process";
import { parseEnv } from "../src/config/env.js";
import { createDatabasePool } from "../src/config/database.js";
import { hashPassword } from "../src/utils/password.js";

const args=process.argv.slice(2);
const email=args.find(x=>x.startsWith("--email="))?.slice(8)?.trim().toLowerCase();
const confirmedDb=args.find(x=>x.startsWith("--confirm-database="))?.slice(19);
if(!email||!confirmedDb){stderr.write("Gunakan --email=<akun-yang-ada> --confirm-database=<nama-db>. Kata sandi tidak boleh ditulis sebagai argumen.\n");process.exit(2);}
let config;try{config=parseEnv();}catch(error){stderr.write(`Konfigurasi tidak valid: ${error.message}\n`);process.exit(2);}
if(confirmedDb!==config.database.name){stderr.write("Konfirmasi nama database tidak cocok; tidak ada perubahan.\n");process.exit(2);}
async function readPassword(){
 if(!stdin.isTTY){const chunks=[];for await(const chunk of stdin){chunks.push(Buffer.from(chunk));if(Buffer.concat(chunks).length>2048)break;}return Buffer.concat(chunks).toString("utf8").replace(/[\r\n]+$/,"");}
 stdout.write("Kata sandi baru: ");stdin.setRawMode(true);stdin.resume();stdin.setEncoding("utf8");let value="";
 return new Promise((resolve,reject)=>{const onData=(char)=>{if(char==="\u0003"){stdin.off("data",onData);stdin.setRawMode(false);stdout.write("\nDibatalkan.\n");reject(new Error("CANCELLED"));return;}if(char==="\r"||char==="\n"){stdin.off("data",onData);stdin.setRawMode(false);stdout.write("\n");resolve(value);return;}if(char==="\u007f"||char==="\b"){value=value.slice(0,-1);return;}if(value.length<257)value+=char;};stdin.on("data",onData);});
}
let password;try{password=await readPassword();}catch{process.exit(2);}
if(password.length<12||password.length>256){stderr.write("Kata sandi harus 12–256 karakter. Tidak ada perubahan.\n");process.exit(2);}
const pool=createDatabasePool(config.database);let conn;
try{
 const hash=await hashPassword(password);conn=await pool.getConnection();await conn.beginTransaction();
 const [rows]=await conn.execute("SELECT id FROM users WHERE email = ? FOR UPDATE",[email]);
 if(rows.length!==1)throw new Error("USER_NOT_FOUND");
 await conn.execute("UPDATE users SET password_hash = ?, is_active = TRUE WHERE id = ?",[hash,rows[0].id]);
 await conn.execute("UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL",[rows[0].id]);
 await conn.commit();stdout.write("Kredensial server berhasil diprovisikan untuk akun yang ada.\n");
}catch(error){if(conn)await conn.rollback();stderr.write(error.message==="USER_NOT_FOUND"?"Akun tidak ditemukan; tidak ada perubahan.\n":"Provisioning gagal; transaksi dibatalkan. Pastikan migrasi sesi telah diterapkan.\n");process.exitCode=1;}
finally{conn?.release();await pool.end();}
