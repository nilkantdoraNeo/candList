import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { supabase } from '../supabase.client';

// Angular Material imports
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatOptionModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

@Component({
  selector: 'app-candidate-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatOptionModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './candidate-form.html',
  styleUrls: ['./candidate-form.css']
})
export class CandidateFormComponent {

  candidateForm: FormGroup;
  resumeFile: File | null = null;
  isSubmitting = false;

  experienceOptions = [
    "Less than 1 year",
    "1 - 2 years",
    "2 - 3 years",
    "3 - 4 years",
    "4 - 5 years",
    "5 - 6 years",
    "6 - 7 years",
    "7 - 8 years",
    "8 - 9 years",
    "9 - 10 years",
    "10 - 11 years",
    "11 - 12 years",
    "12 - 13 years",
    "13 - 14 years",
    "14 - 15 years",
    "15 - 16 years",
    "16 - 17 years",
    "17 - 18 years",
    "18 - 19 years",
    "19 - 20 years",
    "20 - 21 years",
    "21 - 22 years",
    "22 - 23 years",
    "23 - 24 years",
    "24 - 25 years"
  ];
  skillOptions = [
    "JavaScript","TypeScript","Angular","React","Vue",
    "Node.js","Express","Python","Django","Flask",
    "Java","Spring Boot","C#",".NET","PHP","Laravel",
    "SQL","PostgreSQL","MySQL","MongoDB",
    "AWS","Azure","GCP","Docker","Kubernetes",
    "HTML","CSS","Sass","Tailwind","Bootstrap",
    "QA","Selenium","Cypress","Jest"
  ];

  constructor(private fb: FormBuilder) {
    this.candidateForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      current_location: ['', [Validators.required]],
      lastCtc: ['', Validators.required],
      expectedCtc: ['', Validators.required],
      noticePeriod: [''],
      noticeEndDate: ['', Validators.required],
      experience: ['', Validators.required],
      skills: [[]],
      otherSkills: ['']
    });
  }

  onFileSelected(event: any) {
    this.resumeFile = event.target.files[0];
  }

  async submit() {
    if (this.candidateForm.invalid || !this.resumeFile) {
      alert("Please fill all fields and upload a resume.");
      return;
    }

    this.isSubmitting = true;

    try {
      const form = this.candidateForm.value;

      const filePath = `resumes/${Date.now()}_${this.resumeFile.name}`;

      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(filePath, this.resumeFile);

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from('resumes')
        .getPublicUrl(filePath);

      const resumeUrl = publicData.publicUrl;

      const extraSkills = String(form.otherSkills || "")
        .split(",")
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 0);

      const skills = Array.from(new Set([...(form.skills || []), ...extraSkills]));

      const record = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        current_location: form.current_location,  // ⭐ ADDED HERE
        last_ctc: form.lastCtc,
        expected_ctc: form.expectedCtc,
        notice_period: form.noticePeriod,
        notice_end_date: form.noticeEndDate,
        experience: form.experience,
        skills,
        resume_url: resumeUrl,
        created_at: new Date().toISOString(),
        status: 5,
        is_bookmarked: false
      };

      const { error: insertError } = await supabase
        .from('candidates')
        .insert([record]);

      if (insertError) throw insertError;

      alert("Application submitted successfully!");
      this.candidateForm.reset();
      this.resumeFile = null;

    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      this.isSubmitting = false;
    }
  }
}
