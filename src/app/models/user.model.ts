import { UserRole } from "./user-role.enum";

export class User {
  public id?: number;
  public name: string;
  public email: string;
  public email_verified_at?: Date | null;
  public password?: string;
  public role: UserRole;
  public remember_token?: string;
  public created_at?: Date;
  public updated_at?: Date;

  constructor(data: Partial<User> = {}) {
    this.id = data.id;
    this.name = data.name || '';
    this.email = data.email || '';
    this.email_verified_at = data.email_verified_at;
    this.password = data.password;
    this.role = data.role || UserRole.CLIENT;
    this.remember_token = data.remember_token;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Méthodes utilitaires
  public isAdmin(): boolean {
    return this.role === UserRole.ADMIN;
  }

  public isEmploye(): boolean {
    return this.role === UserRole.EMPLOYE;
  }

  public isClient(): boolean {
    return this.role === UserRole.CLIENT;
  }

  public hasVerifiedEmail(): boolean {
    return this.email_verified_at !== null && this.email_verified_at !== undefined;
  }

  public getDisplayName(): string {
    return this.name || this.email;
  }

  // Méthode pour convertir en objet plain pour les API calls
  public toJSON(): any {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      email_verified_at: this.email_verified_at,
      role: this.role,
      remember_token: this.remember_token,
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }

  // Méthode statique pour créer une instance depuis les données API
  public static fromJSON(data: any): User {
    const user = new User();
    user.id = data.id;
    user.name = data.name;
    user.email = data.email;
    user.email_verified_at = data.email_verified_at ? new Date(data.email_verified_at) : null;
    user.role = data.role || UserRole.CLIENT;
    user.remember_token = data.remember_token;
    user.created_at = data.created_at ? new Date(data.created_at) : undefined;
    user.updated_at = data.updated_at ? new Date(data.updated_at) : undefined;
    return user;
  }


}

// Interface pour les données de connexion
export interface LoginRequest {
  email: string;
  password: string;
}

// Interface pour les données d'inscription
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: UserRole;
}

// Interface pour la réponse d'authentification
export interface AuthResponse {
  user: User;
  token?: string;
  message?: string;
}

