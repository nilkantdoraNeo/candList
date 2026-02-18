import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private router: Router, @Inject(PLATFORM_ID) private platformId: Object) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (!isPlatformBrowser(this.platformId)) return true;

    const loggedIn = localStorage.getItem("loggedIn") === "true";
    const loginTime = Number(localStorage.getItem("loginTime") || "0");
    const maxSessionMs = 8 * 60 * 60 * 1000;
    const sessionExpired = !loginTime || (Date.now() - loginTime) > maxSessionMs;

    if (!loggedIn || sessionExpired) {
      localStorage.removeItem("loggedIn");
      localStorage.removeItem("loginTime");
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }

    return true;
  }
}
