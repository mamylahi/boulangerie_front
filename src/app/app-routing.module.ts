import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {UserComponent} from "./components/user/user.component";
import {CategorieComponent} from "./components/categorie/categorie.component";
import {CommandeComponent} from "./components/commande/commande.component";
import {PackComponent} from "./components/pack/pack.component";
import {ProduitComponent} from "./components/produit/produit.component";
import {PromotionComponent} from "./components/promotion/promotion.component";
import {AddUserComponent} from "./components/user/add-user/add-user.component";
import {AddProduitComponent} from "./components/produit/add-produit/add-produit.component";
import {AddCategorieComponent} from "./components/categorie/add-categorie/add-categorie.component";
import {AddCommandeComponent} from "./components/commande/add-commande/add-commande.component";
import {AddPackComponent} from "./components/pack/add-pack/add-pack.component";
import {DashboardComponent} from "./components/dashboard/dashboard.component";
import {LoginComponent} from "./components/login/login.component";
import {RegisterComponent} from "./components/register/register.component";
import {PanierComponent} from "./components/panier/panier.component";
import {ChatIAComponent} from "./components/chat-ia/chat-ia.component";

const routes: Routes = [
  { path: 'register', component: RegisterComponent },
  { path: '', component: LoginComponent },
  { path: 'login', component: LoginComponent },
  { path: 'pannier', component: PanierComponent },
  { path: 'dashboard', component: DashboardComponent},
  { path: 'user', component: UserComponent},
  { path: 'AddUser', component: AddUserComponent},
  { path: 'AddUser/:id', component: AddUserComponent},
  { path: 'produit', component: ProduitComponent},
  { path: 'boutique', component: ProduitComponent},
  { path: 'AddProduit', component: AddProduitComponent},
  { path: 'AddProduit/:id', component: AddProduitComponent},
  { path: 'categorie', component: CategorieComponent},
  { path: 'AddCategorie', component: AddCategorieComponent},
  { path: 'AddCategorie/:id', component: AddCategorieComponent},
  { path: 'commande', component: CommandeComponent},
  { path: 'mescommandes', component: CommandeComponent},
  { path: 'AddCommande', component: AddCommandeComponent},
  { path: 'AddCommande/:id', component: AddCommandeComponent},
  { path: 'pack', component: PackComponent},
  { path: 'AddPack', component: AddPackComponent},
  { path: 'AddPack/:id', component: AddPackComponent},
  { path: 'promotion', component: PromotionComponent},
  { path: 'chat-ia', component: ChatIAComponent},
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  declarations: [
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
