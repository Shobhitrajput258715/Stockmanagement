import prisma from '../config/db.js';
import {BadRequestError,ConflictError,NotFoundError} from '../utils/error.js';
import {createAuditLog} from './AuditLog.service.js';
import {advance} from './workflow.service.js';
const podSelect={id:true,deliveryId:true,receiverName:true,receiverPhone:true,confirmedAt:true,confirmed:true,status:true,remarks:true,createdById:true};
const models={orders:'order',shipments:'shipment',tracking:'orderTracking',deliveries:'delivery',returns:'logisticsReturn'};
const searchFields={orders:['customerName','purchaseOrderNumber','phone','email'],shipments:['trackingNumber','carrier'],tracking:['customer','status'],deliveries:['deliveryPerson','deliveryPhone','deliveryAddress'],returns:['reason','remarks']};
const includes={orders:{items:true},shipments:{order:{include:{items:true}}},deliveries:{proof:{select:podSelect}},returns:{orderItem:true}};
function dates(q){return q.from||q.to?{createdAt:{...(q.from?{gte:new Date(q.from)}:{}),...(q.to?{lt:new Date(+new Date(q.to)+86400000)}:{})}}:{};}
function whereFor(kind,q){return {...dates(q),...(q.status?{status:q.status}:{}),...(q.orderId&&['shipments','tracking','returns'].includes(kind)?{orderId:q.orderId}:{}),...(q.shipmentId&&['deliveries','returns'].includes(kind)?{shipmentId:q.shipmentId}:{}),...(q.search?{OR:[...searchFields[kind].map(key=>({[key]:{contains:q.search,mode:'insensitive'}})),...(/^\d+$/.test(q.search)&&Number(q.search)<=2147483647?[{id:Number(q.search)}]:[])]}:{})};}
export async function list(kind,q){
 const model=Object.hasOwn(models,kind)?prisma[models[kind]]:null; if(!model) throw new NotFoundError('Unknown list');
 const where=whereFor(kind,q);
 const [data,total]=await prisma.$transaction([model.findMany({where,orderBy:{id:'desc'},skip:(q.page-1)*q.limit,take:q.limit,...(includes[kind]?{include:includes[kind]}:{})}),model.count({where})]);
 return {data,pagination:{total,page:q.page,limit:q.limit,totalPages:Math.ceil(total/q.limit)}};
}
export async function detail(kind,id){
 const model=Object.hasOwn(models,kind)?prisma[models[kind]]:null;if(!model)throw new NotFoundError('Unknown resource');
 const data=await model.findUnique({where:{id},...(includes[kind]?{include:includes[kind]}:{})});if(!data)throw new NotFoundError('Record not found');return data;
}
export async function dashboard(q){
 const d=dates(q), s={...d,...(q.status?{status:q.status}:{})};
 const [totalOrders,totalShipments,pendingShipments,dispatchedShipments,inTransitShipments,deliveredShipments,delayedShipments,pendingDeliveries,completedDeliveries,failedDeliveries,returnRequests,recent]=await prisma.$transaction([
 prisma.order.count({where:d}),prisma.shipment.count({where:s}),prisma.shipment.count({where:{AND:[s,{status:'READY'}]}}),prisma.shipment.count({where:{AND:[s,{status:'DISPATCHED'}]}}),prisma.shipment.count({where:{AND:[s,{status:'IN_TRANSIT'}]}}),prisma.shipment.count({where:{AND:[s,{status:'DELIVERED'}]}}),prisma.shipment.count({where:{AND:[s,{OR:[{status:'DELAYED'},{expectedDate:{lt:new Date()},status:{notIn:['DELIVERED','CANCELLED']}}]}]}}),prisma.delivery.count({where:{...d,status:{in:['PENDING','ASSIGNED','OUT_FOR_DELIVERY']}}}),prisma.delivery.count({where:{...d,status:'DELIVERED'}}),prisma.delivery.count({where:{...d,status:'FAILED'}}),prisma.logisticsReturn.count({where:d}),prisma.shipment.findMany({where:s,orderBy:{createdAt:'desc'},take:10,include:{order:{select:{customerName:true,purchaseOrderNumber:true}}}})]);
 return {totalOrders,totalShipments,pendingShipments,dispatchedShipments,inTransitShipments,deliveredShipments,delayedShipments,pendingDeliveries,completedDeliveries,failedDeliveries,returnRequests,recent};
}
export async function operations(){
 const [inventory,pendingProcurement,workflowPendingProcurement,activeVendors,shipments]=await prisma.$transaction([prisma.inventory.findMany({include:{product:true}}),prisma.procurementRequest.count({where:{status:'PENDING'}}),prisma.workflowProcurement.count({where:{status:'PENDING'}}),prisma.vendor.count({where:{status:{in:['ACTIVE','APPROVED']}}}),prisma.shipment.count({where:{status:{in:['READY','DISPATCHED','IN_TRANSIT','DELAYED']}}})]);
 return {products:inventory.length,totalStock:inventory.reduce((s,x)=>s+x.totalStock,0),reservedStock:inventory.reduce((s,x)=>s+x.reservedStock,0),availableStock:inventory.reduce((s,x)=>s+x.totalStock-x.reservedStock,0),lowStock:inventory.filter(x=>x.totalStock-x.reservedStock<=x.reorderLevel).length,pendingProcurement:pendingProcurement+workflowPendingProcurement,activeVendors,shipments,inventory:inventory.filter(x=>x.totalStock-x.reservedStock<=x.reorderLevel).slice(0,20)};
}
function image(file){
 if(!file)throw new BadRequestError('Signature and photograph are required');
 const b=file.buffer;const png=b.length>8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));const jpeg=b.length>3&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217;
 const mime=png?'image/png':jpeg?'image/jpeg':null;if(!mime||file.mimetype!==mime)throw new BadRequestError('Only PNG and JPEG images are accepted');return {bytes:b,mime};
}
const serial={isolationLevel:'Serializable'};
async function audit(tx,userId,action,activity){ // same existing audit service, with transaction client
 return createAuditLog({userId,action,module:'LOGISTICS',activity},tx);
}
export async function confirmPod(deliveryId,data,files,userId){
 const sig=image(files.signature?.[0]),photo=image(files.photograph?.[0]);
 return prisma.$transaction(async tx=>{
 const delivery=await tx.delivery.findUnique({where:{id:deliveryId}});if(!delivery)throw new NotFoundError('Delivery not found');
 if(delivery.status!=='OUT_FOR_DELIVERY')throw new ConflictError('Delivery must be out for delivery');
 const shipment=await tx.shipment.findUnique({where:{id:delivery.shipmentId},include:{order:{include:{items:true}}}});if(!shipment)throw new NotFoundError('Shipment not found');
 if(!['DISPATCHED','IN_TRANSIT','DELAYED'].includes(shipment.status)||shipment.order.status==='CANCELLED')throw new ConflictError('Shipment cannot be completed');
 const now=new Date();
 const pod=await tx.proofOfDelivery.create({data:{deliveryId,receiverName:data.receiverName,receiverPhone:data.receiverPhone,remarks:data.remarks,confirmed:true,signature:sig.bytes,signatureMime:sig.mime,photograph:photo.bytes,photographMime:photo.mime,createdById:userId,confirmedAt:now},select:podSelect});
 await tx.delivery.update({where:{id:deliveryId},data:{status:'DELIVERED',deliveredDate:now}});
 await tx.shipment.update({where:{id:shipment.id},data:{status:'DELIVERED',deliveredDate:now}});
 await tx.orderTracking.create({data:{orderId:shipment.orderId,customer:shipment.order.customerName,orderDate:now,userId,status:'DELIVERED'}});
 const remaining=await tx.shipment.count({where:{orderId:shipment.orderId,status:{notIn:['DELIVERED','CANCELLED']}}});
 if(!remaining){if(shipment.order.workflowStage==='IN_DELIVERY')await advance(tx,shipment.order,'COMPLETED',userId,'POD_CONFIRMED',undefined,'DELIVERED');else if(shipment.order.workflowStage==='LEGACY')await tx.order.update({where:{id:shipment.orderId},data:{status:'DELIVERED'}});else throw new ConflictError('Order not in delivery workflow');}
 await audit(tx,userId,'DELIVERY_COMPLETION',`POD confirmed for delivery ${deliveryId}`);
 return {...pod,shipmentId:shipment.id,orderId:shipment.orderId};
 },serial);
}
export async function podDetails(id){const pod=await prisma.proofOfDelivery.findUnique({where:{deliveryId:id},select:podSelect});if(!pod)throw new NotFoundError('POD not found');const delivery=await prisma.delivery.findUnique({where:{id}});const shipment=await prisma.shipment.findUnique({where:{id:delivery.shipmentId}});return {...pod,shipmentId:delivery.shipmentId,orderId:shipment?.orderId};}
export async function podFile(id,kind){if(!['signature','photograph'].includes(kind))throw new NotFoundError('Unknown document');const p=await prisma.proofOfDelivery.findUnique({where:{deliveryId:id},select:{[kind]:true,[`${kind}Mime`]:true}});if(!p)throw new NotFoundError('POD not found');return {bytes:p[kind],mime:p[`${kind}Mime`]};}
async function checkReturn(tx,data,exclude){
 const [shipment,item]=await Promise.all([tx.shipment.findUnique({where:{id:data.shipmentId}}),tx.orderItem.findUnique({where:{id:data.orderItemId}})]);
 if(!shipment||!item||shipment.orderId!==data.orderId||item.orderId!==data.orderId)throw new BadRequestError('Order, shipment and item must belong to the same order');
 if(shipment.status!=='DELIVERED')throw new ConflictError('Only delivered shipments can be returned');
 const used=await tx.logisticsReturn.aggregate({where:{orderItemId:item.id,status:{in:['PENDING','APPROVED']},...(exclude?{id:{not:exclude}}:{})},_sum:{quantity:true}});
 if(data.quantity+(used._sum.quantity||0)>item.quantity)throw new ConflictError('Return quantity exceeds ordered quantity');
}
export async function createReturn(data,userId){return prisma.$transaction(async tx=>{await checkReturn(tx,data);const record=await tx.logisticsReturn.create({data:{...data,status:'PENDING',createdById:userId}});await audit(tx,userId,'CREATE',`Return ${record.id} requested`);return record;},serial);}
export async function updateReturn(id,data,userId){return prisma.$transaction(async tx=>{const old=await tx.logisticsReturn.findUnique({where:{id}});if(!old)throw new NotFoundError('Return not found');if(old.status!=='PENDING')throw new ConflictError('Only pending returns can be edited');await checkReturn(tx,{...old,...data},id);const record=await tx.logisticsReturn.update({where:{id},data});await audit(tx,userId,'UPDATE',`Return ${id} updated`);return record;},serial);}
export async function reviewReturn(id,data,userId){return prisma.$transaction(async tx=>{const old=await tx.logisticsReturn.findUnique({where:{id}});if(!old)throw new NotFoundError('Return not found');if(old.status!=='PENDING')throw new ConflictError('Return already reviewed');if(data.status==='APPROVED')await checkReturn(tx,old,id);const record=await tx.logisticsReturn.update({where:{id},data:{...data,reviewedById:userId}});await audit(tx,userId,`RETURN_${data.status}`,`Return ${id} ${data.status.toLowerCase()}`);return record;},serial);}
// Record the physical receipt once. Only inspected, saleable units enter stock.
export async function receiveReturn(id,data,userId){return prisma.$transaction(async tx=>{
 const row=await tx.logisticsReturn.findUnique({where:{id}});if(!row)throw new NotFoundError('Return not found');if(row.status!=='APPROVED'||row.receivedAt)throw new ConflictError('Return must be approved and not already received');
 if(data.restockedQuantity>row.quantity)throw new BadRequestError('Restocked quantity exceeds return quantity');
 if(data.restockedQuantity){const allocation=await tx.orderAllocation.findUnique({where:{orderItemId:row.orderItemId}});if(!allocation||allocation.status!=='ISSUED'||allocation.orderId!==row.orderId)throw new ConflictError('No issued product allocation; legacy stock reconciliation must be handled separately');await tx.inventory.update({where:{productId:allocation.productId},data:{totalStock:{increment:data.restockedQuantity}}});}
 const record=await tx.logisticsReturn.update({where:{id},data:{receivedAt:new Date(),receivedById:userId,restockedQuantity:data.restockedQuantity}});await audit(tx,userId,'RETURN_RECEIVED',`Return ${id}; restocked ${data.restockedQuantity}; ${data.note||''}`);return record;
},serial);}
function cents(value){const [whole,decimal='']=String(value).split('.');return BigInt(whole)*100n+BigInt(decimal.padEnd(2,'0'));}
// This records a refund already processed externally; it does not move money.
export async function recordRefund(id,data,userId){return prisma.$transaction(async tx=>{
 const row=await tx.logisticsReturn.findUnique({where:{id}});if(!row)throw new NotFoundError('Return not found');if(row.status!=='APPROVED'||!row.receivedAt||row.refundRecordedAt)throw new ConflictError('Approved return must be received and not already refunded');
 const item=await tx.orderItem.findUnique({where:{id:row.orderItemId}});if(!item)throw new NotFoundError('Order item not found');const amount=cents(data.amount);if(amount<=0n||amount>cents(item.unitPrice)*BigInt(row.quantity))throw new BadRequestError('Refund exceeds returned item value or is not positive');
 const record=await tx.logisticsReturn.update({where:{id},data:{refundAmount:data.amount,refundReference:data.reference,refundRecordedAt:new Date(),refundRecordedById:userId}});await audit(tx,userId,'REFUND_RECORDED',`External refund recorded for return ${id}`);return record;
},serial);}
