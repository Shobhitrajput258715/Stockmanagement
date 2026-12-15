import prisma from '../config/db.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/error.js';
import { createAuditLog } from './AuditLog.service.js';
import {advance,consume} from './workflow.service.js';
const isolation={isolationLevel:'Serializable'};
const transitions={READY:['DISPATCHED','CANCELLED'],DISPATCHED:['IN_TRANSIT','DELAYED'],IN_TRANSIT:['DELAYED'],DELAYED:['IN_TRANSIT','DISPATCHED'],DELIVERED:[],CANCELLED:[]};
async function find(db,id){const shipment=await db.shipment.findUnique({where:{id:Number(id)},include:{order:true}});if(!shipment)throw new NotFoundError('Shipment not found');return shipment;}
async function log(db,userId,action,shipment){await createAuditLog({userId,action,module:'SHIPMENT',activity:`Shipment ${shipment.id}: ${shipment.status}`},db);}
export const createShipment=async(data,userId)=>prisma.$transaction(async tx=>{
 const order=await tx.order.findUnique({where:{id:data.orderId}});
 if(!order)throw new NotFoundError('Order not found');
 const managed=order.workflowStage!=='LEGACY';
 if(managed&&(order.workflowStage!=='LOGISTICS_READY'||order.status!=='CONFIRMED'))throw new ConflictError('Operations handover required');
 if(managed&&await tx.shipment.count({where:{orderId:order.id,status:{not:'CANCELLED'}}}))throw new ConflictError('One active shipment per workflow order');
 if(['CANCELLED','DELIVERED'].includes(order.status))throw new ConflictError('Order is closed');
 if(data.status&&data.status!=='READY'||data.shippedDate||data.deliveredDate)throw new ConflictError('New shipment must be READY without completion dates');
 const shipment=await tx.shipment.create({data:{...data,status:'READY'},include:{order:true}});
 if(managed)await advance(tx,order,'SHIPMENT_READY',userId,'SHIPMENT_CREATED');
 if(!managed&&order.status==='PENDING')await tx.order.update({where:{id:order.id},data:{status:'CONFIRMED'}});
 await log(tx,userId,'CREATE',shipment);return shipment;
},isolation);
export const getAllShipments=()=>prisma.shipment.findMany({include:{order:true},orderBy:{createdAt:'desc'}});
export const getShipmentById=id=>find(prisma,id);
export const updateShipment=async(id,data,userId)=>prisma.$transaction(async tx=>{
 const old=await find(tx,id);
 if(data.orderId!==undefined&&data.orderId!==old.orderId)throw new ConflictError('Shipment order cannot be changed');
 if(['DELIVERED','CANCELLED'].includes(old.status)||old.order.status==='CANCELLED')throw new ConflictError('Shipment is closed');
 if(data.status&&data.status!==old.status&&!transitions[old.status]?.includes(data.status))throw new ConflictError('Invalid shipment status transition; delivery completion requires POD');
 if(data.deliveredDate!==undefined||data.shippedDate!==undefined)throw new BadRequestError('Dispatch and delivery dates are assigned by the workflow');
 if(data.status==='DISPATCHED'&&old.status!=='DISPATCHED'){
  if(!(data.trackingNumber??old.trackingNumber)||!(data.carrier??old.carrier))throw new BadRequestError('Carrier and tracking number required');
  if(old.order.workflowStage!=='LEGACY'&&!old.shippedDate){if(old.order.workflowStage!=='SHIPMENT_READY')throw new ConflictError('Shipment not ready for dispatch');await consume(tx,old.order);await advance(tx,old.order,'IN_DELIVERY',userId,'DISPATCHED',undefined,'DISPATCHED');}
  data.shippedDate=old.shippedDate||new Date();
 }
 const shipment=await tx.shipment.update({where:{id:old.id},data,include:{order:true}});
 if(shipment.status!==old.status){
  if(['DISPATCHED','IN_TRANSIT','DELAYED'].includes(shipment.status))await tx.order.update({where:{id:old.orderId},data:{status:'DISPATCHED'}});
  if(shipment.status==='CANCELLED'&&old.order.workflowStage==='SHIPMENT_READY')await advance(tx,old.order,'LOGISTICS_READY',userId,'SHIPMENT_CANCELLED');
  await tx.orderTracking.create({data:{orderId:old.orderId,customer:old.order.customerName,orderDate:new Date(),userId,status:shipment.status}});
 }
 await log(tx,userId,shipment.status==='DISPATCHED'&&old.status!==shipment.status?'DISPATCH':'UPDATE',shipment);return shipment;
},isolation);
export const deleteShipment=async(id,userId)=>prisma.$transaction(async tx=>{
 const old=await find(tx,id);
 if(!['READY','CANCELLED'].includes(old.status)||await tx.delivery.count({where:{shipmentId:old.id}}))throw new ConflictError('Shipment has delivery activity');
 if(old.order.workflowStage==='SHIPMENT_READY'&&old.status==='READY')await advance(tx,old.order,'LOGISTICS_READY',userId,'SHIPMENT_REMOVED');
 const result=await tx.shipment.delete({where:{id:old.id}});await log(tx,userId,'DELETE',old);return result;
},isolation);
