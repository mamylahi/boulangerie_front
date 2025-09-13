import {Produit} from './produit.model';

export class Categorie {
  public id?: number;
  public nom: string;
  public created_at?: Date;
  public updated_at?: Date;
  public produits?: Produit[];

  constructor(data: Partial<Categorie> = {}) {
    this.id = data.id;
    this.nom = data.nom || '';
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.produits = data.produits || [];
  }

  public toJSON(): any {
    return {
      id: this.id,
      nom: this.nom,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Categorie {
    const categorie = new Categorie();
    categorie.id = data.id;
    categorie.nom = data.nom;
    categorie.created_at = data.created_at ? new Date(data.created_at) : undefined;
    categorie.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;
    return categorie;
  }
}
