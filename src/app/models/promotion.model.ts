import {Produit} from './produit.model';

export class Promotion {
  public id?: number;
  public nom: string;
  public description?: string;
  public reduction: number; // en %
  public date_debut: Date;
  public date_fin: Date;
  public created_at?: Date;
  public updated_at?: Date;
  public produits?: Produit[];

  constructor(data: Partial<Promotion> = {}) {
    this.id = data.id;
    this.nom = data.nom || '';
    this.description = data.description;
    this.reduction = data.reduction || 0;
    this.date_debut = data.date_debut || new Date();
    this.date_fin = data.date_fin || new Date();
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.produits = data.produits || [];
  }

  public isActive(): boolean {
    const now = new Date();
    return now >= this.date_debut && now <= this.date_fin;
  }

  public isExpired(): boolean {
    return new Date() > this.date_fin;
  }

  public isUpcoming(): boolean {
    return new Date() < this.date_debut;
  }

  public getDaysRemaining(): number {
    const now = new Date();
    const diffTime = this.date_fin.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  public toJSON(): any {
    return {
      id: this.id,
      nom: this.nom,
      description: this.description,
      reduction: this.reduction,
      date_debut: this.date_debut,
      date_fin: this.date_fin,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Promotion {
    const promotion = new Promotion();
    promotion.id = data.id;
    promotion.nom = data.nom;
    promotion.description = data.description;
    promotion.reduction = parseFloat(data.reduction);
    promotion.date_debut = new Date(data.date_debut);
    promotion.date_fin = new Date(data.date_fin);
    promotion.created_at = data.created_at ? new Date(data.created_at) : undefined;
    promotion.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;
    return promotion;
  }
}
