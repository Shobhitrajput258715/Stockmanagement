import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import {
  AuthService
} from '../../../core/services/auth/auth.service';

import {
  ROLES
} from '../../constants/roles.constants';

import {
  SIDEBAR_CONFIG
} from './config/sidebar.config';

import {
  SidebarSection
} from './config/sidebar.types';


@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './sidebar.html'
})
export class SidebarComponent implements OnInit {

  readonly ROLES = ROLES;

  readonly sidebarConfig = SIDEBAR_CONFIG;

  currentRole = '';

  @Input()
  isOpen = false;

  @Output()
  closeSidebar = new EventEmitter<void>();

  user = {

    roleName: '',

    departmentName: '',

    name: ''

  };

  constructor(
    private readonly router: Router,
    private readonly auth: AuthService
  ) { }

  ngOnInit(): void {

    this.currentRole =
      this.auth.getRole() ?? '';



    this.user = {

      roleName:
        localStorage.getItem('role') ?? '',

      departmentName:
        localStorage.getItem('departmentName') ?? '',

      name:
        localStorage.getItem('name') ?? ''
    };
  }



  private getSidebarKey(
    role: string
  ): keyof typeof SIDEBAR_CONFIG {

    switch (role) {

      case 'FINANCE_MANAGER':
      case 'ACCOUNTANT':
        return 'FINANCE';

      case 'HR_MANAGER':
      case 'HR_EXECUTIVE':
        return 'HR';

      case 'SCM_DIRECTOR':
      case 'SUPPLY_CHAIN_DIRECTOR':
      case 'SCM_MANAGER':
      case 'SCM_EXECUTIVE':
      case 'SUPPLY_CHAIN_EXECUTIVE':
        return 'LOGISTICS';

      case 'OPERATIONS_MANAGER':
      case 'OPERATIONS_EXECUTIVE':
        return 'OPERATIONS';

      case 'MANAGER':
        return 'UNASSIGNED';
      case 'SUPER_ADMIN':
        return 'WORKFLOW_ADMIN';
      case 'GEM_MANAGER':
      case 'GEM_EXECUTIVE':
        return 'GEM';

      default:
        return 'UNASSIGNED';

    }

  }

  getSections(
    role: string
  ): SidebarSection[] {

    const key =
      this.getSidebarKey(role);
    const sections = this.sidebarConfig[key]?.sections ?? [];
    const roles = this.auth.getRoles();
    const operationsRoles = ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'OPERATIONS_EXECUTIVE'];
    const logisticsRoles = ['SUPER_ADMIN', 'SCM_MANAGER', 'SCM_EXECUTIVE', 'SCM_DIRECTOR', 'SUPPLY_CHAIN_DIRECTOR', 'SUPPLY_CHAIN_EXECUTIVE'];
    const canOpenOperations = roles.some(item => operationsRoles.includes(item));
    const canOpenLogistics = roles.some(item => logisticsRoles.includes(item));

    if (key === 'OPERATIONS' && canOpenLogistics) {
      return [...sections, {heading: 'Logistics', items: [{label: 'Logistics Dashboard', icon: '▣', route: '/logistics/dashboard-overview'}]}];
    }
    if (key === 'LOGISTICS' && canOpenOperations) {
      return [...sections, {heading: 'Operations', items: [{label: 'Operations Dashboard', icon: '⎔', route: '/operations'}]}];
    }
    return sections;

  }

  getConsoleTitle(
    role: string
  ): string {

    const key =
      this.getSidebarKey(role);

    return this.sidebarConfig[key]?.consoleTitle ?? 'Main Console';

  }


  getDashboardRoute(): string {


    const role =
      this.auth.getRole();

    switch (role) {


      case 'SCM_EXECUTIVE':

      case 'SCM_DIRECTOR':
      case 'SUPPLY_CHAIN_DIRECTOR':
      case 'SCM_MANAGER':

      case 'SUPPLY_CHAIN_EXECUTIVE':

        return '/logistics/dashboard-overview';



      case 'HR_EXECUTIVE':

      case 'HR_MANAGER':

        return '/hr-dashboard';



      case 'FINANCE_MANAGER':

      case 'ACCOUNTANT':

        return '/finance/dashboard';



      case 'OPERATIONS_MANAGER':

      case 'OPERATIONS_EXECUTIVE':

        return '/operations';



      case 'SUPER_ADMIN':
        return '/operations';
      case 'MANAGER':
        return '/login';
      case 'GEM_MANAGER':

      case 'GEM_EXECUTIVE':

        return '/gem';



      default:

        return '/login';


    }


  }

  logout(): void {


    this.auth.logout()
      .subscribe({


        next: () => {


          localStorage.clear();


          this.router.navigate([
            '/login'
          ]);


        }


      });


  }


}
