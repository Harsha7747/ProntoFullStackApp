import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { routes } from '../app.routes';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-loginpage',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './loginpage.html',
  styleUrl: './loginpage.css',
})
export class Loginpage {
  loginform: FormGroup = new FormGroup({
    email: new FormControl(''),
    password: new FormControl('')
  });
  http = inject(HttpClient)
  Login() {
    this.http.post('http://localhost:8080/api/login', this.loginform.value).subscribe((res: any) => {
      console.log(res);
      alert('successfully logined ')
    })
    // console.log(this.loginform.value);
  }

}
