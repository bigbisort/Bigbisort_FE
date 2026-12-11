import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { BuyerService, BuyerDashboardSummary } from 'src/app/services/buyer.service';
import { ProductService } from './service/product.service';
import { WatchListService } from './service/watch-list.service';
import { Product } from './buyersproducts/product.model';
import { getProductDisplay, getTagLabel, getTagColor } from './shared/product-display.util';

@Component({
    selector: 'app-buyer-dashboard',
    templateUrl: './buyer-dashboard.component.html',
    styleUrls: ['./buyer-dashboard.component.scss'],
    standalone: false
})
export class BuyerDashboardComponent implements OnInit {

  buyerId: string | null = null;

  summary: BuyerDashboardSummary | null = null;
  recommendedProducts: Product[] = [];
  savedProductIds = new Set<string>();

  quickActions = [
    { icon: '🛍', label: 'Browse Products', description: 'Explore a wide range of agri products from India.', colorClass: 'q1', route: '/buyer/explore' },
    { icon: '📄', label: 'Request Quote', description: 'Get the best price for your requirements.', colorClass: 'q2', route: '/buyer/messages' },
    { icon: '💬', label: 'Contact Support', description: "We're here to help you anytime.", colorClass: 'q3', route: '/buyer/messages' },
    { icon: '📍', label: 'Track Shipments', description: 'Track your orders and shipments in real-time.', colorClass: 'q4', route: '/buyer/orders' },
  ];

  constructor(
    private authService: AuthService,
    private buyerService: BuyerService,
    private productService: ProductService,
    private watchListService: WatchListService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.buyerId = this.authService.getBuyerId();

    if (this.buyerId) {
      this.buyerService.getDashboardSummary(this.buyerId).subscribe({
        next: (data) => (this.summary = data),
        error: () => (this.summary = null)
      });

      this.watchListService.getSavedProductIds(this.buyerId).subscribe({
        next: (ids) => (this.savedProductIds = new Set(ids)),
        error: () => (this.savedProductIds = new Set())
      });
    }

    this.loadRecommendedProducts();
  }

  private loadRecommendedProducts(): void {
    this.productService.getRecommendedProducts(5, this.buyerId).subscribe({
      next: (products) => (this.recommendedProducts = products.slice(0, 5)),
      error: () => (this.recommendedProducts = [])
    });
  }

  display(product: Product) {
    return getProductDisplay(product.productName, product.category);
  }

  tagLabel(product: Product): string {
    return getTagLabel(product.productTag);
  }

  tagColor(product: Product): string {
    return getTagColor(product.productTag);
  }

  isSaved(product: Product): boolean {
    return this.savedProductIds.has(product.productId);
  }

  toggleSave(product: Product, event: Event): void {
    event.stopPropagation();
    if (!this.buyerId) return;

    if (this.isSaved(product)) {
      this.watchListService.removeFromWatchList(this.buyerId, product.productId).subscribe(() => {
        this.savedProductIds.delete(product.productId);
        this.loadRecommendedProducts();
      });
    } else {
      this.watchListService.addToWatchList({
        buyerId: this.buyerId,
        productId: product.productId,
        productName: product.productName
      }).subscribe(() => {
        this.savedProductIds.add(product.productId);
        this.recommendedProducts = this.recommendedProducts.filter(item => item.productId !== product.productId);
      });
    }
  }

  priceRange(product: Product): string {
    const variety = product.varietiesList?.[0];
    if (!variety || (variety.priceMin == null && variety.priceMax == null)) return 'Price on request';
    return `$${variety.priceMin ?? '-'} - $${variety.priceMax ?? '-'} / MT`;
  }

  moqLabel(product: Product): string {
    const variety = product.varietiesList?.[0];
    return variety?.moq != null ? `Min. Order: ${variety.moq} MT` : '';
  }

  navigateToExplore(): void {
    this.router.navigate(['/buyer/explore']);
  }

  viewProduct(product: Product): void {
    this.router.navigate(['/buyer/explore'], { queryParams: { productId: product.productId } });
  }
}
