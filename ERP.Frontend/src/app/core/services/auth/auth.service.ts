import { Injectable} from '@angular/core';
import { Observable, tap } from 'rxjs';

import { LogoutResponse } from '../../models/auth/auth.model';
import { BaseApiService } from '../base-api/base-api.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService extends BaseApiService {

  login(
    empcode: string,
    password: string
  ): Observable<any> {

    return this.http.post<any>(
      `${this.API_URL}/login`,
      {
        empcode,
        password
      },
    ).pipe(

      tap((response) => {

        localStorage.setItem(
          'role',
          response.user.roles[0]
        );

        localStorage.setItem('roles', JSON.stringify(response.user.roles || []));

        localStorage.setItem(
          'userName',
          response.user.name
        );

      })

    );

  }

 logout(): Observable<LogoutResponse> {
  return this.http.post<LogoutResponse>(
    `${this.API_URL}/logout`,
    {}
  );
}

  getRole(): string | null {
    return localStorage.getItem('role');
  }

  getRoles(): string[] {
    try {
      const roles = JSON.parse(localStorage.getItem('roles') || '[]');
      return Array.isArray(roles) ? roles : (this.getRole() ? [this.getRole() as string] : []);
    } catch {
      return this.getRole() ? [this.getRole() as string] : [];
    }
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('role');
  }


  getCurrentUser() {

    const user = localStorage.getItem('role');
    console.log("user login", user);

    return user

  }

  getToken(): string | null {

    return localStorage.getItem('token');

  }


}
