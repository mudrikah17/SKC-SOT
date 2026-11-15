import {describe,it,expect} from 'vitest';
import {createSeed} from '../data/seed';
import {canArchive,canDeactivateUser,validateMaster,validateUser} from './master';
describe('master data rules',()=>{
 it('rejects duplicate product codes and negative prices',()=>{const data=createSeed();expect(validateMaster(data,'product',{...data.products[0],id:'another',name:'Produk lain'})).toContain('Kode');expect(validateMaster(data,'product',{...data.products[0],id:'another',name:'Produk lain',code:'UNIK',buyPrice:-1})).toContain('negatif')});
 it('blocks archive of referenced records and allows unused records',()=>{const data=createSeed();expect(canArchive(data,'product','prd-50')).toBe(false);expect(canArchive(data,'customer','cus-gas')).toBe(false);expect(canArchive(data,'supplier','sup-lpg')).toBe(false);expect(canArchive(data,'customer','unused')).toBe(true)});
 it('requires unique user email and protects current/last admin',()=>{const data=createSeed();expect(validateUser(data,{...data.users[0],id:'another'})).toContain('Email');expect(canDeactivateUser(data,data.users[0],data.users[0].id)).toBe(false);expect(canDeactivateUser({...data,users:data.users.map(u=>u.id==='usr-admin'?u:{...u,role:'Admin Operasional'})},{...data.users[0],id:'other'},'usr-sales')).toBe(false);expect(canDeactivateUser(data,data.users[1],'usr-admin')).toBe(true)});
});
