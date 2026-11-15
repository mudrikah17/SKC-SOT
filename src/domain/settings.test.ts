import {describe,it,expect} from 'vitest';
import {createSeed} from '../data/seed';
import {backupText,parseBackup,updateSettings} from './settings';

describe('local settings and backup',()=>{
 it('allows validated settings only for Admin and keeps business data',()=>{const data=createSeed();const settings={...data.settings,defaultTaxRate:11};const changed=updateSettings(data,settings,'Admin Utama');expect(changed.settings.defaultTaxRate).toBe(11);expect(changed.sales).toEqual(data.sales);expect(()=>updateSettings(data,settings,'Pimpinan')).toThrow();expect(()=>updateSettings(data,{...settings,defaultTaxRate:101},'Admin Utama')).toThrow()});
 it('round trips a versioned JSON backup while migrating its model',()=>{const data=createSeed();const restored=parseBackup(backupText(data));expect(restored.schemaVersion).toBe(8);expect(restored.sales.map(x=>x.id)).toEqual(data.sales.map(x=>x.id));expect(restored.settings).toEqual(data.settings);expect(restored.products.map(x=>x.stock)).toEqual(data.products.map(x=>x.stock))});
 it('rejects unknown and structurally invalid backups',()=>{expect(()=>parseBackup('{"format":"other"}')).toThrow();const broken=createSeed();broken.sales[0]={...broken.sales[0],customerId:'missing'};expect(()=>parseBackup(backupText(broken))).toThrow()});
});
