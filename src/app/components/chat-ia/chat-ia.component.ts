import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import {
  ChatMessage,
  ChatConversation,
  ChatResponse,
  ChatHelp
} from '../../models/chat.model';

@Component({
  selector: 'app-chat-ia',
  templateUrl: './chat-ia.component.html',
  styleUrls: ['./chat-ia.component.css']
})
export class ChatIAComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  // Formulaire
  messageForm: FormGroup;

  // Données
  conversations: ChatConversation[] = [];
  activeConversation: ChatConversation | null = null;
  messages: ChatMessage[] = [];
  suggestions: string[] = [];
  help: ChatHelp | null = null;

  // État
  isLoading = false;
  isTyping = false;
  showSidebar = true;
  showHelp = false;
  currentUser: any;

  // Contrôle du cycle de vie
  private destroy$ = new Subject<void>();

  // Auto-scroll
  private shouldScrollToBottom = false;

  constructor(
    private fb: FormBuilder,
    private chatService: ChatService,
    private authService: AuthService
  ) {
    this.messageForm = this.fb.group({
      message: ['', [Validators.required, Validators.maxLength(2000)]]
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadInitialData();
    this.setupSubscriptions();
    this.loadSuggestions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  /**
   * Configuration initiale
   */
  private loadInitialData(): void {
    this.chatService.loadConversations().subscribe({
      next: (conversations) => {
        this.conversations = conversations;

        // Sélectionner la première conversation active ou créer une nouvelle
        const activeConv = conversations.find(c => c.status === 'active');
        if (activeConv) {
          this.selectConversation(activeConv);
        } else if (conversations.length === 0) {
          this.createNewConversation();
        }
      },
      error: (error) => {
        console.error('Erreur chargement conversations:', error);
      }
    });
  }

  private setupSubscriptions(): void {
    // S'abonner aux conversations
    this.chatService.conversations$
      .pipe(takeUntil(this.destroy$))
      .subscribe(conversations => {
        this.conversations = conversations;
      });

    // S'abonner à la conversation active
    this.chatService.activeConversation$
      .pipe(takeUntil(this.destroy$))
      .subscribe(conversation => {
        this.activeConversation = conversation;
        this.messages = conversation?.messages || [];
        this.shouldScrollToBottom = true;
      });

    // S'abonner à l'état de frappe
    this.chatService.typing$
      .pipe(takeUntil(this.destroy$))
      .subscribe(typing => {
        this.isTyping = typing;
      });
  }

  /**
   * Gestion des conversations
   */
  selectConversation(conversation: ChatConversation): void {
    if (conversation.id) {
      this.chatService.loadConversation(conversation.id).subscribe({
        error: (error) => {
          console.error('Erreur sélection conversation:', error);
        }
      });
    }
  }

  createNewConversation(): void {
    this.chatService.createConversation().subscribe({
      next: (conversation) => {
        console.log('Nouvelle conversation créée:', conversation);
      },
      error: (error) => {
        console.error('Erreur création conversation:', error);
      }
    });
  }

  archiveConversation(conversation: ChatConversation): void {
    if (conversation.id && confirm('Archiver cette conversation ?')) {
      this.chatService.archiveConversation(conversation.id).subscribe({
        next: () => {
          console.log('Conversation archivée');
        },
        error: (error) => {
          console.error('Erreur archivage:', error);
        }
      });
    }
  }

  deleteConversation(conversation: ChatConversation): void {
    if (conversation.id && confirm('Supprimer définitivement cette conversation ?')) {
      this.chatService.deleteConversation(conversation.id).subscribe({
        next: () => {
          console.log('Conversation supprimée');
        },
        error: (error) => {
          console.error('Erreur suppression:', error);
        }
      });
    }
  }

  /**
   * Envoi de messages
   */
  sendMessage(): void {
    if (this.messageForm.valid && !this.isLoading) {
      const messageContent = this.messageForm.get('message')?.value.trim();

      if (!messageContent) return;

      this.isLoading = true;

      // Ajouter le message utilisateur immédiatement à l'affichage
      const userMessage: ChatMessage = {
        conversation_id: this.activeConversation?.id || 0,
        role: 'user',
        content: messageContent,
        created_at: new Date()
      };

      this.messages.push(userMessage);
      this.shouldScrollToBottom = true;

      // Vider le formulaire
      this.messageForm.reset();

      // Envoyer à l'API
      this.chatService.sendMessage(messageContent, this.activeConversation?.id)
        .subscribe({
          next: (response: ChatResponse) => {
            if (response.success && response.message) {
              // Remplacer ou ajouter la réponse de l'assistant
              const assistantMessage = response.message;
              this.messages.push(assistantMessage);
              this.shouldScrollToBottom = true;

              // Afficher les actions exécutées si disponibles
              if (response.actions_executed && response.actions_executed.length > 0) {
                this.showActionsExecuted(response.actions_executed);
              }
            } else if (response.error) {
              this.showErrorMessage(response.error);
            }
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Erreur envoi message:', error);
            this.showErrorMessage('Erreur lors de l\'envoi du message');
            this.isLoading = false;
          }
        });
    }
  }

  sendSuggestion(suggestion: string): void {
    this.messageForm.patchValue({ message: suggestion });
    this.sendMessage();
  }

  /**
   * Gestion de l'interface
   */
  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        const container = this.messagesContainer.nativeElement;
        container.scrollTop = container.scrollHeight;
      }
    } catch (err) {
      console.error('Erreur scroll:', err);
    }
  }

  toggleSidebar(): void {
    this.showSidebar = !this.showSidebar;
  }

  toggleHelp(): void {
    if (!this.help) {
      this.loadHelp();
    }
    this.showHelp = !this.showHelp;
  }

  private loadHelp(): void {
    this.chatService.getHelp().subscribe({
      next: (help) => {
        this.help = help;
      },
      error: (error) => {
        console.error('Erreur chargement aide:', error);
      }
    });
  }

  private loadSuggestions(): void {
    this.chatService.getSuggestions().subscribe({
      next: (suggestions) => {
        this.suggestions = suggestions;
      },
      error: (error) => {
        console.error('Erreur chargement suggestions:', error);
      }
    });
  }

  /**
   * Gestion des erreurs et notifications
   */
  private showErrorMessage(error: string): void {
    const errorMessage: ChatMessage = {
      conversation_id: this.activeConversation?.id || 0,
      role: 'system',
      content: `❌ ${error}`,
      created_at: new Date()
    };

    this.messages.push(errorMessage);
    this.shouldScrollToBottom = true;
  }

  private showActionsExecuted(actions: any[]): void {
    const actionsText = this.chatService.parseExecutedActions(actions);
    if (actionsText) {
      const actionMessage: ChatMessage = {
        conversation_id: this.activeConversation?.id || 0,
        role: 'system',
        content: `🔧 Actions exécutées:\n${actionsText}`,
        created_at: new Date()
      };

      this.messages.push(actionMessage);
      this.shouldScrollToBottom = true;
    }
  }

  /**
   * Méthodes utilitaires pour le template
   */
  formatMessageContent(content: string): string {
    return this.chatService.formatMessageContent(content);
  }

  getMessageTime(message: ChatMessage): string {
    if (!message.created_at) return '';

    const date = new Date(message.created_at);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getConversationPreview(conversation: ChatConversation): string {
    if (!conversation.messages || conversation.messages.length === 0) {
      return 'Nouvelle conversation';
    }

    const lastMessage = conversation.messages[conversation.messages.length - 1];
    return lastMessage.content.substring(0, 50) + (lastMessage.content.length > 50 ? '...' : '');
  }

  isUserMessage(message: ChatMessage): boolean {
    return message.role === 'user';
  }

  isAssistantMessage(message: ChatMessage): boolean {
    return message.role === 'assistant';
  }

  isSystemMessage(message: ChatMessage): boolean {
    return message.role === 'system';
  }

  canManageAutomations(): boolean {
    return this.chatService.canManageAutomations();
  }

  /**
   * Gestion du clavier
   */
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  /**
   * Actions rapides
   */
  quickActions = [
    { label: 'Voir produits', command: 'voir produits', icon: '📦' },
    { label: 'Commandes récentes', command: 'voir commandes récentes', icon: '📋' },
    { label: 'Statistiques', command: 'statistiques', icon: '📊' },
    { label: 'Aide', command: 'aide', icon: '❓' }
  ];

  executeQuickAction(command: string): void {
    this.messageForm.patchValue({ message: command });
    this.sendMessage();
  }

  /**
   * Recherche dans les conversations
   */
  searchTerm = '';

  searchConversations(): ChatConversation[] {
    if (!this.searchTerm.trim()) {
      return this.conversations;
    }

    return this.conversations.filter(conv =>
      conv.title.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
      conv.messages?.some(msg =>
        msg.content.toLowerCase().includes(this.searchTerm.toLowerCase())
      )
    );
  }

  /**
   * Export de conversation
   */
  exportConversation(conversation: ChatConversation): void {
    if (!conversation.messages || conversation.messages.length === 0) {
      alert('Aucun message à exporter');
      return;
    }

    const exportData = {
      conversation: {
        title: conversation.title,
        created_at: conversation.created_at,
        status: conversation.status
      },
      messages: conversation.messages.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.created_at
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `conversation_${conversation.id}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  }

  /**
   * Nettoyage des ressources
   */
  clearAllMessages(): void {
    if (confirm('Effacer tous les messages de cette conversation ?')) {
      this.messages = [];
      // Optionnel: appeler l'API pour persister le nettoyage
    }
  }
}
