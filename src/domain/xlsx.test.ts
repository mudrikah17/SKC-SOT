import {describe,expect,it} from 'vitest';
import {buildXlsx} from './xlsx';
describe('XLSX output',()=>{it('creates an OOXML workbook and writes amounts as numeric cells',()=>{const bytes=buildXlsx('Mutasi',['Tanggal','Uang Masuk'],[['2026-11-04',125000]]);expect(Array.from(bytes.slice(0,4))).toEqual([0x50,0x4b,0x03,0x04]);const raw=new TextDecoder().decode(bytes);expect(raw).toContain('[Content_Types].xml');expect(raw).toContain('<c r="B2"><v>125000</v></c>');expect(raw).toContain('2026-11-04')})});
