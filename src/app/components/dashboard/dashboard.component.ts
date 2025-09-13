import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PackService } from '../../services/pack.service';
import { ProduitService } from '../../services/produit.service';
import { CommandeService } from '../../services/commande.service';
import { PromotionService } from '../../services/promotion.service';
import { User } from '../../models/user.model';
import { UserRole } from '../../models/user-role.enum';
import { Pack } from '../../models/pack.model';
import { Produit } from '../../models/produit.model';
import { Commande } from '../../models/commande.model';
import { Promotion } from '../../models/promotion.model';

interface StatistiquesGenerales {
  totalProduits: number;
  totalCommandes: number;
  totalPacks: number;
  totalPromotions: number;
  chiffreAffaires: number;
  commandesAujourdhui: number;
  commandesEnCours: number;
  commandesLivrees: number;
  moyenneCommandeParJour: number;
  produitsPlusVendus: any[];
  evolutionVentes: any[];
  ventesParMois: any[];
}

interface StatistiquesClient {
  mesCommandes: number;
  commandesEnCours: number;
  commandesLivrees: number;
  totalDepense: number;
  derniereCommande?: Commande;
  promotionsActives: Promotion[];
  produitsRecommandes: Produit[];
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  currentUser: User | null = null;
  userRole = UserRole;

  // États de chargement
  isLoading = false;
  isLoadingStats = false;
  isLoadingProduits = false;

  // Données pour admin/employé
  statistiquesGenerales: StatistiquesGenerales = {
    totalProduits: 0,
    totalCommandes: 0,
    totalPacks: 0,
    totalPromotions: 0,
    chiffreAffaires: 0,
    commandesAujourdhui: 0,
    commandesEnCours: 0,
    commandesLivrees: 0,
    moyenneCommandeParJour: 0,
    produitsPlusVendus: [],
    evolutionVentes: [],
    ventesParMois: []
  };

  // Données pour client
  statistiquesClient: StatistiquesClient = {
    mesCommandes: 0,
    commandesEnCours: 0,
    commandesLivrees: 0,
    totalDepense: 0,
    promotionsActives: [],
    produitsRecommandes: []
  };

  // Données communes
  produits: Produit[] = [];
  packs: Pack[] = [];
  promotionsActives: Promotion[] = [];

  // Pagination et filtres pour les produits (client)
  produitsAffiches: Produit[] = [];
  currentPage = 1;
  itemsPerPage = 12;
  totalPages = 0;
  searchTerm = '';
  selectedCategorie = '';
  categories: any[] = [];

  // Filtres de prix
  prixMin = 0;
  prixMax = 1000;
  showPriceFilter = false;

  constructor(
    private authService: AuthService,
    private packService: PackService,
    private produitService: ProduitService,
    private commandeService: CommandeService,
    private promotionService: PromotionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.loadDashboardData();
      }
    });
  }

  loadDashboardData(): void {
    if (!this.currentUser) return;

    this.isLoading = true;

    if (this.isClient()) {
      this.loadClientData();
    } else {
      this.loadAdminEmployeData();
    }
  }

  // Méthodes de vérification des rôles
  isAdmin(): boolean {
    return this.currentUser?.role === UserRole.ADMIN;
  }

  isEmploye(): boolean {
    return this.currentUser?.role === UserRole.EMPLOYE;
  }

  isClient(): boolean {
    return this.currentUser?.role === UserRole.CLIENT;
  }

  canViewStats(): boolean {
    return this.isAdmin() || this.isEmploye();
  }

  // Chargement des données pour client
  loadClientData(): void {
    Promise.all([
      this.loadProduitsForClient(),
      this.loadPacksForClient(),
      this.loadPromotionsActives(),
      this.loadStatistiquesClient()
    ]).finally(() => {
      this.isLoading = false;
    });
  }

  async loadProduitsForClient(): Promise<void> {
    try {
      this.isLoadingProduits = true;
      this.produits = await this.produitService.getAllProduits().toPromise() || [];
      this.filtrerEtPaginerProduits();

      // Extraire les catégories uniques
      const categoriesUniques = [...new Set(this.produits.map(p => p.categorie?.nom).filter(Boolean))];
      this.categories = categoriesUniques.map(nom => ({ nom }));

    } catch (error) {
      console.error('Erreur chargement produits:', error);
    } finally {
      this.isLoadingProduits = false;
    }
  }

  async loadPacksForClient(): Promise<void> {
    try {
      this.packs = await this.packService.getAllPacks().toPromise() || [];
    } catch (error) {
      console.error('Erreur chargement packs:', error);
    }
  }

  async loadPromotionsActives(): Promise<void> {
    try {
      this.promotionsActives = await this.promotionService.getPromotionsActives().toPromise() || [];
    } catch (error) {
      console.error('Erreur chargement promotions:', error);
    }
  }

  async loadStatistiquesClient(): Promise<void> {
    if (!this.currentUser?.id) return;

    try {
      const commandes = await this.commandeService.getCommandesUtilisateur(this.currentUser.id).toPromise() || [];

      this.statistiquesClient = {
        mesCommandes: commandes.length,
        commandesEnCours: commandes.filter(c => ['EN_PREPARATION', 'PRETE', 'EN_LIVRAISON'].includes(c.statut)).length,
        commandesLivrees: commandes.filter(c => c.statut === 'LIVREE').length,
        totalDepense: commandes.reduce((total, c) => total + c.total, 0),
        derniereCommande: commandes.sort((a, b) =>
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        )[0],
        promotionsActives: this.promotionsActives,
        produitsRecommandes: this.produits.slice(0, 6) // Recommandations simples
      };
    } catch (error) {
      console.error('Erreur chargement statistiques client:', error);
    }
  }

  // Chargement des données pour admin/employé
  loadAdminEmployeData(): void {
    this.isLoadingStats = true;

    Promise.all([
      this.loadStatistiquesGenerales(),
      this.loadPromotionsActives()
    ]).finally(() => {
      this.isLoadingStats = false;
      this.isLoading = false;
    });
  }

  async loadStatistiquesGenerales(): Promise<void> {
    try {
      const [produits, commandes, packs, promotions] = await Promise.all([
        this.produitService.getAllProduits().toPromise(),
        this.commandeService.getAllCommandes().toPromise(),
        this.packService.getAllPacks().toPromise(),
        this.promotionService.getAllPromotions().toPromise()
      ]);

      const aujourdhui = new Date();
      aujourdhui.setHours(0, 0, 0, 0);

      const commandesAujourdhui = commandes?.filter(c => {
        const dateCommande = new Date(c.created_at || 0);
        dateCommande.setHours(0, 0, 0, 0);
        return dateCommande.getTime() === aujourdhui.getTime();
      }) || [];

      this.statistiquesGenerales = {
        totalProduits: produits?.length || 0,
        totalCommandes: commandes?.length || 0,
        totalPacks: packs?.length || 0,
        totalPromotions: promotions?.length || 0,
        chiffreAffaires: commandes?.reduce((total, c) => total + c.total, 0) || 0,
        commandesAujourdhui: commandesAujourdhui.length,
        commandesEnCours: commandes?.filter(c => ['EN_PREPARATION', 'PRETE', 'EN_LIVRAISON'].includes(c.statut)).length || 0,
        commandesLivrees: commandes?.filter(c => c.statut === 'LIVREE').length || 0,
        moyenneCommandeParJour: this.calculerMoyenneCommandesParJour(commandes || []),
        produitsPlusVendus: this.calculerProduitsPlusVendus(commandes || []),
        evolutionVentes: this.calculerEvolutionVentes(commandes || []),
        ventesParMois: this.calculerVentesParMois(commandes || [])
      };
    } catch (error) {
      console.error('Erreur chargement statistiques générales:', error);
    }
  }

  // Méthodes de calcul des statistiques
  private calculerMoyenneCommandesParJour(commandes: Commande[]): number {
    if (commandes.length === 0) return 0;

    const dates = commandes.map(c => {
      const date = new Date(c.created_at || 0);
      return date.toDateString();
    });

    const joursUniques = [...new Set(dates)].length;
    return joursUniques > 0 ? Math.round(commandes.length / joursUniques * 100) / 100 : 0;
  }

  private calculerProduitsPlusVendus(commandes: Commande[]): any[] {
    const ventesParProduit: { [key: string]: { produit: any, quantite: number, revenus: number } } = {};

    commandes.forEach(commande => {
      if (commande.produits) {
        commande.produits.forEach(cp => {
          const produitId = cp.produit_id.toString();
          if (!ventesParProduit[produitId]) {
            ventesParProduit[produitId] = {
              produit: cp.produit,
              quantite: 0,
              revenus: 0
            };
          }
          ventesParProduit[produitId].quantite += cp.quantite;
          ventesParProduit[produitId].revenus += cp.quantite * cp.prix_unitaire;
        });
      }
    });

    return Object.values(ventesParProduit)
      .sort((a, b) => b.quantite - a.quantite)
      .slice(0, 5);
  }

  private calculerEvolutionVentes(commandes: Commande[]): any[] {
    const derniers7Jours = [];
    const aujourdhui = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(aujourdhui);
      date.setDate(date.getDate() - i);

      const commandesDuJour = commandes.filter(c => {
        const dateCommande = new Date(c.created_at || 0);
        return dateCommande.toDateString() === date.toDateString();
      });

      derniers7Jours.push({
        date: date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        commandes: commandesDuJour.length,
        revenus: commandesDuJour.reduce((total, c) => total + c.total, 0)
      });
    }

    return derniers7Jours;
  }

  private calculerVentesParMois(commandes: Commande[]): any[] {
    const derniers6Mois = [];
    const aujourdhui = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - i, 1);

      const commandesDuMois = commandes.filter(c => {
        const dateCommande = new Date(c.created_at || 0);
        return dateCommande.getMonth() === date.getMonth() &&
          dateCommande.getFullYear() === date.getFullYear();
      });

      derniers6Mois.push({
        mois: date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
        commandes: commandesDuMois.length,
        revenus: commandesDuMois.reduce((total, c) => total + c.total, 0)
      });
    }

    return derniers6Mois;
  }

  // Méthodes pour la gestion des produits côté client
  filtrerEtPaginerProduits(): void {
    let produitsFiltres = [...this.produits];

    // Filtre par recherche
    if (this.searchTerm) {
      const terme = this.searchTerm.toLowerCase();
      produitsFiltres = produitsFiltres.filter(p =>
        p.nom.toLowerCase().includes(terme) ||
        (p.description && p.description.toLowerCase().includes(terme))
      );
    }

    // Filtre par catégorie
    if (this.selectedCategorie) {
      produitsFiltres = produitsFiltres.filter(p =>
        p.categorie?.nom === this.selectedCategorie
      );
    }

    // Filtre par prix
    produitsFiltres = produitsFiltres.filter(p =>
      p.prix >= this.prixMin && p.prix <= this.prixMax
    );

    // Pagination
    this.totalPages = Math.ceil(produitsFiltres.length / this.itemsPerPage);
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.produitsAffiches = produitsFiltres.slice(startIndex, endIndex);
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.filtrerEtPaginerProduits();
  }

  onCategorieChange(): void {
    this.currentPage = 1;
    this.filtrerEtPaginerProduits();
  }

  onPriceFilterChange(): void {
    this.currentPage = 1;
    this.filtrerEtPaginerProduits();
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.filtrerEtPaginerProduits();
    }
  }

  getPages(): number[] {
    const pages = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  // Actions produits
  ajouterAuPanier(produit: Produit): void {
    // Simulation d'ajout au panier
    console.log('Ajout au panier:', produit);
    // Ici vous pourriez implémenter la logique d'ajout au panier
    alert(`${produit.nom} ajouté au panier !`);
  }

  voirDetailsProduit(produit: Produit): void {
    this.router.navigate(['/produit', produit.id]);
  }

  // Actions navigation
  navigateToCommandes(): void {
    this.router.navigate(['/commandes']);
  }

  navigateToPromotions(): void {
    this.router.navigate(['/promotions']);
  }

  navigateToPacks(): void {
    this.router.navigate(['/pack']);
  }

  navigateToProduits(): void {
    this.router.navigate(['/produit']);
  }

  // Méthodes utilitaires
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  }

  formatDate(date: Date | string | undefined): string {
    if (!date) return 'Jamais';
    return new Date(date).toLocaleDateString('fr-FR');
  }

  getPourcentageEvolution(): number {
    const evolution = this.statistiquesGenerales.evolutionVentes;
    if (evolution.length < 2) return 0;

    const avant = evolution[evolution.length - 2].revenus;
    const maintenant = evolution[evolution.length - 1].revenus;

    if (avant === 0) return maintenant > 0 ? 100 : 0;
    return Math.round(((maintenant - avant) / avant) * 100);
  }

  refresh(): void {
    this.loadDashboardData();
  }

  togglePriceFilter(): void {
    this.showPriceFilter = !this.showPriceFilter;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedCategorie = '';
    this.prixMin = 0;
    this.prixMax = 1000;
    this.currentPage = 1;
    this.filtrerEtPaginerProduits();
  }

  protected readonly Math = Math;
}
