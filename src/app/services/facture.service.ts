import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Facture } from '../models/facture.model';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: number;
}

// Interface pour créer une facture
export interface CreateFactureRequest {
  commande_id: number;
  chemin_pdf: string;
}

@Injectable({
  providedIn: 'root'
})
export class FactureService {
  private apiUrl = 'http://localhost:8000/api/facture';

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
          errorMessage = 'Facture introuvable';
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
  getAllFactures(): Observable<Facture[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => response.map(facture => Facture.fromJSON(facture))),
        catchError(this.handleError)
      );
  }

  getFacture(id: number): Observable<Facture> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => Facture.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  createFacture(data: CreateFactureRequest): Observable<Facture> {
    return this.http.post<any>(this.apiUrl, data, { headers: this.getHeaders() })
      .pipe(
        map(response => Facture.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  updateFacture(id: number, data: Partial<Facture>): Observable<ApiResponse<Facture>> {
    const factureData = {
      commande_id: data.commande_id,
      chemin_pdf: data.chemin_pdf
    };

    return this.http.put<any>(`${this.apiUrl}/${id}`, factureData, { headers: this.getHeaders() })
      .pipe(
        map(response => ({
          data: Facture.fromJSON(response.facture),
          message: response.message
        })),
        catchError(this.handleError)
      );
  }

  deleteFacture(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Facture supprimée avec succès' })),
        catchError(this.handleError)
      );
  }

  // Méthodes métier spécifiques

  // Récupérer la facture d'une commande
  getFactureParCommande(commandeId: number): Observable<Facture | null> {
    return this.getAllFactures().pipe(
      map(factures => {
        const facture = factures.find(f => f.commande_id === commandeId);
        return facture || null;
      }),
      catchError(this.handleError)
    );
  }

  // Vérifier si une commande a déjà une facture
  commandeAFacture(commandeId: number): Observable<boolean> {
    return this.getFactureParCommande(commandeId).pipe(
      map(facture => facture !== null)
    );
  }

  // Télécharger le PDF d'une facture
  downloadFacturePDF(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, {
      headers: this.getHeaders(),
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Télécharger le PDF par le chemin
  downloadFacturePDFByPath(cheminPdf: string): Observable<Blob> {
    return this.http.get(cheminPdf, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Générer et créer une facture pour une commande
  genererFacturePourCommande(commandeId: number): Observable<Facture> {
    // Cette méthode nécessiterait une route spécifique dans votre API Laravel
    return this.http.post<any>(`${this.apiUrl}/generer`,
      { commande_id: commandeId },
      { headers: this.getHeaders() }
    ).pipe(
      map(response => Facture.fromJSON(response)),
      catchError(this.handleError)
    );
  }

  // Rechercher des factures par ID de commande
  rechercherFactures(terme: string): Observable<Facture[]> {
    return this.getAllFactures().pipe(
      map(factures => {
        const termeNombre = parseInt(terme);
        return factures.filter(facture => {
          return (
            (facture.id && facture.id.toString().includes(terme)) ||
            (facture.commande_id && facture.commande_id.toString().includes(terme)) ||
            (!isNaN(termeNombre) && (facture.id === termeNombre || facture.commande_id === termeNombre))
          );
        });
      })
    );
  }

  // Trier les factures
  getFacturesTriees(critere: 'date' | 'commande', ordre: 'asc' | 'desc' = 'desc'): Observable<Facture[]> {
    return this.getAllFactures().pipe(
      map(factures => {
        return factures.sort((a, b) => {
          let comparison = 0;

          switch (critere) {
            case 'date':
              const dateA = a.created_at ? a.created_at.getTime() : 0;
              const dateB = b.created_at ? b.created_at.getTime() : 0;
              comparison = dateA - dateB;
              break;
            case 'commande':
              comparison = a.commande_id - b.commande_id;
              break;
          }

          return ordre === 'asc' ? comparison : -comparison;
        });
      })
    );
  }

  // Récupérer les factures récentes
  getFacturesRecentes(limite: number = 10): Observable<Facture[]> {
    return this.getAllFactures().pipe(
      map(factures => {
        return factures
          .sort((a, b) => {
            const dateA = a.created_at ? a.created_at.getTime() : 0;
            const dateB = b.created_at ? b.created_at.getTime() : 0;
            return dateB - dateA;
          })
          .slice(0, limite);
      })
    );
  }

  // Récupérer les factures du mois
  getFacturesDuMois(mois?: number, annee?: number): Observable<Facture[]> {
    const maintenant = new Date();
    const moisCible = mois || maintenant.getMonth();
    const anneeCible = annee || maintenant.getFullYear();

    return this.getAllFactures().pipe(
      map(factures => {
        return factures.filter(facture => {
          if (!facture.created_at) return false;
          const dateFacture = new Date(facture.created_at);
          return dateFacture.getMonth() === moisCible && dateFacture.getFullYear() === anneeCible;
        });
      })
    );
  }

  // Obtenir les statistiques des factures
  getStatistiquesFactures(): Observable<any> {
    return this.getAllFactures().pipe(
      map(factures => {
        const maintenant = new Date();
        const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);

        const facturesDuMois = factures.filter(f => {
          if (!f.created_at) return false;
          return new Date(f.created_at) >= debutMois;
        });

        const stats = {
          total: factures.length,
          duMois: facturesDuMois.length,
          facturesParMois: this.calculerFacturesParMois(factures)
        };
        return stats;
      }),
      catchError(this.handleError)
    );
  }

  private calculerFacturesParMois(factures: Facture[]): { [key: string]: number } {
    const facturesParMois: { [key: string]: number } = {};

    factures.forEach(facture => {
      if (facture.created_at) {
        const date = new Date(facture.created_at);
        const cle = `${date.getFullYear()}-${date.getMonth() + 1}`;
        facturesParMois[cle] = (facturesParMois[cle] || 0) + 1;
      }
    });

    return facturesParMois;
  }

  // Valider les données d'une facture
  validerFacture(data: CreateFactureRequest): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!data.commande_id || data.commande_id <= 0) {
      erreurs.push('L\'ID de la commande est requis et doit être valide');
    }

    if (!data.chemin_pdf || data.chemin_pdf.trim().length === 0) {
      erreurs.push('Le chemin du fichier PDF est requis');
    }

    if (data.chemin_pdf && !data.chemin_pdf.toLowerCase().endsWith('.pdf')) {
      erreurs.push('Le fichier doit être un PDF');
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  // Créer une facture avec validation
  createFactureAvecValidation(data: CreateFactureRequest): Observable<Facture> {
    const validation = this.validerFacture(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.createFacture(data);
  }

  // Mettre à jour le chemin PDF
  mettreAJourCheminPDF(id: number, nouveauChemin: string): Observable<ApiResponse<Facture>> {
    return this.updateFacture(id, { chemin_pdf: nouveauChemin });
  }

  // Vérifier si un fichier PDF existe
  verifierExistencePDF(cheminPdf: string): Observable<boolean> {
    return this.http.head(cheminPdf).pipe(
      map(() => true),
      catchError(() => {
        return new Observable<boolean>(observer => {
          observer.next(false);
          observer.complete();
        });
      })
    );
  }

}
