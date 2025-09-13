import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  /**
   * Vérifie si nous sommes dans un environnement navigateur
   */
  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  /**
   * Stocke une valeur dans localStorage
   */
  setItem(key: string, value: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        console.error(`Erreur lors de la sauvegarde de ${key}:`, error);
      }
    }
  }

  /**
   * Récupère une valeur depuis localStorage
   */
  getItem(key: string): string | null {
    if (this.isBrowser()) {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.error(`Erreur lors de la récupération de ${key}:`, error);
        return null;
      }
    }
    return null;
  }

  /**
   * Supprime un élément de localStorage
   */
  removeItem(key: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.error(`Erreur lors de la suppression de ${key}:`, error);
      }
    }
  }

  /**
   * Vide complètement localStorage
   */
  clear(): void {
    if (this.isBrowser()) {
      try {
        localStorage.clear();
      } catch (error) {
        console.error('Erreur lors de la suppression de localStorage:', error);
      }
    }
  }

  /**
   * Vérifie si une clé existe dans localStorage
   */
  hasItem(key: string): boolean {
    return this.getItem(key) !== null;
  }

  /**
   * Récupère une valeur JSON parsée depuis localStorage
   */
  getItemAsJson<T>(key: string): T | null {
    const item = this.getItem(key);
    if (item) {
      try {
        return JSON.parse(item) as T;
      } catch (error) {
        console.error(`Erreur lors du parsing JSON pour la clé "${key}":`, error);
        return null;
      }
    }
    return null;
  }

  /**
   * Stocke un objet JSON dans localStorage
   */
  setItemAsJson<T>(key: string, value: T): void {
    try {
      const jsonString = JSON.stringify(value);
      this.setItem(key, jsonString);
    } catch (error) {
      console.error(`Erreur lors de la conversion JSON pour la clé "${key}":`, error);
    }
  }

  /**
   * Récupère toutes les clés de localStorage
   */
  getAllKeys(): string[] {
    if (this.isBrowser()) {
      try {
        const keys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key) {
            keys.push(key);
          }
        }
        return keys;
      } catch (error) {
        console.error('Erreur lors de la récupération des clés:', error);
        return [];
      }
    }
    return [];
  }

  /**
   * Récupère la taille de localStorage (nombre d'éléments)
   */
  getSize(): number {
    if (this.isBrowser()) {
      try {
        return localStorage.length;
      } catch (error) {
        console.error('Erreur lors de la récupération de la taille:', error);
        return 0;
      }
    }
    return 0;
  }

  /**
   * Méthodes spécifiques pour l'authentification
   */

  // Token methods
  setToken(token: string): void {
    this.setItem('access_token', token);
  }

  getToken(): string | null {
    return this.getItem('access_token');
  }

  removeToken(): void {
    this.removeItem('access_token');
  }

  hasToken(): boolean {
    return this.hasItem('access_token');
  }

  // User methods
  setUser(user: any): void {
    this.setItemAsJson('user', user);
  }

  getUser(): any {
    return this.getItemAsJson('user');
  }

  removeUser(): void {
    this.removeItem('user');
  }

  hasUser(): boolean {
    return this.hasItem('user');
  }

  // Méthode pour nettoyer toutes les données d'authentification
  clearAuthData(): void {
    this.removeToken();
    this.removeUser();
    this.removeItem('token'); // au cas où vous utilisez aussi cette clé
  }

  /**
   * Méthodes pour sessionStorage (optionnel)
   */

  setSessionItem(key: string, value: string): void {
    if (this.isBrowser()) {
      try {
        sessionStorage.setItem(key, value);
      } catch (error) {
        console.error(`Erreur lors de la sauvegarde en session de ${key}:`, error);
      }
    }
  }

  getSessionItem(key: string): string | null {
    if (this.isBrowser()) {
      try {
        return sessionStorage.getItem(key);
      } catch (error) {
        console.error(`Erreur lors de la récupération en session de ${key}:`, error);
        return null;
      }
    }
    return null;
  }

  removeSessionItem(key: string): void {
    if (this.isBrowser()) {
      try {
        sessionStorage.removeItem(key);
      } catch (error) {
        console.error(`Erreur lors de la suppression en session de ${key}:`, error);
      }
    }
  }

  clearSession(): void {
    if (this.isBrowser()) {
      try {
        sessionStorage.clear();
      } catch (error) {
        console.error('Erreur lors de la suppression de sessionStorage:', error);
      }
    }
  }
}
