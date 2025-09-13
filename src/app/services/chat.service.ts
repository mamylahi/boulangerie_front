import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import {
  ChatMessage,
  ChatConversation,
  ChatAutomation,
  ChatResponse,
  ChatHelp
} from '../models/chat.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'http://localhost:8000/api/chat';

  // Observable pour les conversations
  private conversationsSubject = new BehaviorSubject<ChatConversation[]>([]);
  public conversations$ = this.conversationsSubject.asObservable();

  // Observable pour la conversation active
  private activeConversationSubject = new BehaviorSubject<ChatConversation | null>(null);
  public activeConversation$ = this.activeConversationSubject.asObservable();

  // Observable pour l'état de frappe
  private typingSubject = new BehaviorSubject<boolean>(false);
  public typing$ = this.typingSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadConversations();
  }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('auth_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  /**
   * Envoyer un message au chat IA
   */
  sendMessage(message: string, conversationId?: number): Observable<ChatResponse> {
    this.setTyping(true);

    const payload = {
      message,
      conversation_id: conversationId
    };

    return this.http.post<ChatResponse>(`${this.apiUrl}/message`, payload, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        this.setTyping(false);

        // Mettre à jour la conversation active
        if (response.conversation_id) {
          this.loadConversation(response.conversation_id);
        }

        return response;
      }),
      catchError(error => {
        this.setTyping(false);
        throw error;
      })
    );
  }

  /**
   * Charger toutes les conversations
   */
  loadConversations(): Observable<ChatConversation[]> {
    return this.http.get<{data: ChatConversation[]}>(`${this.apiUrl}/conversations`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        const conversations = response.data || [];
        this.conversationsSubject.next(conversations);
        return conversations;
      })
    );
  }

  /**
   * Charger une conversation spécifique
   */
  loadConversation(conversationId: number): Observable<ChatConversation> {
    return this.http.get<ChatConversation>(`${this.apiUrl}/conversations/${conversationId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(conversation => {
        this.activeConversationSubject.next(conversation);
        return conversation;
      })
    );
  }

  /**
   * Créer une nouvelle conversation
   */
  createConversation(title?: string): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(`${this.apiUrl}/conversations`,
      { title: title || 'Nouvelle conversation' },
      { headers: this.getHeaders() }
    ).pipe(
      map(conversation => {
        this.loadConversations(); // Recharger la liste
        this.activeConversationSubject.next(conversation);
        return conversation;
      })
    );
  }

  /**
   * Archiver une conversation
   */
  archiveConversation(conversationId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/conversations/${conversationId}/archive`, {}, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        this.loadConversations(); // Recharger la liste
        return response;
      })
    );
  }

  /**
   * Supprimer une conversation
   */
  deleteConversation(conversationId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/conversations/${conversationId}`, {
      headers: this.getHeaders()
    }).pipe(
      map(response => {
        this.loadConversations(); // Recharger la liste

        // Si c'était la conversation active, la réinitialiser
        const activeConv = this.activeConversationSubject.value;
        if (activeConv && activeConv.id === conversationId) {
          this.activeConversationSubject.next(null);
        }

        return response;
      })
    );
  }

  /**
   * Obtenir l'aide
   */
  getHelp(): Observable<ChatHelp> {
    return this.http.get<ChatHelp>(`${this.apiUrl}/help`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Obtenir les suggestions
   */
  getSuggestions(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/suggestions`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Gestion des automatisations (admin)
   */
  getAutomations(): Observable<ChatAutomation[]> {
    return this.http.get<ChatAutomation[]>(`${this.apiUrl}/automations`, {
      headers: this.getHeaders()
    });
  }

  createAutomation(automation: Partial<ChatAutomation>): Observable<ChatAutomation> {
    return this.http.post<ChatAutomation>(`${this.apiUrl}/automations`, automation, {
      headers: this.getHeaders()
    });
  }

  updateAutomation(id: number, automation: Partial<ChatAutomation>): Observable<ChatAutomation> {
    return this.http.put<ChatAutomation>(`${this.apiUrl}/automations/${id}`, automation, {
      headers: this.getHeaders()
    });
  }

  deleteAutomation(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/automations/${id}`, {
      headers: this.getHeaders()
    });
  }

  toggleAutomation(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/automations/${id}/toggle`, {}, {
      headers: this.getHeaders()
    });
  }

  testAutomation(id: number, message: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/automations/${id}/test`, { message }, {
      headers: this.getHeaders()
    });
  }

  /**
   * Méthodes utilitaires
   */
  setActiveConversation(conversation: ChatConversation | null): void {
    this.activeConversationSubject.next(conversation);
  }

  getActiveConversation(): ChatConversation | null {
    return this.activeConversationSubject.value;
  }

  setTyping(typing: boolean): void {
    this.typingSubject.next(typing);
  }

  /**
   * Formatage des messages
   */
  formatMessageContent(content: string): string {
    // Convertir markdown simple en HTML
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // **text** -> bold
      .replace(/\*(.*?)\*/g, '<em>$1</em>') // *text* -> italic
      .replace(/\n/g, '<br>') // Retours à la ligne
      .replace(/• /g, '&bull; '); // Puces
  }

  /**
   * Détecter les commandes dans un message
   */
  detectCommands(message: string): string[] {
    const commands = [];
    const lowerMessage = message.toLowerCase();

    const commandPatterns = [
      { pattern: /voir\s+produits|liste\s+produits|produits\s+disponibles/, command: 'list_products' },
      { pattern: /voir\s+commandes|liste\s+commandes|commandes\s+récentes/, command: 'list_orders' },
      { pattern: /statistiques|stats|chiffres/, command: 'show_stats' },
      { pattern: /rechercher|chercher|trouver/, command: 'search' },
      { pattern: /aide|help/, command: 'help' }
    ];

    for (const { pattern, command } of commandPatterns) {
      if (pattern.test(lowerMessage)) {
        commands.push(command);
      }
    }

    return commands;
  }

  /**
   * Suggérer des actions basées sur le message
   */
  suggestActions(message: string): string[] {
    const suggestions = [];
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('produit')) {
      suggestions.push('Voir tous les produits', 'Créer un nouveau produit');
    }

    if (lowerMessage.includes('commande')) {
      suggestions.push('Voir les commandes récentes', 'Rechercher une commande');
    }

    if (lowerMessage.includes('statistique') || lowerMessage.includes('chiffre')) {
      suggestions.push('Afficher le tableau de bord', 'Voir les ventes du mois');
    }

    return suggestions;
  }

  /**
   * Vérifier si l'utilisateur peut utiliser les fonctionnalités admin
   */
  canManageAutomations(): boolean {
    const user = JSON.parse(localStorage.getItem('current_user') || '{}');
    return user.role === 'ADMIN';
  }

  /**
   * Parser les actions exécutées pour affichage
   */
  parseExecutedActions(actions: any[]): string {
    if (!actions || actions.length === 0) {
      return '';
    }

    return actions.map(action => {
      if (action.error) {
        return `❌ ${action.automation}: ${action.error}`;
      } else {
        return `✅ ${action.automation} exécuté`;
      }
    }).join('\n');
  }

  /**
   * Obtenir l'icône pour un type d'action
   */
  getActionIcon(actionType: string): string {
    const icons: { [key: string]: string } = {
      'query': '📋',
      'create': '➕',
      'stats': '📊',
      'search': '🔍',
      'command': '⚡'
    };

    return icons[actionType] || '🤖';
  }

  /**
   * Nettoyer les conversations anciennes (optionnel)
   */
  cleanupOldConversations(daysOld: number = 30): Observable<any> {
    return this.http.delete(`${this.apiUrl}/conversations/cleanup`, {
      headers: this.getHeaders(),
      params: { days: daysOld.toString() }
    });
  }
}
