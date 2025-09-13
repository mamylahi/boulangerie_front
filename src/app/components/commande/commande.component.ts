import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { Commande } from "../../models/commande.model";
import { CommandeService } from "../../services/commande.service";

@Component({
  selector: 'app-commande',
  templateUrl: './commande.component.html',
  styleUrls: ['./commande.component.css']
})
export class CommandeComponent implements OnInit {

  tabCommande: Commande[] = [];
  currentUser: any = null;
  isClient: boolean = false;
  isLoading: boolean = false;
  error: string | null = null;

  form: FormGroup = new FormGroup({
    produit_id: new FormControl(''),
    user_id: new FormControl(''),
    statut: new FormControl(''),
    total: new FormControl(''),
    mode_paiement: new FormControl(''),
  });

  constructor(
    private fb: FormBuilder,
    private commandeservice: CommandeService,
    private router: Router
  ) {
    this.form = this.fb.group({
      produit_id: ['', Validators.required],
      user_id: ['', Validators.required],
      statut: ['', Validators.required],
      total: [0, Validators.required],
      mode_paiement: [''],
    });
  }

  ngOnInit(): void {
    this.getCurrentUser();
    this.getAll();
  }

  // Récupérer les informations de l'utilisateur connecté avec la bonne clé
  getCurrentUser() {
    console.log('=== DÉBUT getCurrentUser CORRIGÉ ===');
    try {
      // La clé correcte est 'current_user' et non 'user'
      const userData = localStorage.getItem('current_user');
      console.log('userData brut depuis localStorage (current_user):', userData);

      if (userData) {
        this.currentUser = JSON.parse(userData);
        console.log('currentUser parsé:', this.currentUser);
        console.log('currentUser.role:', this.currentUser.role);
        console.log('currentUser.name:', this.currentUser.name);
        console.log('currentUser.id:', this.currentUser.id);

        // Vérifier si l'utilisateur est un client
        // D'après les données: role: "CLIENT"
        this.isClient = this.currentUser.role === 'CLIENT' ||
          this.currentUser.role === 'client' ||
          this.currentUser.role?.toLowerCase() === 'client';

        console.log('✅ Utilisateur connecté:', this.currentUser);
        console.log('✅ Est client:', this.isClient);
      } else {
        console.log('❌ Aucune donnée utilisateur trouvée dans localStorage[current_user]');

        // Fallback: essayer d'autres clés au cas où
        const fallbackKeys = ['user', 'authUser', 'userData'];
        for (const key of fallbackKeys) {
          const fallbackData = localStorage.getItem(key);
          if (fallbackData) {
            console.log(`🔄 Fallback trouvé dans localStorage[${key}]:`, fallbackData);
            this.currentUser = JSON.parse(fallbackData);
            this.isClient = this.currentUser.role?.toLowerCase() === 'client';
            break;
          }
        }
      }
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des données utilisateur:', error);
      this.error = 'Erreur lors de la récupération des informations utilisateur';
    }
    console.log('=== FIN getCurrentUser CORRIGÉ ===');
  }

  getAll() {
    console.log('=== DÉBUT getAll ===');
    console.log('isClient:', this.isClient);
    console.log('currentUser:', this.currentUser);

    this.isLoading = true;
    this.error = null;

    if (this.isClient && this.currentUser) {
      // Si c'est un client, utiliser la route dédiée /clients/{id}/commandes
      console.log('🔵 BRANCHE CLIENT - Récupération des commandes pour le client connecté...');
      console.log('ID du client:', this.currentUser.id);

      // Utiliser directement getCommandesClient avec l'ID du client connecté
      this.commandeservice.getCommandesClient(this.currentUser.id).subscribe({
        next: (data: Commande[]) => {
          console.log('✅ getCommandesClient réussi:', data);
          this.tabCommande = data;
          this.isLoading = false;
        },
        error: (error) => {
          console.log('❌ Erreur getCommandesClient:', error);
          console.log('🔄 Tentative de fallback avec getCommandesUtilisateur...');

          // Fallback avec getCommandesUtilisateur (filtrage local)
          this.commandeservice.getCommandesUtilisateur(this.currentUser.id).subscribe({
            next: (fallbackData: Commande[]) => {
              console.log('✅ Fallback getCommandesUtilisateur réussi:', fallbackData);
              this.tabCommande = fallbackData;
              this.error = null;
              this.isLoading = false;
            },
            error: (fallbackError) => {
              console.log('❌ Erreur fallback getCommandesUtilisateur:', fallbackError);
              this.error = 'Impossible de récupérer vos commandes';
              this.isLoading = false;
              this.tabCommande = [];
            }
          });
        }
      });
    } else if (!this.isClient && this.currentUser) {
      // Si c'est un admin ou autre rôle, récupérer toutes les commandes
      console.log('🔴 BRANCHE ADMIN - Récupération de toutes les commandes...');

      this.commandeservice.getAllCommandes().subscribe({
        next: (data: Commande[]) => {
          console.log('✅ getAllCommandes réussi:', data);
          this.tabCommande = data;
          this.isLoading = false;
        },
        error: (error) => {
          console.log('❌ Erreur getAllCommandes:', error);
          this.error = error.message || 'Erreur lors de la récupération des commandes';
          this.isLoading = false;
          this.tabCommande = [];
        }
      });
    } else {
      // Cas où l'utilisateur n'est pas identifié
      console.log('⚠️ AUCUN UTILISATEUR - Utilisateur non identifié');
      console.log('currentUser:', this.currentUser);
      console.log('isClient:', this.isClient);

      this.isLoading = false;
      this.error = 'Utilisateur non identifié. Veuillez vous reconnecter.';
      this.tabCommande = [];

      // Rediriger vers la page de connexion
      this.router.navigate(['/login']);
    }
    console.log('=== FIN getAll ===');
  }

  delete(id: number) {
    // Vérifier si l'utilisateur a le droit de supprimer
    if (this.isClient) {
      // Un client ne peut supprimer que ses propres commandes
      const commande = this.tabCommande.find(c => c.id === id);
      if (commande && commande.user_id !== this.currentUser.id) {
        alert('Vous ne pouvez supprimer que vos propres commandes.');
        return;
      }
    }

    if (confirm('Êtes-vous sûr de vouloir supprimer cette commande ?')) {
      this.commandeservice.delIndex(id).subscribe({
        next: () => {
          this.getAll();
          console.log('✅ Commande supprimée avec succès');
        },
        error: (error) => {
          console.log('❌ Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression de la commande: ' + (error.message || error));
        }
      });
    }
  }

  // Méthode pour vérifier si l'utilisateur peut modifier une commande
  canEditCommande(commande: Commande): boolean {
    if (!this.isClient) {
      return true; // Les admins peuvent tout modifier
    }
    // Les clients ne peuvent PAS modifier leurs commandes
    return false;
  }

  // Méthode pour vérifier si l'utilisateur peut supprimer une commande
  canDeleteCommande(commande: Commande): boolean {
    if (!this.isClient) {
      return true; // Les admins peuvent tout supprimer
    }
    // Les clients ne peuvent PAS supprimer leurs commandes
    return false;
  }

  // Méthode pour vérifier si on peut ajouter une commande
  canAddCommande(): boolean {
    return !this.isClient; // Seuls les non-clients (admin) peuvent ajouter
  }

  // Méthode pour rafraîchir les données
  refresh() {
    this.getAll();
  }

  // Méthode pour gérer les erreurs d'affichage
  clearError() {
    this.error = null;
  }

  // Méthode pour afficher les informations utilisateur (debug)
  showUserInfo() {
    console.log('=== INFORMATIONS UTILISATEUR ===');
    console.log('currentUser:', this.currentUser);
    console.log('isClient:', this.isClient);
    console.log('Nom:', this.currentUser?.name);
    console.log('Email:', this.currentUser?.email);
    console.log('Rôle:', this.currentUser?.role);
    console.log('ID:', this.currentUser?.id);

    alert(`Utilisateur connecté: ${this.currentUser?.name} (${this.currentUser?.role})\nType: ${this.isClient ? 'Client' : 'Admin'}`);
  }
}
