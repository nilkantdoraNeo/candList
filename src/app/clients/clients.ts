import { Component, OnInit, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { supabase } from '../supabase.client';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';

import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatOptionModule } from '@angular/material/core';

@Component({
  selector: 'app-clients',
  standalone: true,
 
  templateUrl: './clients.html',
  styleUrls: ['./clients.css'],
   imports: [
    CommonModule, ReactiveFormsModule, RouterModule,
      CommonModule, RouterModule,
      MatCardModule,
      MatButtonModule,
      MatIconModule,
      MatInputModule,
      MatToolbarModule,
       MatListModule, 
      MatSelectModule,
      MatFormFieldModule,
      MatDividerModule,
      MatOptionModule,

  CommonModule,

  ReactiveFormsModule,

  MatToolbarModule,
  MatButtonModule,
  MatCardModule,
  MatListModule,
  MatIconModule,
  MatFormFieldModule,
  MatInputModule,
  MatSelectModule,
  MatDividerModule


    ]
})
export class Clients implements OnInit {

  clients: any[] = [];
  clientForm: any;
  clientsLoadError = "";

  selectedClient: any = null;
  assignedCandidates: any[] = [];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef
  ) {
    this.clientForm = this.fb.group({
      name: ['', Validators.required]
    });
  }

  async ngOnInit() {
    await this.loadClients();
  }

  async loadClients() {
    this.clientsLoadError = "";
    const { data, error } = await supabase.from('clients').select('*');
    if (error) {
      this.clients = [];
      this.clientsLoadError = error.message || "Failed to load clients.";
      this.cdr.detectChanges();
      return;
    }
    this.clients = data || [];
    this.cdr.detectChanges();
  }

  async addClient() {
    if (this.clientForm.invalid) {
      alert("Enter client name!");
      return;
    }

    const { error } = await supabase.from('clients').insert([
      { name: this.clientForm.value.name }
    ]);

    if (!error) {
      alert("Client added!");
      this.clientForm.reset();
      await this.loadClients();
    }
  }

  async openClient(c: any) {
    this.selectedClient = c;
    this.assignedCandidates = [];
    this.cdr.detectChanges();

    const { data, error } = await supabase
      .from('candidates')
      .select('*')
      .eq('assigned_client_id', c.id);

    this.assignedCandidates = !error ? data || [] : [];
    this.cdr.detectChanges();
  }

  logout() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('loggedIn');
      localStorage.removeItem('loginTime');
    }
    this.router.navigate(['/login']);
  }
}
