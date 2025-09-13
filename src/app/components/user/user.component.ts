import { Component } from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {User} from "../../models/user.model";
import {AuthService} from "../../services/auth.service";
import {Router} from "@angular/router";

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrl: './user.component.css'
})
export class UserComponent {

  tabUser: User[] = [];

  form: FormGroup = new FormGroup({
    name: new FormControl(''),
    email: new FormControl(''),
    password: new FormControl(''),
    role: new FormControl(''),
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService, // Correction: utilisation d'authService au lieu de userService
    private router: Router
  ) {
    this.form = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      email: ['', Validators.required],
      password: ['', Validators.required],
      role: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.getAll();
  }

  getAll() {
    this.authService.getAllUsers().subscribe( // Correction: utilisation d'authService
      (data: User[]) => {
        this.tabUser = data;
        console.log("data", data);
      },
      (error) => {
        console.log(error);
      }
    );
  }

  delete(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) { // Ajout d'une confirmation
      this.authService.delIndex(id).subscribe( // Correction: utilisation d'authService
        () => {
          this.getAll();
          console.log('Utilisateur supprimé avec succès');
        },
        (error) => {
          console.log('Erreur lors de la suppression:', error);
        }
      );
    }
  }
}
