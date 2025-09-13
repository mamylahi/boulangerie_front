import { Component, OnInit } from '@angular/core';
import {AbstractControl, FormArray, FormBuilder, FormGroup, Validators} from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";

import { Pack } from "../../../models/pack.model";
import { Produit } from "../../../models/produit.model";
import { PackService } from "../../../services/pack.service";
import { ProduitService } from "../../../services/produit.service";

@Component({
  selector: 'app-add-pack',
  templateUrl: './add-pack.component.html',
  styleUrls: ['./add-pack.component.css']
})
export class AddPackComponent implements OnInit {

  id!: number;
  isEditMode: boolean = false;
  form: FormGroup;
  isLoading: boolean = false;
  submitAttempted: boolean = false;
  imagePreviewError: boolean = false;

  // Gestion upload image
  imageFile: File | null = null;
  imagePreview: string | ArrayBuffer | null = null;

  // Gestion des produits
  produitsDisponibles: Produit[] = [];
  isLoadingProduits: boolean = false;

  constructor(
    private fb: FormBuilder,
    private packService: PackService,
    private produitService: ProduitService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.form = this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      prix: ['', [Validators.required, Validators.min(0.01)]],
      prix_original: ['', [Validators.required, Validators.min(0.01)]],
      image: ['', Validators.required],
      produits: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.loadProduits();

    const idParam = this.route.snapshot.paramMap.get("id");
    if (idParam) {
      this.id = +idParam;
      this.isEditMode = true;
      // En mode édition, l'image n'est pas obligatoire
      this.form.get('image')?.clearValidators();
      this.form.get('image')?.updateValueAndValidity();
      this.getById(this.id);
    }
  }

  // Getter pour le FormArray des produits
  get produitsFormArray(): FormArray {
    return this.form.get('produits') as FormArray;
  }

  // Getters pour le template
  get nom(): AbstractControl { return this.form.get('nom')!; }
  get description(): AbstractControl { return this.form.get('description')!; }
  get prix(): AbstractControl { return this.form.get('prix')!; }
  get prix_original(): AbstractControl { return this.form.get('prix_original')!; }
  get image(): AbstractControl { return this.form.get('image')!; }

  // Charger tous les produits disponibles
  loadProduits(): void {
    this.isLoadingProduits = true;
    this.produitService.getAllProduits().subscribe({
      next: (produits) => {
        this.produitsDisponibles = produits;
        this.isLoadingProduits = false;
        console.log('Produits chargés:', produits.length);
      },
      error: (error) => {
        console.error('Erreur lors du chargement des produits:', error);
        this.isLoadingProduits = false;
        alert('Erreur lors du chargement des produits: ' + error.message);
      }
    });
  }

  // Créer un FormGroup pour un produit
  createProduitFormGroup(produit?: any): FormGroup {
    return this.fb.group({
      id: [produit?.id || '', Validators.required],
      quantite: [produit?.quantite || 1, [Validators.required, Validators.min(1), Validators.max(999)]]
    });
  }

  // Ajouter un produit au pack
  ajouterProduit(): void {
    const produitForm = this.createProduitFormGroup();
    this.produitsFormArray.push(produitForm);
  }

  // Supprimer un produit du pack
  supprimerProduit(index: number): void {
    if (confirm('Voulez-vous vraiment supprimer ce produit du pack ?')) {
      this.produitsFormArray.removeAt(index);
    }
  }

  // Obtenir le prix d'un produit par son ID
  getPrixProduit(id: number): number {
    if (!id) return 0;
    const produit = this.produitsDisponibles.find(p => p.id === id);
    return produit ? produit.prix : 0;
  }

  // Calculer le prix total des produits sélectionnés
  getPrixTotalProduits(): number {
    return this.produitsFormArray.controls.reduce((total, control) => {
      const id = control.get('id')?.value;
      const quantite = control.get('quantite')?.value || 0;
      const prixProduit = this.getPrixProduit(id);
      return total + (prixProduit * quantite);
    }, 0);
  }

  // Calculer la quantité totale
  getQuantiteTotaleFormArray(): number {
    return this.produitsFormArray.controls.reduce((total, control) => {
      const quantite = control.get('quantite')?.value || 0;
      return total + quantite;
    }, 0);
  }

  // Vérifier si un produit est déjà sélectionné
  isProduitDejaSelectionne(produitId: number, currentIndex?: number): boolean {
    return this.produitsFormArray.controls.some((control, index) => {
      if (currentIndex !== undefined && index === currentIndex) {
        return false;
      }
      return control.get('id')?.value == produitId;
    });
  }

  // Obtenir les produits disponibles pour la sélection
  getProduitsDisponiblesPourSelection(currentIndex?: number): Produit[] {
    return this.produitsDisponibles.filter(produit =>
      !this.isProduitDejaSelectionne(produit.id!, currentIndex)
    );
  }

  // Validation des champs
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || this.submitAttempted) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.form.get(fieldName);
    if (!field || !field.errors || (!field.touched && !this.submitAttempted)) {
      return '';
    }
    const errors = field.errors;
    if (errors['required']) return this.getRequiredMessage(fieldName);
    if (errors['minlength']) return `${this.getFieldLabel(fieldName)} doit contenir au moins ${errors['minlength'].requiredLength} caractères.`;
    if (errors['min']) return `${this.getFieldLabel(fieldName)} doit être supérieur à 0.`;
    return 'Champ invalide.';
  }

  private getRequiredMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      'nom': 'Le nom du pack est obligatoire.',
      'prix': 'Le prix est obligatoire.',
      'prix_original': 'Le prix original est obligatoire.',
      'image': 'L\'image est obligatoire.'
    };
    return messages[fieldName] || 'Ce champ est obligatoire.';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      'nom': 'Le nom',
      'description': 'La description',
      'prix': 'Le prix',
      'prix_original': 'Le prix original',
      'image': 'L\'image'
    };
    return labels[fieldName] || 'Le champ';
  }

  // Calculs de réduction
  getReduction(): number {
    const prix = parseFloat(this.prix.value) || 0;
    const prix_original = parseFloat(this.prix_original.value) || 0;
    return prix_original > prix ? prix_original - prix : 0;
  }

  getReductionPercentage(): number {
    const prix = parseFloat(this.prix.value) || 0;
    const prix_original = parseFloat(this.prix_original.value) || 0;
    return (prix_original > prix && prix_original > 0)
      ? Math.round(((prix_original - prix) / prix_original) * 100)
      : 0;
  }

  hasGlobalErrors(): boolean {
    const prix = parseFloat(this.prix.value) || 0;
    const prix_original = parseFloat(this.prix_original.value) || 0;
    return prix > prix_original && prix > 0 && prix_original > 0;
  }

  isFormValid(): boolean {
    // Vérifier les validations de base du formulaire
    if (!this.form.valid) {
      console.log('Form invalid - erreurs:', this.form.errors);
      return false;
    }

    // En mode création, vérifier qu'un fichier image est sélectionné
    if (!this.isEditMode && !this.imageFile) {
      console.log('Mode création - Aucun fichier image sélectionné');
      return false;
    }

    // Vérifier qu'il n'y a pas d'erreurs globales (prix > prix_original)
    if (this.hasGlobalErrors()) {
      console.log('Erreurs globales détectées');
      return false;
    }

    // Vérifier qu'il n'y a pas de doublons dans les produits
    const produitIds = this.produitsFormArray.controls.map(control => control.get('id')?.value);
    const uniqueIds = new Set(produitIds.filter(id => id));
    if (uniqueIds.size !== produitIds.filter(id => id).length) {
      console.log('Doublons de produits détectés');
      return false;
    }

    return true;
  }

  // Récupération en édition
  getById(id: number): void {
    this.isLoading = true;
    this.packService.getPack(id).subscribe({
      next: (pack: Pack) => {
        console.log('Pack récupéré pour édition:', pack);

        this.form.patchValue({
          nom: pack.nom,
          description: pack.description,
          prix: pack.prix,
          prix_original: pack.prix_original,
        });

        // Charger les produits du pack
        if (pack.produits && pack.produits.length > 0) {
          // Vider le FormArray existant
          while (this.produitsFormArray.length !== 0) {
            this.produitsFormArray.removeAt(0);
          }

          // Ajouter les produits du pack
          pack.produits.forEach(produit => {
            const quantite = pack.getQuantiteProduit(produit.id!);
            const produitForm = this.createProduitFormGroup({
              id: produit.id,
              quantite: quantite
            });
            this.produitsFormArray.push(produitForm);
          });
        }

        // Gestion de l'image
        if (pack.image) {
          this.imagePreview = pack.image;
          this.form.patchValue({ image: pack.image });
        }

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération du pack:', error);
        this.isLoading = false;
        alert('Erreur lors de la récupération du pack: ' + error.message);
      }
    });
  }

  // Soumission du formulaire
  submitForm(): void {
    this.submitAttempted = true;

    console.log('=== DÉBUT SOUMISSION ===');
    console.log('Form valid:', this.form.valid);
    console.log('isFormValid():', this.isFormValid());
    console.log('Image file:', this.imageFile);
    console.log('Form values:', this.form.value);

    if (!this.isFormValid()) {
      // Marquer tous les contrôles comme touchés
      Object.keys(this.form.controls).forEach(key => {
        this.form.get(key)?.markAsTouched();
      });

      // Marquer les contrôles des produits comme touchés
      this.produitsFormArray.controls.forEach((control) => {
        const formGroup = control as FormGroup;
        formGroup.get('id')?.markAsTouched();
        formGroup.get('quantite')?.markAsTouched();
      });

      console.log('Formulaire invalide - arrêt de la soumission');
      alert('Veuillez corriger les erreurs dans le formulaire avant de continuer.');
      return;
    }

    this.isLoading = true;

    if (this.isEditMode && this.id) {
      this.updatePack(this.id);
    } else {
      this.addPack();
    }
  }

  // Ajouter un nouveau pack
  // Remplacez la méthode addPack() dans votre composant Angular par celle-ci :

  addPack(): void {
    const formData = new FormData();

    // S'assurer que les valeurs ne sont pas null
    const nom = this.form.get('nom')?.value?.trim() || '';
    const description = this.form.get('description')?.value?.trim() || '';
    const prix = this.form.get('prix')?.value || 0;
    const prix_original = this.form.get('prix_original')?.value || 0;

    // Validation supplémentaire
    if (!nom || !this.imageFile || prix <= 0 || prix_original <= 0) {
      alert('Veuillez remplir tous les champs requis et sélectionner une image.');
      this.isLoading = false;
      return;
    }

    formData.append('nom', nom);
    formData.append('description', description);
    formData.append('prix', prix.toString());
    formData.append('prix_original', prix_original.toString());
    formData.append('image', this.imageFile, this.imageFile.name);

    // Ajouter les produits avec la nouvelle structure
    const produits = this.produitsFormArray.value.filter((p: any) => p.id && p.quantite > 0);

    // Option 1: Envoyer en JSON (recommandé)
    formData.append('produits', JSON.stringify(produits));

    // Option 2: Alternative - Envoyer en format FormData (décommentez si l'option 1 ne fonctionne pas)
    /*
    produits.forEach((produit: any, index: number) => {
      formData.append(`produits[${index}][id]`, produit.id.toString());
      formData.append(`produits[${index}][quantite]`, produit.quantite.toString());
    });
    */

    // Debug: vérifier le contenu du FormData
    console.log('FormData content:');
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });

    console.log('Produits à envoyer:', produits);

    this.packService.createPack(formData).subscribe({
      next: (pack) => {
        console.log('Pack créé:', pack);
        alert('Pack créé avec succès !');
        this.router.navigateByUrl("/produit");
        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur lors de l'ajout:", error);
        this.isLoading = false;

        let errorMessage = 'Erreur lors de la création du pack';

        if (error.status === 422) {
          // Afficher les erreurs de validation spécifiques
          if (error.error?.errors) {
            const validationErrors = Object.values(error.error.errors).flat();
            errorMessage = 'Erreurs de validation: ' + validationErrors.join(', ');
          } else {
            errorMessage = 'Données invalides. Vérifiez les champs.';
          }
        } else if (error.status === 500) {
          errorMessage = 'Erreur serveur. Vérifiez que l\'API Laravel fonctionne.';
        } else if (error.message) {
          errorMessage += ': ' + error.message;
        }

        alert(errorMessage);
      }
    });
  }

// Et aussi la méthode updatePack() :

  updatePack(id: number): void {
    const formData = new FormData();
    formData.append('nom', this.form.get('nom')?.value || '');
    formData.append('description', this.form.get('description')?.value || '');
    formData.append('prix', this.form.get('prix')?.value?.toString() || '');
    formData.append('prix_original', this.form.get('prix_original')?.value?.toString() || '');

    if (this.imageFile) {
      formData.append('image', this.imageFile, this.imageFile.name);
    }

    // Ajouter les produits avec la même structure que pour la création
    const produits = this.produitsFormArray.value.filter((p: any) => p.id && p.quantite > 0);
    formData.append('produits', JSON.stringify(produits));

    // Debug
    console.log('Produits pour mise à jour:', produits);

    this.packService.updatePack(id, formData).subscribe({
      next: (response) => {
        console.log('Pack modifié:', response);
        alert('Pack modifié avec succès !');
        this.router.navigateByUrl("/pack");
        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur lors de la modification:", error);
        this.isLoading = false;

        let errorMessage = 'Erreur lors de la modification du pack';

        if (error.status === 422 && error.error?.errors) {
          const validationErrors = Object.values(error.error.errors).flat();
          errorMessage = 'Erreurs de validation: ' + validationErrors.join(', ');
        } else if (error.error?.message) {
          errorMessage += ': ' + error.error.message;
        } else if (error.message) {
          errorMessage += ': ' + error.message;
        }

        alert(errorMessage);
      }
    });
  }
  // Modifier un pack existant
  // Gestion de l'upload de fichier
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      console.log('Fichier sélectionné:', file.name, 'Taille:', file.size);

      // Validation du type de fichier
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('Veuillez sélectionner un fichier image valide (JPEG, PNG, GIF, WebP).');
        input.value = '';
        this.imageFile = null;
        this.imagePreview = null;
        return;
      }

      // Validation de la taille (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('La taille du fichier ne doit pas dépasser 5MB.');
        input.value = '';
        this.imageFile = null;
        this.imagePreview = null;
        return;
      }

      this.imageFile = file;
      this.imagePreviewError = false;

      // Créer l'aperçu
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result;
        console.log('Aperçu de l\'image créé');
      };
      reader.onerror = () => {
        this.imagePreviewError = true;
        alert('Erreur lors de la lecture du fichier.');
        this.imageFile = null;
        this.imagePreview = null;
      };
      reader.readAsDataURL(file);

      // Marquer le champ image comme valide
      this.form.patchValue({ image: file.name });
      this.form.get('image')?.setErrors(null);
      this.form.get('image')?.updateValueAndValidity();
    } else {
      // Aucun fichier sélectionné
      this.imageFile = null;
      this.imagePreview = null;
      if (!this.isEditMode) {
        this.form.get('image')?.setErrors({ required: true });
      }
    }
  }

  // Navigation et utilitaires
  cancel(): void {
    if (confirm('Êtes-vous sûr de vouloir annuler ? Les modifications non sauvegardées seront perdues.')) {
      this.router.navigateByUrl("/pack");
    }
  }

  resetForm(): void {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser le formulaire ? Toutes les données saisies seront perdues.')) {
      this.form.reset();
      this.submitAttempted = false;
      this.imagePreviewError = false;
      this.imagePreview = null;
      this.imageFile = null;

      // Réinitialiser le FormArray des produits
      while (this.produitsFormArray.length !== 0) {
        this.produitsFormArray.removeAt(0);
      }

      // Réinitialiser les validateurs pour l'image en mode création
      if (!this.isEditMode) {
        this.form.get('image')?.setValidators([Validators.required]);
        this.form.get('image')?.updateValueAndValidity();
      }

      // Nettoyer les erreurs
      Object.keys(this.form.controls).forEach(key => {
        this.form.get(key)?.setErrors(null);
      });
    }
  }

  // Méthodes utilitaires pour le debug
  debugForm(): void {
    console.log('=== DEBUG FORMULAIRE ===');
    console.log('Form valid:', this.form.valid);
    console.log('Form errors:', this.form.errors);
    console.log('Form values:', this.form.value);
    console.log('Image file:', this.imageFile);
    console.log('Produits:', this.produitsFormArray.value);
    console.log('========================');
  }

  // MÉTHODES DE TEST AJOUTÉES

  // Méthode de test simplifiée pour diagnostiquer le problème
  testMinimalPack(): void {
    console.log('=== TEST PACK MINIMAL ===');

    // Créer une image de test (1x1 pixel PNG)
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'red';
      ctx.fillRect(0, 0, 1, 1);
    }

    canvas.toBlob((blob) => {
      if (blob) {
        console.log('Image de test créée:', blob.size, 'bytes');

        const formData = new FormData();
        formData.append('nom', 'Pack Test ' + Date.now());
        formData.append('description', 'Pack de test automatique');
        formData.append('prix', '15.99');
        formData.append('prix_original', '19.99');
        formData.append('image', blob, 'test.png');

        // Debug FormData
        console.log('FormData créé:');
        formData.forEach((value, key) => {
          console.log(`${key}:`, value);
        });

        // Test de l'API
        console.log('Envoi vers l\'API...');
        this.packService.createPack(formData).subscribe({
          next: (result) => {
            console.log('✅ Pack test créé avec succès:', result);
            alert('Pack test créé avec succès !');
            this.router.navigateByUrl("/pack");
          },
          error: (error) => {
            console.error('❌ Erreur pack test:', error);
            console.error('Message:', error.message);
            alert('Erreur test: ' + error.message);
          }
        });
      } else {
        console.error('Impossible de créer le blob de test');
      }
    }, 'image/png');
  }

  // Méthode pour tester la connexion API
  testApiConnection(): void {
    console.log('=== TEST CONNEXION API ===');

    // Test 1: Récupérer les packs existants
    this.packService.getAllPacks().subscribe({
      next: (packs) => {
        console.log('✅ API accessible - Packs:', packs.length);

        // Test 2: Vérifier l'authentification
        const token = localStorage.getItem('auth_token');
        console.log('Token présent:', !!token);
        console.log('Token valide:', token ? token.length > 50 : false);

        if (!token) {
          alert('❌ Pas de token d\'authentification. Veuillez vous reconnecter.');
          return;
        }

        alert('✅ API et authentification OK. Vous pouvez tester le pack minimal.');
      },
      error: (error) => {
        console.error('❌ API non accessible:', error);

        if (error.message?.includes('status: 0') || error.message?.includes('Impossible de contacter')) {
          alert('❌ API Laravel non accessible. Vérifiez que le serveur Laravel fonctionne sur http://localhost:8000');
        } else if (error.message?.includes('401') || error.message?.includes('Non autorisé')) {
          alert('❌ Erreur d\'authentification. Veuillez vous reconnecter.');
        } else {
          alert('❌ Erreur API: ' + error.message);
        }
      }
    });
  }

  // Méthode pour diagnostiquer le formulaire complet
  diagnosticFormulaire(): void {
    console.log('=== DIAGNOSTIC FORMULAIRE ===');
    console.log('Form valid:', this.form.valid);
    console.log('Form errors:', this.form.errors);
    console.log('Form values:', this.form.value);
    console.log('Submit attempted:', this.submitAttempted);
    console.log('Image file:', this.imageFile);
    console.log('Image preview:', !!this.imagePreview);
    console.log('Produits disponibles:', this.produitsDisponibles.length);
    console.log('Produits sélectionnés:', this.produitsFormArray.length);
    console.log('isFormValid():', this.isFormValid());

    // Vérifier chaque champ
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
      if (control && control.errors) {
        console.log(`Erreur ${key}:`, control.errors);
      }
    });

    alert('Diagnostic terminé. Consultez la console pour les détails.');
  }

  // Validation personnalisée pour vérifier que le prix de vente n'est pas supérieur au prix original
  private priceValidator = (control: AbstractControl): {[key: string]: any} | null => {
    const prix = parseFloat(control.get('prix')?.value) || 0;
    const prix_original = parseFloat(control.get('prix_original')?.value) || 0;

    if (prix > 0 && prix_original > 0 && prix > prix_original) {
      return { 'priceGreaterThanOriginal': true };
    }
    return null;
  }

  // Ajouter des méthodes pour améliorer l'UX
  ajouterProduitRapide(produitId: number): void {
    const produitForm = this.createProduitFormGroup({ id: produitId, quantite: 1 });
    this.produitsFormArray.push(produitForm);
  }

  // Valider en temps réel
  onPrixChange(): void {
    // Déclencher la validation en temps réel quand le prix change
    this.form.updateValueAndValidity();
  }

  // Méthode pour prévisualiser le pack avant sauvegarde
  previewPack(): any {
    if (!this.isFormValid()) {
      return null;
    }

    const preview = {
      nom: this.form.get('nom')?.value,
      description: this.form.get('description')?.value,
      prix: parseFloat(this.form.get('prix')?.value),
      prix_original: parseFloat(this.form.get('prix_original')?.value),
      produits: this.produitsFormArray.value.filter((p: any) => p.id && p.quantite > 0),
      image: this.imagePreview,
      reduction: this.getReduction(),
      reductionPercentage: this.getReductionPercentage(),
      prixTotalProduits: this.getPrixTotalProduits(),
      quantiteTotale: this.getQuantiteTotaleFormArray()
    };

    return preview;
  }

  // Méthode pour vérifier si le pack est avantageux pour le client
  isPackAvantageux(): boolean {
    const prixPack = parseFloat(this.form.get('prix')?.value) || 0;
    const prixTotalProduits = this.getPrixTotalProduits();
    return prixTotalProduits > prixPack;
  }

  // Méthode pour calculer l'économie par rapport aux produits individuels
  getEconomieVsProduits(): number {
    const prixPack = parseFloat(this.form.get('prix')?.value) || 0;
    const prixTotalProduits = this.getPrixTotalProduits();
    return prixTotalProduits - prixPack;
  }
}
