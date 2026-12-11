import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
selector: 'app-admin-startups',
standalone: true,
imports: [CommonModule, FormsModule],
templateUrl: './startups.html',
styleUrl: './startups.css'
})
export class StartupsComponent implements OnInit {

startups: any[] = [];
search = '';
loading = false;
error = '';

showForm = false;
editingStartup: any = null;

form = {
name: '',
day: 1,
target_amount: 35,
status: 'REGISTERED',
bid_overview: '',
image: null as File | null,
ppt: null as File | null
};

constructor(private adminService: AdminService) {}

ngOnInit(): void {
this.loadStartups();
}

loadStartups(): void {
this.loading = true;
this.error = '';

this.adminService.getStartups().subscribe({
  next: data => {
    this.startups = data;
    this.loading = false;
  },
  error: () => {
    this.error = 'Unable to load startups.';
    this.loading = false;
  }
});

}

get filteredStartups(): any[] {
const query = this.search.toLowerCase();

return this.startups.filter(startup =>
  startup.name.toLowerCase().includes(query)
);

}

openAddForm(): void {
this.editingStartup = null;

this.form = {
  name: '',
  day: 1,
  target_amount: 35,
  status: 'REGISTERED',
  bid_overview: '',
  image: null,
  ppt: null
};

this.showForm = true;

}

openEditForm(startup: any): void {
this.editingStartup = startup;

this.form = {
  name: startup.name,
  day: startup.day,
  target_amount: startup.target_amount,
  status: startup.status,
  bid_overview: startup.bid_overview || '',
  image: null,
  ppt: null
};

this.showForm = true;

}

selectImage(event: Event): void {
const input = event.target as HTMLInputElement;
this.form.image = input.files?.[0] || null;
}

selectPpt(event: Event): void {
const input = event.target as HTMLInputElement;
this.form.ppt = input.files?.[0] || null;
}

saveStartup(): void {
if (!this.form.name.trim()) {
this.error = 'Startup name is required.';
return;
}

const data = new FormData();

data.append('name', this.form.name);
data.append('day', String(this.form.day));
data.append('target_amount', String(this.form.target_amount));
data.append('status', this.form.status);
data.append('bid_overview', this.form.bid_overview);

if (this.form.image) {
  data.append('image', this.form.image);
}

if (this.form.ppt) {
  data.append('ppt', this.form.ppt);
}

this.loading = true;
this.error = '';

const request = this.editingStartup
  ? this.adminService.updateStartup(this.editingStartup.id, data)
  : this.adminService.addStartup(data);

request.subscribe({
  next: () => {
    this.showForm = false;
    this.loading = false;
    this.loadStartups();
  },
  error: () => {
    this.loading = false;
    this.error = 'Unable to save startup. Please check the details.';
  }
});

}

deleteStartup(startup: any): void {

  const confirmed = window.confirm(
    `Are you sure you want to delete ${startup.name}?`
  );

  if (!confirmed) return;

  this.adminService.deleteStartup(startup.id).subscribe({
    next: () => {
      this.loadStartups();
    },
    error: () => {
      this.error = 'Unable to delete startup.';
    }
  });

}
}