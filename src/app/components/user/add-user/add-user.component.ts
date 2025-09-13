import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";

import {User} from "../../../models/user.model";
import {AuthService} from "../../../services/auth.service";

@Component({
  selector: 'app-add-user',
  templateUrl: './add-user.component.html',
  styleUrl: './add-user.component.css'
})
export class AddUserComponent implements OnInit {

  id!: number;
  isEditMode: boolean = false;
  form: FormGroup;
  isLoading: boolean = false;
  submitAttempted: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password:['', [Validators.required, Validators.minLength(2)]],
      role: ['', Validators.required],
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

  // Getters pour faciliter l'accès aux contrôles dans le template
  get name(): AbstractControl {
    return this.form.get('name')!;
  }


  get email(): AbstractControl {
    return this.form.get('email')!;
  }

  get password(): AbstractControl {
    return this.form.get('password')!;
  }

  get role(): AbstractControl {
    return this.form.get('role')!;
  }

  // Méthodes helper pour la validation
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.invalid && (field.touched || this.submitAttempted) : false;
  }

  hasFieldError(fieldName: string, errorType: string): boolean {
    const field = this.form.get(fieldName);
    return field ? field.hasError(errorType) && (field.touched || this.submitAttempted) : false;
  }

  getFieldError(fieldName: string): string {
    const field = this.form.get(fieldName);
    if (!field || !field.errors || (!field.touched && !this.submitAttempted)) {
      return '';
    }

    const errors = field.errors;
    if (errors['required']) {
      return this.getRequiredMessage(fieldName);
    }
    if (errors['email']) {
      return 'L\'email doit être valide.';
    }
    if (errors['minlength']) {
      return `${this.getFieldLabel(fieldName)} doit contenir au moins ${errors['minlength'].requiredLength} caractères.`;
    }
    return 'Champ invalide.';
  }

  private getRequiredMessage(fieldName: string): string {
    const messages: { [key: string]: string } = {
      'name': 'Le nom est obligatoire.',
      'email': 'L\'email est obligatoire.',
      'password': 'Le mot de passe est obligatoire.',
      'role': 'Le rôle est obligatoire.'
    };
    return messages[fieldName] || 'Ce champ est obligatoire.';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      'name': 'Le nom',
      'email': 'L\'email',
      'password': 'Le mot de passe',
      'role': 'Le rôle'
    };
    return labels[fieldName] || 'Le champ';
  }


  getById(id: number): void {
    this.isLoading = true;
    this.authService.getUser(id).subscribe({
      next: (user: User) => {
        this.form.patchValue({
          name: user.name,
          email: user.email,
          password: user.email,
          role: user.role
        });
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération de l\'utilisateur:', error);
        this.isLoading = false;
        // Optionnel: afficher un message d'erreur à l'utilisateur
      }
    });
  }

  submitForm(): void {
    this.submitAttempted = true;

    if (this.form.invalid) {
      // Marquer tous les champs comme touchés pour afficher les erreurs
      Object.keys(this.form.controls).forEach(key => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    this.isLoading = true;

    if (this.isEditMode && this.id) {
      this.updateUser(this.id);
    } else {
      this.addUser();
    }
  }

  addUser(): void {
    console.log('Form data:', this.form.value);
    this.isLoading = true;

    // Préparer les données en ajoutant password_confirmation automatiquement
    const userData = {
      ...this.form.value,
      password_confirmation: this.form.value.password
    };

    this.authService.register(userData).subscribe({
      next: (response) => {
        console.log('Utilisateur ajouté avec succès:', response);
        this.router.navigateByUrl("/user");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de l\'ajout:', error);
        this.isLoading = false;
      }
    });
  }

  updateUser(id: number): void {
    this.isLoading = true;

    // Préparer les données en ajoutant password_confirmation automatiquement
    const userData = {
      ...this.form.value,
      password_confirmation: this.form.value.password
    };

    this.authService.updateUser(id, userData).subscribe({
      next: (response) => {
        console.log('Utilisateur modifié avec succès:', response);
        this.router.navigateByUrl("/user");
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la modification:', error);
        this.isLoading = false;
      }
    });
  }
  // Méthode pour annuler et retourner à la liste
  cancel(): void {
    this.router.navigateByUrl("/user");
  }

  // Méthode pour réinitialiser le formulaire
  resetForm(): void {
    this.form.reset();
    this.submitAttempted = false;
    Object.keys(this.form.controls).forEach(key => {
      this.form.get(key)?.setErrors(null);
    });
  }

  // Méthode pour désactiver tous les champs
  private disableForm(): void {
    this.form.get('name')?.disable();
    this.form.get('email')?.disable();
    this.form.get('password')?.disable();
    this.form.get('role')?.disable();
  }

// Méthode pour réactiver tous les champs
  private enableForm(): void {
    this.form.get('name')?.enable();
    this.form.get('email')?.enable();
    this.form.get('password')?.enable();
    this.form.get('role')?.enable();
  }
}
