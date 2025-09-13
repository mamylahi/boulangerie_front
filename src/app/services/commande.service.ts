import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Commande } from '../models/commande.model';
import { CommandeStatut, ModePaiement } from '../models/user-role.enum';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: number;
}

// Interface pour créer une commande
export interface CreateCommandeRequest {
  produit_id: number;
  user_id: number;
  statut: string;
  total: number;
  mode_paiement: string;
}

// Interface pour les utilisateurs et produits
export interface User {
  id: number;
  nom: string;
  email?: string;
}

export interface Produit {
  id: number;
  nom: string;
  prix?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CommandeService {
  private apiUrl = 'http://localhost:8000/api/commande';
  private baseApiUrl = 'http://localhost:8000/api';
  private userApiUrl = 'http://localhost:8000/api/users';
  private produitApiUrl = 'http://localhost:8000/api/produits';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });

    const token = localStorage.getItem('auth_token');
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  private handleError = (error: HttpErrorResponse) => {
    let errorMessage = 'Une erreur est survenue';

    if (error.error instanceof ErrorEvent) {
      errorMessage = error.error.message;
    } else {
      switch (error.status) {
        case 400:
          errorMessage = 'Données invalides';
          break;
        case 401:
          errorMessage = 'Non autorisé';
          break;
        case 403:
          errorMessage = 'Accès interdit';
          break;
        case 404:
          errorMessage = 'Commande introuvable';
          break;
        case 422:
          errorMessage = 'Erreur de validation';
          if (error.error?.errors) {
            const validationErrors = Object.values(error.error.errors).flat();
            errorMessage = validationErrors.join(', ');
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          break;
        case 500:
          errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
          if (error.error?.message) {
            errorMessage += ` Détails: ${error.error.message}`;
          }
          break;
        default:
          errorMessage = error.error?.message || `Erreur ${error.status}`;
      }
    }

    console.error('Erreur API:', error);
    return throwError(() => new Error(errorMessage));
  }

  // CRUD Operations existantes
  getAllCommandes(): Observable<Commande[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API getAllCommandes:', response);
          return response.map(commande => Commande.fromJSON(commande));
        }),
        catchError(this.handleError)
      );
  }

  getCommande(id: number): Observable<Commande> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API getCommande:', response);
          return Commande.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  createCommande(data: CreateCommandeRequest): Observable<Commande> {
    console.log('Données envoyées pour création:', data);
    return this.http.post<any>(this.apiUrl, data, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API createCommande:', response);
          return Commande.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  updateCommande(id: number, data: Partial<CreateCommandeRequest>): Observable<ApiResponse<Commande>> {
    console.log('Données envoyées pour mise à jour:', data);
    return this.http.put<any>(`${this.apiUrl}/${id}`, data, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API updateCommande:', response);
          return {
            data: Commande.fromJSON(response.commande || response),
            message: response.message || 'Commande mise à jour'
          };
        }),
        catchError(this.handleError)
      );
  }

  delIndex(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Commande supprimée avec succès' })),
        catchError(this.handleError)
      );
  }

  // MÉTHODES POUR LES COMMANDES DU CLIENT CONNECTÉ

  /**
   * Récupère les commandes du client connecté depuis le backend
   * @returns Observable<Commande[]>
   */
  getMesCommandes(): Observable<Commande[]> {
    return this.http.get<any>(`${this.baseApiUrl}/mes-commandes`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API getMesCommandes:', response);
          // Vérifier si la réponse est un tableau ou un objet avec data
          const commandesData = Array.isArray(response) ? response : (response.data || response.commandes || []);
          return commandesData.map((commande: any) => Commande.fromJSON(commande));
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Récupère les commandes d'un client spécifique par son ID
   * Cette méthode utilise la route Laravel : /clients/{clientId}/commandes
   * @param clientId ID du client
   * @returns Observable<Commande[]>
   */
  getCommandesClient(clientId: number): Observable<Commande[]> {
    return this.http.get<any>(`${this.baseApiUrl}/clients/${clientId}/commandes`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log(`Réponse API getCommandesClient pour client ${clientId}:`, response);

          // Gérer différents formats de réponse possibles
          let commandesData = [];

          if (Array.isArray(response)) {
            commandesData = response;
          } else if (response.data) {
            commandesData = Array.isArray(response.data) ? response.data : [response.data];
          } else if (response.commandes) {
            commandesData = Array.isArray(response.commandes) ? response.commandes : [response.commandes];
          } else if (response.results) {
            commandesData = Array.isArray(response.results) ? response.results : [response.results];
          }

          return commandesData.map((commande: any) => Commande.fromJSON(commande));
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Méthode pour récupérer les commandes du client connecté avec fallback
   * Utilise d'abord getMesCommandes(), puis getCommandesClient() si nécessaire
   * @returns Observable<Commande[]>
   */
  getCommandesClientConnecte(): Observable<Commande[]> {
    const currentUser = this.getCurrentUser();

    if (!currentUser || !currentUser.id) {
      return throwError(() => new Error('Aucun utilisateur connecté'));
    }

    // Essayer d'abord getMesCommandes
    return this.getMesCommandes().pipe(
      catchError(error => {
        console.log('Erreur getMesCommandes, tentative avec getCommandesClient:', error);
        // Si ça échoue, utiliser getCommandesClient avec l'ID de l'utilisateur
        return this.getCommandesClient(currentUser.id);
      })
    );
  }

  // Méthodes pour récupérer les utilisateurs et produits
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.userApiUrl, { headers: this.getHeaders() })
      .pipe(catchError(this.handleError));
  }

  getAllProduits(): Observable<Produit[]> {
    return this.http.get<Produit[]>(this.produitApiUrl, { headers: this.getHeaders() })
      .pipe(catchError(this.handleError));
  }

  // Méthodes métier spécifiques (gardées pour compatibilité)
  getCommandesUtilisateur(userId: number): Observable<Commande[]> {
    // Utiliser d'abord la route dédiée, puis fallback sur filtrage local
    return this.getCommandesClient(userId).pipe(
      catchError(error => {
        console.log('Erreur getCommandesClient, fallback sur filtrage local:', error);
        return this.getAllCommandes().pipe(
          map(commandes => commandes.filter(commande => commande.user_id === userId))
        );
      })
    );
  }

  getCommandesParStatut(statut: string): Observable<Commande[]> {
    return this.getAllCommandes().pipe(
      map(commandes => commandes.filter(commande => commande.statut === statut))
    );
  }

  // Méthode utilitaire pour récupérer l'utilisateur connecté (CORRIGÉE)
  private getCurrentUser(): any {
    try {
      // CORRECTION: utiliser 'current_user' au lieu de 'user'
      const userData = localStorage.getItem('current_user');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Erreur lors de la récupération des données utilisateur:', error);
      return null;
    }
  }

  // Méthode publique pour récupérer l'utilisateur connecté
  public getUserConnecte(): any {
    return this.getCurrentUser();
  }

  // Méthode pour récupérer l'ID de l'utilisateur connecté
  public getUserId(): number | null {
    const user = this.getCurrentUser();
    return user ? user.id : null;
  }

  // Méthode pour vérifier si l'utilisateur est connecté
  public isUserConnecte(): boolean {
    const user = this.getCurrentUser();
    return user && user.id;
  }

  // Méthode pour vérifier si l'utilisateur est un client
  public isUserClient(): boolean {
    const user = this.getCurrentUser();
    return user && (
      user.role === 'CLIENT' ||
      user.role === 'client' ||
      user.role?.toLowerCase() === 'client'
    );
  }

  // Validation des données
  validerCommande(data: CreateCommandeRequest): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!data.produit_id || data.produit_id <= 0) {
      erreurs.push('Le produit est requis');
    }

    if (!data.user_id || data.user_id <= 0) {
      erreurs.push('L\'utilisateur est requis');
    }

    if (!data.total || data.total <= 0) {
      erreurs.push('Le montant total doit être supérieur à 0');
    }

    if (!data.statut) {
      erreurs.push('Le statut est requis');
    }

    if (!data.mode_paiement) {
      erreurs.push('Le mode de paiement est requis');
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  updateStatut(commandeId: number, statut: string): Observable<ApiResponse<any>> {
    const data = { statut: statut };

    console.log('Mise à jour statut commande:', { commandeId, statut });

    return this.http.put<any>(`http://localhost:8000/api/commandes/${commandeId}/statut`, data, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Réponse API updateStatut:', response);
          return {
            data: response.data,
            message: response.message || 'Statut mis à jour avec succès'
          };
        }),
        catchError(this.handleError)
      );
  }

  // Créer une commande avec validation
  createCommandeAvecValidation(data: CreateCommandeRequest): Observable<Commande> {
    const validation = this.validerCommande(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.createCommande(data);
  }
}
