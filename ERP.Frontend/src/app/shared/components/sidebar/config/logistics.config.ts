import { SidebarModule } from './sidebar.types';

export const LOGISTICS_SIDEBAR: SidebarModule = {
  consoleTitle: 'Logistics Console',
  sections: [
    {
      heading: 'Logistics',
      items: [
        { label: 'Dashboard', icon: '📊', route: '/logistics/dashboard-overview' },
        { label: 'Incoming Stock', icon: '⇠', route: '/logistics/incoming-stock' },
        { label: 'Received Stock', icon: '📦', route: '/logistics/received-stock' },
        { label: 'Stock Tracking', icon: '📍', route: '/logistics/stock-tracking' },
        { label: 'Delivery Management', icon: '🚚', route: '/logistics/delivery-management' },
        { label: 'Delivery History', icon: '◷', route: '/logistics/delivery-history' },
      ],
    },
  ],
};
