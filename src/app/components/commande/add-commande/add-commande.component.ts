import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";

import { Commande } from "../../../models/commande.model";
import { CommandeService } from "../../../services/commande.service";
import { ProduitService } from "../../../services/produit.service";
import {CommandeStatut, ModePaiement} from "../../../models/user-role.enum";
import {AuthService} from "../../../services/auth.service";
import {ApiResponse} from "../../../services/categorie.service";

@Component({
  selector: 'app-add-commande',
  templateUrl: './add-commande.component.html',
  styleUrls: ['./add-commande.component.css']
})
export class AddCommandeComponent implements OnInit {

  id!: number;
  isEditMode: boolean = false;
  form: FormGroup;
  isLoading: boolean = false;
  submitAttempted: boolean = false;

  // Données pour les listes déroulantes
  produits: any[] = [];
  users: any[] = [];
  statuts = Object.values(CommandeStatut);
  modesPaiement = Object.values(ModePaiement);

  // Données de la commande pour affichage en mode édition
  commandeDetails: Commande | null = null;

  constructor(
    private fb: FormBuilder,
    private commandeService: CommandeService,
    private produitService: ProduitService,
    private userService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    // Initialiser le formulaire différemment selon le mode
    this.form = this.fb.group({});
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get("id");

    if (idParam) {
      this.id = +idParam;
      this.isEditMode = true;
      this.initEditMode();
      this.getById(this.id);
    } else {
      this.isEditMode = false;
      this.initCreateMode();
      this.loadProduits();
      this.loadUsers();
    }
  }

  // Initialiser le formulaire pour le mode création
  initCreateMode(): void {
    this.form = this.fb.group({
      produit_id: ['', Validators.required],
      user_id: ['', Validators.required],
      statut: ['', Validators.required],
      total: ['', [Validators.required, Validators.min(0)]],
      mode_paiement: ['', Validators.required],
    });
  }

  // Initialiser le formulaire pour le mode édition (seulement le statut)
  initEditMode(): void {
    this.form = this.fb.group({
      statut: ['', Validators.required]
    });
  }

  // Getters pour plus de lisibilité
  get produit_id(): AbstractControl { return this.form.get('produit_id')!; }
  get user_id(): AbstractControl { return this.form.get('user_id')!; }
  get statut(): AbstractControl { return this.form.get('statut')!; }
  get total(): AbstractControl { return this.form.get('total')!; }
  get mode_paiement(): AbstractControl { return this.form.get('mode_paiement')!; }

  // Helpers validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || this.submitAttempted) : false;
  }

  // Récupérer une commande par ID
  getById(id: number): void {
    this.isLoading = true;
    this.commandeService.getCommande(id).subscribe({
      next: (commande: Commande) => {
        this.commandeDetails = commande;

        if (this.isEditMode) {
          // En mode édition, seulement patcher le statut
          this.form.patchValue({
            statut: commande.statut
          });
        } else {
          // En mode création, patcher tous les champs
          this.form.patchValue({
            produit_id: commande.produit_id,
            user_id: commande.user_id,
            statut: commande.statut,
            total: commande.total,
            mode_paiement: commande.mode_paiement
          });
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération de la commande:', error);
        this.isLoading = false;
      }
    });
  }

  // Soumission du formulaire
  submitForm(): void {
    this.submitAttempted = true;

    if (this.form.invalid) {
      Object.keys(this.form.controls).forEach(key => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    this.isLoading = true;

    if (this.isEditMode && this.id) {
      this.updateStatutCommande(this.id);
    } else {
      this.addCommande();
    }
  }

  addCommande(): void {
    console.log('Form data:', this.form.value);
    this.commandeService.createCommande(this.form.value).subscribe({
      next: (response: Commande) => {
        console.log('Commande ajoutée avec succès:', response);
        this.router.navigateByUrl("/commande");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de l\'ajout:', error);
        this.isLoading = false;
      }
    });
  }

  // NOUVELLE MÉTHODE : Mise à jour du statut uniquement
  updateStatutCommande(id: number): void {
    const nouveauStatut = this.form.get('statut')?.value;

    this.commandeService.updateStatut(id, nouveauStatut).subscribe({
      next: (response: ApiResponse<any>) => {
        console.log('Statut de commande mis à jour avec succès:', response);
        this.router.navigateByUrl("/commande");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la mise à jour du statut:', error);
        this.isLoading = false;
      }
    });
  }

  // Charger les produits pour le select (seulement en mode création)
  loadProduits(): void {
    this.produitService.getAllProduits().subscribe({
      next: (data: any[]) => this.produits = data,
      error: (err) => console.error("Erreur chargement produits", err)
    });
  }

  // Charger les users pour le select (seulement en mode création)
  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (data: any[]) => this.users = data,
      error: (err) => console.error("Erreur chargement utilisateurs", err)
    });
  }

  cancel(): void {
    this.router.navigateByUrl("/commande");
  }

  resetForm(): void {
    this.form.reset();
    this.submitAttempted = false;
    Object.keys(this.form.controls).forEach(key => {
      this.form.get(key)?.setErrors(null);
    });
  }


  // Méthode utilitaire pour obtenir le nom de l'utilisateur
  getUserNom(): string {
    return this.commandeDetails?.user?.name || this.commandeDetails?.user?.name || 'Utilisateur inconnu';
  }

  // Méthode utilitaire pour formater le prix
  formatPrice(price: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  }
}
