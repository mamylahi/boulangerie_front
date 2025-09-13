import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import {AuthService} from "../../services/auth.service";
import {LoginRequest} from "../../models/user.model";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  loginForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  returnUrl = '';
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
    // Rediriger si déjà connecté
    if (this.authService.isAuthenticated()) {
      this.redirectAfterLogin();
      return;
    }

    // Récupérer l'URL de retour
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '';

    // Vérifier s'il y a un message de succès (ex: après inscription)
    const message = this.route.snapshot.queryParams['message'];
    if (message) {
      this.successMessage = decodeURIComponent(message);
    }

    // Pré-remplir l'email si fourni
    const email = this.route.snapshot.queryParams['email'];
    if (email) {
      this.loginForm.patchValue({ email: decodeURIComponent(email) });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const loginData: LoginRequest = {
      email: this.loginForm.value.email.trim(),
      password: this.loginForm.value.password
    };

    this.authService.login(loginData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          this.redirectAfterLogin();
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.message || 'Une erreur est survenue lors de la connexion';
          console.error('Erreur de connexion:', error);
        }
      });
  }

  private redirectAfterLogin(): void {
    const user = this.authService.getCurrentUser();

    if (this.returnUrl) {
      // Rediriger vers l'URL demandée
      this.router.navigateByUrl(this.returnUrl);
    } else if (user) {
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
    } else {
      // Fallback
      this.router.navigate(['/dashboard']);
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      const control = this.loginForm.get(key);
      control?.markAsTouched();
    });
  }

  // Méthodes utilitaires pour le template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string | null {
    const field = this.loginForm.get(fieldName);
    if (field && field.errors && field.touched) {
      if (field.errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} est requis`;
      }
      if (field.errors['email']) {
        return 'Format d\'email invalide';
      }
      if (field.errors['minlength']) {
        return `${this.getFieldDisplayName(fieldName)} doit contenir au moins ${field.errors['minlength'].requiredLength} caractères`;
      }
    }
    return null;
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      email: 'L\'email',
      password: 'Le mot de passe'
    };
    return displayNames[fieldName] || fieldName;
  }

  // Méthode pour nettoyer les messages
  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  // Méthode pour gérer la connexion avec les réseaux sociaux (optionnel)
  loginWithGoogle(): void {
    // Implémentation future pour la connexion Google
    console.log('Connexion Google non implémentée');
  }

  loginWithFacebook(): void {
    // Implémentation future pour la connexion Facebook
    console.log('Connexion Facebook non implémentée');
  }

  // Méthode pour la démo (à supprimer en production)
  fillDemoCredentials(role: 'admin' | 'employee' | 'client'): void {
    const demoCredentials = {
      admin: { email: 'admin@demo.com', password: 'password123' },
      employee: { email: 'employee@demo.com', password: 'password123' },
      client: { email: 'client@demo.com', password: 'password123' }
    };

    const credentials = demoCredentials[role];
    this.loginForm.patchValue(credentials);
  }
}
