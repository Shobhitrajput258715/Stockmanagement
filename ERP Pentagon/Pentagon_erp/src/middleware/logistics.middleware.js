import { ForBiddenError } from '../utils/error.js';
export const logisticsRoles=['SUPER_ADMIN','MANAGER','SCM_MANAGER','SCM_EXECUTIVE','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE','OPERATIONS_MANAGER','OPERATIONS_EXECUTIVE'];
export const logisticsManagers=['SUPER_ADMIN','MANAGER','SCM_MANAGER','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','OPERATIONS_MANAGER'];
export const requireRoles = roles => (req,_res,next)=>{
 if (!Array.isArray(req.user?.roles)||!req.user.roles.some(r=>roles.includes(r))) return next(new ForBiddenError('Access denied for this role'));
 next();
};

export const sharedOrderRoles=[...logisticsRoles,"SALES_MANAGER","SALES_EXECUTIVE","SALES_DIRECTOR","FINANCE_MANAGER","FINANCE_DIRECTOR","ACCOUNTANT","GEM_MANAGER","GEM_EXECUTIVE","GEM_DIRECTOR"];
