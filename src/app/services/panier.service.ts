import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';

export interface PanierItem {
  id: number;
  nom: string;
  prix: number;
  image?: string;
  quantite: number;
  available?: boolean;
  description?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PanierService {
  private panierItems: PanierItem[] = [];
  private panierSubject = new BehaviorSubject<PanierItem[]>([]);
  private nombreArticlesSubject = new BehaviorSubject<number>(0);

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (this.isBrowser()) {
      this.loadPanierFromStorage();
      this.mettreAJourNombreArticles();
    }
  }

  // Vérifier si on est dans le navigateur
  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // Obtenir le panier depuis localStorage de manière sécurisée
  getPanierFromStorage(): PanierItem[] {
    if (!this.isBrowser()) {
      return [];
    }

    try {
      const panierData = localStorage.getItem('panier');
      const items = panierData ? JSON.parse(panierData) : [];

      // S'assurer que chaque item a les propriétés par défaut
      return items.map((item: any) => ({
        id: item.id,
        nom: item.nom || item.name,
        prix: item.prix || item.price,
        image: item.image,
        quantite: item.quantite || item.quantity || 1,
        available: item.available !== false, // par défaut true
        description: item.description
      }));
    } catch (error) {
      console.error('Erreur lecture panier:', error);
      return [];
    }
  }

  // Sauvegarder le panier dans localStorage de manière sécurisée
  private savePanierToStorage(items: PanierItem[]): void {
    if (!this.isBrowser()) {
      return;
    }

    try {
      localStorage.setItem('panier', JSON.stringify(items));
    } catch (error) {
      console.error('Erreur sauvegarde panier:', error);
    }
  }

  // Charger le panier depuis localStorage
  private loadPanierFromStorage(): void {
    this.panierItems = this.getPanierFromStorage();
    this.panierSubject.next([...this.panierItems]);
  }

  // Obtenir le panier comme Observable
  getPanier(): Observable<PanierItem[]> {
    return this.panierSubject.asObservable();
  }

  // Obtenir les items du panier
  getPanierItems(): PanierItem[] {
    return [...this.panierItems];
  }

  // Ajouter un article au panier
  ajouterArticle(produit: any): void {
    const existingItem = this.panierItems.find(item => item.id === produit.id);

    if (existingItem) {
      existingItem.quantite += 1;
    } else {
      const newItem: PanierItem = {
        id: produit.id,
        nom: produit.nom || produit.name,
        prix: produit.prix || produit.price,
        image: produit.image,
        quantite: 1,
        available: produit.available !== false, // par défaut true
        description: produit.description
      };
      this.panierItems.push(newItem);
    }

    this.updatePanier();
  }

  // Mettre à jour la quantité d'un article
  mettreAJourQuantite(id: number, quantite: number): void {
    const item = this.panierItems.find(item => item.id === id);
    if (item) {
      if (quantite <= 0) {
        this.supprimerArticle(id);
      } else {
        item.quantite = Math.min(quantite, 10); // limite à 10
        this.updatePanier();
      }
    }
  }

  // Mettre à jour la disponibilité d'un article
  mettreAJourDisponibilite(id: number, available: boolean): void {
    const item = this.panierItems.find(item => item.id === id);
    if (item) {
      item.available = available;
      this.updatePanier();
    }
  }

  // Supprimer un article du panier
  supprimerArticle(id: number): void {
    const index = this.panierItems.findIndex(item => item.id === id);
    if (index > -1) {
      this.panierItems.splice(index, 1);
      this.updatePanier();
    }
  }

  // Vider le panier
  viderPanier(): void {
    this.panierItems = [];
    this.updatePanier();
  }

  // Mettre à jour le panier et notifier les observateurs
  private updatePanier(): void {
    this.savePanierToStorage(this.panierItems);
    this.panierSubject.next([...this.panierItems]);
    this.mettreAJourNombreArticles();
  }

  // Mettre à jour le nombre total d'articles
  private mettreAJourNombreArticles(): void {
    const total = this.getTotalArticles();
    this.nombreArticlesSubject.next(total);
  }

  // Obtenir le nombre total d'articles
  getTotalArticles(): number {
    if (!this.isBrowser()) {
      return 0;
    }

    return this.panierItems.reduce((total, item) => total + item.quantite, 0);
  }

  // Obtenir le nombre d'articles comme Observable (property directe)
  get nombreArticles$(): Observable<number> {
    return this.nombreArticlesSubject.asObservable();
  }

  // Obtenir le nombre d'articles comme Observable (méthode)
  getNombreArticles(): Observable<number> {
    return this.nombreArticlesSubject.asObservable();
  }

  // Obtenir le total du panier
  getTotalPrix(): number {
    return this.panierItems.reduce((total, item) => total + (item.prix * item.quantite), 0);
  }

  // Obtenir le total des articles disponibles uniquement
  getTotalPrixDisponible(): number {
    return this.panierItems
      .filter(item => item.available !== false)
      .reduce((total, item) => total + (item.prix * item.quantite), 0);
  }

  // Vérifier si le panier est vide
  estPanierVide(): boolean {
    if (!this.isBrowser()) {
      return true;
    }

    return this.panierItems.length === 0;
  }

  // Vérifier si le panier contient des articles indisponibles
  aDesArticlesIndisponibles(): boolean {
    return this.panierItems.some(item => item.available === false);
  }

  // Obtenir uniquement les articles disponibles
  getArticlesDisponibles(): PanierItem[] {
    return this.panierItems.filter(item => item.available !== false);
  }

  // Obtenir uniquement les articles indisponibles
  getArticlesIndisponibles(): PanierItem[] {
    return this.panierItems.filter(item => item.available === false);
  }

  // Obtenir un article spécifique par ID
  getArticle(id: number): PanierItem | undefined {
    return this.panierItems.find(item => item.id === id);
  }

  // Supprimer tous les articles indisponibles
  supprimerArticlesIndisponibles(): void {
    this.panierItems = this.panierItems.filter(item => item.available !== false);
    this.updatePanier();
  }

  // Rafraîchir la disponibilité des articles (à appeler depuis un service produit)
  rafraichirDisponibilite(produitsDisponibles: {id: number, available: boolean}[]): void {
    let hasChanges = false;

    this.panierItems.forEach(item => {
      const produitInfo = produitsDisponibles.find(p => p.id === item.id);
      if (produitInfo && item.available !== produitInfo.available) {
        item.available = produitInfo.available;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      this.updatePanier();
    }
  }
}
