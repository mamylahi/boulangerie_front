import { Component, OnInit, OnDestroy } from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { PanierService } from '../../services/panier.service';
import { User } from '../../models/user.model';
import {AsyncPipe, NgClass, NgIf} from "@angular/common";

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  standalone: true,
  imports: [
    NgClass,
    AsyncPipe,
    NgIf,
    RouterLink
  ],
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  isOpen = false;
  currentUser: User | null = null;
  userName: string = '';

  // Observables pour le panier
  nombreArticles$: Observable<number>;
  private subscriptions: Subscription[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
    private panierService: PanierService
  ) {
    // Initialiser l'observable du panier
    this.nombreArticles$ = this.panierService.nombreArticles$;
  }

  ngOnInit(): void {
    // S'abonner aux changements d'utilisateur
    const userSub = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.userName = user ? user.name : '';
    });
    this.subscriptions.push(userSub);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // Vérifier si l'utilisateur est Admin/Gérant
  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  // Vérifier si l'utilisateur est Employé
  isEmploye(): boolean {
    return this.authService.isEmploye();
  }

  // Vérifier si l'utilisateur est Client
  isClient(): boolean {
    return this.authService.isClient();
  }

  // Vérifier si l'utilisateur peut gérer les utilisateurs
  canManageUsers(): boolean {
    return this.authService.canManageUsers();
  }

  // Vérifier si l'utilisateur peut gérer les produits
  canManageProducts(): boolean {
    return this.authService.canManageProducts();
  }

  // Vérifier si l'utilisateur peut voir les commandes
  canViewOrders(): boolean {
    return this.authService.canViewOrders();
  }

  // Basculer le menu mobile
  toggleMenu(): void {
    this.isOpen = !this.isOpen;
  }

  logout() {
    // Vider le panier lors de la déconnexion
    if (this.isClient()) {
      this.panierService.viderPanier();
    }

    // S'abonner à l'Observable de déconnexion
    const logoutSub = this.authService.logout().subscribe({
      next: () => {
        console.log('Utilisateur déconnecté avec succès');
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Erreur lors de la déconnexion:', error);
        // Même en cas d'erreur, on redirige vers login
        this.router.navigate(['/login']);
      }
    });

    this.subscriptions.push(logoutSub);
  }
}
