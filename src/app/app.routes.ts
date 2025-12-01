import { Routes } from '@angular/router';
import { ElectionCreate } from './features/admin/pages/election-create';
import { ElectionDetails } from './features/admin/pages/election-details';
import { ElectionsList } from './features/admin/pages/elections-list';
import { ElectionVote } from './features/voter/pages/election-vote';
import { PublicElections } from './features/voter/pages/public-elections';
import { LoginPage } from './features/auth/login';
import { RegisterPage } from './features/auth/register';
import { AuthGuard } from './core/guards/auth.guard';
import {ElectionResultsPublic} from './features/voter/pages/election-results-public/election-results-public';

export const routes: Routes = [
  { path: '', redirectTo: 'elections', pathMatch: 'full' },

  { path: 'auth/login', component: LoginPage },
  { path: 'auth/register', component: RegisterPage },

  // защищённые роуты
  { path: 'admin/elections', component: ElectionsList, canActivate: [AuthGuard] },
  { path: 'admin/elections/create', component: ElectionCreate, canActivate: [AuthGuard] },
  { path: 'admin/elections/:id', component: ElectionDetails, canActivate: [AuthGuard] },

  // публичные
  { path: 'elections', component: PublicElections },
  { path: 'elections/:id', component: ElectionVote },
  {
    path: 'elections/:id/results',
    component: ElectionResultsPublic,
  }

];
