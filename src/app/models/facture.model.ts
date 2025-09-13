import {Commande} from './commande.model';

export class Facture {
  public id?: number;
  public commande_id: number;
  public chemin_pdf: string;
  public created_at?: Date;
  public updated_at?: Date;
  public commande?: Commande;

  constructor(data: Partial<Facture> = {}) {
    this.id = data.id;
    this.commande_id = data.commande_id || 0;
    this.chemin_pdf = data.chemin_pdf || '';
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.commande = data.commande;
  }

  public getFileName(): string {
    return this.chemin_pdf.split('/').pop() || '';
  }

  public toJSON(): any {
    return {
      id: this.id,
      commande_id: this.commande_id,
      chemin_pdf: this.chemin_pdf,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  public static fromJSON(data: any): Facture {
    const facture = new Facture();
    facture.id = data.id;
    facture.commande_id = data.commande_id;
    facture.chemin_pdf = data.chemin_pdf;
    facture.created_at = data.created_at ? new Date(data.created_at) : undefined;
    facture.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;
    return facture;
  }
}
