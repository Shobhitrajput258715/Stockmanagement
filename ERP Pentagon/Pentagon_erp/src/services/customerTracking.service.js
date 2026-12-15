import {randomBytes,createHash} from 'node:crypto';
import prisma from '../config/db.js';
import {ConflictError,NotFoundError} from '../utils/error.js';
import {orderAt,serial} from './workflow.service.js';
const hash=token=>createHash('sha256').update(token).digest('hex');
export async function issue(id,actor){return prisma.$transaction(async tx=>{
 const order=await orderAt(tx,id,['LOGISTICS_READY','SHIPMENT_READY','IN_DELIVERY','COMPLETED']);
 const token=randomBytes(32).toString('hex'),expiresAt=new Date(Date.now()+30*86400000),tokenHash=hash(token);
 await tx.customerTrackingAccess.upsert({where:{orderId:id},create:{orderId:id,tokenHash,expiresAt},update:{tokenHash,expiresAt}});
 await tx.orderWorkflowEvent.create({data:{orderId:id,actorId:Number(actor),action:'CUSTOMER_ACCESS_ISSUED',fromStage:order.workflowStage,toStage:order.workflowStage}});
 return {token,expiresAt};
},serial);}
async function access(tx,token){const row=await tx.customerTrackingAccess.findUnique({where:{tokenHash:hash(token)}});if(!row||row.expiresAt<=new Date())throw new NotFoundError('Tracking access invalid or expired');return row;}
export async function track(token){return prisma.$transaction(async tx=>{const a=await access(tx,token);const order=await orderAt(tx,a.orderId);const shipments=await tx.shipment.findMany({where:{orderId:order.id},select:{status:true,carrier:true,trackingNumber:true,expectedDate:true,deliveredDate:true}});return {orderId:order.id,status:order.status,deliveryTargetDate:order.deliveryTargetDate,shipments,acknowledgedAt:a.acknowledgedAt};},serial);}
export async function acknowledge(token){return prisma.$transaction(async tx=>{const a=await access(tx,token);await orderAt(tx,a.orderId,['COMPLETED']);if(a.acknowledgedAt)return {acknowledgedAt:a.acknowledgedAt};const row=await tx.customerTrackingAccess.update({where:{orderId:a.orderId},data:{acknowledgedAt:new Date()}});return {acknowledgedAt:row.acknowledgedAt};},serial);}
