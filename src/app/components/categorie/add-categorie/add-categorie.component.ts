import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";

import { CategorieService } from "../../../services/categorie.service";
import { Categorie } from "../../../models/categorie.model";
import { ApiResponse } from "../../../services/categorie.service"; // Import interface ApiResponse

@Component({
  selector: 'app-add-categorie',
  templateUrl: './add-categorie.component.html',
  styleUrls: ['./add-categorie.component.css']   // ✅ corrigé
})
export class AddCategorieComponent implements OnInit {

  id!: number;
  isEditMode: boolean = false;
  form: FormGroup;
  isLoading: boolean = false;
  submitAttempted: boolean = false;

  constructor(
    private fb: FormBuilder,
    private categorieservice: CategorieService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.form = this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(2)]],
    });
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get("id");
    if (idParam) {
      this.id = +idParam;
      this.isEditMode = true;
      this.getById(this.id);
    }
  }

  // Getters
  get nom(): AbstractControl {
    return this.form.get('nom')!;
  }

  // Helpers validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || this.submitAttempted) : false;
  }

  hasFieldError(fieldName: string, errorType: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.hasError(errorType) && (field.touched || this.submitAttempted) : false;
  }

  getById(id: number): void {
    this.isLoading = true;
    this.categorieservice.getCategorie(id).subscribe({
      next: (categorie: Categorie) => {
        this.form.patchValue({
          nom: categorie.nom,
        });
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération de la catégorie:', error);
        this.isLoading = false;
      }
    });
  }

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
      this.updateCategorie(this.id);
    } else {
      this.addCategorie();
    }
  }

  addCategorie(): void {
    console.log('Form data:', this.form.value);
    this.isLoading = true;

    this.categorieservice.createCategorie(this.form.value).subscribe({
      next: (response: Categorie) => {
        console.log('Catégorie ajoutée avec succès:', response);
        this.router.navigateByUrl("/categorie");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de l\'ajout:', error);
        this.isLoading = false;
      }
    });
  }

  updateCategorie(id: number): void {
    this.isLoading = true;

    this.categorieservice.updateCategorie(id, this.form.value).subscribe({
      next: (response: ApiResponse<Categorie>) => {
        console.log('Catégorie modifiée avec succès:', response);
        this.router.navigateByUrl("/categorie");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la modification:', error);
        this.isLoading = false;
      }
    });
  }

  cancel(): void {
    this.router.navigateByUrl("/categorie");
  }

  resetForm(): void {
    this.form.reset();
    this.submitAttempted = false;
    Object.keys(this.form.controls).forEach(key => {
      this.form.get(key)?.setErrors(null);
    });
  }

  private disableForm(): void {
    this.form.get('nom')?.disable();
  }

  private enableForm(): void {
    this.form.get('nom')?.enable();
  }
}
