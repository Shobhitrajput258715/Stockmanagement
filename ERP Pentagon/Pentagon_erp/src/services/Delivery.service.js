import prisma from '../config/db.js';
import {BadRequestError, ConflictError, NotFoundError} from '../utils/error.js';
import {createAuditLog} from './AuditLog.service.js';
const isolation={isolationLevel:'Serializable'};
const transitions={PENDING:['ASSIGNED'],ASSIGNED:['OUT_FOR_DELIVERY','FAILED'],OUT_FOR_DELIVERY:['FAILED'],FAILED:['ASSIGNED'],DELIVERED:[]};
async function find(db,id){const delivery=await db.delivery.findUnique({where:{id:Number(id)}});if(!delivery)throw new NotFoundError('Delivery not found');return delivery;}
async function shipmentFor(db,id){const shipment=await db.shipment.findUnique({where:{id},include:{order:true}});if(!shipment)throw new NotFoundError('Shipment not found');if(!['DISPATCHED','IN_TRANSIT','DELAYED'].includes(shipment.status))throw new ConflictError('Shipment must be dispatched and open');return shipment;}
async function log(db,userId,action,d){await createAuditLog({userId,action,module:'DELIVERY',activity:`Delivery ${d.id}: ${d.status}`},db);}
export const createDelivery=(data,userId)=>prisma.$transaction(async tx=>{
 await shipmentFor(tx,data.shipmentId);
 if(data.status&&!['PENDING','ASSIGNED'].includes(data.status)||data.deliveredDate)throw new ConflictError('New delivery must be pending or assigned');
 if(await tx.delivery.findUnique({where:{shipmentId:data.shipmentId}}))throw new ConflictError('Delivery already exists for this shipment');
 const delivery=await tx.delivery.create({data:{...data,status:data.status||'PENDING'}});await log(tx,userId,delivery.status==='ASSIGNED'?'DELIVERY_ASSIGNMENT':'CREATE',delivery);return delivery;
},isolation);
export const getDeliveries=()=>prisma.delivery.findMany({orderBy:{id:'desc'}});
export const getDeliveryById=id=>find(prisma,id);
export const getDeliveryByShipmentId=async shipmentId=>{const row=await prisma.delivery.findUnique({where:{shipmentId:Number(shipmentId)}});if(!row)throw new NotFoundError('Delivery not found');return row;};
export const updateDelivery=(id,data,userId)=>prisma.$transaction(async tx=>{
 const old=await find(tx,id);
 if(data.shipmentId!==undefined&&data.shipmentId!==old.shipmentId)throw new ConflictError('Delivery shipment cannot be changed');
 if(old.status==='DELIVERED'||data.deliveredDate!==undefined)throw new ConflictError('Use POD to complete delivery; completed records cannot be edited');
 const shipment=await shipmentFor(tx,old.shipmentId);
 if(data.status&&data.status!==old.status&&!transitions[old.status]?.includes(data.status))throw new ConflictError('Invalid delivery status transition; use POD to complete delivery');
 const row=await tx.delivery.update({where:{id:old.id},data});
 if(row.status!==old.status){
  if(row.status==='OUT_FOR_DELIVERY')await tx.shipment.update({where:{id:shipment.id},data:{status:'IN_TRANSIT'}});
  if(row.status==='FAILED')await tx.shipment.update({where:{id:shipment.id},data:{status:'DELAYED'}});
  await tx.orderTracking.create({data:{orderId:shipment.orderId,customer:shipment.order.customerName,orderDate:new Date(),userId,status:row.status}});
 }
 await log(tx,userId,row.status==='ASSIGNED'&&row.status!==old.status?'DELIVERY_ASSIGNMENT':'UPDATE',row);return row;
},isolation);
export const updateDeliveryStatus=(id,status,userId)=>updateDelivery(id,{status},userId);
export const deleteDelivery=(id,userId)=>prisma.$transaction(async tx=>{
 const old=await find(tx,id);if(!['PENDING','ASSIGNED'].includes(old.status))throw new ConflictError('Delivery activity must be retained');
 await tx.delivery.delete({where:{id:old.id}});await log(tx,userId,'DELETE',old);return {message:'Delivery deleted successfully'};
},isolation);
