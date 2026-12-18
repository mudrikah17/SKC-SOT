import test from "node:test";
import assert from "node:assert/strict";
import { parseEnv } from "../src/config/env.js";
const valid = { DB_HOST:"localhost", DB_USER:"skc", DB_NAME:"skc_demo", DB_PASSWORD:"", AUTH_JWT_SECRET:"0123456789abcdef0123456789abcdef", NODE_ENV:"test" };
test("env memuat DB dan konfigurasi JWT eksplisit",()=>{const config=parseEnv(valid);assert.equal(config.host,"127.0.0.1");assert.equal(config.port,3001);assert.equal(config.database.port,3306);assert.equal(config.auth.expiresInSeconds,900);});
test("env menolak konfigurasi DB dan secret yang hilang",()=>{assert.throws(()=>parseEnv({}),/DB_HOST, DB_USER, DB_NAME, AUTH_JWT_SECRET/);assert.throws(()=>parseEnv({...valid,AUTH_JWT_SECRET:"short"}),/32 byte/);});
test("env menolak port dan lingkungan tidak valid",()=>{assert.throws(()=>parseEnv({...valid,PORT:"0"}),/PORT/);assert.throws(()=>parseEnv({...valid,NODE_ENV:"prod"}),/NODE_ENV/);});
