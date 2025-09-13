import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, registerLocaleData, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import localeFr from '@angular/common/locales/fr';
import { HttpClient } from '@angular/common/http';

// Import the PanierService and PanierItem interface
import { PanierService, PanierItem } from '../../services/panier.service';
import { AuthService } from '../../services/auth.service';
import { CommandeService } from '../../services/commande.service';
import { NavbarComponent } from "../navbar/navbar.component";

// Register French locale
registerLocaleData(localeFr);

@Component({
  selector: 'app-panier',
  templateUrl: './panier.component.html',
  styleUrls: ['./panier.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NavbarComponent
  ]
})
export class PanierComponent implements OnInit, OnDestroy {
  // Propriétés pour le template
  cartItems: PanierItem[] = [];
  showAlert: boolean = false;
  alertType: string = '';
  alertMessage: string = '';
  isLoading: boolean = false;
  showConfirmModal: boolean = false;
  itemToRemove: PanierItem | null = null;
  isProcessingOrder: boolean = false;
  showPaymentModal: boolean = false;
  selectedPaymentMethod: string = 'especes';

  // Propriétés existantes
  panierItems: PanierItem[] = [];
  totalPrix: number = 0;
  totalPrixDisponible: number = 0;
  nombreArticles: number = 0;
  hasUnavailableItems: boolean = false;

  private subscriptions: Subscription = new Subscription();

  // Form for user information (if needed for checkout)
  userForm: FormGroup = new FormGroup({
    nom: new FormControl(''),
    email: new FormControl(''),
    telephone: new FormControl(''),
    adresse: new FormControl('')
  });

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private panierService: PanierService,
    private commandeService: CommandeService,
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.userForm = this.fb.group({
      nom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telephone: ['', Validators.required],
      adresse: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadPanier();
    this.subscribeToPanierChanges();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private subscribeToPanierChanges(): void {
    // Subscribe to panier changes
    const panierSub = this.panierService.getPanier()
      .subscribe((items: PanierItem[]) => {
        this.panierItems = items;
        this.cartItems = items; // Mettre à jour cartItems aussi
        this.updateTotals();
      });

    // Subscribe to number of articles changes
    const nombreSub = this.panierService.getNombreArticles()
      .subscribe((nombre: number) => {
        this.nombreArticles = nombre;
      });

    this.subscriptions.add(panierSub);
    this.subscriptions.add(nombreSub);
  }

  private loadPanier(): void {
    if (this.isBrowser()) {
      this.panierItems = this.panierService.getPanierItems();
      this.cartItems = this.panierItems; // Initialiser cartItems
      this.updateTotals();
    }
  }

  private updateTotals(): void {
    this.totalPrix = this.panierService.getTotalPrix();
    this.totalPrixDisponible = this.panierService.getTotalPrixDisponible();
    this.hasUnavailableItems = this.panierService.aDesArticlesIndisponibles();
  }

  // Méthodes pour le template
  getTotalItems(): number {
    return this.panierService.getTotalArticles();
  }

  getSubtotal(): number {
    return this.panierService.getTotalPrix();
  }

  getTax(): number {
    return 0; // Pas de TVA séparée
  }

  getTotal(): number {
    return this.panierService.getTotalPrix();
  }

  getItemTotal(item: PanierItem): number {
    return item.prix * item.quantite;
  }

  clearCart(): void {
    this.viderPanier();
  }

  trackByItemId(index: number, item: PanierItem): number {
    return item.id;
  }

  decreaseQuantity(item: PanierItem): void {
    this.diminuerQuantite(item.id);
  }

  increaseQuantity(item: PanierItem): void {
    this.augmenterQuantite(item.id);
  }

  onQuantityInputChange(item: PanierItem, event: any): void {
    const nouvelleQuantite = parseInt(event.target.value, 10);
    if (!isNaN(nouvelleQuantite)) {
      this.mettreAJourQuantite(item.id, nouvelleQuantite);
    }
  }

  confirmRemoveItem(item: PanierItem): void {
    this.itemToRemove = item;
    this.showConfirmModal = true;
  }

  closeModal(): void {
    this.showConfirmModal = false;
    this.itemToRemove = null;
  }

  removeItem(): void {
    if (this.itemToRemove) {
      this.supprimerArticle(this.itemToRemove.id);
      this.closeModal();
    }
  }

  proceedToCheckout(): void {
    this.finaliserCommande();
  }

  // Méthodes existantes
  augmenterQuantite(id: number): void {
    const item = this.panierItems.find(item => item.id === id);
    if (item && item.quantite < 10) {
      this.panierService.mettreAJourQuantite(id, item.quantite + 1);
    }
  }

  diminuerQuantite(id: number): void {
    const item = this.panierItems.find(item => item.id === id);
    if (item && item.quantite > 1) {
      this.panierService.mettreAJourQuantite(id, item.quantite - 1);
    }
  }

  mettreAJourQuantite(id: number, nouvelleQuantite: number): void {
    const quantite = Math.max(1, Math.min(10, nouvelleQuantite));
    this.panierService.mettreAJourQuantite(id, quantite);
  }

  supprimerArticle(id: number): void {
    this.panierService.supprimerArticle(id);
  }

  viderPanier(): void {
    if (confirm('Êtes-vous sûr de vouloir vider entièrement le panier ?')) {
      this.panierService.viderPanier();
    }
  }

  supprimerArticlesIndisponibles(): void {
    if (confirm('Supprimer tous les articles indisponibles du panier ?')) {
      this.panierService.supprimerArticlesIndisponibles();
    }
  }

  estPanierVide(): boolean {
    return this.panierService.estPanierVide();
  }

  getArticlesDisponibles(): PanierItem[] {
    return this.panierService.getArticlesDisponibles();
  }

  continuerAchats(): void {
    this.router.navigate(['/produit']);
  }

  procederCommande(): void {
    if (this.estPanierVide()) {
      alert('Votre panier est vide !');
      return;
    }

    if (this.hasUnavailableItems) {
      const proceed = confirm('Votre panier contient des articles indisponibles. Voulez-vous continuer avec les articles disponibles uniquement ?');
      if (!proceed) {
        return;
      }
    }

    this.router.navigate(['/commande']);
  }

  isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  isClient(): boolean {
    return this.authService.isClient();
  }

  get isFormValid(): boolean {
    return this.userForm.valid;
  }

  onSubmitUserInfo(): void {
    if (this.userForm.valid) {
      const userInfo = this.userForm.value;
      console.log('User info for checkout:', userInfo);
      this.procederCommande();
    }
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  }

  getItemSubtotal(item: PanierItem): number {
    return item.prix * item.quantite;
  }

  // NOUVELLES MÉTHODES POUR LA VALIDATION DE COMMANDE
  finaliserCommande(): void {
    if (this.estPanierVide()) {
      this.showAlertMessage('Votre panier est vide !', 'error');
      return;
    }

    if (this.hasUnavailableItems) {
      const proceed = confirm('Votre panier contient des articles indisponibles. Voulez-vous continuer avec les articles disponibles uniquement ?');
      if (!proceed) {
        return;
      }
    }

    // Ouvrir le modal de sélection du mode de paiement
    this.showPaymentModal = true;
  }

  selectPaymentMethod(method: string): void {
    this.selectedPaymentMethod = method;
  }

  // Dans la méthode confirmerCommande() du panier.component.ts

  confirmerCommande(): void {
    this.isProcessingOrder = true;
    this.showPaymentModal = false;

    // Préparer les données pour l'API avec tous les articles disponibles
    const articles = this.getArticlesDisponibles().map(item => ({
      produit_id: item.id,
      quantite: item.quantite
    }));

    if (articles.length === 0) {
      this.isProcessingOrder = false;
      this.showAlertMessage('Aucun article disponible dans votre panier.', 'error');
      return;
    }

    // Récupérer l'ID utilisateur depuis le service d'authentification
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser || !currentUser.id) {
      this.isProcessingOrder = false;
      this.showAlertMessage('Utilisateur non connecté', 'error');
      return;
    }

    // ✅ CORRECTION : Utiliser directement les valeurs attendues par l'API PHP
    const commandeData = {
      articles: articles,
      mode_paiement: this.selectedPaymentMethod // Utiliser directement la valeur sélectionnée
    };

    console.log('Données envoyées à l\'API:', commandeData);

    // Appeler l'API du panier pour finaliser la commande
    this.http.post('http://localhost:8000/api/panier/finaliser-commande', commandeData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.authService.getToken()}`
      }
    }).subscribe({
      next: (response: any) => {
        this.isProcessingOrder = false;
        console.log('Réponse API:', response);

        if (response.success) {
          this.showAlertMessage('Commande validée avec succès !', 'success');

          // Vider le panier après commande réussie
          this.panierService.viderPanier();

          // Rediriger vers la page de confirmation ou mes commandes
          setTimeout(() => {
            this.router.navigate(['/commande']);
          }, 2000);
        } else {
          this.showAlertMessage('Erreur lors de la validation de la commande', 'error');
        }
      },
      error: (error) => {
        this.isProcessingOrder = false;
        console.error('Erreur lors de la validation de la commande:', error);

        // Afficher un message d'erreur spécifique
        if (error.error?.errors) {
          // Afficher les erreurs de validation détaillées
          const errorMessages = Object.values(error.error.errors).flat();
          this.showAlertMessage(`Erreurs de validation: ${errorMessages.join(', ')}`, 'error');
        } else if (error.error?.error) {
          this.showAlertMessage(`Erreur: ${error.error.error}`, 'error');
        } else if (error.error?.message) {
          this.showAlertMessage(`Erreur: ${error.error.message}`, 'error');
        } else {
          this.showAlertMessage('Erreur serveur lors de la validation de la commande', 'error');
        }
      }
    });
  }

  annulerCommande(): void {
    this.showPaymentModal = false;
    this.selectedPaymentMethod = 'especes';
  }

  private showAlertMessage(message: string, type: 'success' | 'error' | 'warning' | 'info'): void {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlert = true;

    // Masquer l'alerte après 5 secondes
    setTimeout(() => {
      this.showAlert = false;
    }, 5000);
  }
}
