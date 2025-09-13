import {Commande} from './commande.model';
import {Produit} from './produit.model';

export class CommandeProduit {
  public id?: number;
  public commande_id: number;
  public produit_id: number;
  public quantite: number;
  public prix_unitaire: number;
  public created_at?: Date;
  public updated_at?: Date;
  public commande?: Commande;
  public produit?: Produit;

  constructor(data: Partial<CommandeProduit> = {}) {
    this.id = data.id;
    this.commande_id = data.commande_id || 0;
    this.produit_id = data.produit_id || 0;
    this.quantite = data.quantite || 1;
    this.prix_unitaire = data.prix_unitaire || 0;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.commande = data.commande;
    this.produit = data.produit;
  }

  public getSousTotal(): number {
    return this.quantite * this.prix_unitaire;
  }

  public toJSON(): any {
    return {
      id: this.id,
      commande_id: this.commande_id,
      produit_id: this.produit_id,
      quantite: this.quantite,
      prix_unitaire: this.prix_unitaire,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): CommandeProduit {
    const commandeProduit = new CommandeProduit();
    commandeProduit.id = data.id;
    commandeProduit.commande_id = data.commande_id;
    commandeProduit.produit_id = data.produit_id;
    commandeProduit.quantite = parseInt(data.quantite);
    commandeProduit.prix_unitaire = parseFloat(data.prix_unitaire);
    commandeProduit.created_at = data.created_at ? new Date(data.created_at) : undefined;
    commandeProduit.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;

    if (data.produit) {
      commandeProduit.produit = Produit.fromJSON(data.produit);
    }

    return commandeProduit;
  }
}
