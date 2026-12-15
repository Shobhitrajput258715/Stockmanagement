import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';
export const logisticsGuard: CanActivateFn = () => {
 const auth=inject(AuthService),router=inject(Router);
 const roles=['SUPER_ADMIN','MANAGER','SCM_MANAGER','SCM_EXECUTIVE','SCM_DIRECTOR','SUPPLY_CHAIN_DIRECTOR','SUPPLY_CHAIN_EXECUTIVE','OPERATIONS_MANAGER','OPERATIONS_EXECUTIVE'];
 return auth.isLoggedIn() && roles.includes(auth.getRole()||'') ? true : router.createUrlTree(['/login']);
};
