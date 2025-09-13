import {Component, OnInit} from '@angular/core';
import {Produit} from "../../models/produit.model";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {ProduitService} from "../../services/produit.service";
import {Router} from "@angular/router";
import {Categorie} from "../../models/categorie.model";
import {CategorieService} from "../../services/categorie.service";

@Component({
  selector: 'app-categorie',
  templateUrl: './categorie.component.html',
  styleUrl: './categorie.component.css'
})
export class CategorieComponent implements OnInit {

  tabCategorie: Categorie[] = [];

  form: FormGroup = new FormGroup({
    nom: new FormControl(''),

  });

  constructor(
    private fb: FormBuilder,
    private categorieservice: CategorieService,
    private router: Router
  ) {
    this.form = this.fb.group({
      nom: ['', Validators.required],
    })
  }
  ngOnInit(): void {
    this.getAll();
  }

  getAll() {
    this.categorieservice.getAllCategories().subscribe(
        (data: Categorie[]) => {
        this.tabCategorie = data;
        console.log("Categorie:", data);
      },
      (error) => {
        console.log(error);
      }
    );
  }

  delete(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette categorie ?')) {
      this.categorieservice.delIndex(id).subscribe(
        () => {
          this.getAll();
          console.log('Categorie supprimée avec succès');
        },
        (error) => {
          console.log('Erreur lors de la suppression:', error);
        }
      );
    }
  }
}
