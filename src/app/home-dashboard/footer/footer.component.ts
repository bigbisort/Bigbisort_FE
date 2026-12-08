import { Component, OnInit } from '@angular/core';

@Component({
    selector: 'app-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    standalone: false
})
export class FooterComponent implements OnInit {

  currentYear = new Date().getFullYear();

  // Fragments point at section ids on the home page (anchorScrolling is on in the router).
  quickLinks = [
    { label: 'Home', path: '/home', fragment: undefined },
    { label: 'About Us', path: '/about', fragment: undefined },
    { label: 'Products', path: '/products', fragment: undefined },
    { label: 'Pre-Harvest', path: '/home', fragment: 'pre-harvest' },
    { label: 'Our Process', path: '/home', fragment: 'our-process' },
    { label: 'Insights', path: '/home', fragment: 'insights' },
    { label: 'Contact Us', path: '/contact', fragment: undefined }
  ];

  offerings = [
    { icon: 'fas fa-seedling', text: 'Sourcing & Procurement' },
    { icon: 'bi bi-shield-check', text: 'Quality Assurance' },
    { icon: 'bi bi-box-seam', text: 'Export Facilitation' },
    { icon: 'bi bi-truck', text: 'Logistics Coordination' },
    { icon: 'bi bi-file-earmark-check', text: 'Documentation & Compliance' },
    { icon: 'fas fa-handshake', text: 'Long-Term Supply Partnership' }
  ];

  markets = ['USA', 'Canada', 'UK', 'Australia', 'Europe', 'Middle East', 'Asia & Africa'];

  values = [
    { icon: 'fas fa-leaf', text: 'Farmer-Centric Approach' },
    { icon: 'bi bi-award', text: 'Quality Focused' },
    { icon: 'bi bi-globe2', text: 'Global Market Access' },
    { icon: 'fas fa-seedling', text: 'Sustainable & Responsible Trade' }
  ];

  socials = [
    { icon: 'bi-linkedin', label: 'LinkedIn' },
    { icon: 'bi-youtube', label: 'YouTube' },
    { icon: 'bi-instagram', label: 'Instagram' },
    { icon: 'bi-facebook', label: 'Facebook' }
  ];

  newsletterEmail = '';
  newsletterSubmitted = false;

  constructor() { }

  ngOnInit(): void {
  }

  subscribeNewsletter(): void {
    if (!this.newsletterEmail) { return; }
    // TODO: wire to a real mailing-list endpoint once one exists.
    console.log('Newsletter signup:', this.newsletterEmail);
    this.newsletterSubmitted = true;
    this.newsletterEmail = '';
  }

}
