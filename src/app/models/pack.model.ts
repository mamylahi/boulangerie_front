import { Produit } from './produit.model';

export class Pack {
  public id?: number;
  public nom: string;
  public description?: string;
  public prix: number;
  public prix_original: number;
  public image: string;
  public created_at?: Date;
  public updated_at?: Date;
  public produits?: Produit[];

  constructor(data: Partial<Pack> = {}) {
    this.id = data.id;
    this.nom = data.nom || '';
    this.description = data.description;
    this.prix = data.prix || 0;
    this.prix_original = data.prix_original || 0;
    this.image = data.image || '';
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.produits = data.produits || [];
  }

  public getReduction(): number {
    return this.prix_original - this.prix;
  }

  public getPourcentageReduction(): number {
    if (this.prix_original === 0) return 0;
    return Math.round(((this.prix_original - this.prix) / this.prix_original) * 100 * 100) / 100;
  }

  /**
   * Obtenir la quantité d'un produit spécifique dans le pack
   */
  public getQuantiteProduit(produitId: number): number {
    if (this.produits) {
      const produit = this.produits.find(p => p.id === produitId);
      // Si le produit a une propriété pivot avec quantité
      return (produit as any)?.pivot?.quantite || 1;
    }
    return 0;
  }

  /**
   * Calculer le prix total des produits individuels avec leurs quantités
   */
  public getPrixTotalProduits(): number {
    if (!this.produits) return 0;

    return this.produits.reduce((total, produit) => {
      const quantite = produit.id ? this.getQuantiteProduit(produit.id) : 1;
      return total + (produit.prix * quantite);
    }, 0);
  }

  /**
   * Obtenir le nombre total d'articles dans le pack
   */
  public getQuantiteTotale(): number {
    if (!this.produits) return 0;

    return this.produits.reduce((total, produit) => {
      const quantite = produit.id ? this.getQuantiteProduit(produit.id) : 1;
      return total + quantite;
    }, 0);
  }

  /**
   * Vérifier si le pack contient un produit spécifique
   */
  public contientProduit(produitId: number): boolean {
    if (!this.produits) return false;
    return this.produits.some(p => p.id === produitId);
  }

  /**
   * Obtenir l'économie réalisée par rapport aux produits individuels
   */
  public getEconomieParRapportAuxProduits(): number {
    const prixTotalProduits = this.getPrixTotalProduits();
    return prixTotalProduits - this.prix;
  }

  /**
   * Obtenir le pourcentage d'économie par rapport aux produits individuels
   */
  public getPourcentageEconomieParRapportAuxProduits(): number {
    const prixTotalProduits = this.getPrixTotalProduits();
    if (prixTotalProduits === 0) return 0;

    const economie = this.getEconomieParRapportAuxProduits();
    return Math.round((economie / prixTotalProduits) * 100 * 100) / 100;
  }

  /**
   * Vérifier si le pack est avantageux (moins cher que les produits individuels)
   */
  public estAvantageux(): boolean {
    return this.getEconomieParRapportAuxProduits() > 0;
  }

  public toJSON(): any {
    return {
      id: this.id,
      nom: this.nom,
      description: this.description,
      prix: this.prix,
      prix_original: this.prix_original,
      image: this.image,
      created_at: this.created_at,
      updated_at: this.updated_at,
      // Envoyer les produits avec leurs quantités au format attendu par le backend
      produits: this.produits?.map(p => ({
        id: p.id,
        quantite: this.getQuantiteProduit(p.id!)
      })).filter(p => p.id)
    };
  }

  /**
   * Préparer les données pour l'envoi au backend (FormData)
   */
  public toFormData(): FormData {
    const formData = new FormData();

    formData.append('nom', this.nom);
    formData.append('description', this.description || '');
    formData.append('prix', this.prix.toString());
    formData.append('prix_original', this.prix_original.toString());
    formData.append('image', this.image);

    // Ajouter les produits avec leurs quantités
    if (this.produits && this.produits.length > 0) {
      const produitsData = this.produits.map(p => ({
        id: p.id,
        quantite: this.getQuantiteProduit(p.id!)
      })).filter(p => p.id);

      formData.append('produits', JSON.stringify(produitsData));
    }

    return formData;
  }

  public static fromJSON(data: any): Pack {
    const pack = new Pack();
    pack.id = data.id;
    pack.nom = data.nom;
    pack.description = data.description;
    pack.prix = parseFloat(data.prix);
    pack.prix_original = parseFloat(data.prix_original);
    pack.image = data.image;
    pack.created_at = data.created_at ? new Date(data.created_at) : undefined;
    pack.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;

    // Mapper les produits s'ils sont présents
    if (data.produits && Array.isArray(data.produits)) {
      pack.produits = data.produits.map((produitData: any) => {
        // Créer le produit depuis les données
        const produit = Produit.fromJSON(produitData);
        // Préserver les données pivot si elles existent
        if (produitData.pivot) {
          (produit as any).pivot = produitData.pivot;
        }
        return produit;
      });
    }

    return pack;
  }

  /**
   * Créer un pack depuis des données de formulaire Angular
   */
  public static fromFormData(formData: any): Pack {
    const pack = new Pack();
    pack.nom = formData.nom;
    pack.description = formData.description;
    pack.prix = parseFloat(formData.prix);
    pack.prix_original = parseFloat(formData.prix_original);
    pack.image = formData.image;

    // Mapper les produits depuis le FormArray
    if (formData.produits && Array.isArray(formData.produits)) {
      pack.produits = formData.produits
        .filter((p: any) => p.id && p.quantite > 0)
        .map((p: any) => {
          const produit = new Produit();
          produit.id = p.id;
          (produit as any).pivot = { quantite: p.quantite };
          return produit;
        });
    }

    return pack;
  }

  /**
   * Valider les données du pack
   */
  public valider(): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!this.nom || this.nom.trim().length < 3) {
      erreurs.push('Le nom du pack doit contenir au moins 3 caractères');
    }

    if (this.prix <= 0) {
      erreurs.push('Le prix doit être supérieur à 0');
    }

    if (this.prix_original <= 0) {
      erreurs.push('Le prix original doit être supérieur à 0');
    }

    if (this.prix > this.prix_original) {
      erreurs.push('Le prix de vente ne peut pas être supérieur au prix original');
    }

    if (!this.image || this.image.trim().length === 0) {
      erreurs.push('Une image est requise');
    }

    if (!this.produits || this.produits.length === 0) {
      erreurs.push('Au moins un produit doit être ajouté au pack');
    }

    // Vérifier les quantités des produits
    if (this.produits) {
      this.produits.forEach((produit, index) => {
        const quantite = this.getQuantiteProduit(produit.id!);
        if (quantite <= 0) {
          erreurs.push(`La quantité du produit ${index + 1} doit être supérieure à 0`);
        }
        if (quantite > 999) {
          erreurs.push(`La quantité du produit ${index + 1} ne peut pas dépasser 999`);
        }
      });

      // Vérifier les doublons
      const produitIds = this.produits.map(p => p.id).filter(id => id);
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

  /**
   * Cloner le pack avec un nouveau nom
   */
  public cloner(nouveauNom?: string): Pack {
    const packClone = new Pack();
    packClone.nom = nouveauNom || `${this.nom} (Copie)`;
    packClone.description = this.description;
    packClone.prix = this.prix;
    packClone.prix_original = this.prix_original;
    packClone.image = this.image;

    if (this.produits) {
      packClone.produits = this.produits.map(produit => {
        const produitClone = new Produit();
        produitClone.id = produit.id;
        produitClone.nom = produit.nom;
        produitClone.prix = produit.prix;
        (produitClone as any).pivot = { quantite: this.getQuantiteProduit(produit.id!) };
        return produitClone;
      });
    }

    return packClone;
  }

  /**
   * Comparer avec un autre pack
   */
  public comparerAvec(autrePack: Pack): {
    memeNom: boolean;
    memePrix: boolean;
    memesProduits: boolean;
    economieSuperieure: boolean;
  } {
    const memesProduits = this.produits?.length === autrePack.produits?.length &&
      this.produits?.every(p =>
        autrePack.produits?.some(ap =>
          ap.id === p.id &&
          autrePack.getQuantiteProduit(ap.id!) === this.getQuantiteProduit(p.id!)
        )
      ) || false;

    return {
      memeNom: this.nom === autrePack.nom,
      memePrix: this.prix === autrePack.prix,
      memesProduits: memesProduits,
      economieSuperieure: this.getEconomieParRapportAuxProduits() > autrePack.getEconomieParRapportAuxProduits()
    };
  }

  /**
   * Obtenir un résumé du pack
   */
  public getResume(): string {
    const nbProduits = this.produits?.length || 0;
    const quantiteTotale = this.getQuantiteTotale();
    const economie = this.getEconomieParRapportAuxProduits();

    let resume = `Pack "${this.nom}" - ${nbProduits} produit(s) différent(s), ${quantiteTotale} article(s) au total`;

    if (economie > 0) {
      resume += `, économie de ${economie.toFixed(2)}€ par rapport aux prix individuels`;
    } else if (economie < 0) {
      resume += `, surcoût de ${Math.abs(economie).toFixed(2)}€ par rapport aux prix individuels`;
    }

    return resume;
  }

  /**
   * Convertir en données prêtes pour l'API
   */
  public toApiData(): any {
    return {
      nom: this.nom,
      description: this.description,
      prix: this.prix,
      prix_original: this.prix_original,
      image: this.image,
      produits: this.produits?.map(p => ({
        id: p.id,
        quantite: this.getQuantiteProduit(p.id!)
      })).filter(p => p.id && p.quantite > 0) || []
    };
  }
}
