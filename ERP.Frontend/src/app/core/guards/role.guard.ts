import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth/auth.service';

export const roleGuard =
  (allowedRoles: string[]): CanActivateFn => {

    return () => {

      const auth =
        inject(AuthService);

      const router =
        inject(Router);

      const roles =
        auth.getRoles();

      if (
        roles.some(role => allowedRoles.includes(role))
      ) {

        return true;

      }

      router.navigate([
        '/login'
      ]);

      return false;

    };

  };
