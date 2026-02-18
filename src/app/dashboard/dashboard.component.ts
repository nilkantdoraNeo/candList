import { Component, OnInit, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { supabase } from '../supabase.client';

// Angular Material
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatOptionModule } from '@angular/material/core';

// Date & Time picker
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  imports: [
  CommonModule,
  FormsModule,
  RouterModule,
  MatToolbarModule,
  MatButtonModule,
  MatCardModule,
  MatIconModule,
  MatInputModule,
  MatSelectModule,
  MatFormFieldModule,
  MatDividerModule,
  MatOptionModule,
  MatDatepickerModule,
  MatNativeDateModule
]

})
export class DashboardComponent implements OnInit {

  scheduleModalOpen = false;
  selectedCandidateForInterview: any = null;

  interviewerName = "";
  interviewerEmail = "";
  interviewDate: any = "";
  interviewTime: any = "";
  duration = 30;

  candidates: any[] = [];
  filteredCandidates: any[] = [];
  activeFilter: string = "all";
  selectedCandidate: any = null;
  clients: any[] = [];
  selectedClient: { [key: string]: any } = {};
  stats = {
    total: 0,
    newToday: 0,
    newYesterday: 0,
    bookmarked: 0,
    interviews: 0,
    selected: 0
  };

  experienceFilterOptions = [
    "All","Less than 1 year","1 - 2 years","2 - 3 years","3 - 4 years","4 - 5 years",
    "5 - 6 years","6 - 7 years","7 - 8 years","8 - 9 years","9 - 10 years","10 - 11 years"
  ];
  skillFilterOptions = [
    "JavaScript","TypeScript","Angular","React","Vue",
    "Node.js","Express","Python","Django","Flask",
    "Java","Spring Boot","C#",".NET","PHP","Laravel",
    "SQL","PostgreSQL","MySQL","MongoDB",
    "AWS","Azure","GCP","Docker","Kubernetes",
    "HTML","CSS","Sass","Tailwind","Bootstrap",
    "QA","Selenium","Cypress","Jest"
  ];
  showOtherSkills = false;

  selectedExperience: string = "All";
  selectedSort: string = "recent";
  selectedSkills: string[] = [];

  constructor(
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {         
    await this.loadClients();
    await this.loadCandidates();
    await this.loadInterviews();
    await this.applyAllFilters();
    this.activeFilter = "all";
    this.applyAllFilters();
  }

  async loadCandidates() {
    const { data } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at', { ascending: false });

    this.candidates = data || [];
    this.computeStats();
    this.applyAllFilters();
  }

  async loadInterviews() {
    const { data } = await supabase.from("interviews").select("*");

    data?.forEach(interview => {
      const c = this.candidates.find(x => x.id === interview.candidate_id);
      if (c) c.interview = interview;
    });
    this.computeStats();
    this.applyAllFilters();
  }

  applyFilter(filter: string) {
    this.activeFilter = filter;
    this.applyAllFilters();
  }

  applyAllFilters() {
    let data = [...this.candidates];

    if (this.activeFilter === "all") {
      // no-op
    } else if (this.activeFilter === "bookmarked")
      data = data.filter(c => c.is_bookmarked);

    else if (this.activeFilter === "selected")
      data = data.filter(c => c.status === 1);

    else if (this.activeFilter === "rejected")
      data = data.filter(c => c.status === 0);

    else if (this.activeFilter === "interviews")
      data = data.filter(c => c.interview);

    if (this.selectedExperience !== "All")
      data = data.filter(c => c.experience === this.selectedExperience);

    if (this.selectedSkills.length > 0) {
      data = data.filter(c => {
        const skills: string[] = Array.isArray(c.skills) ? c.skills : [];
        const inList = (s: string) => skills.includes(s);
        const isOther = (s: string) => !this.skillFilterOptions.includes(s);

        const mustMatchSelected = this.selectedSkills.every(inList);
        const matchesOther = !this.showOtherSkills || skills.some(isOther);

        return mustMatchSelected && matchesOther;
      });
    } else if (this.showOtherSkills) {
      data = data.filter(c => {
        const skills: string[] = Array.isArray(c.skills) ? c.skills : [];
        return skills.some(s => !this.skillFilterOptions.includes(s));
      });
    }

    if (this.selectedSort === "recent")
      data.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    else
      data.sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    this.filteredCandidates = data;
    this.cdr.detectChanges();
  }

  computeStats() {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isSameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    let newToday = 0;
    let newYesterday = 0;

    for (const c of this.candidates) {
      const created = new Date(c.created_at);
      if (isSameDay(created, today)) newToday += 1;
      else if (isSameDay(created, yesterday)) newYesterday += 1;
    }

    this.stats = {
      total: this.candidates.length,
      newToday,
      newYesterday,
      bookmarked: this.candidates.filter(c => c.is_bookmarked).length,
      interviews: this.candidates.filter(c => c.interview).length,
      selected: this.candidates.filter(c => c.status === 1).length
    };
  }

  getCreatedLabel(c: any) {
    const created = new Date(c.created_at);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isSameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    if (isSameDay(created, today)) return "Today";
    if (isSameDay(created, yesterday)) return "Yesterday";
    return created.toLocaleDateString();
  }

  async toggleBookmark(c: any) {
    c.is_bookmarked = !c.is_bookmarked;

    await supabase
      .from('candidates')
      .update({ is_bookmarked: c.is_bookmarked })
      .eq('id', c.id);

    this.applyAllFilters();
  }

  openScheduleModal(c: any) {
    this.selectedCandidateForInterview = c;
    this.scheduleModalOpen = true;
  }

  closeScheduleModal() {
    this.scheduleModalOpen = false;
    this.interviewerName = "";
    this.interviewerEmail = "";
    this.interviewDate = "";
    this.interviewTime = "";
  }

  async scheduleInterview() {
    if (!this.interviewerName || !this.interviewerEmail || !this.interviewDate || !this.interviewTime) {
      return alert("Please fill all fields");
    }

    const startDate = new Date(this.interviewDate);
    const [h, m] = String(this.interviewTime).split(":").map(Number);
    if (Number.isFinite(h) && Number.isFinite(m)) {
      startDate.setHours(h, m, 0, 0);
    }
    const startIso = startDate.toISOString();
    const dateLabel = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, "0")}-${String(startDate.getDate()).padStart(2, "0")}`;

    const body = {
      candidate_id: this.selectedCandidateForInterview.id,
      candidate_email: this.selectedCandidateForInterview.email,
      candidate_name: this.selectedCandidateForInterview.name,
      interviewer_name: this.interviewerName,
      interviewer_email: this.interviewerEmail,
      start: startIso,
      date: dateLabel,
      time: this.interviewTime,
      duration: this.duration
    };

    try {
      const response = await fetch("http://localhost:3333/scheduleInterview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const result = await response.json();

      if (response.ok && result.ok) {
        alert("Interview Scheduled!");
        this.closeScheduleModal();
        await this.loadInterviews();
        this.applyAllFilters();
      } else {
        alert("Failed: " + (result?.error || response.statusText));
      }
    } catch (err: any) {
      alert("Failed to reach scheduling server. Make sure `npm run start:api` is running.");
    }
  }

  async loadClients() {
    const { data } = await supabase.from('clients').select('*');
    this.clients = data || [];
  }

  openTimePicker(input: HTMLInputElement) {
    if (typeof (input as any).showPicker === "function") {
      (input as any).showPicker();
    } else {
      input.focus();
    }
  }

  async assignCandidate(c: any) {
    const clientId = this.selectedClient[c.id];
    if (!clientId) {
      alert("Please select a client first.");
      return;
    }

    const { error } = await supabase
      .from('candidates')
      .update({ assigned_client_id: clientId })
      .eq('id', c.id);

    if (error) {
      alert("Failed to assign candidate.");
      return;
    }

    c.assigned_client_id = clientId;
    this.applyAllFilters();
  }

  viewCandidate(c: any) {
    this.selectedCandidate = c;
  }

  async downloadResume(candidate: any) {
    const resumeUrl = candidate?.resume_url;
    if (!resumeUrl) {
      alert("Resume not available.");
      return;
    }

    if (!isPlatformBrowser(this.platformId)) return;

    const fileName = this.getResumeFileName(resumeUrl, candidate?.name);

    try {
      const response = await fetch(resumeUrl);
      if (!response.ok) throw new Error(`Failed to fetch resume: ${response.status}`);

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      this.triggerDownload(blobUrl, fileName);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      // Fallback for storage hosts that block CORS fetches.
      this.triggerDownload(resumeUrl, fileName, true);
    }
  }

  private triggerDownload(url: string, fileName: string, openInNewTab = false) {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;

    if (openInNewTab) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  private getResumeFileName(resumeUrl: string, candidateName?: string) {
    try {
      const pathname = new URL(resumeUrl).pathname;
      const sourceName = decodeURIComponent(pathname.split("/").pop() || "");
      const cleanedName = sourceName.replace(/^\d+_/, "");
      if (cleanedName) return cleanedName;
    } catch {
      // Ignore parse errors and use fallback file name.
    }

    const safeName = String(candidateName || "candidate")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    return `${safeName || "candidate"}-resume`;
  }

  closeViewModal() {
    this.selectedCandidate = null;
  }

  logout() {
    if (isPlatformBrowser(this.platformId))
      {
        localStorage.removeItem("loggedIn");
        localStorage.removeItem("loginTime");
      }

    this.router.navigate(['/login']);
  }

  async updateStatus(c: any, status: number) {
    await supabase
      .from('candidates')
      .update({ status })
      .eq('id', c.id);

    c.status = status;
    this.applyAllFilters();
  }
}
