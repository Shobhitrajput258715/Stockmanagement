import { logisticsGuard } from '../../core/guards/logistics.guard';
import { Routes } from '@angular/router';

export const LOGISTICS_ROUTES: Routes = [
  {path:'operations/overview',canActivate:[logisticsGuard],data:{operations:true},loadComponent:()=>import('./logistics-dashboard/pages/logistics-dashboard.component').then(m=>m.LogisticsDashboardComponent)},
  {path:'logistics/tracking',canActivate:[logisticsGuard],data:{kind:'tracking'},loadComponent:()=>import('./workspace/logistics-workspace.component').then(m=>m.LogisticsWorkspaceComponent)},
  {path:'logistics/returns',canActivate:[logisticsGuard],data:{kind:'returns'},loadComponent:()=>import('./workspace/logistics-workspace.component').then(m=>m.LogisticsWorkspaceComponent)},
  // =====================================================
  // DASHBOARD
  // =====================================================
  {
    path: 'logistics/dashboard-overview',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './logistics-dashboard/pages/logistics-dashboard.component'
      ).then(
        (m) => m.LogisticsDashboardComponent
      ),
  },

 
  {
    path: 'logistics/pending-actions',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './pending-actions/pages/pending-actions.component'
      ).then(
        (m) => m.PendingActionsComponent
      ),
  },

  
  { path: 'logistics/orders', canActivate: [logisticsGuard], data: {kind: 'orders'}, loadComponent: () => import('./workspace/logistics-workspace.component').then(m => m.LogisticsWorkspaceComponent) },

  
  { path: 'logistics/shipments', canActivate: [logisticsGuard], data: {kind: 'shipments'}, loadComponent: () => import('./workspace/logistics-workspace.component').then(m => m.LogisticsWorkspaceComponent) },

  // =====================================================
  // DISPATCH
  // =====================================================
  { path: 'logistics/dispatch', canActivate: [logisticsGuard], data: {kind: 'shipments', status: 'READY'}, loadComponent: () => import('./workspace/logistics-workspace.component').then(m => m.LogisticsWorkspaceComponent) },

  // =====================================================
  // DELIVERY TRACKING
  // =====================================================
  { path: 'logistics/delivery-tracking', canActivate: [logisticsGuard], data: {kind: 'deliveries'}, loadComponent: () => import('./workspace/logistics-workspace.component').then(m => m.LogisticsWorkspaceComponent) },

  // =====================================================
  // STOCK MANAGEMENT
  // =====================================================
  {
    path: 'logistics/stock-management',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './stock-management/pages/stock-management.component'
      ).then(
        (m) => m.StockManagementComponent
      ),
  },

  // =====================================================
  // STOCK MOVEMENT
  // =====================================================
  {
    path: 'logistics/stock-movement',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './stock-movement/pages/stock-movement.component'
      ).then(
        (m) => m.StockMovementComponent
      ),
  },

  // =====================================================
  // DELIVERY PERFORMANCE
  // =====================================================
  {
    path: 'logistics/delivery-performance',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './delivery-performance/pages/delivery-performance.component'
      ).then(
        (m) => m.DeliveryPerformanceComponent
      ),
  },

  // =====================================================
  // REPORTS
  // =====================================================
  {
    path: 'logistics/reports',
    canActivate: [logisticsGuard],
    loadComponent: () =>
      import(
        './reports/pages/reports.component'
      ).then(
        (m) => m.ReportsComponent
      ),
  },

  
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'logistics/dashboard-overview',
  },
];