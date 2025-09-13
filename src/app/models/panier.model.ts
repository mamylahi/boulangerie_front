// Interface pour un article simple dans le localStorage
export interface ArticlePanierLocal {
  produit_id: number;
  quantite: number;
}

// Interface pour un article avec tous les détails (retourné par l'API)
export interface ArticlePanierComplet {
  produit_id: number;
  nom: string;
  description?: string;
  prix_unitaire: number;
  quantite: number;
  sous_total: number;
  image?: string;
  disponible: boolean;
  statut?: string;
}

// Interface pour la réponse complète du panier
export interface PanierDetailsResponse {
  articles: ArticlePanierComplet[];
  nombre_articles: number;
  articles_valides: number;
  total_general: number;
}

// Interface pour vérifier la disponibilité d'un produit
export interface DisponibiliteProduit {
  produit_id: number;
  nom: string;
  prix: number;
  disponible: boolean;
  statut: string;
  quantite_demandee: number;
  sous_total: number;
}

// Interface pour les modes de paiement
export interface ModePaiement {
  value: string;
  label: string;
  icon: string;
}

// Interface pour la finalisation de commande
export interface FinalisationCommande {
  commandes: CommandeCreee[];
  total_general: number;
  nombre_commandes: number;
  user_id: number;
  mode_paiement: string;
}

export interface CommandeCreee {
  commande_id: number;
  produit_id: number;
  nom_produit: string;
  quantite: number;
  prix_unitaire: number;
  sous_total: number;
  statut: string;
}

// Interface pour les statistiques du panier
export interface StatistiquesPanier {
  nombre_total_articles: number;
  nombre_produits_differents: number;
  prix_moyen: number;
  article_plus_cher: {
    nom: string;
    prix: number;
  } | null;
  article_moins_cher: {
    nom: string;
    prix: number;
  } | null;
  total_general: number;
}

// Interface pour la réponse API générique
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: any;
}

// Alias pour compatibilité avec le code existant
export interface ArticlePanier extends ArticlePanierComplet {}
export interface PanierDetails extends PanierDetailsResponse {}

// Énumérations pour les types
export enum StatutProduit {
  DISPONIBLE = 'disponible',
  RUPTURE_STOCK = 'rupture_stock',
  INDISPONIBLE = 'indisponible'
}

export enum ModePaiementEnum {
  ESPECES = 'especes',
  CARTE = 'carte',
  MOBILE_MONEY = 'mobile_money',
  VIREMENT = 'virement',
  LIVRAISON = 'LIVRAISON',
  EN_LIGNE = 'EN_LIGNE'
}

export enum StatutCommande {
  EN_ATTENTE = 'en_attente',
  EN_PREPARATION = 'EN_PREPARATION',
  PRETE = 'PRETE',
  EN_LIVRAISON = 'EN_LIVRAISON',
  LIVREE = 'LIVREE',
  ANNULEE = 'annulee'
}

// Classe utilitaire pour le panier
export class PanierUtils {
  /**
   * Calcule le sous-total d'un article
   */
  static calculerSousTotal(prix: number, quantite: number): number {
    return prix * quantite;
  }

  /**
   * Formate un prix en FCFA
   */
  static formaterPrix(prix: number): string {
    return `${prix.toLocaleString('fr-FR')} FCFA`;
  }

  /**
   * Valide une quantité
   */
  static validerQuantite(quantite: number): boolean {
    return Number.isInteger(quantite) && quantite > 0 && quantite <= 99;
  }

  /**
   * Valide un ID de produit
   */
  static validerProduitId(produitId: number): boolean {
    return Number.isInteger(produitId) && produitId > 0;
  }

  /**
   * Convertit un mode de paiement frontend vers backend
   */
  static convertirModePaiement(modeFrontend: string): string {
    const conversion: { [key: string]: string } = {
      'LIVRAISON': 'especes',
      'EN_LIGNE': 'carte',
      'especes': 'especes',
      'carte': 'carte',
      'mobile_money': 'mobile_money',
      'virement': 'virement'
    };
    return conversion[modeFrontend] || 'especes';
  }

  /**
   * Génère un ID unique pour le localStorage
   */
  static genererIdUnique(): string {
    return `panier_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Vérifie si un panier est valide
   */
  static estPanierValide(articles: ArticlePanierLocal[]): boolean {
    if (!Array.isArray(articles) || articles.length === 0) {
      return false;
    }

    return articles.every(article =>
      this.validerProduitId(article.produit_id) &&
      this.validerQuantite(article.quantite)
    );
  }

  /**
   * Nettoie un panier des doublons
   */
  static nettoyerPanier(articles: ArticlePanierLocal[]): ArticlePanierLocal[] {
    const panierNettoye = new Map<number, ArticlePanierLocal>();

    articles.forEach(article => {
      if (this.validerProduitId(article.produit_id) && this.validerQuantite(article.quantite)) {
        const existing = panierNettoye.get(article.produit_id);
        if (existing) {
          existing.quantite += article.quantite;
          // Limiter la quantité maximale
          existing.quantite = Math.min(existing.quantite, 99);
        } else {
          panierNettoye.set(article.produit_id, { ...article });
        }
      }
    });

    return Array.from(panierNettoye.values());
  }

  /**
   * Calcule le nombre total d'articles
   */
  static calculerNombreTotalArticles(articles: ArticlePanierLocal[]): number {
    return articles.reduce((total, article) => total + article.quantite, 0);
  }

  /**
   * Trouve un article dans le panier
   */
  static trouverArticle(articles: ArticlePanierLocal[], produitId: number): ArticlePanierLocal | undefined {
    return articles.find(article => article.produit_id === produitId);
  }

  /**
   * Vérifie si tous les articles sont disponibles
   */
  static tousArticlesDisponibles(articles: ArticlePanierComplet[]): boolean {
    return articles.every(article => article.disponible === true);
  }

  /**
   * Filtre les articles disponibles
   */
  static filtrerArticlesDisponibles(articles: ArticlePanierComplet[]): ArticlePanierComplet[] {
    return articles.filter(article => article.disponible === true);
  }

  /**
   * Filtre les articles indisponibles
   */
  static filtrerArticlesIndisponibles(articles: ArticlePanierComplet[]): ArticlePanierComplet[] {
    return articles.filter(article => article.disponible === false);
  }

  /**
   * Calcule le total des articles disponibles
   */
  static calculerTotalDisponibles(articles: ArticlePanierComplet[]): number {
    return articles
      .filter(article => article.disponible)
      .reduce((total, article) => total + article.sous_total, 0);
  }

  /**
   * Crée un résumé du panier
   */
  static creerResumePanier(details: PanierDetailsResponse): string {
    const nbArticles = details.nombre_articles;
    const total = details.total_general;
    const valides = details.articles_valides;

    return `${nbArticles} produit(s), ${valides} disponible(s), Total: ${this.formaterPrix(total)}`;
  }

  /**
   * Valide les données avant envoi à l'API
   */
  static validerDonneesAPI(articles: ArticlePanierLocal[]): { valide: boolean; erreurs: string[] } {
    const erreurs: string[] = [];

    if (!Array.isArray(articles)) {
      erreurs.push('Les articles doivent être un tableau');
      return { valide: false, erreurs };
    }

    if (articles.length === 0) {
      erreurs.push('Le panier ne peut pas être vide');
      return { valide: false, erreurs };
    }

    articles.forEach((article, index) => {
      if (!this.validerProduitId(article.produit_id)) {
        erreurs.push(`ID produit invalide à l'index ${index}`);
      }
      if (!this.validerQuantite(article.quantite)) {
        erreurs.push(`Quantité invalide à l'index ${index}`);
      }
    });

    return { valide: erreurs.length === 0, erreurs };
  }
}
