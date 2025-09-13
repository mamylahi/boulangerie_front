import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { ChatAutomation } from '../../models/chat.model';

@Component({
  selector: 'app-chat-admin',
  templateUrl: './chat-admin.component.html',
  styleUrls: ['./chat-admin.component.css']
})
export class ChatAdminComponent implements OnInit {
  automations: ChatAutomation[] = [];
  selectedAutomation: ChatAutomation | null = null;
  showModal = false;
  isLoading = false;
  isEditing = false;

  automationForm: FormGroup;
  testForm: FormGroup;
  testResult: any = null;

  actionTypes = [
    { value: 'query', label: 'Requête', description: 'Récupérer des données' },
    { value: 'create', label: 'Création', description: 'Créer de nouveaux éléments' },
    { value: 'stats', label: 'Statistiques', description: 'Afficher des statistiques' },
    { value: 'search', label: 'Recherche', description: 'Rechercher dans les données' },
    { value: 'command', label: 'Commande', description: 'Exécuter une commande spécifique' }
  ];

  targetModels = [
    { value: 'produits', label: 'Produits' },
    { value: 'commandes', label: 'Commandes' },
    { value: 'packs', label: 'Packs' },
    { value: 'users', label: 'Utilisateurs' },
    { value: 'categories', label: 'Catégories' }
  ];

  constructor(
    private fb: FormBuilder,
    private chatService: ChatService
  ) {
    this.automationForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      trigger: ['', [Validators.required]],
      action_type: ['', [Validators.required]],
      target_model: [''],
      description: [''],
      is_active: [true],
      action_config: this.fb.group({
        model: [''],
        method: [''],
        parameters: [''],
        response_format: ['']
      })
    });

    this.testForm = this.fb.group({
      message: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadAutomations();
  }

  /**
   * Chargement des automatisations
   */
  loadAutomations(): void {
    this.isLoading = true;
    this.chatService.getAutomations().subscribe({
      next: (automations) => {
        this.automations = automations;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur chargement automatisations:', error);
        this.isLoading = false;
      }
    });
  }

  /**
   * Gestion du modal
   */
  openModal(automation?: ChatAutomation): void {
    this.isEditing = !!automation;
    this.selectedAutomation = automation || null;
    this.showModal = true;

    if (automation) {
      this.automationForm.patchValue({
        name: automation.name,
        trigger: automation.trigger,
        action_type: automation.action_type,
        target_model: automation.target_model,
        description: automation.description,
        is_active: automation.is_active,
        action_config: automation.action_config || {}
      });
    } else {
      this.automationForm.reset();
      this.automationForm.patchValue({ is_active: true });
    }
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedAutomation = null;
    this.isEditing = false;
    this.automationForm.reset();
    this.testResult = null;
  }

  /**
   * Sauvegarde d'automatisation
   */
  saveAutomation(): void {
    if (this.automationForm.valid) {
      this.isLoading = true;
      const formData = this.automationForm.value;

      // Nettoyer les données
      if (typeof formData.action_config === 'string') {
        try {
          formData.action_config = JSON.parse(formData.action_config);
        } catch {
          formData.action_config = {};
        }
      }

      const request = this.isEditing && this.selectedAutomation
        ? this.chatService.updateAutomation(this.selectedAutomation.id!, formData)
        : this.chatService.createAutomation(formData);

      request.subscribe({
        next: (automation) => {
          console.log('Automatisation sauvegardée:', automation);
          this.loadAutomations();
          this.closeModal();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur sauvegarde:', error);
          this.isLoading = false;
        }
      });
    }
  }

  /**
   * Suppression d'automatisation
   */
  deleteAutomation(automation: ChatAutomation): void {
    if (automation.id && confirm(`Supprimer l'automatisation "${automation.name}" ?`)) {
      this.chatService.deleteAutomation(automation.id).subscribe({
        next: () => {
          console.log('Automatisation supprimée');
          this.loadAutomations();
        },
        error: (error) => {
          console.error('Erreur suppression:', error);
        }
      });
    }
  }

  /**
   * Activation/désactivation
   */
  toggleAutomation(automation: ChatAutomation): void {
    if (automation.id) {
      this.chatService.toggleAutomation(automation.id).subscribe({
        next: (response) => {
          console.log('Statut changé:', response);
          this.loadAutomations();
        },
        error: (error) => {
          console.error('Erreur toggle:', error);
        }
      });
    }
  }

  /**
   * Test d'automatisation
   */
  testAutomation(): void {
    if (this.testForm.valid && this.selectedAutomation?.id) {
      const message = this.testForm.get('message')?.value;

      this.chatService.testAutomation(this.selectedAutomation.id, message).subscribe({
        next: (result) => {
          this.testResult = result;
        },
        error: (error) => {
          console.error('Erreur test:', error);
          this.testResult = { error: 'Erreur lors du test' };
        }
      });
    }
  }

  /**
   * Formatage pour l'affichage
   */
  formatActionConfig(config: any): string {
    return JSON.stringify(config, null, 2);
  }

  getActionTypeLabel(type: string): string {
    const actionType = this.actionTypes.find(at => at.value === type);
    return actionType ? actionType.label : type;
  }

  getTargetModelLabel(model: string): string {
    const targetModel = this.targetModels.find(tm => tm.value === model);
    return targetModel ? targetModel.label : model;
  }

  /**
   * Validation des déclencheurs
   */
  getTriggerPatterns(trigger: string): string[] {
    return trigger.split('|').map(t => t.trim()).filter(t => t.length > 0);
  }

  /**
   * Exemples de configuration
   */
  getConfigExample(actionType: string): any {
    const examples = {
      query: {
        model: 'produits',
        method: 'all',
        limit: 10,
        include: ['categorie']
      },
      create: {
        model: 'produit',
        required_fields: ['nom', 'prix', 'categorie_id'],
        default_values: { stock: 0 }
      },
      stats: {
        models: ['produits', 'commandes'],
        calculations: ['count', 'sum', 'avg']
      },
      search: {
        model: 'produits',
        fields: ['nom', 'description'],
        fuzzy: true
      },
      command: {
        action: 'custom_function',
        parameters: {}
      }
    };

    return examples[actionType as keyof typeof examples] || {};
  }

  /**
   * Appliquer un exemple de configuration
   */
  applyConfigExample(): void {
    const actionType = this.automationForm.get('action_type')?.value;
    if (actionType) {
      const example = this.getConfigExample(actionType);
      this.automationForm.patchValue({
        action_config: example
      });
    }
  }

  /**
   * Import/Export des automatisations
   */
  exportAutomations(): void {
    const dataStr = JSON.stringify(this.automations, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `chat_automations_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  }

  importAutomations(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedData = JSON.parse(e.target?.result as string);
          if (Array.isArray(importedData)) {
            // Traiter l'import
            console.log('Données à importer:', importedData);
            // Ici vous pourriez implémenter la logique d'import
          }
        } catch (error) {
          console.error('Erreur parsing JSON:', error);
          alert('Fichier JSON invalide');
        }
      };
      reader.readAsText(file);
    }
  }

  /**
   * Duplication d'automatisation
   */
  duplicateAutomation(automation: ChatAutomation): void {
    const duplicated = {
      ...automation,
      name: `${automation.name} (Copie)`,
      id: undefined
    };

    this.openModal(duplicated);
  }

  /**
   * Recherche et filtrage
   */
  searchTerm = '';
  filterStatus = 'all'; // 'all', 'active', 'inactive'
  filterType = 'all';

  get filteredAutomations(): ChatAutomation[] {
    return this.automations.filter(automation => {
      const matchesSearch = !this.searchTerm ||
        automation.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        automation.trigger.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesStatus = this.filterStatus === 'all' ||
        (this.filterStatus === 'active' && automation.is_active) ||
        (this.filterStatus === 'inactive' && !automation.is_active);

      const matchesType = this.filterType === 'all' ||
        automation.action_type === this.filterType;

      return matchesSearch && matchesStatus && matchesType;
    });
  }

  /**
   * Statistiques des automatisations
   */
  get automationStats() {
    return {
      total: this.automations.length,
      active: this.automations.filter(a => a.is_active).length,
      inactive: this.automations.filter(a => !a.is_active).length,
      byType: this.actionTypes.map(type => ({
        type: type.label,
        count: this.automations.filter(a => a.action_type === type.value).length
      }))
    };
  }
}
