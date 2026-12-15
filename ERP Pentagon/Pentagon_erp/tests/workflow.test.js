import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
const order={id:1,status:'PENDING',workflowStage:'DRAFT',items:[{id:10,quantity:4}]};
const inv={productId:3,totalStock:6,reservedStock:0};
const events=[],allocations=[];
const apply=(row,data)=>{for(const [k,v] of Object.entries(data)){if(v&&typeof v==='object'&&'increment'in v)row[k]+=v.increment;else if(v&&typeof v==='object'&&'decrement'in v)row[k]-=v.decrement;else row[k]=v;}return {...row};};
const db={order:{findUnique:async({where})=>where.id===1?{...order}:null,update:async({data})=>apply(order,data)},orderItem:{findMany:async()=>order.items},orderWorkflowEvent:{create:async({data})=>events.push(data)},workflowProcurement:{count:async()=>0,updateMany:async()=>{}},inventory:{findUnique:async({where})=>where.productId===3?{...inv}:null,update:async({data})=>apply(inv,data)},orderAllocation:{createMany:async({data})=>allocations.push(...data.map((x,i)=>({...x,id:i+1,status:'RESERVED'}))),findMany:async({where})=>allocations.filter(x=>x.orderId===where.orderId&&x.status===where.status).map(x=>({...x})),update:async({where,data})=>apply(allocations.find(x=>x.id===where.id),data)},shipment:{count:async()=>0,updateMany:async()=>{}},$transaction:async fn=>fn(db)};
mock.module('../src/config/db.js',{defaultExport:db});
const w=await import('../src/services/workflow.service.js');
test('sequential handover, insufficient stock, reservation, dispatch consumption',async()=>{
 await assert.rejects(w.transition(1,['MANAGEMENT_REVIEW'],'OPERATIONS_PENDING',2,'APPROVE'),e=>e.statusCode===409);
 await w.transition(1,['DRAFT'],'MANAGEMENT_REVIEW',1,'SUBMIT');
 await w.transition(1,['MANAGEMENT_REVIEW'],'OPERATIONS_PENDING',2,'APPROVE',undefined,'CONFIRMED');
 await assert.rejects(w.reserve(1,[{orderItemId:10,productId:99}],3),e=>e.statusCode===409);
 assert.equal(order.workflowStage,'OPERATIONS_PENDING');assert.equal(inv.reservedStock,0);
 await w.reserve(1,[{orderItemId:10,productId:3}],3);assert.equal(inv.reservedStock,4);assert.equal(order.workflowStage,'PREPARING');
 await assert.rejects(w.reserve(1,[{orderItemId:10,productId:3}],3),e=>e.statusCode===409);
 await assert.rejects(w.transition(1,['PACKED'],'LOGISTICS_READY',3,'HANDOVER'),e=>e.statusCode===409);
 for(const [from,to] of [['PREPARING','QUALITY_CHECKED'],['QUALITY_CHECKED','PACKED'],['PACKED','LOGISTICS_READY'],['LOGISTICS_READY','SHIPMENT_READY']])await w.transition(1,[from],to,3,to);
 await w.consume(db,order);assert.equal(inv.reservedStock,0);assert.equal(inv.totalStock,2);assert.equal(allocations[0].status,'ISSUED');
 await assert.rejects(w.consume(db,order),e=>e.statusCode===409);
 await w.advance(db,order,'IN_DELIVERY',4,'DISPATCHED',undefined,'DISPATCHED');
 await w.advance(db,order,'COMPLETED',4,'POD_CONFIRMED',undefined,'DELIVERED');
 assert.equal(order.status,'DELIVERED');assert.equal(events.length,9);
});
test('management cancellation releases reservation',async()=>{
 order.workflowStage='PREPARING';order.status='CONFIRMED';inv.reservedStock=1;allocations[0].quantity=1;allocations[0].status='RESERVED';
 await w.cancel(1,2,'Customer cancelled');assert.equal(order.workflowStage,'CANCELLED');assert.equal(inv.reservedStock,0);assert.equal(allocations[0].status,'RELEASED');
});

test('shortage procurement requires review and can only be received once',async()=>{
 order.workflowStage='OPERATIONS_PENDING';order.status='CONFIRMED';const requests=[];
 db.product={findUnique:async({where})=>where.id===3?{id:3}:null};
 db.workflowProcurement={count:async()=>requests.filter(x=>['PENDING','APPROVED'].includes(x.status)).length,create:async({data})=>{const r={...data,id:1,status:'PENDING'};requests.push(r);return {...r};},findUnique:async({where})=>requests.find(x=>x.id===where.id),update:async({where,data})=>apply(requests.find(x=>x.id===where.id),data)};
 db.inventory.upsert=async({update})=>apply(inv,update);
 const initial=inv.totalStock;
 await w.requestProcurement(1,{productId:3,quantity:2},3);
 await assert.rejects(w.requestProcurement(1,{productId:3,quantity:2},3),e=>e.statusCode===409);
 await assert.rejects(w.procurementAction(1,1,'RECEIVED',3),e=>e.statusCode===409);
 await w.procurementAction(1,1,'APPROVED',2);
 await w.procurementAction(1,1,'RECEIVED',3);assert.equal(inv.totalStock,initial+2);
 await assert.rejects(w.procurementAction(1,1,'RECEIVED',3),e=>e.statusCode===409);
});
test('customer access is token-scoped, rotatable and acknowledges only completed orders',async()=>{
 const c=await import('../src/services/customerTracking.service.js');let accessRow;
 db.customerTrackingAccess={upsert:async({create,update})=>accessRow?apply(accessRow,update):(accessRow={...create,acknowledgedAt:null}),findUnique:async({where})=>accessRow?.tokenHash===where.tokenHash?{...accessRow}:null,update:async({data})=>apply(accessRow,data)};
 db.shipment.findMany=async()=>[{status:'READY',trackingNumber:'TEST'}];
 order.workflowStage='LOGISTICS_READY';order.status='CONFIRMED';
 const issued=await c.issue(1,4);assert.equal(issued.token.length,64);assert.notEqual(accessRow.tokenHash,issued.token);
 assert.equal((await c.track(issued.token)).orderId,1);
 await assert.rejects(c.acknowledge(issued.token),e=>e.statusCode===409);
 const next=await c.issue(1,4);await assert.rejects(c.track(issued.token),e=>e.statusCode===404);
 order.workflowStage='COMPLETED';order.status='DELIVERED';const a=await c.acknowledge(next.token);assert.ok(a.acknowledgedAt instanceof Date);assert.equal((await c.acknowledge(next.token)).acknowledgedAt,a.acknowledgedAt);
 accessRow.expiresAt=new Date(0);await assert.rejects(c.track(next.token),e=>e.statusCode===404);
});
test('approved returns are received once, only saleable stock is restocked, refund recording is bounded',async()=>{
 const l=await import('../src/services/logistics.service.js');
 const r={id:1,orderId:1,orderItemId:10,status:'APPROVED',quantity:2};
 db.logisticsReturn={findUnique:async()=>({...r}),update:async({data})=>apply(r,data)};
 db.orderItem.findUnique=async()=>({id:10,unitPrice:'12.50'});db.orderAllocation.findUnique=async()=>({orderId:1,orderItemId:10,productId:3,status:'ISSUED'});
 db.auditLog={create:async({data})=>data};const stock=inv.totalStock;
 await assert.rejects(l.receiveReturn(1,{restockedQuantity:3},3),e=>e.statusCode===400);
 await assert.rejects(l.recordRefund(1,{amount:'20.00',reference:'T'},5),e=>e.statusCode===409);
 await l.receiveReturn(1,{restockedQuantity:1},3);assert.equal(inv.totalStock,stock+1);
 await assert.rejects(l.receiveReturn(1,{restockedQuantity:1},3),e=>e.statusCode===409);
 await assert.rejects(l.recordRefund(1,{amount:'25.01',reference:'T'},5),e=>e.statusCode===400);
 await l.recordRefund(1,{amount:'25.00',reference:'T'},5);assert.equal(r.refundAmount,'25.00');
 await assert.rejects(l.recordRefund(1,{amount:'25.00',reference:'T'},5),e=>e.statusCode===409);
});

test('workflow detail links the original order to shipments and delivery',async()=>{
 db.orderWorkflowEvent.findMany=async()=>events;
 db.workflowProcurement.findMany=async()=>[];
 db.shipment.findMany=async args=>{assert.equal(args.where.orderId,1);assert.deepEqual(args.include,{delivery:true});return [{id:99,orderId:1,status:'DELIVERED',delivery:{id:88,shipmentId:99,status:'DELIVERED'}}];};
 const result=await w.detail(1);assert.equal(result.order.id,1);assert.equal(result.shipments[0].delivery.shipmentId,result.shipments[0].id);assert.equal(result.shipments[0].orderId,result.order.id);
});
