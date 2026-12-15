import {test,mock,after} from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
process.env.JWT_ACCESS_SECRET_KEY='test-only-not-for-deployment';
process.env.NODE_ENV='test';
// In-memory stand-in for Prisma; these tests exercise HTTP routing, middleware,
// validators and actual services, not PostgreSQL or transaction isolation.
const rows={order:[{id:1,customerName:'Test customer',status:'PENDING',workflowStage:'LEGACY'}],orderItem:[{id:1,orderId:1,quantity:4}],shipment:[],delivery:[],proofOfDelivery:[],orderTracking:[],logisticsReturn:[],auditLog:[],inventory:[],procurementRequest:[],workflowProcurement:[],vendor:[],user:[{id:1}]};
function matches(row,w={}){return Object.entries(w).every(([k,v])=>{if(k==='AND')return v.every(x=>matches(row,x));if(k==='OR')return v.some(x=>matches(row,x));if(v&&typeof v==='object'){if('in'in v)return v.in.includes(row[k]);if('notIn'in v)return !v.notIn.includes(row[k]);if('not'in v)return row[k]!==v.not;if('contains'in v)return String(row[k]||'').toLowerCase().includes(v.contains.toLowerCase());if('lt'in v)return row[k]!=null&&row[k]<v.lt;return true;}return row[k]===v;});}
const db={};
function project(name,row,options){if(!row)return null;let out={...row};if(options.include?.order)out.order={...rows.order.find(x=>x.id===row.orderId),items:rows.orderItem.filter(x=>x.orderId===row.orderId)};if(options.include?.proof)out.proof=rows.proofOfDelivery.find(x=>x.deliveryId===row.id)||null;if(options.select)out=Object.fromEntries(Object.keys(options.select).map(k=>[k,out[k]]));return out;}
for(const name of Object.keys(rows))db[name]={
 findUnique:async options=>project(name,rows[name].find(r=>matches(r,options.where)),options),
 findMany:async(options={})=>rows[name].filter(r=>matches(r,options.where)).slice(options.skip||0,(options.skip||0)+(options.take||999)).map(r=>project(name,r,options)),
 count:async(options={})=>rows[name].filter(r=>matches(r,options.where)).length,
 create:async options=>{const row={id:rows[name].length+1,createdAt:new Date(),...options.data};rows[name].push(row);return project(name,row,options);},
 update:async options=>{const row=rows[name].find(r=>matches(r,options.where));Object.assign(row,options.data);return project(name,row,options);},
 aggregate:async options=>({_sum:{quantity:rows[name].filter(r=>matches(r,options.where)).reduce((s,r)=>s+r.quantity,0)}}),
 delete:async options=>{const i=rows[name].findIndex(r=>matches(r,options.where));return rows[name].splice(i,1)[0];},
};
db.$transaction=async arg=>typeof arg==='function'?arg(db):Promise.all(arg);
mock.module('../src/config/db.js',{defaultExport:db});
const {default:app}=await import('../src/app.js');
const {default:swagger}=await import('../src/swagger.js');
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
after(()=>server.close());
const url=`http://127.0.0.1:${server.address().port}/api/v1`;
const token=role=>jwt.sign({id:1,roles:[role]},process.env.JWT_ACCESS_SECRET_KEY);
async function call(path,{role='SCM_MANAGER',method='GET',body,origin}={}){const headers={};if(role)headers.Cookie=`access_token=${token(role)}`;if(origin)headers.Origin=origin;if(body&&!(body instanceof FormData))headers['Content-Type']='application/json';const res=await fetch(url+path,{method,headers,body:body instanceof FormData?body:body?JSON.stringify(body):undefined});return {status:res.status,data:await res.json()};}
test('authentication, role access, origin rejection and validation',async()=>{
 assert.equal((await call('/logistics/dashboard',{role:null})).status,401);
 assert.equal((await call('/logistics/dashboard',{role:'EMPLOYEE'})).status,403);
 assert.equal((await call('/createshipment',{method:'POST',body:{orderId:1},origin:'https://untrusted.invalid'})).status,403);
 assert.equal((await call('/logistics/dashboard?from=2026-02-31')).status,422);
 assert.equal((await call('/createshipment',{method:'POST',body:{orderId:0}})).status,422);
 assert.equal((await call('/createshipment',{method:'POST',body:{orderId:999}})).status,404);
});
test('workflow: create shipment, dispatch, assign, out for delivery, POD, returns',async()=>{
 let r=await call('/createshipment',{method:'POST',body:{orderId:1,carrier:'Test carrier',trackingNumber:'TR-1'}});assert.equal(r.status,201);const ship=r.data.data.id;
 assert.equal((await call(`/updateshipment/${ship}`,{method:'PATCH',body:{status:'DELIVERED'}})).status,409);
 assert.equal((await call(`/updateshipment/${ship}`,{method:'PATCH',body:{status:'DISPATCHED'}})).status,200);
 assert.equal(rows.order[0].status,'DISPATCHED');
 r=await call('/createDelivery',{method:'POST',body:{shipmentId:ship,deliveryPerson:'Test driver',deliveryPhone:'1234567890',status:'ASSIGNED'}});assert.equal(r.status,201);const id=r.data.data.id;
 assert.equal((await call('/createDelivery',{method:'POST',body:{shipmentId:ship,deliveryPerson:'Test driver',deliveryPhone:'1234567890'}})).status,409);
 assert.equal((await call(`/updateDeliveryStatus/${id}`,{method:'PATCH',body:{status:'DELIVERED'}})).status,409);
 assert.equal((await call(`/updateDeliveryStatus/${id}`,{method:'PATCH',body:{status:'OUT_FOR_DELIVERY'}})).status,200);
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRncAAAAASUVORK5CYII=','base64');
 const form=new FormData();for(const [k,v] of Object.entries({receiverName:'Test receiver',receiverPhone:'1234567890',confirmed:'true'}))form.append(k,v);
 for(const name of ['signature','photograph'])form.append(name,new Blob([image],{type:'image/png'}),`${name}.png`);
 r=await call(`/logistics/deliveries/${id}/pod`,{method:'POST',body:form});assert.equal(r.status,201);assert.equal(rows.delivery[0].status,'DELIVERED');assert.equal(rows.shipment[0].status,'DELIVERED');assert.equal(rows.order[0].status,'DELIVERED');
 assert.equal((await call(`/logistics/deliveries/${id}/pod`,{method:'POST',body:form})).status,409);
 const proof=await call(`/logistics/deliveries/${id}/pod`);assert.equal(proof.status,200);assert.equal(proof.data.data.signature,undefined);
 const file=await fetch(url+`/logistics/deliveries/${id}/pod/signature`,{headers:{Cookie:`access_token=${token('SCM_MANAGER')}`}});assert.equal(file.status,200);assert.equal(file.headers.get('cache-control'),'private, no-store');assert.deepEqual(Buffer.from(await file.arrayBuffer()),image);
 const input={orderId:1,shipmentId:ship,orderItemId:1,quantity:2,reason:'Test return'};
 r=await call('/logistics/returns',{method:'POST',body:input});assert.equal(r.status,201);const rid=r.data.data.id;
 assert.equal((await call('/logistics/returns',{method:'POST',body:{...input,quantity:3}})).status,409);
 assert.equal((await call(`/logistics/returns/${rid}/review`,{method:'PATCH',role:'SCM_EXECUTIVE',body:{status:'APPROVED'}})).status,403);
 assert.equal((await call(`/logistics/returns/${rid}/review`,{method:'PATCH',role:'MANAGER',body:{status:'APPROVED'}})).status,200);
 assert.equal((await call(`/logistics/returns/${rid}/review`,{method:'PATCH',role:'MANAGER',body:{status:'REJECTED'}})).status,409);
 const result=await call('/logistics/dashboard');assert.equal(result.status,200);assert.equal(result.data.data.deliveredShipments,1);assert.equal(result.data.data.returnRequests,1);
 const list=await call('/logistics/records/shipments?orderId=1&page=1&limit=1');assert.equal(list.status,200);assert.equal(list.data.pagination.total,1);
 assert.equal((await call('/fetchallshipment')).status,200);assert.ok(rows.auditLog.length>0);
});
test('Swagger exposes the logistics operations',()=>{assert.ok(swagger.paths['/logistics/dashboard']?.get);assert.ok(swagger.paths['/logistics/deliveries/{id}/pod']?.post);});
