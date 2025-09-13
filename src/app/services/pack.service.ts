import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { Pack } from '../models/pack.model';

// Interface pour les réponses API
export interface ApiResponse<T> {
  data?: T;
  pack?: T;
  message?: string;
  status?: number;
}

// Interface pour créer un pack
export interface CreatePackRequest {
  nom: string;
  description?: string;
  prix: number;
  prix_original: number;
  image: string;
  produits?: Array<{id: number, quantite: number}>;
}

@Injectable({
  providedIn: 'root'
})
export class PackService {
  private apiUrl = 'http://localhost:8000/api/pack';

  constructor(private http: HttpClient) {}

  private getHeaders(isFormData: boolean = false): HttpHeaders {
    let headers = new HttpHeaders({
      'Accept': 'application/json'
    });

    if (!isFormData) {
      headers = headers.set('Content-Type', 'application/json');
    }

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
          errorMessage = 'Pack introuvable';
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

  // Méthode utilitaire pour transformer les URLs d'images
  private transformImageUrls(pack: any): any {
    if (pack.image && !pack.image.startsWith('http')) {
      if (pack.image.startsWith('/storage/')) {
        pack.image = `http://localhost:8000${pack.image}`;
      } else if (pack.image.startsWith('storage/')) {
        pack.image = `http://localhost:8000/${pack.image}`;
      } else {
        pack.image = `http://localhost:8000/storage/${pack.image}`;
      }
    }

    // Transformer aussi les images des produits
    if (pack.produits && Array.isArray(pack.produits)) {
      pack.produits.forEach((produit: any) => {
        if (produit.image && !produit.image.startsWith('http')) {
          if (produit.image.startsWith('/storage/')) {
            produit.image = `http://localhost:8000${produit.image}`;
          } else if (produit.image.startsWith('storage/')) {
            produit.image = `http://localhost:8000/${produit.image}`;
          } else {
            produit.image = `http://localhost:8000/storage/${produit.image}`;
          }
        }
      });
    }

    return pack;
  }

  // CRUD Operations
  getAllPacks(): Observable<Pack[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Packs reçus depuis l\'API:', response);
          return response.map(pack => {
            // Transformer les URLs d'images
            this.transformImageUrls(pack);
            return Pack.fromJSON(pack);
          });
        }),
        catchError(this.handleError)
      );
  }

  getPack(id: number): Observable<Pack> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Pack reçu depuis l\'API:', response);
          this.transformImageUrls(response);
          return Pack.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  createPack(data: CreatePackRequest | FormData): Observable<Pack> {
    const isFormData = data instanceof FormData;

    if (isFormData) {
      console.log('Envoi FormData:');
      (data as FormData).forEach((value, key) => {
        console.log(`${key}:`, value);
      });
    } else {
      // Si ce n'est pas FormData, convertir en FormData pour inclure les produits
      const formData = new FormData();
      if ("nom" in data) {
        formData.append('nom', data.nom);
      }
      if ("description" in data) {
        formData.append('description', data.description || '');
      }
      if ("prix" in data) {
        formData.append('prix', data.prix.toString());
      }
      if ("prix_original" in data) {
        formData.append('prix_original', data.prix_original.toString());
      }
      if ("image" in data) {
        formData.append('image', data.image);
      }

      // Ajouter les produits si présents
      if ("produits" in data && data.produits && data.produits.length > 0) {
        data.produits.forEach((produit, index) => {
          formData.append(`produits[${index}][id]`, produit.id.toString());
          formData.append(`produits[${index}][quantite]`, produit.quantite.toString());
        });
      }

      data = formData;
    }

    return this.http.post<any>(this.apiUrl, data, {
      headers: this.getHeaders(true)
    })
      .pipe(
        map(response => {
          console.log('Réponse API createPack:', response);
          const packData = response.pack || response.data || response;
          this.transformImageUrls(packData);
          return Pack.fromJSON(packData);
        }),
        catchError((error) => {
          console.error('Erreur API détaillée:', error);
          return this.handleError(error);
        })
      );
  }

  updatePack(id: number, data: Partial<Pack> | FormData): Observable<ApiResponse<Pack>> {
    const isFormData = data instanceof FormData;

    if (isFormData) {
      (data as FormData).append('_method', 'PUT');
    }

    let requestData: FormData;
    if (isFormData) {
      requestData = data as FormData;
    } else {
      requestData = new FormData();
      if (data.nom) requestData.append('nom', data.nom);
      if (data.description !== undefined) requestData.append('description', data.description || '');
      if (data.prix) requestData.append('prix', data.prix.toString());
      if (data.prix_original) requestData.append('prix_original', data.prix_original.toString());
      if (data.image) requestData.append('image', data.image);

      // Ajouter les produits correctement
      if (data.produits) {
        const produitsData = data.produits.map(p => ({
          id: p.id!,
          quantite: (p as any).pivot?.quantite || 1
        })).filter(p => p.id);

        produitsData.forEach((produit, index) => {
          requestData.append(`produits[${index}][id]`, produit.id.toString());
          requestData.append(`produits[${index}][quantite]`, produit.quantite.toString());
        });
      }

      requestData.append('_method', 'PUT');
    }

    return this.http.post<any>(`${this.apiUrl}/${id}`, requestData, {
      headers: this.getHeaders(true)
    })
      .pipe(
        map(response => {
          const packData = response.pack || response.data || response;
          this.transformImageUrls(packData);
          return {
            data: Pack.fromJSON(packData),
            message: response.message || 'Pack mis à jour avec succès'
          };
        }),
        catchError(this.handleError)
      );
  }

  deletePack(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => ({ message: 'Pack supprimé avec succès' })),
        catchError(this.handleError)
      );
  }

  // Méthodes supplémentaires

  dupliquerPack(id: number): Observable<Pack> {
    return this.getPack(id).pipe(
      switchMap(pack => {
        const packDuplique: CreatePackRequest = {
          nom: `${pack.nom} (Copie)`,
          description: pack.description,
          prix: pack.prix,
          prix_original: pack.prix_original,
          image: pack.image,
          produits: pack.produits?.map(p => ({
            id: p.id!,
            quantite: pack.getQuantiteProduit(p.id!)
          })).filter(p => p.id) || []
        };
        return this.createPack(packDuplique);
      }),
      catchError(this.handleError)
    );
  }

  getStatistiquesPacks(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/statistics`, { headers: this.getHeaders() })
      .pipe(
        catchError(this.handleError)
      );
  }

  appliquerReduction(id: number, pourcentageReduction: number): Observable<ApiResponse<Pack>> {
    return this.getPack(id).pipe(
      switchMap(pack => {
        const nouveauPrix = pack.prix_original * (1 - pourcentageReduction / 100);
        const prixArrondi = Math.round(nouveauPrix * 100) / 100;

        const formData = new FormData();
        formData.append('prix', prixArrondi.toString());
        formData.append('_method', 'PUT');

        return this.http.post<any>(`${this.apiUrl}/${id}`, formData, {
          headers: this.getHeaders(true)
        }).pipe(
          map(response => {
            const packData = response.pack || response.data || response;
            this.transformImageUrls(packData);
            return {
              data: Pack.fromJSON(packData),
              message: response.message || 'Réduction appliquée avec succès'
            };
          })
        );
      }),
      catchError(this.handleError)
    );
  }

  // Méthodes utilitaires supplémentaires

  ajouterProduitAuPack(packId: number, produitId: number, quantite: number = 1): Observable<Pack> {
    const data = { produit_id: produitId, quantite };
    return this.http.post<any>(`${this.apiUrl}/${packId}/produits`, data, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          const packData = response.pack || response.data || response;
          this.transformImageUrls(packData);
          return Pack.fromJSON(packData);
        }),
        catchError(this.handleError)
      );
  }

  retirerProduitDuPack(packId: number, produitId: number): Observable<Pack> {
    return this.http.delete<any>(`${this.apiUrl}/${packId}/produits/${produitId}`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          const packData = response.pack || response.data || response;
          this.transformImageUrls(packData);
          return Pack.fromJSON(packData);
        }),
        catchError(this.handleError)
      );
  }

  updateQuantiteProduitDansPack(packId: number, produitId: number, quantite: number): Observable<Pack> {
    const data = { quantite };
    return this.http.put<any>(`${this.apiUrl}/${packId}/produits/${produitId}`, data, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          const packData = response.pack || response.data || response;
          this.transformImageUrls(packData);
          return Pack.fromJSON(packData);
        }),
        catchError(this.handleError)
      );
  }

  // Méthodes de recherche et filtrage
  rechercherPacks(terme: string): Observable<Pack[]> {
    return this.getAllPacks().pipe(
      map(packs => packs.filter(pack =>
        pack.nom.toLowerCase().includes(terme.toLowerCase()) ||
        (pack.description && pack.description.toLowerCase().includes(terme.toLowerCase()))
      ))
    );
  }

  getPacksParFourchettePrix(prixMin: number, prixMax: number): Observable<Pack[]> {
    return this.getAllPacks().pipe(
      map(packs => packs.filter(pack =>
        pack.prix >= prixMin && pack.prix <= prixMax
      ))
    );
  }

  getPacksAvecReduction(): Observable<Pack[]> {
    return this.getAllPacks().pipe(
      map(packs => packs.filter(pack => pack.getReduction() > 0))
    );
  }

  getPacksTriesParPrix(ordre: 'asc' | 'desc' = 'asc'): Observable<Pack[]> {
    return this.getAllPacks().pipe(
      map(packs => {
        return packs.sort((a, b) => {
          const comparison = a.prix - b.prix;
          return ordre === 'asc' ? comparison : -comparison;
        });
      })
    );
  }

  getPacksTriesParReduction(ordre: 'asc' | 'desc' = 'desc'): Observable<Pack[]> {
    return this.getAllPacks().pipe(
      map(packs => {
        return packs.sort((a, b) => {
          const comparison = a.getPourcentageReduction() - b.getPourcentageReduction();
          return ordre === 'asc' ? comparison : -comparison;
        });
      })
    );
  }

  // Méthodes de validation
  validerPack(pack: Partial<Pack>): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!pack.nom || pack.nom.trim().length < 3) {
      erreurs.push('Le nom du pack doit contenir au moins 3 caractères');
    }

    if (!pack.prix || pack.prix <= 0) {
      erreurs.push('Le prix doit être supérieur à 0');
    }

    if (!pack.prix_original || pack.prix_original <= 0) {
      erreurs.push('Le prix original doit être supérieur à 0');
    }

    if (pack.prix && pack.prix_original && pack.prix > pack.prix_original) {
      erreurs.push('Le prix de vente ne peut pas être supérieur au prix original');
    }

    if (!pack.image || pack.image.trim().length === 0) {
      erreurs.push('Une image est requise');
    }

    if (!pack.produits || pack.produits.length === 0) {
      erreurs.push('Au moins un produit doit être ajouté au pack');
    }

    // Vérifier les quantités des produits
    if (pack.produits) {
      pack.produits.forEach((produit, index) => {
        const quantite = pack.getQuantiteProduit ? pack.getQuantiteProduit(produit.id!) : 1;
        if (quantite <= 0) {
          erreurs.push(`La quantité du produit ${index + 1} doit être supérieure à 0`);
        }
        if (quantite > 999) {
          erreurs.push(`La quantité du produit ${index + 1} ne peut pas dépasser 999`);
        }
      });

      // Vérifier les doublons
      const produitIds = pack.produits.map(p => p.id).filter(id => id);
      const uniqueIds = new Set(produitIds);
      if (uniqueIds.size !== produitIds.length) {
        erreurs.push('Un produit ne peut pas être ajouté plusieurs fois dans le même pack');
      }
    }

    return {
      valide: erreurs.length === 0,
      erreurs: erreurs
    };
  }

  // Méthodes d'analyse et reporting
  analyserPacksPopulaires(limite: number = 10): Observable<any[]> {
    return this.getAllPacks().pipe(
      map(packs => {
        return packs
          .sort((a, b) => b.getEconomieParRapportAuxProduits() - a.getEconomieParRapportAuxProduits())
          .slice(0, limite)
          .map(pack => ({
            id: pack.id,
            nom: pack.nom,
            prix: pack.prix,
            economie: pack.getEconomieParRapportAuxProduits(),
            pourcentageEconomie: pack.getPourcentageEconomieParRapportAuxProduits(),
            nombreProduits: pack.produits?.length || 0
          }));
      })
    );
  }

  genererRapportPacks(): Observable<any> {
    return this.getAllPacks().pipe(
      map(packs => {
        const total = packs.length;
        const avecReduction = packs.filter(p => p.getReduction() > 0).length;
        const prixMoyen = packs.reduce((sum, p) => sum + p.prix, 0) / total || 0;
        const economieTotal = packs.reduce((sum, p) => sum + p.getReduction(), 0);

        return {
          statistiques: {
            total,
            avecReduction,
            sansReduction: total - avecReduction,
            prixMoyen: Math.round(prixMoyen * 100) / 100,
            economieTotal: Math.round(economieTotal * 100) / 100
          },
          repartitionParPrix: this.analyserRepartitionPrix(packs),
          packsLesPlusAvantageux: packs
            .filter(p => p.estAvantageux())
            .sort((a, b) => b.getEconomieParRapportAuxProduits() - a.getEconomieParRapportAuxProduits())
            .slice(0, 5)
            .map(p => ({
              nom: p.nom,
              economie: p.getEconomieParRapportAuxProduits(),
              pourcentage: p.getPourcentageEconomieParRapportAuxProduits()
            }))
        };
      })
    );
  }

  private analyserRepartitionPrix(packs: Pack[]): any {
    const tranches = {
      'moins_10': 0,
      '10_25': 0,
      '25_50': 0,
      'plus_50': 0
    };

    packs.forEach(pack => {
      if (pack.prix < 10) tranches.moins_10++;
      else if (pack.prix < 25) tranches['10_25']++;
      else if (pack.prix < 50) tranches['25_50']++;
      else tranches.plus_50++;
    });

    return tranches;
  }

  // Méthodes pour l'export de données
  exporterPacks(format: 'json' | 'csv' = 'json'): Observable<any> {
    return this.getAllPacks().pipe(
      map(packs => {
        if (format === 'csv') {
          return this.convertirEnCSV(packs);
        }
        return packs.map(pack => pack.toJSON());
      })
    );
  }

  private convertirEnCSV(packs: Pack[]): string {
    const headers = ['ID', 'Nom', 'Description', 'Prix', 'Prix Original', 'Réduction %', 'Nombre Produits'];
    const rows = packs.map(pack => [
      pack.id || '',
      pack.nom,
      pack.description || '',
      pack.prix,
      pack.prix_original,
      pack.getPourcentageReduction(),
      pack.produits?.length || 0
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  // Méthode utilitaire pour construire l'URL de l'image
  getImageUrl(imagePath: string): string {
    if (!imagePath) return '';

    if (imagePath.startsWith('http')) {
      return imagePath;
    }

    if (imagePath.startsWith('/storage/')) {
      return `http://localhost:8000${imagePath}`;
    }

    if (imagePath.startsWith('storage/')) {
      return `http://localhost:8000/${imagePath}`;
    }

    return `http://localhost:8000/storage/${imagePath}`;
  }

  // Méthode pour créer un pack avec validation automatique
  createPackAvecValidation(data: CreatePackRequest | FormData): Observable<Pack> {
    // Si c'est un objet Pack, valider d'abord
    if (!(data instanceof FormData)) {
      const validation = this.validerPack(data as any);
      if (!validation.valide) {
        return throwError(() => new Error(validation.erreurs.join(', ')));
      }
    }

    return this.createPack(data);
  }

  // Méthode pour mettre à jour un pack avec validation
  updatePackAvecValidation(id: number, data: Partial<Pack> | FormData): Observable<ApiResponse<Pack>> {
    if (!(data instanceof FormData)) {
      const validation = this.validerPack(data as any);
      if (!validation.valide) {
        return throwError(() => new Error(validation.erreurs.join(', ')));
      }
    }

    return this.updatePack(id, data);
  }
}
