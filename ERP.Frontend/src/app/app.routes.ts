import { Routes } from '@angular/router';

import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';

import { authRoutes } from './features/auth/auth.routes';
import { HR_ROUTES } from './features/hr-dashboard/hr.routes';
import { FINANCE_ROUTES } from './features/Finance/finance.routes';

import { roleGuard } from './core/guards/role.guard';

const operationsRoles = ['SUPER_ADMIN','OPERATIONS_MANAGER','OPERATIONS_EXECUTIVE'];
const logisticsRoles = ['SUPER_ADMIN','SCM_MANAGER','SCM_EXECUTIVE','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE'];
const stockRoute = (path:string, stockView:string, roles:string[]) => ({path, data:{stockView}, canActivate:[roleGuard(roles)], loadComponent:()=>import('./features/stock-workflow/stock-workflow.component').then(m=>m.StockWorkflowComponent)});
export const routes: Routes = [

  // Auth Routes
  ...authRoutes,

  // Main Layout
  {
    path: '',
    component: MainLayoutComponent,

    children: [

      stockRoute('operations','operationsDashboard',operationsRoles),
      stockRoute('operations/stock-information/:id/edit','newEntry',operationsRoles),
      stockRoute('operations/new-stock','newEntry',operationsRoles),
      stockRoute('operations/invoices','invoiceManagement',operationsRoles),
      stockRoute('operations/stock-information','stockInfo',operationsRoles),
      stockRoute('operations/stock-history','stockHistory',operationsRoles),
      stockRoute('operations/sent-to-logistics','sentToLogistics',operationsRoles),
      stockRoute('logistics/dashboard-overview','logisticsDashboard',logisticsRoles),
      stockRoute('logistics/incoming-stock','incomingStock',logisticsRoles),
      stockRoute('logistics/received-stock','receivedStock',logisticsRoles),
      stockRoute('logistics/stock-tracking','stockTracking',logisticsRoles),
      stockRoute('logistics/delivery-management','deliveryManagement',logisticsRoles),
      stockRoute('logistics/delivery-history','deliveryHistory',logisticsRoles),
      // HR
      ...HR_ROUTES,

      // Finance
      ...FINANCE_ROUTES,

    ]

  },

  {
    path: '**',
    redirectTo: 'login'
  }

];
