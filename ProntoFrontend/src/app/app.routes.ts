import { Routes } from '@angular/router';
import { Loginpage } from './loginpage/loginpage';
import { Registrationpage } from './registrationpage/registrationpage';

export const routes: Routes = [{
    path:'login',component:Loginpage
},
{path:'reg',component:Registrationpage}
];
