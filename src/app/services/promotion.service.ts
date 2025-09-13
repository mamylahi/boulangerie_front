import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { Promotion } from '../models/promotion.model';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: number;
}

// Interface pour créer une promotion
export interface CreatePromotionRequest {
  nom: string;
  description?: string;
  reduction: number;
  date_debut: Date;
  date_fin: Date;
}

@Injectable({
  providedIn: 'root'
})
export class PromotionService {
  private apiUrl = 'http://localhost:8000/api/promotion';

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
          errorMessage = 'Promotion introuvable';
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
  getAllPromotions(): Observable<Promotion[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => response.map(promotion => Promotion.fromJSON(promotion))),
        catchError(this.handleError)
      );
  }

  getPromotion(id: number): Observable<Promotion> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => Promotion.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  createPromotion(data: CreatePromotionRequest): Observable<Promotion> {
    return this.http.post<any>(this.apiUrl, data, { headers: this.getHeaders() })
      .pipe(
        map(response => Promotion.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  updatePromotion(id: number, data: Partial<Promotion>): Observable<ApiResponse<Promotion>> {
    const promotionData = {
      nom: data.nom,
      description: data.description,
      reduction: data.reduction,
      date_debut: data.date_debut,
      date_fin: data.date_fin
    };

    return this.http.put<any>(`${this.apiUrl}/${id}`, promotionData, { headers: this.getHeaders() })
      .pipe(
        map(response => ({
          data: Promotion.fromJSON(response.promotion),
          message: response.message
        })),
        catchError(this.handleError)
      );
  }

  deletePromotion(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Promotion supprimée avec succès' })),
        catchError(this.handleError)
      );
  }

  // Méthodes métier spécifiques

  // Récupérer les promotions actives
  getPromotionsActives(): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion => promotion.isActive()))
    );
  }

  // Récupérer les promotions expirées
  getPromotionsExpirees(): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion => promotion.isExpired()))
    );
  }

  // Récupérer les promotions à venir
  getPromotionsAVenir(): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion => promotion.isUpcoming()))
    );
  }

  // Rechercher des promotions par nom ou description
  rechercherPromotions(terme: string): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion =>
        promotion.nom.toLowerCase().includes(terme.toLowerCase()) ||
        (promotion.description && promotion.description.toLowerCase().includes(terme.toLowerCase()))
      ))
    );
  }

  // Trier les promotions par différents critères
  getPromotionsTriees(critere: 'nom' | 'reduction' | 'date_debut' | 'date_fin', ordre: 'asc' | 'desc' = 'asc'): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => {
        return promotions.sort((a, b) => {
          let comparison = 0;

          switch (critere) {
            case 'nom':
              comparison = a.nom.localeCompare(b.nom);
              break;
            case 'reduction':
              comparison = a.reduction - b.reduction;
              break;
            case 'date_debut':
              comparison = new Date(a.date_debut).getTime() - new Date(b.date_debut).getTime();
              break;
            case 'date_fin':
              comparison = new Date(a.date_fin).getTime() - new Date(b.date_fin).getTime();
              break;
          }

          return ordre === 'asc' ? comparison : -comparison;
        });
      })
    );
  }

  // Récupérer les promotions par fourchette de réduction
  getPromotionsParReduction(reductionMin: number, reductionMax: number): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion =>
        promotion.reduction >= reductionMin && promotion.reduction <= reductionMax
      ))
    );
  }

  // Récupérer les meilleures promotions (réduction la plus élevée)
  getMeilleuresPromotions(limite: number = 5): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => {
        return promotions
          .filter(promotion => promotion.isActive())
          .sort((a, b) => b.reduction - a.reduction)
          .slice(0, limite);
      })
    );
  }

  // Récupérer les promotions qui se terminent bientôt
  getPromotionsFinBientot(nombreJours: number = 7): Observable<Promotion[]> {
    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() + nombreJours);

    return this.getAllPromotions().pipe(
      map(promotions => promotions.filter(promotion => {
        if (!promotion.isActive()) return false;
        return new Date(promotion.date_fin) <= limitDate;
      }))
    );
  }

  // Prolonger une promotion
  prolongerPromotion(id: number, nouvelleDateFin: Date): Observable<ApiResponse<Promotion>> {
    return this.updatePromotion(id, { date_fin: nouvelleDateFin });
  }

  // Modifier le pourcentage de réduction
  modifierReduction(id: number, nouvelleReduction: number): Observable<ApiResponse<Promotion>> {
    return this.updatePromotion(id, { reduction: nouvelleReduction });
  }

  // Obtenir les statistiques des promotions
  getStatistiquesPromotions(): Observable<any> {
    return this.getAllPromotions().pipe(
      map(promotions => {
        const actives = promotions.filter(p => p.isActive());
        const expirees = promotions.filter(p => p.isExpired());
        const aVenir = promotions.filter(p => p.isUpcoming());

        const stats = {
          total: promotions.length,
          actives: actives.length,
          expirees: expirees.length,
          aVenir: aVenir.length,
          reductionMoyenne: promotions.length > 0 ?
            promotions.reduce((sum, p) => sum + p.reduction, 0) / promotions.length : 0,
          reductionMaximale: promotions.length > 0 ?
            Math.max(...promotions.map(p => p.reduction)) : 0,
          reductionMinimale: promotions.length > 0 ?
            Math.min(...promotions.map(p => p.reduction)) : 0,
          dureeeMoyenne: this.calculerDureeMoyenne(promotions)
        };
        return stats;
      }),
      catchError(this.handleError)
    );
  }

  private calculerDureeMoyenne(promotions: Promotion[]): number {
    if (promotions.length === 0) return 0;

    const dureeTotal = promotions.reduce((total, promotion) => {
      const debut = new Date(promotion.date_debut).getTime();
      const fin = new Date(promotion.date_fin).getTime();
      return total + (fin - debut);
    }, 0);

    // Retourner en jours
    return Math.round((dureeTotal / (1000 * 60 * 60 * 24)) / promotions.length);
  }

  // Valider les données d'une promotion
  validerPromotion(data: CreatePromotionRequest): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!data.nom || data.nom.trim().length === 0) {
      erreurs.push('Le nom de la promotion est requis');
    }

    if (data.nom && data.nom.trim().length < 3) {
      erreurs.push('Le nom de la promotion doit contenir au moins 3 caractères');
    }

    if (!data.reduction || data.reduction <= 0 || data.reduction > 100) {
      erreurs.push('La réduction doit être entre 1 et 100%');
    }

    if (!data.date_debut) {
      erreurs.push('La date de début est requise');
    }

    if (!data.date_fin) {
      erreurs.push('La date de fin est requise');
    }

    if (data.date_debut && data.date_fin && new Date(data.date_debut) >= new Date(data.date_fin)) {
      erreurs.push('La date de fin doit être postérieure à la date de début');
    }

    if (data.date_debut && new Date(data.date_debut) < new Date()) {
      erreurs.push('La date de début ne peut pas être dans le passé');
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  // Créer une promotion avec validation
  createPromotionAvecValidation(data: CreatePromotionRequest): Observable<Promotion> {
    const validation = this.validerPromotion(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.createPromotion(data);
  }

  // Dupliquer une promotion
  dupliquerPromotion(id: number, nouvelleDateDebut: Date, nouvelleDateFin: Date): Observable<Promotion> {
    return this.getPromotion(id).pipe(
      switchMap(promotion => {
        const promotionDupliquee: CreatePromotionRequest = {
          nom: `${promotion.nom} (Copie)`,
          description: promotion.description,
          reduction: promotion.reduction,
          date_debut: nouvelleDateDebut,
          date_fin: nouvelleDateFin
        };
        return this.createPromotion(promotionDupliquee);
      }),
      catchError(this.handleError)
    );
  }

  // Créer une promotion flash (courte durée)
  creerPromotionFlash(nom: string, reduction: number, dureeHeures: number): Observable<Promotion> {
    const maintenant = new Date();
    const fin = new Date(maintenant.getTime() + dureeHeures * 60 * 60 * 1000);

    const promotionFlash: CreatePromotionRequest = {
      nom: `Flash - ${nom}`,
      description: `Promotion flash de ${dureeHeures}h`,
      reduction: reduction,
      date_debut: maintenant,
      date_fin: fin
    };

    return this.createPromotionAvecValidation(promotionFlash);
  }

  // Vérifier les conflits de dates entre promotions
  verifierConflitsDates(dateDebut: Date, dateFin: Date, excludeId?: number): Observable<Promotion[]> {
    return this.getAllPromotions().pipe(
      map(promotions => {
        return promotions.filter(promotion => {
          if (excludeId && promotion.id === excludeId) return false;

          const promoDebut = new Date(promotion.date_debut);
          const promoFin = new Date(promotion.date_fin);

          return (dateDebut <= promoFin && dateFin >= promoDebut);
        });
      })
    );
  }

  // Calculer l'impact économique des promotions actives
  calculerImpactEconomique(): Observable<any> {
    return this.getPromotionsActives().pipe(
      map(promotions => {
        const impact = {
          nombrePromotions: promotions.length,
          reductionMoyenne: promotions.reduce((sum, p) => sum + p.reduction, 0) / promotions.length || 0,
          economiesPotentielles: 0, // À calculer avec les ventes réelles
          promotionsFortes: promotions.filter(p => p.reduction >= 30).length,
          promotionsMoyennes: promotions.filter(p => p.reduction >= 15 && p.reduction < 30).length,
          promotionsFaibles: promotions.filter(p => p.reduction < 15).length
        };
        return impact;
      })
    );
  }

  // Désactiver une promotion (la marquer comme expirée)
  desactiverPromotion(id: number): Observable<ApiResponse<Promotion>> {
    const maintenant = new Date();
    maintenant.setSeconds(maintenant.getSeconds() - 1); // 1 seconde dans le passé

    return this.updatePromotion(id, { date_fin: maintenant });
  }

  // Planifier une promotion future
  planifierPromotion(data: CreatePromotionRequest, dateActivation: Date): Observable<Promotion> {
    const promotionPlanifiee = {
      ...data,
      date_debut: dateActivation
    };

    return this.createPromotionAvecValidation(promotionPlanifiee);
  }
}
