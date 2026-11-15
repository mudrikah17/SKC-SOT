import type {AppData,Customer,Product,Supplier,DemoUser,Role} from './types';
export type MasterKind='product'|'customer'|'supplier';
export function validateMaster(data:AppData,kind:MasterKind,item:Product|Customer|Supplier,editingId?:string):string|null {
 const rows=kind==='product'?data.products:kind==='customer'?data.customers:data.suppliers;
 const name=item.name.trim();if(!name)return 'Nama wajib diisi.';
 if(rows.some(x=>x.id!==editingId&&x.name.trim().toLocaleLowerCase()===name.toLocaleLowerCase()))return 'Nama sudah digunakan.';
 if(kind==='product'){
  const p=item as Product;if(!p.code.trim())return 'Kode produk wajib diisi.';
  if(data.products.some(x=>x.id!==editingId&&x.code.toLowerCase()===p.code.trim().toLowerCase()))return 'Kode produk sudah digunakan.';
  if(!p.unit.trim())return 'Satuan wajib diisi.';
  if(![p.stock,p.minimum,p.buyPrice,p.sellPrice].every(Number.isFinite)||p.stock<0||p.minimum<0||p.buyPrice<0||p.sellPrice<0)return 'Stok, minimum, dan harga tidak boleh negatif.';
 }
 if(kind!=='product'&&'email'in item&&item.email.trim()&&!/^\S+@\S+\.\S+$/.test(item.email))return 'Format email tidak valid.';
 return null;
}
export function canArchive(data:AppData,kind:MasterKind,id:string):boolean {
 if(kind==='product')return !data.sales.some(x=>x.productIds?.includes(id))&&!data.purchases.some(x=>x.lines.some(line=>line.productId===id));
 if(kind==='customer'){const customer=data.customers.find(x=>x.id===id);return !data.sales.some(x=>x.customerId===id||(!x.customerId&&x.customer===customer?.name));}
 return !data.purchases.some(x=>x.supplierId===id);
}
export function canManageUsers(role:Role){return role==='Admin Utama';}
export function validateUser(data:AppData,user:DemoUser,editingId?:string):string|null{
 if(!user.name.trim())return 'Nama wajib diisi.';if(!/^\S+@\S+\.\S+$/.test(user.email))return 'Email tidak valid.';
 if(data.users.some(x=>x.id!==editingId&&x.email.toLowerCase()===user.email.toLowerCase()))return 'Email sudah digunakan.';return null;
}
export function canDeactivateUser(data:AppData,target:DemoUser,currentUserId:string):boolean{
 if(target.id===currentUserId)return false;
 return target.role!=='Admin Utama'||data.users.filter(x=>x.active&&x.role==='Admin Utama').length>1;
}
export function canChangeUserRole(data:AppData,target:DemoUser,nextRole:Role):boolean{return !(target.active&&target.role==='Admin Utama'&&nextRole!=='Admin Utama'&&data.users.filter(x=>x.active&&x.role==='Admin Utama').length===1)}
