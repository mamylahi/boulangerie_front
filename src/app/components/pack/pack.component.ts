import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { Pack } from "../../models/pack.model";
import { PackService } from "../../services/pack.service";
import { Router } from "@angular/router";

@Component({
  selector: 'app-pack',
  templateUrl: './pack.component.html',
  styleUrl: './pack.component.css'
})
export class PackComponent implements OnInit {

  tabPack: Pack[] = [];
  filteredPacks: Pack[] = [];
  searchTerm: string = '';
  isLoading: boolean = false;
  showStats: boolean = false;
  viewMode: 'grid' | 'table' = 'grid';
  stats: any = null;

  form: FormGroup = new FormGroup({
    nom: new FormControl(''),
    description: new FormControl(''),
    prix: new FormControl(''),
    prix_original: new FormControl(''),
    image: new FormControl(''),
  });

  constructor(
    private fb: FormBuilder,
    private packService: PackService,
    private router: Router
  ) {
    this.form = this.fb.group({
      nom: ['', Validators.required],
      description: [''],
      prix: ['', [Validators.required, Validators.min(0.01)]],
      prix_original: ['', [Validators.required, Validators.min(0.01)]],
      image: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.getAll();
    this.loadStats();
  }

  getAll() {
    this.isLoading = true;
    this.packService.getAllPacks().subscribe({
      next: (data: Pack[]) => {
        this.tabPack = data;
        this.filteredPacks = data;
        this.isLoading = false;
        console.log("Packs récupérés:", data);
      },
      error: (error) => {
        console.error("Erreur lors de la récupération des packs:", error);
        this.isLoading = false;
        alert('Erreur lors de la récupération des packs: ' + (error.message || 'Erreur inconnue'));
      }
    });
  }

  delete(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce pack ?')) {
      this.isLoading = true;
      this.packService.deletePack(id).subscribe({
        next: () => {
          this.getAll();
          console.log('Pack supprimé avec succès');
          alert('Pack supprimé avec succès');
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.isLoading = false;
          alert('Erreur lors de la suppression: ' + (error.message || 'Erreur inconnue'));
        }
      });
    }
  }

  duplicatePack(id: number) {
    if (confirm('Voulez-vous dupliquer ce pack ?')) {
      this.isLoading = true;
      this.packService.dupliquerPack(id).subscribe({
        next: (newPack) => {
          console.log('Pack dupliqué avec succès:', newPack);
          alert('Pack dupliqué avec succès');
          this.getAll();
        },
        error: (error) => {
          console.error('Erreur lors de la duplication:', error);
          this.isLoading = false;
          alert('Erreur lors de la duplication: ' + (error.message || 'Erreur inconnue'));
        }
      });
    }
  }

  // Méthode pour charger les statistiques
  loadStats() {
    this.packService.getStatistiquesPacks().subscribe({
      next: (stats) => {
        this.stats = stats;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des statistiques:', error);
      }
    });
  }

  // Méthode pour basculer l'affichage des statistiques
  toggleStats() {
    this.showStats = !this.showStats;
    if (this.showStats && !this.stats) {
      this.loadStats();
    }
  }

  // Méthode pour la recherche
  onSearch() {
    if (!this.searchTerm.trim()) {
      this.filteredPacks = [...this.tabPack];
    } else {
      const searchLower = this.searchTerm.toLowerCase();
      this.filteredPacks = this.tabPack.filter(pack =>
        pack.nom.toLowerCase().includes(searchLower) ||
        (pack.description && pack.description.toLowerCase().includes(searchLower))
      );
    }
  }

  // Méthode pour trier les packs - CORRIGÉE
  onSort(event: Event) {
    const target = event.target as HTMLSelectElement;
    const criteria = target.value;

    switch (criteria) {
      case 'nom':
        this.filteredPacks.sort((a, b) => a.nom.localeCompare(b.nom));
        break;
      case 'prix':
        this.filteredPacks.sort((a, b) => a.prix - b.prix);
        break;
      case 'prix_desc':
        this.filteredPacks.sort((a, b) => b.prix - a.prix);
        break;
      case 'reduction':
        this.filteredPacks.sort((a, b) => b.getPourcentageReduction() - a.getPourcentageReduction());
        break;
      case 'date':
        this.filteredPacks.sort((a, b) => {
          const dateA = a.created_at ? a.created_at.getTime() : 0;
          const dateB = b.created_at ? b.created_at.getTime() : 0;
          return dateB - dateA;
        });
        break;
      default:
        // Ordre original
        this.filteredPacks = [...this.tabPack];
    }
  }

  toggleViewMode() {
    this.viewMode = this.viewMode === 'grid' ? 'table' : 'grid';
  }

  // Méthodes utilitaires pour les templates
  getPackReduction(pack: Pack): number {
    return pack.getReduction();
  }

  getPackReductionPercentage(pack: Pack): number {
    return pack.getPourcentageReduction();
  }

  // Méthode pour obtenir le nombre de produits dans un pack
  getPackProductCount(pack: Pack): number {
    return pack.produits ? pack.produits.length : 0;
  }

  // Méthode pour obtenir la quantité totale de produits dans un pack
  getPackTotalQuantity(pack: Pack): number {
    if (!pack.produits) return 0;
    return pack.produits.reduce((total, produit) => {
      return total + pack.getQuantiteProduit(produit.id!);
    }, 0);
  }

  // Méthode pour exporter les données
  exportData() {
    try {
      const dataStr = JSON.stringify(this.filteredPacks, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

      const exportFileDefaultName = `packs_export_${new Date().toISOString().split('T')[0]}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      alert('Données exportées avec succès');
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      alert('Erreur lors de l\'export des données');
    }
  }

  // Méthode pour réinitialiser les filtres
  resetFilters() {
    this.searchTerm = '';
    this.filteredPacks = [...this.tabPack];

    // Réinitialiser le select de tri
    const sortSelect = document.querySelector('select') as HTMLSelectElement;
    if (sortSelect) {
      sortSelect.value = '';
    }
  }

  // Méthode pour naviguer vers le détail d'un pack
  viewPackDetails(packId: number) {
    this.router.navigate(['/pack', packId]);
  }

  // Méthode pour naviguer vers l'édition
  editPack(packId: number) {
    this.router.navigate(['/AddPack', packId]);
  }

  // Méthode pour naviguer vers l'ajout
  addNewPack() {
    this.router.navigate(['/AddPack']);
  }

  // Méthode pour uploader une image - SUPPRIMÉE car uploadImagePack n'existe pas
  // Cette méthode sera implémentée différemment

  // Méthode pour rafraîchir la liste
  refresh() {
    this.getAll();
    this.loadStats();
  }

  // Méthode pour appliquer une réduction à un pack
  applyDiscount(packId: number) {
    const percentage = prompt('Entrez le pourcentage de réduction (ex: 10 pour 10%):');
    if (percentage && !isNaN(Number(percentage))) {
      const percentageNum = Number(percentage);
      if (percentageNum > 0 && percentageNum <= 100) {
        this.packService.appliquerReduction(packId, percentageNum).subscribe({
          next: (result: any) => {
            console.log('Réduction appliquée:', result);
            alert('Réduction appliquée avec succès');
            this.getAll();
          },
          error: (error: any) => {
            console.error('Erreur lors de l\'application de la réduction:', error);
            alert('Erreur lors de l\'application de la réduction');
          }
        });
      } else {
        alert('Veuillez entrer un pourcentage valide entre 1 et 100');
      }
    }
  }

  // Méthode pour filtrer par fourchette de prix
  filterByPriceRange(minPrice: number, maxPrice: number) {
    this.filteredPacks = this.tabPack.filter(pack =>
      pack.prix >= minPrice && pack.prix <= maxPrice
    );
  }

  // Méthode pour obtenir les packs avec réduction uniquement
  showOnlyDiscounted() {
    this.filteredPacks = this.tabPack.filter(pack => pack.getReduction() > 0);
  }

  // Méthode pour afficher tous les packs
  showAll() {
    this.filteredPacks = [...this.tabPack];
  }
}
