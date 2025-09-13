import { NgModule } from '@angular/core';
import { BrowserModule, provideClientHydration } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { CategorieComponent } from './components/categorie/categorie.component';
import { CommandeComponent } from './components/commande/commande.component';
import { CommandeProduitComponent } from './components/commande-produit/commande-produit.component';
import { FactureComponent } from './components/facture/facture.component';
import { LivraisonComponent } from './components/livraison/livraison.component';
import { PackComponent } from './components/pack/pack.component';
import { ProduitComponent } from './components/produit/produit.component';
import { PromotionComponent } from './components/promotion/promotion.component';
import { UserComponent } from './components/user/user.component';
import {NavbarComponent} from './components/navbar/navbar.component';
import { HttpClientModule } from '@angular/common/http';
import {AddUserComponent} from "./components/user/add-user/add-user.component";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {AddProduitComponent} from "./components/produit/add-produit/add-produit.component";
import {AddCommandeComponent} from "./components/commande/add-commande/add-commande.component";
import {AddCategorieComponent} from "./components/categorie/add-categorie/add-categorie.component";
import { AddPackComponent } from './components/pack/add-pack/add-pack.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { PanierComponent } from './components/panier/panier.component';
import { ChatIAComponent } from './components/chat-ia/chat-ia.component';
import { ChatAdminComponent } from './components/chat-admin/chat-admin.component';
@NgModule({
  declarations: [
    AppComponent,
    CategorieComponent,
    CommandeComponent,
    CommandeProduitComponent,
    FactureComponent,
    LivraisonComponent,
    PackComponent,
    ProduitComponent,
    PromotionComponent,
    UserComponent,
    AddUserComponent,
    AddProduitComponent,
    AddCommandeComponent,
    AddCategorieComponent,
    AddPackComponent,
    DashboardComponent,
    LoginComponent,
    RegisterComponent,
    ChatIAComponent,
    ChatAdminComponent

  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    NavbarComponent,
    PanierComponent,
  ],
  providers: [
    provideClientHydration()
  ],
  exports: [
    NavbarComponent
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
