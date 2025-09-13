import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import {AuthService} from "../../services/auth.service";
import {RegisterRequest} from "../../models/user.model";


@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit, OnDestroy {
  registerForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;
  showRoleSelection = false;
  canCreateEmployee = false;
  canCreateAdmin = false;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    // Vérifier les permissions pour la sélection de rôle
    this.checkRolePermissions();

    // Pré-remplir certains champs si fournis via les paramètres d'URL
    this.prefillFromParams();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.registerForm = this.fb.group({
      nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['CLIENT'], // Valeur par défaut
      password: ['', [Validators.required, Validators.minLength(8), this.passwordStrengthValidator]],
    }, {
      validators: this.passwordMatchValidator
    });
  }

  private checkRolePermissions(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      // Si un utilisateur est connecté et est admin, il peut créer d'autres types d'utilisateurs
      if (this.authService.isAdmin()) {
        this.showRoleSelection = true;
        this.canCreateEmployee = true;
        this.canCreateAdmin = true;
      } else if (this.authService.isEmploye()) {
        this.showRoleSelection = true;
        this.canCreateEmployee = false;
        this.canCreateAdmin = false;
      }
    } else {
      // Inscription publique, seuls les clients peuvent s'inscrire
      this.showRoleSelection = false;
      this.registerForm.patchValue({ role: 'CLIENT' });
    }
  }

  private prefillFromParams(): void {
    const email = this.route.snapshot.queryParams['email'];
    if (email) {
      this.registerForm.patchValue({ email: decodeURIComponent(email) });
    }

    const role = this.route.snapshot.queryParams['role'];
    if (role && this.showRoleSelection) {
      this.registerForm.patchValue({ role: role.toUpperCase() });
    }
  }

  // Validateur personnalisé pour la force du mot de passe
  passwordStrengthValidator(control: AbstractControl): { [key: string]: any } | null {
    const value = control.value;
    if (!value) return null;

    const hasNumber = /[0-9]/.test(value);
    const hasUpper = /[A-Z]/.test(value);
    const hasLower = /[a-z]/.test(value);
    const hasSpecial = /[#?!@$%^&*-]/.test(value);

    const valid = hasNumber && hasUpper && hasLower && value.length >= 8;

    if (!valid) {
      return {
        passwordStrength: {
          hasNumber,
          hasUpper,
          hasLower,
          hasSpecial,
          hasMinLength: value.length >= 8
        }
      };
    }
    return null;
  }

  // Validateur pour vérifier que les mots de passe correspondent
  passwordMatchValidator(formGroup: AbstractControl): { [key: string]: any } | null {
    const password = formGroup.get('password');
    const confirmPassword = formGroup.get('password_confirmation');

    if (!password || !confirmPassword) return null;

    if (password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    } else {
      // Nettoyer l'erreur passwordMismatch si elle existe
      if (confirmPassword.errors) {
        delete confirmPassword.errors['passwordMismatch'];
        if (Object.keys(confirmPassword.errors).length === 0) {
          confirmPassword.setErrors(null);
        }
      }
    }
    return null;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.registerForm.value;
    const registerData: RegisterRequest = {
      name: formValue.nom.trim(),
      email: formValue.email.trim().toLowerCase(),
      role: formValue.role || 'CLIENT',
      password: formValue.password,
      password_confirmation: formValue.password_confirmation
    };

    this.authService.register(registerData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = response.message || 'Compte créé avec succès !';

          // Redirection après inscription
          setTimeout(() => {
            if (this.authService.isAuthenticated()) {
              // Si l'utilisateur est automatiquement connecté après inscription
              this.redirectAfterRegistration();
            } else {
              // Rediriger vers la page de connexion avec un message de succès
              this.router.navigate(['/login'], {
                queryParams: {
                  message: encodeURIComponent('Inscription réussie ! Vous pouvez maintenant vous connecter.'),
                  email: encodeURIComponent(registerData.email)
                }
              });
            }
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.message || 'Une erreur est survenue lors de l\'inscription';
          console.error('Erreur d\'inscription:', error);
        }
      });
  }

  private redirectAfterRegistration(): void {
    const user = this.authService.getCurrentUser();

    if (user) {
      // Redirection basée sur le rôle
      switch (user.role) {
        case 'ADMIN':
          this.router.navigate(['/dashboard']);
          break;
        case 'EMPLOYE':
          this.router.navigate(['/dashboard']);
          break;
        case 'CLIENT':
          this.router.navigate(['/dashboard']);
          break;
        default:
          this.router.navigate(['/dashboard']);
      }
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.registerForm.controls).forEach(key => {
      const control = this.registerForm.get(key);
      control?.markAsTouched();
    });
  }

  // Méthodes utilitaires pour le template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string | null {
    const field = this.registerForm.get(fieldName);
    if (field && field.errors && field.touched) {
      const errors = field.errors;

      if (errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} est requis`;
      }
      if (errors['email']) {
        return 'Format d\'email invalide';
      }
      if (errors['minlength']) {
        return `${this.getFieldDisplayName(fieldName)} doit contenir au moins ${errors['minlength'].requiredLength} caractères`;
      }
      if (errors['maxlength']) {
        return `${this.getFieldDisplayName(fieldName)} ne peut pas dépasser ${errors['maxlength'].requiredLength} caractères`;
      }
      if (errors['pattern']) {
        if (fieldName === 'telephone') {
          return 'Format de téléphone invalide';
        }
      }
      if (errors['passwordStrength']) {
        return 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre';
      }
      if (errors['passwordMismatch']) {
        return 'Les mots de passe ne correspondent pas';
      }
      if (errors['requiredTrue']) {
        return 'Vous devez accepter les conditions d\'utilisation';
      }
    }
    return null;
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      nom: 'Le nom',
      email: 'L\'email',
      telephone: 'Le téléphone',
      adresse: 'L\'adresse',
      password: 'Le mot de passe',
      password_confirmation: 'La confirmation du mot de passe',
      role: 'Le rôle'
    };
    return displayNames[fieldName] || fieldName;
  }

  // Méthodes pour la gestion du mot de passe
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  getPasswordStrengthWidth(): number {
    const password = this.registerForm.get('password')?.value || '';
    let strength = 0;

    if (password.length >= 8) strength += 25;
    if (/[a-z]/.test(password)) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    if (/[0-9]/.test(password)) strength += 25;
    if (/[#?!@$%^&*-]/.test(password)) strength += 0; // Bonus pour caractères spéciaux

    return Math.min(strength, 100);
  }

  getPasswordStrengthClass(): string {
    const width = this.getPasswordStrengthWidth();
    if (width < 25) return 'bg-red-500';
    if (width < 50) return 'bg-orange-500';
    if (width < 75) return 'bg-yellow-500';
    return 'bg-green-500';
  }

  getPasswordStrengthText(): string {
    const width = this.getPasswordStrengthWidth();
    if (width < 25) return 'Faible';
    if (width < 50) return 'Moyen';
    if (width < 75) return 'Bon';
    return 'Fort';
  }

  // Méthode pour nettoyer les messages
  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // Méthodes de démonstration (à supprimer en production)
  fillDemoData(): void {
    this.registerForm.patchValue({
      nom: 'Jean Dupont',
      email: 'jean.dupont@example.com',
      telephone: '+221 77 123 45 67',
      adresse: '123 Rue de la République, Dakar, Sénégal',
      password: 'Password123!',
      password_confirmation: 'Password123!',
      acceptTerms: true
    });
  }
}
