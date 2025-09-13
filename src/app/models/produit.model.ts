import {Categorie} from './categorie.model';
import {Promotion} from './promotion.model';
import {Pack} from './pack.model';

export class Produit {
  public id?: number;
  public nom: string;
  public description?: string;
  public prix: number;
  public stock: number;
  public image?: string;
  public allergenes?: string;
  public categorie_id: number;
  public created_at?: Date;
  public updated_at?: Date;
  public categorie?: Categorie;
  public promotions?: Promotion[];
  public packs?: Pack[];
    getQuantiteProduit: any;

  constructor(data: Partial<Produit> = {}) {
    this.id = data.id;
    this.nom = data.nom || '';
    this.description = data.description;
    this.prix = data.prix || 0;
    this.stock = data.stock || 0;
    this.image = data.image;
    this.allergenes = data.allergenes;
    this.categorie_id = data.categorie_id || 0;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.categorie = data.categorie;
    this.promotions = data.promotions || [];
    this.packs = data.packs || [];
  }

  public isAvailable(): boolean {
    return this.stock > 0;
  }

  public hasPromotion(): boolean {
    return this.promotions !== undefined && this.promotions.length > 0;
  }

  public getPrixAvecPromotion(): number {
    if (!this.hasPromotion() || !this.promotions) {
      return this.prix;
    }

    // Filtrer les promotions actives
    const promotionsActives = this.promotions.filter(promo => this.isPromotionActive(promo));

    if (promotionsActives.length === 0) {
      return this.prix;
    }

    // Prendre la meilleure promotion active
    const bestPromotion = promotionsActives.reduce((best, current) =>
      current.reduction > best.reduction ? current : best
    );

    return this.prix * (1 - bestPromotion.reduction / 100);
  }

  // Méthode auxiliaire pour vérifier si une promotion est active
  private isPromotionActive(promotion: Promotion): boolean {
    const now = new Date();
    return now >= new Date(promotion.date_debut) && now <= new Date(promotion.date_fin);
  }

  // Obtenir toutes les promotions actives
  public getPromotionsActives(): Promotion[] {
    if (!this.promotions) {
      return [];
    }
    return this.promotions.filter(promo => this.isPromotionActive(promo));
  }

  // Obtenir le pourcentage de réduction maximum
  public getMaxReduction(): number {
    const promotionsActives = this.getPromotionsActives();
    if (promotionsActives.length === 0) {
      return 0;
    }
    return Math.max(...promotionsActives.map(promo => promo.reduction));
  }

  // Vérifier si le produit est en stock suffisant pour une quantité donnée
  public hasStock(quantite: number = 1): boolean {
    return this.stock >= quantite;
  }

  // Obtenir les allergènes sous forme de tableau
  public getAllergenesArray(): string[] {
    if (!this.allergenes) {
      return [];
    }
    return this.allergenes.split(',').map(allergene => allergene.trim());
  }

  // Vérifier si le produit contient un allergène spécifique
  public hasAllergene(allergene: string): boolean {
    return this.getAllergenesArray().includes(allergene);
  }

  public toJSON(): any {
    return {
      id: this.id,
      nom: this.nom,
      description: this.description,
      prix: this.prix,
      stock: this.stock,
      image: this.image,
      allergenes: this.allergenes,
      categorie_id: this.categorie_id,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Produit {
    const produit = new Produit();
    produit.id = data.id;
    produit.nom = data.nom;
    produit.description = data.description;
    produit.prix = parseFloat(data.prix) || 0;
    produit.stock = parseInt(data.stock) || 0;
    produit.image = data.image;
    produit.allergenes = data.allergenes;
    produit.categorie_id = parseInt(data.categorie_id) || 0;
    produit.created_at = data.created_at ? new Date(data.created_at) : undefined;
    produit.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;

    // Gestion des relations
    if (data.categorie) {
      produit.categorie = Categorie.fromJSON(data.categorie);
    }

    if (data.promotions && Array.isArray(data.promotions)) {
      produit.promotions = data.promotions.map((promo: any) => Promotion.fromJSON(promo));
    }

    if (data.packs && Array.isArray(data.packs)) {
      produit.packs = data.packs.map((pack: any) => Pack.fromJSON(pack));
    }

    return produit;
  }

  // Méthode pour créer un produit avec des valeurs par défaut
  public static createDefault(): Produit {
    return new Produit({
      nom: '',
      prix: 0,
      stock: 0,
      categorie_id: 0
    });
  }

  // Méthode pour cloner un produit
  public clone(): Produit {
    return Produit.fromJSON(this.toJSON());
  }
}
