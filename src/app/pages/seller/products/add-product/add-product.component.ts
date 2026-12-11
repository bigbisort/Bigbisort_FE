import { Component, OnInit, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { OnboardingService } from '../../../../services/onboarding.service';
import { ProductService } from '../../../../services/product.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-add-product',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-product.component.html',
  styleUrls: ['./add-product.component.scss']
})
export class AddProductComponent implements OnInit {

  // Form Model
  category = '';
  productName = '';
  productVariety = '';
  description = '';
  
  harvestYear = '';
  harvestMonth = '';
  harvestDay = '';
  quantity: number | null = null;
  unit = 'Kg';
  grade = '';
  packaging = 'Box';

  // Media
  productImage: File | null = null;
  productImageBase64: string | null = null;
  
  productVideo: File | null = null;
  productVideoBase64: string | null = null;

  farmImage: File | null = null;
  farmImageBase64: string | null = null;

  // Reference Data
  categories: any[] = [];
  products: any[] = [];
  varieties: string[] = [];
  measurementUnits: string[] = [];

  // Dropdown UI States
  productSearchTerm = '';
  varietySearchTerm = '';
  filteredProducts: any[] = [];
  filteredVarieties: string[] = [];
  showProductDropdown = false;
  showVarietyDropdown = false;

  // Constants
  private readonly today = new Date();
  private readonly allMonths = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  years = Array.from({ length: 5 }, (_, i) => (this.today.getFullYear() + i).toString());
  grades = ['Grade A', 'Grade B', 'Grade C', 'Premium'];

  // Expected Harvest must always be today or a future date, so these narrow as the
  // seller picks year/month: the current year only offers the current month onward,
  // and the current year+month only offers today's day onward.
  get months(): string[] {
    const currentYear = this.today.getFullYear();
    if (Number(this.harvestYear) !== currentYear) return this.allMonths;
    return this.allMonths.slice(this.today.getMonth());
  }

  get days(): string[] {
    const year = Number(this.harvestYear);
    const monthIndex = this.allMonths.indexOf(this.harvestMonth);
    const daysInMonth = year && monthIndex >= 0 ? new Date(year, monthIndex + 1, 0).getDate() : 31;

    const isCurrentYearMonth =
      year === this.today.getFullYear() && monthIndex === this.today.getMonth();
    const startDay = isCurrentYearMonth ? this.today.getDate() : 1;

    return Array.from({ length: daysInMonth - startDay + 1 }, (_, i) =>
      (startDay + i).toString().padStart(2, '0')
    );
  }

  onHarvestYearChange(): void {
    if (this.harvestMonth && !this.months.includes(this.harvestMonth)) {
      this.harvestMonth = '';
      this.harvestDay = '';
    } else if (this.harvestDay && !this.days.includes(this.harvestDay)) {
      this.harvestDay = '';
    }
  }

  onHarvestMonthChange(): void {
    if (this.harvestDay && !this.days.includes(this.harvestDay)) {
      this.harvestDay = '';
    }
  }

  isSubmitting = false;
  errors: any = {};
  submitError = '';
  showOverrideDialog = false;
  private pendingPayload: any = null;

  constructor(
    private onboardingService: OnboardingService,
    private productService: ProductService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadMeasurementUnits();
  }

  loadCategories() {
    this.onboardingService.getCatalogCategories().subscribe({
      next: (res) => { this.categories = res; },
      error: (err) => { console.error('Failed to load categories', err); }
    });
  }

  loadMeasurementUnits() {
    this.onboardingService.getMeasurementUnits().subscribe({
      next: (res) => { 
        this.measurementUnits = res; 
        if(this.measurementUnits.includes('KG')) this.unit = 'KG'; 
      },
      error: (err) => { console.error('Failed to load measurement units', err); }
    });
  }

  onCategoryChange() {
    this.productName = '';
    this.productVariety = '';
    this.products = [];
    this.varieties = [];
    this.productSearchTerm = '';
    this.varietySearchTerm = '';

    if (this.category) {
      this.onboardingService.getCatalogProducts(this.category).subscribe({
        next: (res) => { 
          this.products = res; 
          this.filteredProducts = res;
        },
        error: (err) => { console.error('Failed to load products', err); }
      });
    }
  }

  onProductSearchInput() {
    if (!this.category) return;
    this.showProductDropdown = true;
    const term = this.productSearchTerm.toLowerCase();
    this.filteredProducts = this.products.filter(p => p.label?.toLowerCase().includes(term) || p.key?.toLowerCase().includes(term));
  }

  selectProduct(product: any) {
    this.productName = product.label || product;
    this.showProductDropdown = false;
    this.productSearchTerm = '';
    this.productVariety = '';
    this.varieties = [];
    
    // Load varieties
    this.onboardingService.getCatalogVarieties(this.category, product.key || product).subscribe({
      next: (res) => { 
        this.varieties = res; 
        this.filteredVarieties = res;
      },
      error: (err) => { console.error('Failed to load varieties', err); }
    });
  }

  clearProduct() {
    this.productName = '';
    this.productVariety = '';
    this.filteredProducts = [...this.products];
  }

  onVarietySearchInput() {
    if (!this.productName) return;
    this.showVarietyDropdown = true;
    const term = this.varietySearchTerm.toLowerCase();
    this.filteredVarieties = this.varieties.filter(v => v.toLowerCase().includes(term));
  }

  selectVariety(variety: string) {
    this.productVariety = variety;
    this.showVarietyDropdown = false;
    this.varietySearchTerm = '';
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.searchable-input-container.p-container')) {
      this.showProductDropdown = false;
    }
    if (!target.closest('.searchable-input-container.v-container')) {
      this.showVarietyDropdown = false;
    }
  }

  selectPackaging(type: string) {
    this.packaging = type;
  }

  selectUnit(unit: string) {
    this.unit = unit;
  }

  private readonly maxImageBytes = 15 * 1024 * 1024;
  private readonly maxVideoBytes = 50 * 1024 * 1024;

  // File Handlers
  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (this.rejectOversized(file, this.maxImageBytes, 'image', input)) return;
    this.productImage = file;
    this.errors.image = null;
    this.getBase64(file).then(data => this.productImageBase64 = data as string);
  }

  onVideoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (this.rejectOversized(file, this.maxVideoBytes, 'video', input)) return;
    this.productVideo = file;
    this.errors.video = null;
    this.getBase64(file).then(data => this.productVideoBase64 = data as string);
  }

  onFarmImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (this.rejectOversized(file, this.maxImageBytes, 'farmImage', input)) return;
    this.farmImage = file;
    this.errors.farmImage = null;
    this.getBase64(file).then(data => this.farmImageBase64 = data as string);
  }

  private rejectOversized(file: File, maxBytes: number, errorKey: 'image' | 'video' | 'farmImage', input: HTMLInputElement): boolean {
    if (file.size <= maxBytes) return false;
    const kind = errorKey === 'video' ? 'video' : 'image';
    this.errors[errorKey] = `This ${kind} is beyond the maximum size accepted.`;
    input.value = '';
    return true;
  }

  getBase64(file: File): Promise<string | ArrayBuffer | null> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  }

  // Submission
  private missingRequiredFields(): string[] {
    const missing: string[] = [];
    if (!this.category) missing.push('Product Category');
    if (!this.productName) missing.push('Product Name');
    if (!this.productVariety) missing.push('Product Variety');
    if (!this.harvestYear) missing.push('Year');
    if (!this.harvestMonth) missing.push('Month');
    if (!this.harvestDay) missing.push('Day');
    if (!this.quantity || this.quantity <= 0) missing.push('Estimated Quantity');
    if (!this.grade) missing.push('Grade');
    if (!this.packaging) missing.push('Package Type');
    if (!this.productImageBase64) missing.push('Product Images');
    return missing;
  }

  validate(): boolean {
    this.errors = {};
    const missing = this.missingRequiredFields();

    if (!this.category) this.errors.category = 'Category is required';
    if (!this.productName) this.errors.productName = 'Product Name is required';
    if (!this.productVariety) this.errors.productVariety = 'Product Variety is required';
    if (!this.harvestYear) this.errors.harvestYear = 'Required';
    if (!this.harvestMonth) this.errors.harvestMonth = 'Required';
    if (!this.harvestDay) this.errors.harvestDay = 'Required';
    if (!this.quantity || this.quantity <= 0) this.errors.quantity = 'Invalid quantity';
    if (!this.grade) this.errors.grade = 'Grade is required';
    if (!this.productImageBase64) this.errors.image = 'At least 1 product image is required';

    if (missing.length > 1) {
      this.submitError = 'Required fields are empty';
    } else if (missing.length === 1) {
      this.submitError = `${missing[0]} fields is empty, kindly fill the fields to proceeds`;
    } else {
      this.submitError = '';
    }

    return missing.length === 0;
  }

  cancel() {
    this.router.navigate(['/seller/products']);
  }

  saveAsDraft() {
    this.submit('DRAFT');
  }

  submitForReview() {
    if (this.validate()) {
      this.submit('PENDING_APPROVAL');
    }
  }

  getMonthNumber(monthName: string): string {
    const m = this.allMonths.indexOf(monthName) + 1;
    return m < 10 ? '0' + m : '' + m;
  }

  mapGrade(gradeText: string): string {
    switch (gradeText) {
      case 'Grade A': return 'GRADE_A';
      case 'Grade B': return 'GRADE_B';
      case 'Grade C': return 'GRADE_C';
      case 'Premium': return 'GRADE_EXTRA';
      default: return 'GRADE_A';
    }
  }

  submit(status: string) {
    if (this.isSubmitting || this.showOverrideDialog) {
      return;
    }
    this.isSubmitting = true;
    this.submitError = '';
    const payload = this.buildPayload();
    const sellerId = sessionStorage.getItem('sellerId');
    if (!sellerId || !this.productName.trim()) {
      this.sendProduct(payload);
      return;
    }

    this.productService.productExists(sellerId, this.productName.trim()).subscribe({
      next: (res) => {
        if (res?.exists) {
          this.pendingPayload = payload;
          this.isSubmitting = false;
          this.showOverrideDialog = true;
          return;
        }
        this.sendProduct(payload);
      },
      error: () => {
        this.isSubmitting = false;
        this.submitError = 'Could not check whether this product already exists. Nothing was saved.';
      }
    });
  }

  confirmOverride() {
    if (!this.pendingPayload || this.isSubmitting) {
      return;
    }
    this.pendingPayload.overrideExisting = true;
    this.showOverrideDialog = false;
    this.isSubmitting = true;
    this.sendProduct(this.pendingPayload);
  }

  cancelOverride() {
    this.showOverrideDialog = false;
    this.pendingPayload = null;
    this.isSubmitting = false;
  }

  private buildPayload() {
    const sellerId = sessionStorage.getItem('sellerId') || 'temp-seller';
    let hardvestDate = null;
    if (this.harvestYear && this.harvestMonth && this.harvestDay) {
      hardvestDate = `${this.harvestYear}-${this.getMonthNumber(this.harvestMonth)}-${this.harvestDay}`;
    } else {
      hardvestDate = '2026-01-01';
    }

    return {
      id: sellerId,
      authenticationType: 'SELLER',
      overrideExisting: false,
      productRequestBeanList: [{
        productName: this.productName,
        category: this.category,
        description: this.description || '',
        product_image: this.productImageBase64 ? this.productImageBase64.split(',')[1] : null,
        varietiesRequestBeanList: [{
          varietyName: this.productVariety,
          description: this.description || '',
          harvestDate: hardvestDate,
          estimatedQuantity: this.quantity ? this.quantity.toString() : '0',
          quantityMeasurementType: this.unit,
          grade: this.mapGrade(this.grade),
          packingType: this.packaging.toUpperCase(),
          productVideo: this.productVideoBase64 ? this.productVideoBase64.split(',')[1] : null,
          farmPackingImages: this.farmImageBase64 ? this.farmImageBase64.split(',')[1] : null
        }]
      }]
    };
  }

  private sendProduct(payload: any) {
    this.productService.addProduct(payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.pendingPayload = null;
        this.router.navigate(['/seller/products']);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.pendingPayload = null;
        console.error(err);
        alert('Failed to save product');
      }
    });
  }
}
