import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models/user.model';
import { Router } from "@angular/router";

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = 'http://localhost:8000/api';
  private tokenKey = 'auth_token';
  private userKey = 'current_user';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.loadUserFromStorage();
  }

  // Méthode pour vérifier si nous sommes dans un navigateur
  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // Méthodes sécurisées pour localStorage
  private getItem(key: string): string | null {
    if (this.isBrowser()) {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.warn('Erreur lors de la lecture du localStorage:', error);
        return null;
      }
    }
    return null;
  }

  private setItem(key: string, value: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        console.warn('Erreur lors de l\'écriture dans localStorage:', error);
      }
    }
  }

  private removeItem(key: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.warn('Erreur lors de la suppression du localStorage:', error);
      }
    }
  }

  register(registerData: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<any>(`${this.baseUrl}/register`, registerData)
      .pipe(
        map(response => this.transformAuthResponse(response)),
        tap(response => this.handleAuth(response)),
        catchError(this.handleError)
      );
  }

  login(loginData: LoginRequest): Observable<AuthResponse> {
    return this.http.post<any>(`${this.baseUrl}/login`, loginData)
      .pipe(
        map(response => this.transformAuthResponse(response)),
        tap(response => this.handleAuth(response)),
        catchError(this.handleError)
      );
  }

  // Déconnexion avec appel API (recommandé)
  logout(): Observable<any> {
    const token = this.getToken();

    if (token) {
      // Appel API pour invalider le token côté serveur
      return this.http.post(`${this.baseUrl}/logout`, {})
        .pipe(
          tap(() => this.clearAuthData()),
          catchError(() => {
            // Même si l'appel API échoue, on nettoie localement
            this.clearAuthData();
            return throwError(() => new Error('Erreur lors de la déconnexion'));
          }),
          tap(() => this.router.navigate(['/login']))
        );
    } else {
      this.clearAuthData();
      this.router.navigate(['/login']);
      return new Observable(observer => observer.complete());
    }
  }

  // Méthode pour déconnexion locale uniquement
  logoutLocal(): void {
    this.clearAuthData();
    this.router.navigate(['/login']);
  }

  // Méthode pour nettoyer toutes les données (améliorée)
  private clearAuthData(): void {
    // Liste des clés à supprimer
    const keysToRemove = [
      this.tokenKey,
      this.userKey,
      'employee',
      'panier',
      'cart',
      'currentUser',
      'access_token',
      'refresh_token'
    ];

    keysToRemove.forEach(key => this.removeItem(key));

    // Nettoyer également le sessionStorage si nécessaire
    if (this.isBrowser()) {
      try {
        sessionStorage.clear();
      } catch (error) {
        console.warn('Erreur lors du nettoyage du sessionStorage:', error);
      }
    }

    // Réinitialiser l'état de l'utilisateur
    this.currentUserSubject.next(null);

    console.log('Toutes les données d\'authentification ont été nettoyées');
  }

  // Récupérer l'utilisateur connecté depuis l'API
  me(): Observable<User> {
    return this.http.get<any>(`${this.baseUrl}/user`)
      .pipe(
        map(response => User.fromJSON(response.user || response)),
        tap(user => {
          this.setItem(this.userKey, JSON.stringify(user.toJSON()));
          this.currentUserSubject.next(user);
        }),
        catchError(this.handleError)
      );
  }

  // CRUD des utilisateurs
  getAllUsers(): Observable<User[]> {
    return this.http.get<any[]>(`${this.baseUrl}/users`)
      .pipe(
        map(response => response.map(user => User.fromJSON(user))),
        catchError(this.handleError)
      );
  }

  getUser(id: number): Observable<User> {
    return this.http.get<any>(`${this.baseUrl}/users/${id}`)
      .pipe(
        map(response => User.fromJSON(response.user || response)),
        catchError(this.handleError)
      );
  }

  updateUser(id: number, data: RegisterRequest): Observable<User> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}`, data)
      .pipe(
        map(response => User.fromJSON(response.user || response)),
        catchError(this.handleError)
      );
  }

  delIndex(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/users/${id}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  // Transformer la réponse API en AuthResponse
  private transformAuthResponse(response: any): AuthResponse {
    return {
      user: User.fromJSON(response.user || response),
      token: response.token || response.access_token,
      message: response.message || 'Authentification réussie'
    };
  }

  private handleAuth(response: AuthResponse): void {
    if (response.token) {
      this.setItem(this.tokenKey, response.token);
    }
    if (response.user) {
      this.setItem(this.userKey, JSON.stringify(response.user.toJSON()));
      this.currentUserSubject.next(response.user);
    }
  }

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let errorMessage = 'Une erreur est survenue';

    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = error.error.message;
    } else {
      // Erreur côté serveur
      switch (error.status) {
        case 400:
          errorMessage = 'Requête invalide';
          break;
        case 401:
          errorMessage = 'Email ou mot de passe incorrect';
          // Token expiré ou invalide - déconnecter l'utilisateur
          this.logoutLocal();
          break;
        case 403:
          errorMessage = 'Accès refusé';
          break;
        case 404:
          errorMessage = 'Ressource non trouvée';
          break;
        case 422:
          errorMessage = 'Données invalides';
          if (error.error?.errors) {
            const validationErrors = Object.values(error.error.errors).flat();
            errorMessage = (validationErrors as string[]).join(', ');
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          break;
        case 429:
          errorMessage = 'Trop de tentatives. Veuillez réessayer plus tard.';
          break;
        case 500:
          errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
          break;
        default:
          errorMessage = error.error?.message || `Erreur ${error.status}`;
      }
    }

    console.error('Erreur AuthService:', error);
    return throwError(() => new Error(errorMessage));
  }

  getToken(): string | null {
    return this.getItem(this.tokenKey);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Alias pour isAuthenticated (plus clair)
  isLoggedIn(): boolean {
    return this.isAuthenticated();
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Vérifier si le token n'est pas expiré (pour les JWT)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Date.now() / 1000;
      const isValid = payload.exp > currentTime;

      // Si le token est expiré, nettoyer les données
      if (!isValid) {
        this.logoutLocal();
        return false;
      }

      return true;
    } catch (error) {
      // Si ce n'est pas un JWT valide, on considère que c'est invalide
      console.warn('Token invalide:', error);
      this.logoutLocal();
      return false;
    }
  }

  // Vérifier si l'utilisateur a un rôle spécifique
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user ? user.role?.toLowerCase() === role.toLowerCase() : false;
  }

  // Vérifier si l'utilisateur est admin
  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  // Vérifier si l'utilisateur est employé
  isEmploye(): boolean {
    return this.hasRole('EMPLOYE');
  }

  // Vérifier si l'utilisateur est client
  isClient(): boolean {
    return this.hasRole('CLIENT');
  }

  // Vérifier les permissions
  canManageUsers(): boolean {
    return this.isAdmin();
  }

  canManageProducts(): boolean {
    return this.isAdmin() || this.isEmploye();
  }

  canViewOrders(): boolean {
    return this.isAdmin() || this.isEmploye();
  }

  // Permissions pour le panier
  canAccessCart(): boolean {
    return this.isLoggedIn() && this.isClient();
  }

  private loadUserFromStorage(): void {
    if (!this.isAuthenticated()) {
      this.clearAuthData();
      return;
    }

    const userJson = this.getItem(this.userKey);
    if (userJson) {
      try {
        const userData = JSON.parse(userJson);
        const user = User.fromJSON(userData);
        this.currentUserSubject.next(user);
      } catch (error) {
        console.error('Erreur lors du chargement de l\'utilisateur depuis le storage:', error);
        this.clearAuthData();
      }
    }
  }

  // Méthode pour rafraîchir les données utilisateur
  refreshUser(): Observable<User> {
    return this.me();
  }

  // Méthode pour vérifier si le token est sur le point d'expirer
  isTokenExpiringSoon(minutesBeforeExpiry: number = 5): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiryTime = payload.exp * 1000; // Convertir en millisecondes
      const currentTime = Date.now();
      const timeUntilExpiry = expiryTime - currentTime;
      const warningTime = minutesBeforeExpiry * 60 * 1000; // Convertir en millisecondes

      return timeUntilExpiry <= warningTime && timeUntilExpiry > 0;
    } catch {
      return false;
    }
  }

  // Méthode pour obtenir le temps restant avant expiration
  getTokenTimeRemaining(): number {
    const token = this.getToken();
    if (!token) return 0;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiryTime = payload.exp * 1000;
      const currentTime = Date.now();
      return Math.max(0, expiryTime - currentTime);
    } catch {
      return 0;
    }
  }

  // Méthode utilitaire pour formater le rôle
  getFormattedRole(): string {
    const user = this.getCurrentUser();
    if (!user || !user.role) return '';

    switch (user.role.toUpperCase()) {
      case 'ADMIN':
        return 'Administrateur';
      case 'EMPLOYE':
        return 'Employé';
      case 'CLIENT':
        return 'Client';
      default:
        return user.role;
    }
  }
}
