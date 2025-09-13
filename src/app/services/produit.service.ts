import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Produit } from '../models/produit.model';

@Injectable({
  providedIn: 'root'
})
export class ProduitService {
  private apiUrl = 'http://localhost:8000/api/produit';

  constructor(private http: HttpClient) {}

  private getHeaders(isFormData = false): HttpHeaders {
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

  private handleError(error: HttpErrorResponse) {
    console.error("Erreur API:", error);
    return throwError(() => new Error(error.error?.message || 'Erreur serveur'));
  }

  // Méthode utilitaire pour transformer les URLs d'images
  private transformImageUrls(produit: any): any {
    if (produit.image && !produit.image.startsWith('http')) {
      if (produit.image.startsWith('/storage/')) {
        produit.image = `http://localhost:8000${produit.image}`;
      } else if (produit.image.startsWith('storage/')) {
        produit.image = `http://localhost:8000/${produit.image}`;
      } else {
        produit.image = `http://localhost:8000/storage/${produit.image}`;
      }
    }
    return produit;
  }

  getAllProduits(): Observable<Produit[]> {
    return this.http.get<any[]>(this.apiUrl, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          console.log('Produits reçus depuis l\'API:', response);
          return response.map(produit => {
            // Transformer les URLs d'images
            this.transformImageUrls(produit);
            return Produit.fromJSON(produit);
          });
        }),
        catchError(this.handleError)
      );
  }

  getProduit(id: number): Observable<Produit> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          this.transformImageUrls(response);
          return Produit.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  createProduit(data: FormData | Partial<Produit>): Observable<Produit> {
    const isFormData = data instanceof FormData;

    return this.http.post<any>(this.apiUrl, data, { headers: this.getHeaders(isFormData) })
      .pipe(
        map(response => {
          this.transformImageUrls(response);
          return Produit.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  updateProduit(id: number, data: FormData | Partial<Produit>): Observable<Produit> {
    const isFormData = data instanceof FormData;

    return this.http.post<any>(`${this.apiUrl}/${id}?_method=PUT`, data, { headers: this.getHeaders(isFormData) })
      .pipe(
        map(response => {
          this.transformImageUrls(response);
          return Produit.fromJSON(response);
        }),
        catchError(this.handleError)
      );
  }

  delIndex(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() })
      .pipe(
        map(() => ({ message: 'Produit supprimé avec succès' })),
        catchError(this.handleError)
      );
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
}
