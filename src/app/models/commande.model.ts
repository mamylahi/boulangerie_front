import {User} from './user.model';
import {CommandeStatut, ModePaiement} from './user-role.enum';
import {CommandeProduit} from './commande-produit.model';
import {Livraison} from './livraison.model';
import {Facture} from './facture.model';

export class Commande {
  public id?: number;
  public produit_id?: number;
  public user_id: number;
  public statut: CommandeStatut;
  public total: number;
  public mode_paiement: ModePaiement;
  public created_at?: Date;
  public updated_at?: Date;
  public user?: User;
  public produits?: CommandeProduit[];
  public livraison?: Livraison;
  public facture?: Facture;

  constructor(data: Partial<Commande> = {}) {
    this.id = data.id;
    this.user_id = data.user_id || 0;
    this.statut = data.statut || CommandeStatut.EN_PREPARATION;
    this.total = data.total || 0;
    this.mode_paiement = data.mode_paiement || ModePaiement.LIVRAISON;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.user = data.user;
    this.produits = data.produits || [];
    this.livraison = data.livraison;
    this.facture = data.facture;
  }

  public isEnPreparation(): boolean {
    return this.statut === CommandeStatut.EN_PREPARATION;
  }

  public isPrete(): boolean {
    return this.statut === CommandeStatut.PRETE;
  }

  public isEnLivraison(): boolean {
    return this.statut === CommandeStatut.EN_LIVRAISON;
  }

  public isLivree(): boolean {
    return this.statut === CommandeStatut.LIVREE;
  }

  public calculerTotal(): number {
    if (!this.produits) return 0;
    return this.produits.reduce((total, item) =>
      total + (item.prix_unitaire * item.quantite), 0
    );
  }

  public toJSON(): any {
    return {
      id: this.id,
      user_id: this.user_id,
      statut: this.statut,
      total: this.total,
      mode_paiement: this.mode_paiement,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Commande {
    const commande = new Commande();
    commande.id = data.id;
    commande.user_id = data.user_id;
    commande.statut = data.statut;
    commande.total = parseFloat(data.total);
    commande.mode_paiement = data.mode_paiement;
    commande.created_at = data.created_at ? new Date(data.created_at) : undefined;
    commande.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;

    if (data.user) {
      commande.user = User.fromJSON(data.user);
    }

    return commande;
  }
}
