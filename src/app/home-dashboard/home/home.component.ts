import { Component, ElementRef, ViewChild } from '@angular/core';
import { CATALOG_CATEGORIES, productsIn } from '../catalog.data';

interface MainstreamProduct {
  name: string;
  category: string;
  image: string;
  link: string;
  origin: string;
  varieties: string;
  shelfLife: string;
}

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
    standalone: false
})
export class HomeComponent {

  // Shared with the products landing page (/prdland), so the counts are real.
  categories = CATALOG_CATEGORIES;

  count(slug: string): number {
    return productsIn(slug).length;
  }

  // Same products, routes and facts as the pages under home-dashboard/30_Products.
  mainstream: MainstreamProduct[] = [
    { name: 'Apple', category: 'Fruits', image: 'assets/images/Home/products/apple.jpg', link: '/apple',
      origin: 'J&K, Himachal, Uttarakhand, Arunachal', varieties: 'Ambri, McIntosh, Granny Smith, Honeycrisp', shelfLife: '4–8 months (cold storage)' },
    { name: 'Avocado', category: 'Fruits', image: 'assets/images/Home/products/avocado.jpg', link: '/avocado',
      origin: 'Karnataka, Tamil Nadu, Kerala, Maharashtra', varieties: 'Hass, Fuerte, Indian Green, Pollock', shelfLife: '2–4 weeks (5–7°C cold storage)' },
    { name: 'Banana', category: 'Fruits', image: 'assets/images/Home/products/banana.jpg', link: '/banana',
      origin: 'Tamil Nadu, Maharashtra, Gujarat, Karnataka, West Bengal', varieties: 'Cavendish, Robusta, Rasthali, Poovan, Nendran', shelfLife: '2–3 weeks (cold chain)' },
    { name: 'Pineapple', category: 'Fruits', image: 'assets/images/Home/products/pineapple.jpg', link: '/pineapple',
      origin: 'West Bengal, Assam, Kerala, Karnataka, Odisha, Meghalaya', varieties: 'Kew, Queen, Mauritius', shelfLife: '1–2 weeks (refrigerated)' },
    { name: 'Carrot', category: 'Vegetables', image: 'assets/images/Home/products/carrot.jpg', link: '/carrot',
      origin: 'Punjab, Haryana, Karnataka, Uttar Pradesh', varieties: 'Pusa Rudhira, Nantes, Ooty-1, Pusa Kesar', shelfLife: '2–3 weeks (0–2°C cold storage)' },
    { name: 'Black Pepper', category: 'Spices', image: 'assets/images/Home/products/pepper.jpg', link: '/pepper',
      origin: 'Kerala, Karnataka, Tamil Nadu', varieties: 'Malabar, Panniyur varieties', shelfLife: 'Years (dried)' },
    { name: 'Coconut', category: 'Coconut & Tropical', image: 'assets/images/Home/products/coconut.jpg', link: '/coconut',
      origin: 'Kerala, Tamil Nadu, Karnataka, Andhra Pradesh, Goa', varieties: 'Tall, Dwarf and Hybrid coconuts', shelfLife: '2–3 months (whole nut); longer for copra' }
  ];

  // "Upcoming Harvests" band: what can be booked before harvest, and when.
  preHarvest = [
    { name: 'Indian Mangoes', varieties: 'Alphonso • Banganapalli • Totapuri', window: 'Mar – Jun',
      image: 'assets/images/Home/catalog/mango.jpg', icon: 'fa-lemon' },
    { name: 'Pomegranate', varieties: 'Bhagwa • Ruby • Super Bhagwa', window: 'Aug – Nov',
      image: 'assets/images/Home/catalog/pomegranate.jpg', icon: 'fa-apple-whole' },
    { name: 'Black Pepper', varieties: 'Malabar • Tellicherry', window: 'Dec – Mar',
      image: 'assets/images/Home/products/pepper.jpg', icon: 'fa-seedling' },
    { name: 'Red Chilli', varieties: 'Guntur • Byadgi • Teja', window: 'Jan – Apr',
      image: 'assets/images/Home/harvest/red-chilli.jpg', icon: 'fa-pepper-hot' }
  ];

  preHarvestBenefits = [
    { icon: 'bi-calendar3', text: 'Early Access to Seasonal Produce' },
    { icon: 'bi-tag', text: 'Better & Stable Pricing' },
    { icon: 'bi-box-seam', text: 'Assured Quantity & Quality' },
    { icon: 'bi-truck', text: 'Planned Export & Logistics Support' }
  ];

  // "How Bigbisort Works": farmer → Bigbisort → buyer, then the six-step process.
  worksStages = [
    { title: 'Farmers', icon: 'fas fa-seedling', image: 'assets/images/Home/highlights/farmers.jpg', alt: 'Farmland in India',
      text: 'Grow and list their produce on Bigbisort with crop details, images and harvest timelines.' },
    { title: 'Bigbisort', icon: 'bi bi-boxes', image: 'assets/images/Home/highlights/quality.jpg', alt: 'Graded mangoes, pomegranates and spices',
      text: 'Manages sourcing, quality checks, buyer communication, export documentation and logistics.' },
    { title: 'Global Buyers', icon: 'bi bi-globe2', image: 'assets/images/Home/highlights/export.jpg', alt: 'Container ship at port',
      text: 'Receive consistent, high-quality Indian produce with full export support and reliability.' }
  ];

  worksWhy = [
    { icon: 'bi bi-shield-check', text: 'Trusted & Verified Sourcing' },
    { icon: 'bi bi-stack', text: 'Quality & Compliance Management' },
    { icon: 'bi bi-truck', text: 'End-to-End Export Support' },
    { icon: 'fas fa-handshake', text: 'Fair & Transparent Trade' }
  ];

  processSteps = [
    { icon: 'fas fa-seedling', title: 'Product Listing', detail: '(Pre-Harvest / Harvest)' },
    { icon: 'bi bi-search', title: 'Quality Assessment', detail: '& Grading' },
    { icon: 'bi bi-box-seam', title: 'Buyer Matching', detail: '& Order Confirmation' },
    { icon: 'bi bi-file-earmark-text', title: 'Export Documentation', detail: '& Compliance' },
    { icon: 'fas fa-warehouse', title: 'Packaging & Logistics', detail: 'Coordination' },
    { icon: 'bi bi-globe', title: 'Global Delivery', detail: 'To Your Market' }
  ];

  // "Why Choose Bigbisort?" reason cards.
  chooseReasons = [
    { icon: 'fas fa-seedling', title: 'Reliable Sourcing', text: 'Direct access to a verified network of Indian farmers.' },
    { icon: 'bi bi-award', title: 'Quality Assurance', text: 'Careful selection, grading and quality checks.' },
    { icon: 'fas fa-handshake', title: 'Fair & Transparent Trade', text: 'Ethical sourcing with mutual value for farmers and buyers.' },
    { icon: 'bi bi-file-earmark-check', title: 'Export Compliance', text: 'Support with export documentation and regulatory requirements.' },
    { icon: 'bi bi-truck', title: 'End-to-End Logistics', text: 'Coordinated packing, shipping and delivery support.' },
    { icon: 'bi bi-globe2', title: 'Global Market Reach', text: 'Connecting Indian produce with buyers across international markets.' }
  ];

  // "Global Reach": selling points, and the market chips that turn the globe (keys match REACH_MARKETS).
  reachPoints = [
    { icon: 'fas fa-seedling', text: 'Sourcing from Across India' },
    { icon: 'bi bi-box-seam', text: 'Export-Ready Supply Chain' },
    { icon: 'fas fa-ship', text: 'International Market Support' },
    { icon: 'bi bi-people', text: 'Growing Buyer Network' }
  ];

  reachMarkets = [
    { key: 'asia', label: 'Asia', icon: 'fa-earth-asia' },
    { key: 'middle-east', label: 'Middle East', icon: 'fa-mosque' },
    { key: 'africa', label: 'Africa', icon: 'fa-earth-africa' },
    { key: 'europe', label: 'Europe', icon: 'fa-earth-europe' },
    { key: 'north-america', label: 'North America', icon: 'fa-earth-americas' }
  ];

  // "Quality Assurance": side checklist, the five process steps (the documentation
  // step has no photo, so the template draws a checklist card) and the "covers" bar.
  qaChecks = [
    { icon: 'fas fa-seedling', text: 'Careful Selection at Sourcing' },
    { icon: 'bi bi-award', text: 'Multi-Stage Quality Checks' },
    { icon: 'bi bi-box-seam', text: 'Export-Grade Packaging' },
    { icon: 'bi bi-file-earmark-check', text: 'Regulatory & Export Compliance' }
  ];

  qaSteps = [
    { title: 'Sourcing & Collection', icon: 'fas fa-seedling', text: 'From trusted farmer networks across India.',
      image: 'assets/images/Prdpage/Avo/selavo.jpg', alt: 'Farmer in his orchard', position: 'center 30%' },
    { title: 'Inspection & Grading', icon: 'bi bi-search', text: 'Careful quality checks, sorting and grade selection.',
      image: 'assets/images/Prdpage/Banana/t.jpg', alt: 'Worker sorting banana bunches', position: 'center' },
    { title: 'Processing & Packaging', icon: 'bi bi-box-seam', text: 'Hygienic handling and export-ready packaging.',
      image: 'assets/images/Prdpage/Apple/appbox.jpg', alt: 'Apples packed in a Bigbisort crate', position: 'center 40%' },
    { title: 'Documentation & Compliance', icon: 'bi bi-file-earmark-check', text: 'All required export documents and regulatory clearances.',
      image: '', alt: '', position: '' },
    { title: 'Global Delivery', icon: 'fas fa-ship', text: 'Coordinated logistics for safe and on-time delivery to international buyers.',
      image: 'assets/images/Home/reach-port.jpg', alt: 'Container ship at a port at sunset', position: '78% center' }
  ];

  qaDocs = ['Quality Certificate', 'Phytosanitary', 'Compliance', 'Shipping Documents'];

  qaCovers = [
    { icon: 'fas fa-leaf', text: 'Freshness & Purity' },
    { icon: 'bi bi-award', text: 'Consistent Grade' },
    { icon: 'bi bi-box-seam', text: 'Safe & Compliant Packaging' },
    { icon: 'bi bi-globe2', text: 'Export-Ready Standards' }
  ];

  // "Our Commitment" (farmers) cards.
  commitments = [
    { icon: 'fas fa-user', title: 'Farmer Empowerment', text: 'Creating better market opportunities and fair value for farmers.',
      image: 'assets/images/Prdpage/Avo/wdavo.jpg', alt: 'Farmers harvesting at sunrise' },
    { icon: 'fas fa-handshake', title: 'Fair Trade Practices', text: 'Transparent and mutually beneficial partnerships.',
      image: 'assets/images/Home/highlights/products.jpg', alt: 'Bowls of Indian spices and red chillies' },
    { icon: 'fas fa-seedling', title: 'Responsible Sourcing', text: 'Ethical and traceable sourcing from reliable farm networks.',
      image: 'assets/images/Prdpage/Pepper/kas.jpg', alt: 'Pepper ripening on the vine' },
    { icon: 'bi bi-flower1', title: 'Sustainable Growth', text: 'Supporting long-term agriculture and environment-friendly practices.',
      image: 'assets/images/Prdpage/Pineapple/mg.jpg', alt: 'Pineapple fields below green hills' }
  ];

  // "Who We Serve" tiles, in board order: top-left, top-right, bottom-left, bottom-right.
  audiences = [
    { icon: 'fas fa-ship', title: 'International Importers', text: 'Source authentic Indian produce with reliable supply and export support.',
      image: 'assets/images/Home/highlights/export.jpg', alt: 'Container ship at a port' },
    { icon: 'bi bi-boxes', title: 'Wholesale Distributors', text: 'Access a diverse product range in consistent quality and volume.',
      image: 'assets/images/Prdpage/Pineapple/klpi.jpg', alt: 'Pineapples stacked in bulk' },
    { icon: 'fas fa-industry', title: 'Food Manufacturers', text: 'Reliable sourcing of agricultural raw materials for food production.',
      image: 'assets/images/Home/categories/vegetables.jpg', alt: 'Fresh carrots ready for processing' },
    { icon: 'bi bi-cart3', title: 'Retail & Trading Businesses', text: 'Partner for a steady supply of fresh and processed agricultural products.',
      image: 'assets/images/Prdpage/Avo/nilavo.jpg', alt: 'Avocados sorted and packed for retail' }
  ];

  // "Latest Insights" (static placeholders until insight pages exist).
  insights = [
    { tag: 'Commodity Update', title: 'Pepper Market Trend: Demand, Pricing & Export Opportunities', date: 'Nov 25, 2026', read: '4 min read',
      image: 'assets/images/Home/products/pepper.jpg', alt: 'Black peppercorns in a spoon beside a jute sack', position: 'center' },
    { tag: 'Export Guide', title: 'A Quick Guide to Exporting Agricultural Products from India', date: 'Nov 20, 2026', read: '6 min read',
      image: 'assets/images/Home/highlights/export.jpg', alt: 'Container ship at port cranes', position: '70% center' },
    { tag: 'Harvest Update', title: 'Coffee Harvest 2026: Crop Outlook & Global Demand', date: 'Nov 18, 2026', read: '4 min read',
      image: 'assets/images/Home/farm-parallax.jpg', alt: 'Ripe coffee cherries on the plant', position: '14% 68%' }
  ];

  insightTopics = [
    { icon: 'bi bi-graph-up-arrow', text: 'Market Trends' },
    { icon: 'fas fa-seedling', text: 'Harvest Updates' },
    { icon: 'bi bi-bank', text: 'Export Insights' },
    { icon: 'bi bi-file-earmark-text', text: 'Trade Guidelines' },
    { icon: 'bi bi-bell', text: 'Industry News' }
  ];

  @ViewChild('mainstreamTrack') private track?: ElementRef<HTMLElement>;

  scrollMainstream(direction: 1 | -1): void {
    const el = this.track?.nativeElement;
    if (!el) { return; }
    el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 280), behavior: 'smooth' });
  }
}
