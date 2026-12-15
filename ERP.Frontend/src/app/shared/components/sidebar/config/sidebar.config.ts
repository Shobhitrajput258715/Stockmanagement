import { FINANCE_SIDEBAR } from './finance-sidebar.config';
import { HR_SIDEBAR } from './hr-sidebar.config';
import { LOGISTICS_SIDEBAR } from './logistics.config';
import { SidebarConfig } from './sidebar.types';

const OPERATIONS = {
  consoleTitle: 'Operations Console',
  sections: [{
    heading: 'Operations',
    items: [
      { label: 'Dashboard', icon: '⎔', route: '/operations' },
      { label: 'Create New Stock Entry', icon: '＋', route: '/operations/new-stock' },
      { label: 'Invoice Management', icon: '▧', route: '/operations/invoices' },
      { label: 'Stock Information', icon: '▤', route: '/operations/stock-information' },
      { label: 'Stock History', icon: '◷', route: '/operations/stock-history' },
      { label: 'Send Stock to Logistics', icon: '⇢', route: '/operations/sent-to-logistics' },
    ],
  }],
};

export const SIDEBAR_CONFIG: SidebarConfig = {
  WORKFLOW_ADMIN: {
    consoleTitle: 'Operations & Logistics',
    sections: [
      ...OPERATIONS.sections,
      {
        heading: 'Logistics',
        items: [
          { label: 'Logistics Dashboard', icon: '▣', route: '/logistics/dashboard-overview' },
          { label: 'Incoming Stock', icon: '⇠', route: '/logistics/incoming-stock' },
          { label: 'Received Stock', icon: '▤', route: '/logistics/received-stock' },
          { label: 'Stock Tracking', icon: '⌖', route: '/logistics/stock-tracking' },
          { label: 'Delivery Management', icon: '⇢', route: '/logistics/delivery-management' },
          { label: 'Delivery History', icon: '◷', route: '/logistics/delivery-history' },
        ],
      },
    ],
  },
  OPERATIONS,
  LOGISTICS: LOGISTICS_SIDEBAR,
  HR: HR_SIDEBAR,
  FINANCE: FINANCE_SIDEBAR,
  GEM: {
    consoleTitle: 'Main Console',
    sections: [{ heading: 'GEM', items: [{ label: 'GEM Tenders', icon: '⚙', route: '/gem' }] }],
  },
  UNASSIGNED: { consoleTitle: 'Department Workspace', sections: [] },
};
