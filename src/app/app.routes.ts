import { Routes } from '@angular/router';
import { AuthGuard } from './auth.guard';

export const routes: Routes = [

  // Public candidate form (default screen)
  {
    path: '',
    title: 'Mimio Recruit | Candidate Application Form',
    data: {
      seo: {
        title: 'Mimio Recruit | Candidate Application Form',
        description:
          'Apply to Mimio Recruit for software and engineering opportunities. Submit your resume, skills, experience, and notice details in one quick application form.',
        keywords:
          'mimio recruit, candidate application, software jobs, engineering careers, submit resume, tech hiring',
        robots: 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1',
        ogType: 'website'
      }
    },
    loadComponent: () =>
      import('./candidate-form/candidate-form.component').then(
        m => m.CandidateFormComponent
      )
  },

  // Login page (public)
  {
    path: 'login',
    title: 'Mimio Recruit | Login',
    data: {
      seo: {
        title: 'Mimio Recruit | Login',
        description: 'Secure sign in for Mimio Recruit administrators and recruiters.',
        robots: 'noindex,nofollow,noarchive',
        ogType: 'website'
      }
    },
    loadComponent: () =>
      import('./login/login.component').then(m => m.LoginComponent)
  },

  // Dashboard (protected)
  {
    path: 'dashboard',
    title: 'Mimio Recruit | Dashboard',
    data: {
      seo: {
        title: 'Mimio Recruit | Dashboard',
        description: 'Recruiter dashboard for managing candidates, interviews, and hiring pipeline.',
        robots: 'noindex,nofollow,noarchive',
        ogType: 'website'
      }
    },
    loadComponent: () =>
      import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },

  // Clients (protected)
  {
    path: 'clients',
    title: 'Mimio Recruit | Clients',
    data: {
      seo: {
        title: 'Mimio Recruit | Clients',
        description: 'Client management for recruiter assignments and candidate tracking.',
        robots: 'noindex,nofollow,noarchive',
        ogType: 'website'
      }
    },
    loadComponent: () =>
      import('./clients/clients').then(m => m.Clients),
    canActivate: [AuthGuard]
  },

  // Fallback → show candidate form
  {
    path: '**',
    redirectTo: ''
  }
];
