import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { Produit } from "../../models/produit.model";
import { Pack } from "../../models/pack.model";
import { ProduitService } from "../../services/produit.service";
import { PackService } from "../../services/pack.service";
import { AuthService } from "../../services/auth.service";
import { PanierService } from "../../services/panier.service";
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-produit',
  templateUrl: './produit.component.html',
  styleUrl: './produit.component.css'
})
export class ProduitComponent implements OnInit {

  tabProduit: Produit[] = [];
  tabPack: Pack[] = [];
  isLoading: boolean = false;
  activeTab: 'produits' | 'packs' | 'tous' = 'tous';

  form: FormGroup = new FormGroup({
    nom: new FormControl(''),
    description: new FormControl(''),
    prix: new FormControl(''),
    stock: new FormControl(''),
    image: new FormControl(''),
    allergenes: new FormControl(''),
    categorie_id: new FormControl(''),
  });

  constructor(
    private fb: FormBuilder,
    private produitService: ProduitService,
    private packService: PackService,
    private router: Router,
    private authService: AuthService,
    private panierService: PanierService
  ) {
    this.form = this.fb.group({
      nom: ['', Validators.required],
      description: [''],
      prix: ['', Validators.required],
      stock: [0, Validators.required],
      image: [''],
      allergenes: [''],
      categorie_id: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData() {
    this.isLoading = true;

    // Charger produits et packs en parallèle
    forkJoin({
      produits: this.produitService.getAllProduits(),
      packs: this.packService.getAllPacks()
    }).subscribe({
      next: (data) => {
        this.tabProduit = data.produits;
        this.tabPack = data.packs;
        this.isLoading = false;
        console.log("Produits:", this.tabProduit);
        console.log("Packs:", this.tabPack);
      },
      error: (error) => {
        console.error("Erreur lors du chargement:", error);
        this.isLoading = false;
        alert('Erreur lors du chargement des données');
      }
    });
  }

  getAll() {
    this.loadAllData();
  }

  delete(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      this.produitService.delIndex(id).subscribe(
        () => {
          this.loadAllData();
          console.log('Produit supprimé avec succès');
        },
        (error) => {
          console.log('Erreur lors de la suppression:', error);
        }
      );
    }
  }

  deletePack(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce pack ?')) {
      this.packService.deletePack(id).subscribe(
        () => {
          this.loadAllData();
          console.log('Pack supprimé avec succès');
        },
        (error) => {
          console.log('Erreur lors de la suppression:', error);
        }
      );
    }
  }

  // Méthodes pour vérifier les permissions
  canManageProducts(): boolean {
    return this.authService.canManageProducts();
  }

  isClient(): boolean {
    return this.authService.isClient();
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  isEmploye(): boolean {
    return this.authService.isEmploye();
  }

  // Méthodes pour gérer les onglets
  setActiveTab(tab: 'produits' | 'packs' | 'tous') {
    this.activeTab = tab;
  }

  // Méthodes pour ajouter au panier
  addToCart(produit: Produit) {
    try {
      this.panierService.ajouterArticle(produit);
      alert(`${produit.nom} ajouté au panier !`);
    } catch (error) {
      console.error('Erreur lors de l\'ajout au panier:', error);
      alert('Erreur lors de l\'ajout au panier');
    }
  }

  addPackToCart(pack: Pack) {
    try {
      // Ajouter chaque produit du pack au panier avec la quantité appropriée
      if (pack.produits && pack.produits.length > 0) {
        let totalAdded = 0;
        pack.produits.forEach(produit => {
          const quantite = pack.getQuantiteProduit(produit.id!);
          for (let i = 0; i < quantite; i++) {
            this.panierService.ajouterArticle(produit);
            totalAdded++;
          }
        });
        alert(`Pack "${pack.nom}" ajouté au panier (${totalAdded} article(s)) !`);
      } else {
        alert('Ce pack ne contient aucun produit');
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout du pack au panier:', error);
      alert('Erreur lors de l\'ajout du pack au panier');
    }
  }

  // Méthodes utilitaires pour les packs
  getPackProductCount(pack: Pack): number {
    return pack.produits ? pack.produits.length : 0;
  }

  getPackTotalQuantity(pack: Pack): number {
    if (!pack.produits) return 0;
    return pack.produits.reduce((total, produit) => {
      return total + pack.getQuantiteProduit(produit.id!);
    }, 0);
  }

  getPackReduction(pack: Pack): number {
    return pack.getReduction();
  }

  getPackReductionPercentage(pack: Pack): number {
    return pack.getPourcentageReduction();
  }

  // Vérifier si un pack est disponible (tous les produits en stock)
  isPackAvailable(pack: Pack): boolean {
    if (!pack.produits || pack.produits.length === 0) return false;

    return pack.produits.every(produit => {
      const quantiteRequise = pack.getQuantiteProduit(produit.id!);
      return produit.stock >= quantiteRequise;
    });
  }

  // Naviguer vers la modification des packs
  editPack(packId: number) {
    this.router.navigate(['/AddPack', packId]);
  }

  // Naviguer vers l'ajout d'un pack
  addNewPack() {
    this.router.navigate(['/AddPack']);
  }
}
