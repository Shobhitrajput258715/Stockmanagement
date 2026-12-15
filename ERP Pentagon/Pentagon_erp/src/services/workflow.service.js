import prisma from '../config/db.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/error.js';
export const serial = {isolationLevel:'Serializable'};
export const stages=['DRAFT','MANAGEMENT_REVIEW','OPERATIONS_PENDING','PREPARING','QUALITY_CHECKED','PACKED','LOGISTICS_READY','SHIPMENT_READY','IN_DELIVERY','COMPLETED','CANCELLED','LEGACY'];
export const salesRoles=['SUPER_ADMIN','SALES_DIRECTOR','SALES_MANAGER','SALES_EXECUTIVE'];
export const managementRoles=['SUPER_ADMIN','MANAGER'];
export const operationsRoles=['SUPER_ADMIN','OPERATIONS_MANAGER','OPERATIONS_EXECUTIVE'];
export const dispatchRoles=['SUPER_ADMIN','SCM_MANAGER','SCM_EXECUTIVE','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE'];
export async function orderAt(tx,id,allowed){
 const order=await tx.order.findUnique({where:{id},include:{items:true}});
 if(!order)throw new NotFoundError('Order not found');
 if(allowed&&!allowed.includes(order.workflowStage))throw new ConflictError(`Order is at ${order.workflowStage}; expected ${allowed.join(' or ')}`);
 return order;
}
export async function advance(tx,order,to,actorId,action,note,status){
 const result=await tx.order.update({where:{id:order.id},data:{workflowStage:to,...(status?{status}:{})},include:{items:true}});
 await tx.orderWorkflowEvent.create({data:{orderId:order.id,actorId:Number(actorId),action,fromStage:order.workflowStage,toStage:to,note}});
 return result;
}
export const transition=(id,from,to,actor,action,note,status)=>prisma.$transaction(async tx=>{
 const order=await orderAt(tx,id,from);return advance(tx,order,to,actor,action,note,status);
},serial);
export async function queue(stage,page,limit){
 const where={workflowStage:{in:stage}};
 const [data,total]=await prisma.$transaction([prisma.order.findMany({where,include:{items:true},orderBy:{id:'desc'},skip:(page-1)*limit,take:limit}),prisma.order.count({where})]);return {data,pagination:{page,limit,total,totalPages:Math.ceil(total/limit)}};
}
export async function detail(id){const order=await orderAt(prisma,id);const [events,allocations,procurement]=await Promise.all([prisma.orderWorkflowEvent.findMany({where:{orderId:id},orderBy:{id:'asc'}}),prisma.orderAllocation.findMany({where:{orderId:id}}),prisma.workflowProcurement.findMany({where:{orderId:id}})]);const shipments=await prisma.shipment.findMany({where:{orderId:id},include:{delivery:true},orderBy:{id:'desc'}});return {order,events,allocations,procurement,shipments};}
export async function reserve(id,mapping,actor){return prisma.$transaction(async tx=>{
 const order=await orderAt(tx,id,['OPERATIONS_PENDING']);
 if(mapping.length!==order.items.length||new Set(mapping.map(x=>x.orderItemId)).size!==mapping.length)throw new BadRequestError('Map each order item exactly once');
 if(await tx.workflowProcurement.count({where:{orderId:id,status:{in:['PENDING','APPROVED']}}}))throw new ConflictError('Resolve open procurement requests before reservation');
 const demand=new Map();const allocations=order.items.map(item=>{const m=mapping.find(x=>x.orderItemId===item.id);if(!m)throw new BadRequestError('Missing order item mapping');demand.set(m.productId,(demand.get(m.productId)||0)+item.quantity);return {orderId:id,orderItemId:item.id,productId:m.productId,quantity:item.quantity};});
 for(const [productId,quantity] of [...demand].sort((a,b)=>a[0]-b[0])){const inv=await tx.inventory.findUnique({where:{productId}});if(!inv||inv.totalStock-inv.reservedStock<quantity)throw new ConflictError(`Insufficient stock for product ${productId}; arrange procurement first`);await tx.inventory.update({where:{productId},data:{reservedStock:{increment:quantity}}});}
 await tx.orderAllocation.createMany({data:allocations});return advance(tx,order,'PREPARING',actor,'STOCK_RESERVED');
},serial);}
export async function consume(tx,order){const allocations=await tx.orderAllocation.findMany({where:{orderId:order.id,status:'RESERVED'}});const items=await tx.orderItem.findMany({where:{orderId:order.id}});if(!items.length||allocations.length!==items.length||items.some(i=>!allocations.some(a=>a.orderItemId===i.id&&a.quantity===i.quantity)))throw new ConflictError('Incomplete stock reservation');for(const a of allocations.sort((a,b)=>a.productId-b.productId)){const inv=await tx.inventory.findUnique({where:{productId:a.productId}});if(!inv||inv.reservedStock<a.quantity||inv.totalStock<a.quantity)throw new ConflictError('Inventory reservation mismatch');await tx.inventory.update({where:{productId:a.productId},data:{reservedStock:{decrement:a.quantity},totalStock:{decrement:a.quantity}}});await tx.orderAllocation.update({where:{id:a.id},data:{status:'ISSUED'}});}}
export async function cancel(id,actor,note){return prisma.$transaction(async tx=>{const order=await orderAt(tx,id,['MANAGEMENT_REVIEW','OPERATIONS_PENDING','PREPARING','QUALITY_CHECKED','PACKED','LOGISTICS_READY','SHIPMENT_READY']);if(await tx.shipment.count({where:{orderId:id,status:{notIn:['READY','CANCELLED']}}}))throw new ConflictError('Already dispatched');for(const a of await tx.orderAllocation.findMany({where:{orderId:id,status:'RESERVED'}})){const inv=await tx.inventory.findUnique({where:{productId:a.productId}});if(!inv||inv.reservedStock<a.quantity)throw new ConflictError('Inventory reservation mismatch');await tx.inventory.update({where:{productId:a.productId},data:{reservedStock:{decrement:a.quantity}}});await tx.orderAllocation.update({where:{id:a.id},data:{status:'RELEASED'}});}await tx.shipment.updateMany({where:{orderId:id,status:'READY'},data:{status:'CANCELLED'}});await tx.workflowProcurement.updateMany({where:{orderId:id,status:{in:['PENDING','APPROVED']}},data:{status:'CANCELLED'}});return advance(tx,order,'CANCELLED',actor,'CANCELLED',note,'CANCELLED');},serial);}
export async function requestProcurement(id,data,actor){return prisma.$transaction(async tx=>{await orderAt(tx,id,['OPERATIONS_PENDING']);if(!await tx.product.findUnique({where:{id:data.productId}}))throw new NotFoundError('Product not found');if(await tx.workflowProcurement.count({where:{orderId:id,productId:data.productId,status:{in:['PENDING','APPROVED']}}}))throw new ConflictError('Open request already exists for product');return tx.workflowProcurement.create({data:{...data,orderId:id,requestedById:Number(actor)}});},serial);}
export async function procurementAction(id,requestId,action,actor,note){return prisma.$transaction(async tx=>{await orderAt(tx,id,['OPERATIONS_PENDING']);const row=await tx.workflowProcurement.findUnique({where:{id:requestId}});if(!row||row.orderId!==id)throw new NotFoundError('Procurement request not found');if(action==='RECEIVED'?row.status!=='APPROVED':row.status!=='PENDING')throw new ConflictError('Invalid procurement state');if(action==='RECEIVED')await tx.inventory.upsert({where:{productId:row.productId},create:{productId:row.productId,totalStock:row.quantity},update:{totalStock:{increment:row.quantity}}});return tx.workflowProcurement.update({where:{id:requestId},data:{status:action,...(action!=='RECEIVED'?{reviewedById:Number(actor)}:{}),...(note?{note}:{})}});},serial);}

export async function adjustStock(productId,data,actor){return prisma.$transaction(async tx=>{if(!await tx.product.findUnique({where:{id:productId}}))throw new NotFoundError('Product not found');const inv=await tx.inventory.findUnique({where:{productId}});const total=(inv?.totalStock||0)+data.delta;if(total<(inv?.reservedStock||0)||total<0||total>2147483647)throw new ConflictError('Adjustment conflicts with reserved stock or inventory limits');const row=await tx.inventory.upsert({where:{productId},create:{productId,totalStock:total},update:{totalStock:total}});await tx.auditLog.create({data:{userId:Number(actor),action:'STOCK_ADJUSTMENT',module:'WORKFLOW',activity:`Product ${productId}: ${data.delta}; ${data.note}`}});return row;},serial);}
