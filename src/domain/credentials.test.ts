import {describe,expect,it} from 'vitest';
import {authenticateLocalUser,changeLocalPassword,ensureLocalCredentials,LOCAL_TEST_PASSWORD,MIN_LOCAL_PASSWORD_LENGTH,verifyLocalPassword} from './credentials';
import {loadData} from '../storage/store';

describe('local credentials',()=>{
 it('backfills fictional credentials and assigns the authenticated account role',async()=>{const seed=loadData({getItem:()=>null,setItem:()=>{}});const data=await ensureLocalCredentials(seed);const account=data.users.find(x=>x.role==='Staf Gudang')!;expect(await verifyLocalPassword(data,account.id,LOCAL_TEST_PASSWORD)).toBe(true);expect(await verifyLocalPassword(data,account.id,'wrong-password')).toBe(false);expect(await authenticateLocalUser(data,account.email,LOCAL_TEST_PASSWORD)).toEqual(account);expect(await authenticateLocalUser(data,account.email,'wrong-password')).toBeNull();expect(data.credentials[0].passwordHash).not.toContain(LOCAL_TEST_PASSWORD);});
 it('changes a password without exposing the old one and enforces minimum length',async()=>{const seed=loadData({getItem:()=>null,setItem:()=>{}});const data=await ensureLocalCredentials(seed);const userId=data.users[0].id;await expect(changeLocalPassword(data,userId,'tiny')).rejects.toThrow(`minimal ${MIN_LOCAL_PASSWORD_LENGTH}`);const changed=await changeLocalPassword(data,userId,'NewLocal!2026');expect(await verifyLocalPassword(changed,userId,'NewLocal!2026')).toBe(true);expect(await verifyLocalPassword(changed,userId,LOCAL_TEST_PASSWORD)).toBe(false);expect(JSON.stringify(changed.credentials)).not.toContain('NewLocal!2026');});
});
