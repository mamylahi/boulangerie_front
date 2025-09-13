import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { Categorie } from '../models/categorie.model';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CategorieService {
  private apiUrl = 'http://localhost:8000/api/categorie';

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
          errorMessage = 'Catégorie introuvable';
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
  getAllCategories(): Observable<Categorie[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => response.map(categorie => Categorie.fromJSON(categorie))),
        catchError(this.handleError)
      );
  }

  getCategorie(id: number): Observable<Categorie> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => Categorie.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  createCategorie(data: Partial<Categorie>): Observable<Categorie> {
    const categorieData = {
      nom: data.nom
    };

    return this.http.post<any>(this.apiUrl, categorieData, { headers: this.getHeaders() })
      .pipe(
        map(response => Categorie.fromJSON(response)),
        catchError(this.handleError)
      );
  }

  updateCategorie(id: number, data: Partial<Categorie>): Observable<ApiResponse<Categorie>> {
    const categorieData = {
      nom: data.nom
    };

    return this.http.put<any>(`${this.apiUrl}/${id}`, categorieData, { headers: this.getHeaders() })
      .pipe(
        map(response => ({
          data: Categorie.fromJSON(response.categorie),
          message: response.message
        })),
        catchError(this.handleError)
      );
  }

  delIndex(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Catégorie supprimée avec succès' })),
        catchError(this.handleError)
      );
  }

  // Méthodes métier spécifiques

  // Rechercher des catégories par nom
  rechercherCategories(terme: string): Observable<Categorie[]> {
    return this.getAllCategories().pipe(
      map(categories => categories.filter(categorie =>
        categorie.nom.toLowerCase().includes(terme.toLowerCase())
      ))
    );
  }

  // Trier les catégories par nom
  getCategoriesTriees(ordre: 'asc' | 'desc' = 'asc'): Observable<Categorie[]> {
    return this.getAllCategories().pipe(
      map(categories => {
        return categories.sort((a, b) => {
          const nomA = a.nom.toLowerCase();
          const nomB = b.nom.toLowerCase();
          if (ordre === 'asc') {
            return nomA.localeCompare(nomB);
          } else {
            return nomB.localeCompare(nomA);
          }
        });
      })
    );
  }

  // Vérifier si une catégorie existe par nom
  categorieExiste(nom: string): Observable<boolean> {
    return this.getAllCategories().pipe(
      map(categories => categories.some(categorie =>
        categorie.nom.toLowerCase() === nom.toLowerCase()
      )),
      catchError(() => throwError(() => new Error('Impossible de vérifier l\'existence de la catégorie')))
    );
  }

  // Récupérer une catégorie par son nom
  getCategorieParNom(nom: string): Observable<Categorie | null> {
    return this.getAllCategories().pipe(
      map(categories => {
        const categorie = categories.find(cat =>
          cat.nom.toLowerCase() === nom.toLowerCase()
        );
        return categorie || null;
      }),
      catchError(this.handleError)
    );
  }

  // Dupliquer une catégorie
  dupliquerCategorie(id: number): Observable<Categorie> {
    return this.getCategorie(id).pipe(
      switchMap(categorie => {
        const categorieDupliquee = {
          nom: `${categorie.nom} (Copie)`
        };
        return this.createCategorie(categorieDupliquee);
      }),
      catchError(this.handleError)
    );
  }

  // Récupérer les catégories les plus récentes
  getCategoriesRecentes(limite: number = 10): Observable<Categorie[]> {
    return this.getAllCategories().pipe(
      map(categories => {
        return categories
          .sort((a, b) => {
            const dateA = a.created_at ? a.created_at.getTime() : 0;
            const dateB = b.created_at ? b.created_at.getTime() : 0;
            return dateB - dateA;
          })
          .slice(0, limite);
      })
    );
  }

  // Récupérer les statistiques des catégories
  getStatistiquesCategories(): Observable<any> {
    return this.getAllCategories().pipe(
      map(categories => {
        const stats = {
          total: categories.length,
          categoriesAvecProduits: 0, // À calculer si vous avez la relation produits
          categoriesVides: 0, // À calculer si vous avez la relation produits
          longueurNomMoyenne: categories.reduce((sum, cat) => sum + cat.nom.length, 0) / categories.length || 0
        };
        return stats;
      }),
      catchError(this.handleError)
    );
  }

  // Valider les données avant création/modification
  validerCategorie(data: Partial<Categorie>): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!data.nom || data.nom.trim().length === 0) {
      erreurs.push('Le nom de la catégorie est requis');
    }

    if (data.nom && data.nom.trim().length < 2) {
      erreurs.push('Le nom de la catégorie doit contenir au moins 2 caractères');
    }

    if (data.nom && data.nom.trim().length > 100) {
      erreurs.push('Le nom de la catégorie ne doit pas dépasser 100 caractères');
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  // Créer une catégorie avec validation
  createCategorieAvecValidation(data: Partial<Categorie>): Observable<Categorie> {
    const validation = this.validerCategorie(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.createCategorie(data);
  }

  // Mettre à jour une catégorie avec validation
  updateCategorieAvecValidation(id: number, data: Partial<Categorie>): Observable<ApiResponse<Categorie>> {
    const validation = this.validerCategorie(data);

    if (!validation.valide) {
      return throwError(() => new Error(validation.erreurs.join(', ')));
    }

    return this.updateCategorie(id, data);
  }

  // Vérifier si une catégorie peut être supprimée (sans produits associés)
  peutEtreSupprimee(id: number): Observable<{ peutSupprimer: boolean; raison?: string }> {
    // Cette méthode nécessiterait une route API spécifique pour vérifier les produits associés
    // Pour l'instant, on retourne toujours true
    return new Observable(observer => {
      observer.next({ peutSupprimer: true });
      observer.complete();
    });
  }

  // Récupérer les catégories avec le nombre de produits (si disponible dans l'API)
  getCategoriesAvecCompteProduits(): Observable<any[]> {
    // Cette méthode nécessiterait que votre API Laravel retourne le nombre de produits
    // Pour l'instant, on retourne les catégories normales
    return this.getAllCategories().pipe(
      map(categories => categories.map(cat => ({
        ...cat.toJSON(),
        nombreProduits: 0 // À remplacer par la vraie valeur de l'API
      })))
    );
  }

  // Réorganiser l'ordre des catégories (si vous implémentez un système d'ordre)
  changerOrdreCategorie(id: number, nouvelOrdre: number): Observable<ApiResponse<Categorie>> {
    // Cette fonctionnalité nécessiterait une colonne 'ordre' dans votre table et une route API
    const data = { ordre: nouvelOrdre };

    return this.http.patch<any>(`${this.apiUrl}/${id}/ordre`, data, { headers: this.getHeaders() })
      .pipe(
        map(response => ({
          data: Categorie.fromJSON(response.categorie),
          message: response.message || 'Ordre modifié avec succès'
        })),
        catchError(this.handleError)
      );
  }
}
