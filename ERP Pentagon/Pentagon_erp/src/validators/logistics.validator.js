import { z } from 'zod';
export const idSchema = z.coerce.number().int().positive().max(2147483647);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v);return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===v;},'Invalid date');
export const filterSchema = z.object({search:z.string().trim().max(200).default(''),status:z.string().max(40).optional(),from:date.optional(),to:date.optional(),page:z.coerce.number().int().min(1).max(1000000).default(1),limit:z.coerce.number().int().min(1).max(100).default(10),orderId:idSchema.optional(),shipmentId:idSchema.optional()}).refine(x=>!x.from||!x.to||x.from<=x.to,'Start date must precede end date');
export const podSchema=z.object({receiverName:z.string().trim().min(2).max(150),receiverPhone:z.string().trim().regex(/^[+\d ()-]{10,20}$/),remarks:z.string().max(2000).optional(),confirmed:z.literal('true')});
export const returnSchema=z.object({orderId:idSchema,shipmentId:idSchema,orderItemId:idSchema,quantity:idSchema,reason:z.string().trim().min(3).max(2000),remarks:z.string().max(2000).optional()});
export const returnEditSchema=z.object({quantity:idSchema.optional(),reason:z.string().trim().min(3).max(2000).optional(),remarks:z.string().max(2000).optional()});
export const reviewSchema=z.object({status:z.enum(['APPROVED','REJECTED']),remarks:z.string().max(2000).optional()});
