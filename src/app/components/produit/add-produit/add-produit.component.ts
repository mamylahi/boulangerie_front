import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";

import { Produit } from "../../../models/produit.model";
import { ProduitService } from "../../../services/produit.service";
import { CategorieService } from "../../../services/categorie.service";

@Component({
  selector: 'app-add-produit',
  templateUrl: './add-produit.component.html',
  styleUrls: ['./add-produit.component.css']
})
export class AddProduitComponent implements OnInit {

  selectedFile: File | null = null;
  previewUrl: string | null = null;
  id!: number;
  isEditMode: boolean = false;
  form: FormGroup;
  isLoading: boolean = false;
  submitAttempted: boolean = false;

  categories: any[] = []; // Liste des catégories

  constructor(
    private fb: FormBuilder,
    private produitService: ProduitService,
    private categorieService: CategorieService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.form = this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', Validators.required],
      prix: [0, [Validators.required, Validators.min(0.01)]],
      stock: [0, [Validators.required, Validators.min(0)]],
      allergenes: [''],
      categorieId: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadCategories();

    const idParam = this.route.snapshot.paramMap.get("id");
    if (idParam) {
      this.id = +idParam;
      this.isEditMode = true;
      this.getById(this.id);
    }
  }

  // Charger les catégories
  loadCategories(): void {
    this.categorieService.getAllCategories().subscribe({
      next: (data) => this.categories = data,
      error: (err) => console.error("Erreur lors du chargement des catégories:", err)
    });
  }

  // Gestion fichier image
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;

      // Prévisualisation
      const reader = new FileReader();
      reader.onload = e => this.previewUrl = e.target?.result as string;
      reader.readAsDataURL(file);
    }
  }

  // Récupérer produit par ID
  getById(id: number): void {
    this.isLoading = true;
    this.produitService.getProduit(id).subscribe({
      next: (produit: Produit) => {
        this.form.patchValue({
          nom: produit.nom,
          description: produit.description,
          prix: produit.prix,
          stock: produit.stock,
          allergenes: produit.allergenes,
          categorieId: produit.categorie_id
        });
        this.previewUrl = produit.image ? produit.image : null;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération du produit:', error);
        this.isLoading = false;
      }
    });
  }

  // Helpers validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || this.submitAttempted) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.form.get(fieldName);
    if (!field || !field.errors || (!field.touched && !this.submitAttempted)) return '';

    const errors = field.errors;
    if (errors['required']) return `${this.getFieldLabel(fieldName)} est obligatoire.`;
    if (errors['min']) return `${this.getFieldLabel(fieldName)} doit être supérieur ou égal à ${errors['min'].min}.`;
    if (errors['minlength']) return `${this.getFieldLabel(fieldName)} doit contenir au moins ${errors['minlength'].requiredLength} caractères.`;

    return 'Champ invalide.';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      nom: 'Le nom',
      prix: 'Le prix',
      stock: 'Le stock',
      allergenes: 'Les allergènes',
      categorieId: 'La catégorie'
    };
    return labels[fieldName] || 'Le champ';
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
      this.updateProduit(this.id);
    } else {
      this.addProduit();
    }
  }

  // Ajouter un produit
  addProduit(): void {
    const formData = new FormData();
    formData.append('nom', this.form.get('nom')?.value);
    formData.append('description', this.form.get('description')?.value);
    formData.append('prix', this.form.get('prix')?.value);
    formData.append('stock', this.form.get('stock')?.value);
    formData.append('allergenes', this.form.get('allergenes')?.value);
    formData.append('categorie_id', this.form.get('categorieId')?.value);

    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    this.produitService.createProduit(formData).subscribe({
      next: () => {
        this.router.navigateByUrl("/produit");
        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur lors de l'ajout:", error);
        this.isLoading = false;
      }
    });
  }

  // Modifier un produit
  updateProduit(id: number): void {
    const formData = new FormData();
    formData.append('nom', this.form.get('nom')?.value);
    formData.append('description', this.form.get('description')?.value);
    formData.append('prix', this.form.get('prix')?.value);
    formData.append('stock', this.form.get('stock')?.value);
    formData.append('allergenes', this.form.get('allergenes')?.value);
    formData.append('categorie_id', this.form.get('categorieId')?.value);

    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    this.produitService.updateProduit(id, formData).subscribe({
      next: () => {
        this.router.navigateByUrl("/produit");
        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur lors de la modification:", error);
        this.isLoading = false;
      }
    });
  }

  cancel(): void {
    this.router.navigateByUrl("/produit");
  }
}
