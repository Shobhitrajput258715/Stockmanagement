import prisma from "../config/db.js";
import { NotFoundError, ConflictError } from "../utils/error.js";

const createOrder = async (data,userId) => {
  return await prisma.order.create({
    data: {
      customerName: data.customerName,
      userId: Number(userId),
      workflowStage: "DRAFT",
      phone: data.phone,
      email: data.email,
      purchaseOrderNumber: data.purchaseOrderNumber,
      orderDate: data.orderDate,
      deliveryTargetDate: data.deliveryTargetDate,

      upfrontAdvancePayment: data.upfrontAdvancePayment,

      advanceAmount:
        data.advanceAmount !== undefined
          ? Number(data.advanceAmount)
          : undefined,

      depositAccount: data.depositAccount,
      paymentMode: data.paymentMode,
      paymentReference: data.paymentReference,
      termsAndNotes: data.termsAndNotes,

      items: {
        create: data.items.map((item) => ({
          description: item.description,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
      },
    },

    include: {
      items: true,
    },
  });
};

const getOrders = async () => {
  return await prisma.order.findMany({
    include: {
      items: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

const updateOrder = async (id,data) => prisma.$transaction(async tx=>{
  const orderId=Number(id), order=await tx.order.findUnique({where:{id:orderId}});
  if(!order)throw new NotFoundError('Order not found');
  if(order.workflowStage!=="LEGACY"&&(order.workflowStage!=="DRAFT"||(data.status!==undefined&&data.status!==order.status)))throw new ConflictError("Use workflow actions; only draft orders can be edited");
  const {items,...orderData}=data;
  const transitions={PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['CANCELLED'],DISPATCHED:[],DELIVERED:[],CANCELLED:[]};
  if(order.status==='DELIVERED'||order.status==='CANCELLED')throw new ConflictError('Closed order cannot be edited');
  if(data.status&&data.status!==order.status&&!transitions[order.status]?.includes(data.status))throw new ConflictError('Invalid order status transition');
  if(data.status==='CANCELLED'&&await tx.shipment.count({where:{orderId,status:{notIn:['READY','CANCELLED']}}}))throw new ConflictError('Cannot cancel an order with dispatched shipments');
  if(items!==undefined&&await tx.shipment.count({where:{orderId}}))throw new ConflictError('Items cannot be replaced after shipment creation');
  if(data.status==='CANCELLED')await tx.shipment.updateMany({where:{orderId,status:'READY'},data:{status:'CANCELLED'}});
  if(items!==undefined)await tx.orderItem.deleteMany({where:{orderId}});
  return tx.order.update({where:{id:orderId},data:{...orderData,...(items!==undefined?{items:{create:items.map(item=>({description:item.description,quantity:Number(item.quantity),unitPrice:Number(item.unitPrice)}))}}:{})},include:{items:true}});
},{isolationLevel:'Serializable'});

const searchOrders = async (query, page = 1, limit = 10) => {
  const skip = (Number(page) - 1) * Number(limit);

  const where = query
    ? {
        OR: [
          {
            customerName: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            phone: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            email: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            purchaseOrderNumber: {
              contains: query,
              mode: "insensitive",
            },
          },
        ],
      }
    : {};

  const [orders, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      skip,
      take: Number(limit),
      include: {
        items: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.order.count({
      where,
    }),
  ]);

  return {
    orders,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
    },
  };
};

const deleteOrder = id=>prisma.$transaction(async tx=>{
  const orderId=Number(id),order=await tx.order.findUnique({where:{id:orderId}});
  if(!order)throw new NotFoundError('Order not found');
  if(order.workflowStage!=='LEGACY'&&order.workflowStage!=='DRAFT')throw new ConflictError('Only draft orders can be deleted');
  if(!['PENDING','CANCELLED'].includes(order.status)||await tx.shipment.count({where:{orderId}})||await tx.orderTracking.count({where:{orderId}}))throw new ConflictError('Order has logistics activity and cannot be deleted');
  return tx.order.delete({where:{id:orderId}});
},{isolationLevel:'Serializable'});

export {
  createOrder,
  getOrders,
  updateOrder,
  searchOrders,
  deleteOrder,
};
