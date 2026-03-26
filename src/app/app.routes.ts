import { Routes } from '@angular/router';
import { PromptType } from './services/data-storage.service';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'create',
  },
  {
    path: 'create',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'IMAGE_CREATE' satisfies PromptType },
  },
  {
    path: 'gallery',
    loadComponent: () =>
      import('./pages/gallery/gallery.component').then((m) => m.GalleryComponent),
  },
  {
    path: 'create/edit/:promptId',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'IMAGE_EDIT' satisfies PromptType },
  },
  {
    path: 'create/character/sheet',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'CHARACTER_SHEET' satisfies PromptType },
  },
  {
    path: 'create/character/face',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'FACE_CREATE' satisfies PromptType },
  },
  {
    path: 'create/video',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'VIDEO_CREATE' satisfies PromptType },
  },
  {
    path: 'create/video/:promptId',
    loadComponent: () => import('./pages/create/create.component').then((m) => m.CreateComponent),
    data: { promptType: 'VIDEO_CREATE' satisfies PromptType },
  },
];
