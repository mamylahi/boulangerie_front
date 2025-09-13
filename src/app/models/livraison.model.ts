import {Commande} from './commande.model';
import {LivraisonStatut} from './user-role.enum';

export class Livraison {
  public id?: number;
  public commande_id: number;
  public adresse: string;
  public ville: string;
  public statut: LivraisonStatut;
  public created_at?: Date;
  public updated_at?: Date;
  public commande?: Commande;

  constructor(data: Partial<Livraison> = {}) {
    this.id = data.id;
    this.commande_id = data.commande_id || 0;
    this.adresse = data.adresse || '';
    this.ville = data.ville || '';
    this.statut = data.statut || LivraisonStatut.EN_ROUTE;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.commande = data.commande;
  }

  public isEnRoute(): boolean {
    return this.statut === LivraisonStatut.EN_ROUTE;
  }

  public isLivree(): boolean {
    return this.statut === LivraisonStatut.LIVREE;
  }

  public getAdresseComplete(): string {
    return `${this.adresse}, ${this.ville}`;
  }

  public toJSON(): any {
    return {
      id: this.id,
      commande_id: this.commande_id,
      adresse: this.adresse,
      ville: this.ville,
      statut: this.statut,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Livraison {
    const livraison = new Livraison();
    livraison.id = data.id;
    livraison.commande_id = data.commande_id;
    livraison.adresse = data.adresse;
    livraison.ville = data.ville;
    livraison.statut = data.statut;
    livraison.created_at = data.created_at ? new Date(data.created_at) : undefined;
    livraison.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;
    return livraison;
  }
}
