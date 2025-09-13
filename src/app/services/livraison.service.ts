import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Livraison } from '../models/livraison.model';
import {LivraisonStatut} from '../models/user-role.enum';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: number;
}

// Interface pour créer une livraison
export interface CreateLivraisonRequest {
  commande_id: number;
  adresse: string;
  ville: string;
  statut?: LivraisonStatut;
}

@Injectable({
  providedIn: 'root'
})
export class LivraisonService {
  private apiUrl = 'http://localhost:8000/api/livraison';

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
          errorMessage = 'Livraison introuvable';
          break;
        case 422:
          errorMessage = 'Erreur de validation';
          if (error.error?.errors) {
            const validationErrors = Object.values(error.error.errors).flat();
            errorMessage = validationErrors.join(', ');
          }
          break;
        case 500:
          errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
          break;
        default:
          errorMessage = error.error?.message || `Erreur ${error.status}`;
      }
    }

    return throwError(() => new Error(errorMessage));
  }

  // CRUD Operations
  getAllLivraisons(): Observable<Livraison[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => response.map(livraison => Livraison.fromJSON(livraison))),
        catchError(this.handleError)
      );
  }

  getLivraison(id: number): Observable<Livraison> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => Livraison.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  createLivraison(data: CreateLivraisonRequest): Observable<Livraison> {
    return this.http.post<any>(this.apiUrl, data, { headers: this.getHeaders() })
      .pipe(
        map(response => Livraison.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  updateLivraison(id: number, data: Partial<Livraison>): Observable<ApiResponse<Livraison>> {
    const livraisonData = {
      commande_id: data.commande_id,
      adresse: data.adresse,
      ville: data.ville,
      statut: data.statut
    };

    return this.http.put<any>(`${this.apiUrl}/${id}`, livraisonData, { headers: this.getHeaders() })
      .pipe(
        map(response => ({
          data: Livraison.fromJSON(response.livraison),
          message: response.message
        })),
        catchError(this.handleError)
      );
  }

  deleteLivraison(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Livraison supprimée avec succès' })),
        catchError(this.handleError)
      );
  }

  // Méthodes métier spécifiques

  // Récupérer la livraison d'une commande
  getLivraisonParCommande(commandeId: number): Observable<Livraison | null> {
    return this.getAllLivraisons().pipe(
      map(livraisons => {
        const livraison = livraisons.find(l => l.commande_id === commandeId);
        return livraison || null;
      }),
      catchError(this.handleError)
    );
  }

  // Récupérer les livraisons par statut
  getLivraisonsParStatut(statut: LivraisonStatut): Observable<Livraison[]> {
    return this.getAllLivraisons().pipe(
      map(livraisons => livraisons.filter(livraison => livraison.statut === statut))
    );
  }

  // Récupérer les livraisons en route
  getLivraisonsEnRoute(): Observable<Livraison[]> {
    return this.getLivraisonsParStatut(LivraisonStatut.EN_ROUTE);
  }

  // Récupérer les livraisons livrées
  getLivraisonsLivrees(): Observable<Livraison[]> {
    return this.getLivraisonsParStatut(LivraisonStatut.LIVREE);
  }

  // Récupérer les livraisons par ville
  getLivraisonsParVille(ville: string): Observable<Livraison[]> {
    return this.getAllLivraisons().pipe(
      map(livraisons => livraisons.filter(livraison =>
        livraison.ville.toLowerCase().includes(ville.toLowerCase())
      ))
    );
  }

  // Changer le statut d'une livraison
  changerStatut(id: number, nouveauStatut: LivraisonStatut): Observable<ApiResponse<Livraison>> {
    return this.updateLivraison(id, { statut: nouveauStatut });
  }

  // Marquer une livraison comme livrée
  marquerCommeLivree(id: number): Observable<ApiResponse<Livraison>> {
    return this.changerStatut(id, LivraisonStatut.LIVREE);
  }

  // Rechercher des livraisons par adresse ou ville
  rechercherLivraisons(terme: string): Observable<Livraison[]> {
    return this.getAllLivraisons().pipe(
      map(livraisons => {
        const termeMinuscule = terme.toLowerCase();
        return livraisons.filter(livraison => {
          return (
            livraison.adresse.toLowerCase().includes(termeMinuscule) ||
            livraison.ville.toLowerCase().includes(termeMinuscule) ||
            (livraison.id && livraison.id.toString().includes(terme)) ||
            livraison.commande_id.toString().includes(terme)
          );
        });
      })
    );
  }

  // Trier les livraisons
  getLivraisonsTriees(critere: 'date' | 'ville' | 'statut', ordre: 'asc' | 'desc' = 'desc'): Observable<Livraison[]> {
    return this.getAllLivraisons().pipe(
      map(livraisons => {
        return livraisons.sort((a, b) => {
          let comparison = 0;

          switch (critere) {
            case 'date':
              const dateA = a.created_at ? a.created_at.getTime() : 0;
              const dateB = b.created_at ? b.created_at.getTime() : 0;
              comparison = dateA - dateB;
              break;
            case 'ville':
              comparison = a.ville.localeCompare(b.ville);
              break;
            case 'statut':
              comparison = a.statut.localeCompare(b.statut);
              break;
          }

          return ordre === 'asc' ? comparison : -comparison;
        });
      })
    );
  }

  // Récupérer les livraisons du jour
  getLivraisonsDuJour(): Observable<Livraison[]> {
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);

    return this.getAllLivraisons().pipe(
      map(livraisons => livraisons.filter(livraison => {
        if (!livraison.created_at) return false;
        const dateLivraison = new Date(livraison.created_at);
        dateLivraison.setHours(0, 0, 0, 0);
        return dateLivraison.getTime() === aujourdhui.getTime();
      }))
    );
  }

  // Récupérer les livraisons de la semaine
  getLivraisonsDeLaSemaine(): Observable<Livraison[]> {
    const aujourdhui = new Date();
    const debutSemaine = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() - aujourdhui.getDay());
    const finSemaine = new Date(debutSemaine.getTime() + 6 * 24 * 60 * 60 * 1000);

    return this.getAllLivraisons().pipe(
      map(livraisons => livraisons.filter(livraison => {
        if (!livraison.created_at) return false;
        const dateLivraison = new Date(livraison.created_at);
        return dateLivraison >= debutSemaine && dateLivraison <= finSemaine;
      }))
    );
  }

  // Obtenir les statistiques des livraisons
  getStatistiquesLivraisons(): Observable<any> {
    return this.getAllLivraisons().pipe(
      map(livraisons => {
        const stats = {
          total: livraisons.length,
          enRoute: livraisons.filter(l => l.statut === LivraisonStatut.EN_ROUTE).length,
          livrees: livraisons.filter(l => l.statut === LivraisonStatut.LIVREE).length,
          villesUniques: [...new Set(livraisons.map(l => l.ville))].length,
          livraisonsParVille: this.calculerLivraisonsParVille(livraisons),
          tempsLivraisonMoyen: this.calculerTempsLivraisonMoyen(livraisons)
        };
        return stats;
      }),
      catchError(this.handleError)
    );
  }

  private calculerLivraisonsParVille(livraisons: Livraison[]): { [ville: string]: number } {
    const compteur: { [ville: string]: number } = {};
    livraisons.forEach(livraison => {
      compteur[livraison.ville] = (compteur[livraison.ville] || 0) + 1;
    });
    return compteur;
  }

  private calculerTempsLivraisonMoyen(livraisons: Livraison[]): number {
    const livraisonsLivrees = livraisons.filter(l =>
      l.statut === LivraisonStatut.LIVREE && l.created_at && l.updated_at
    );

    if (livraisonsLivrees.length === 0) return 0;

    const tempsTotal = livraisonsLivrees.reduce((total, livraison) => {
      const debut = new Date(livraison.created_at!).getTime();
      const fin = new Date(livraison.updated_at!).getTime();
      return total + (fin - debut);
    }, 0);

    // Retourner en heures
    return Math.round((tempsTotal / (1000 * 60 * 60)) / livraisonsLivrees.length * 100) / 100;
  }

  // Valider les données d'une livraison
  validerLivraison(data: CreateLivraisonRequest): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!data.commande_id || data.commande_id <= 0) {
      erreurs.push('L\'ID de la commande est requis et doit être valide');
    }

    if (!data.adresse || data.adresse.trim().length === 0) {
      erreurs.push('L\'adresse est requise');
    }

    if (data.adresse && data.adresse.trim().length < 5) {
      erreurs.push('L\'adresse doit contenir au moins 5 caractères');
    }

    if (!data.ville || data.ville.trim().length === 0) {
      erreurs.push('La ville est requise');
    }

    if (data.ville && data.ville.trim().length < 2) {
      erreurs.push('La ville doit contenir au moins 2 caractères');
    }

    if (data.statut && !Object.values(LivraisonStatut).includes(data.statut)) {
      erreurs.push('Le statut de livraison sélectionné est invalide');
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  // Créer une livraison avec validation
  createLivraisonAvecValidation(data: CreateLivraisonRequest): Observable<Livraison> {
    const validation = this.validerLivraison(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.createLivraison(data);
  }

  // Mettre à jour l'adresse de livraison
  mettreAJourAdresse(id: number, nouvelleAdresse: string, nouvelleVille?: string): Observable<ApiResponse<Livraison>> {
    const updateData: any = { adresse: nouvelleAdresse };
    if (nouvelleVille) {
      updateData.ville = nouvelleVille;
    }

    return this.updateLivraison(id, updateData);
  }

  // Vérifier si une commande a déjà une livraison programmée
  commandeALivraison(commandeId: number): Observable<boolean> {
    return this.getLivraisonParCommande(commandeId).pipe(
      map(livraison => livraison !== null)
    );
  }

  // Obtenir les zones de livraison (villes uniques)
  getZonesLivraison(): Observable<string[]> {
    return this.getAllLivraisons().pipe(
      map(livraisons => [...new Set(livraisons.map(l => l.ville))].sort())
    );
  }

  // Calculer la distance estimée (basique - nécessiterait une API de géolocalisation pour être précis)
  estimerDistanceLivraison(adresse: string, ville: string): Observable<{ distance: number; temps: number }> {
    // Simulation simple - dans un vrai projet, utilisez Google Maps API ou équivalent
    const estimation = {
      distance: Math.floor(Math.random() * 20) + 5, // 5-25 km
      temps: Math.floor(Math.random() * 30) + 15    // 15-45 minutes
    };

    return new Observable(observer => {
      observer.next(estimation);
      observer.complete();
    });
  }

  // Optimiser les tournées de livraison par zone
  optimiserTourneesParZone(): Observable<{ [ville: string]: Livraison[] }> {
    return this.getLivraisonsEnRoute().pipe(
      map(livraisons => {
        const tournees: { [ville: string]: Livraison[] } = {};

        livraisons.forEach(livraison => {
          if (!tournees[livraison.ville]) {
            tournees[livraison.ville] = [];
          }
          tournees[livraison.ville].push(livraison);
        });

        // Trier par adresse dans chaque ville (optimisation basique)
        Object.keys(tournees).forEach(ville => {
          tournees[ville].sort((a, b) => a.adresse.localeCompare(b.adresse));
        });

        return tournees;
      })
    );
  }
}
