import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OnboardingService } from 'src/app/services/onboarding.service';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-step1-identity',
  templateUrl: './step1-identity.component.html',
  styleUrls: ['./step1-identity.component.scss'],
  standalone: false
})
export class Step1IdentityComponent implements OnInit {
  // Entity type selection
  entityTypes = [
    { id: 'INDIVIDUAL_FARMER', label: 'Individual Farmer', icon: '👨‍🌾' },
    { id: 'FARM_OR_RESTATE', label: 'Farm / Estate', icon: '🏠' },
    { id: 'FPO_OR_GROUP', label: 'FPO / Group', icon: '🤝' },
    { id: 'Company', label: 'Company', icon: '🏢' }
  ];
  selectedEntityType = '';

  // Form fields
  fullName = '';
  username = '';
  email = '';
  countryCode = '+91';
  mobile = '';
  countryCodes = [
    { code: '+91', length: 10, pattern: /^[6-9]\d{9}$/ },
    { code: '+1', length: 10, pattern: /^\d{10}$/ },
    { code: '+20', length: 10, pattern: /^1\d{9}$/ },
    { code: '+27', length: 9, pattern: /^[6-8]\d{8}$/ },
    { code: '+31', length: 9, pattern: /^6\d{8}$/ },
    { code: '+33', length: 9, pattern: /^[67]\d{8}$/ },
    { code: '+34', length: 9, pattern: /^[67]\d{8}$/ },
    { code: '+39', length: 10, pattern: /^3\d{9}$/ },
    { code: '+41', length: 9, pattern: /^7\d{8}$/ },
    { code: '+44', length: 10, pattern: /^7\d{9}$/ },
    { code: '+45', length: 8, pattern: /^[2-9]\d{7}$/ },
    { code: '+46', length: 9, pattern: /^7\d{8}$/ },
    { code: '+47', length: 8, pattern: /^4\d{7}$/ },
    { code: '+49', length: 10, pattern: /^1\d{9}$/ },
    { code: '+52', length: 10, pattern: /^\d{10}$/ },
    { code: '+54', length: 10, pattern: /^9\d{9}$/ },
    { code: '+55', length: 11, pattern: /^[1-9]\d{10}$/ },
    { code: '+56', length: 9, pattern: /^9\d{8}$/ },
    { code: '+57', length: 10, pattern: /^3\d{9}$/ },
    { code: '+60', length: 9, pattern: /^1\d{8}$/ },
    { code: '+61', length: 9, pattern: /^4\d{8}$/ },
    { code: '+62', length: 10, pattern: /^8\d{9,10}$/ },
    { code: '+63', length: 10, pattern: /^9\d{9}$/ },
    { code: '+64', length: 9, pattern: /^2\d{8}$/ },
    { code: '+65', length: 8, pattern: /^[689]\d{7}$/ },
    { code: '+66', length: 9, pattern: /^[689]\d{8}$/ },
    { code: '+7', length: 10, pattern: /^9\d{9}$/ },
    { code: '+81', length: 10, pattern: /^[789]0\d{8}$/ },
    { code: '+82', length: 10, pattern: /^0?10\d{8,9}$/ },
    { code: '+84', length: 9, pattern: /^[3-9]\d{8}$/ },
    { code: '+86', length: 11, pattern: /^1[3-9]\d{9}$/ },
    { code: '+90', length: 10, pattern: /^5\d{9}$/ },
    { code: '+233', length: 9, pattern: /^2\d{8}$/ },
    { code: '+234', length: 10, pattern: /^[7-9]\d{9}$/ },
    { code: '+254', length: 9, pattern: /^7\d{8}$/ },
    { code: '+965', length: 8, pattern: /^[569]\d{7}$/ },
    { code: '+966', length: 9, pattern: /^5\d{8}$/ },
    { code: '+968', length: 8, pattern: /^9\d{7}$/ },
    { code: '+971', length: 9, pattern: /^5\d{8}$/ },
    { code: '+972', length: 9, pattern: /^5\d{8}$/ },
    { code: '+974', length: 8, pattern: /^3\d{7}$/ }
  ];
  password = '';
  confirmPassword = '';
  showPassword = false;
  showConfirmPassword = false;
  state = '';
  district = '';
  village = '';
  pincode = '';
  pincodeAutofillSuccess = false;
  pincodeAutofillError = false;

  // Reference data
  states: any[] = [];
  districts: any[] = [];

  // Email OTP. Phone OTP is paused; the mobile field is format-checked only.
  emailVerified = false;
  verifiedEmail = '';
  otpSent = false;
  otpCode = '';
  otpTimer = 0;
  otpInterval: any;
  sendingOtp = false;
  otpAttempts = 0;

  // Validation errors
  errors: any = {};

  // Mode: 'new' = fresh registration, 'edit' = returning seller
  isExistingSeller = false;
  isSubmitting = false;

  constructor(
    private onboardingService: OnboardingService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadStates();

    // Check if seller already exists (returning user)
    const sellerId = this.authService.getSellerId();
    if (sellerId) {
      this.isExistingSeller = true;
      // Load existing data from onboarding status
      this.onboardingService.getOnboardingStatus(sellerId).subscribe({
        next: (status: any) => {
          if (status.formData) {
            this.fullName = status.formData.fullName || '';
            this.email = status.formData.email || '';
            this.applyStoredPhone(status.formData.mobile || '');
            this.state = status.formData.state || '';
            this.district = status.formData.district || '';
            this.village = status.formData.village || '';
            this.pincode = status.formData.pincode || '';
            this.selectedEntityType = status.formData.entityType || '';
            if (this.state) this.onStateChange();
          }
        },
        error: () => {}
      });
    }
  }

  loadStates() {
    this.onboardingService.getStates().subscribe(data => this.states = data);
  }

  onStateChange(event?: any, preselectDistrict?: string) {
    if (event) {
      // Extract the state NAME (not code) from the dropdown event
      this.state = typeof event === 'object' ? event.name : event;
    }
    if (this.state) {
      // Keep a district only if the caller asked for one or one was already chosen
      // (returning seller / pincode autofill); otherwise reset it on state change.
      const wantedDistrict = preselectDistrict || this.district;
      this.district = '';

      // Find the state code for the district API lookup
      const stateCode = this.getStateCode();
      if (stateCode) {
        this.onboardingService.getDistricts(stateCode).subscribe(data => {
          this.districts = data;
          // Only select the district once the list is here, so the dropdown can display it
          if (wantedDistrict && this.districts.includes(wantedDistrict)) {
            this.district = wantedDistrict;
          }
        });
      }
    } else {
      this.districts = [];
      this.district = '';
    }
    this.errors.state = '';
  }

  onDistrictChange(event: any) {
    this.district = typeof event === 'object' ? event : event;
    this.errors.district = '';
  }

  getStateName(): string {
    // this.state already holds the full name (e.g. "Tamil Nadu")
    return this.state || '';
  }

  getStateCode(): string {
    if (!this.state || !this.states) return '';
    const st = this.states.find((s: any) => s.name === this.state);
    return st ? st.code : '';
  }

  onPincodeChange() {
    this.pincodeAutofillSuccess = false;
    this.pincodeAutofillError = false;
    if (this.pincode && this.pincode.length === 6) {
      this.onboardingService.getPincodeInfo(this.pincode).subscribe({
        next: (data) => {
          // The state dropdown is bound by NAME (valueKey="name"), so use data.state;
          // fall back to resolving the name from data.stateCode if the name is missing.
          const stateName = data.state
            || (this.states.find((s: any) => s.code === data.stateCode)?.name ?? '');
          if (stateName) {
            this.state = stateName;
            // District is applied once the district list for this state has loaded
            this.onStateChange(undefined, data.district || undefined);
            this.pincodeAutofillSuccess = true;
          } else {
            this.pincodeAutofillError = true;
          }
        },
        error: () => {
          this.pincodeAutofillError = true;
        }
      });
    }
  }

  selectEntityType(id: string) {
    this.selectedEntityType = id;
    this.errors.entityType = '';
  }

  togglePassword() { this.showPassword = !this.showPassword; }
  toggleConfirmPassword() { this.showConfirmPassword = !this.showConfirmPassword; }

  applyStoredPhone(stored: string) {
    const value = (stored || '').replace(/\s/g, '');
    const codes = [...this.countryCodes].sort((a, b) => b.code.length - a.code.length);
    const match = codes.find(code => value.startsWith(code.code));
    if (match) {
      this.countryCode = match.code;
      this.mobile = value.slice(match.code.length);
      return;
    }
    this.countryCode = '+91';
    this.mobile = value.replace(/\D/g, '');
  }

  onPhoneChange() {
    const rule = this.countryCodes.find(code => code.code === this.countryCode);
    const digits = (this.mobile || '').replace(/\D/g, '');
    if (!digits || !rule || digits.length < rule.length) {
      this.errors.mobile = '';
      return;
    }
    this.errors.mobile = this.phoneFormatError();
  }

  phoneFormatError(): string {
    const rule = this.countryCodes.find(code => code.code === this.countryCode);
    const digits = (this.mobile || '').replace(/\D/g, '');
    if (!rule) {
      return 'Enter a valid country code.';
    }
    if (!digits) {
      return 'Mobile number is required.';
    }
    if (digits.length !== rule.length || !rule.pattern.test(digits)) {
      return 'The mobile number does not match the country code.';
    }
    return '';
  }

  onEmailChange() {
    if (this.emailVerified && this.email.trim().toLowerCase() !== this.verifiedEmail) {
      this.emailVerified = false;
      this.verifiedEmail = '';
      this.otpSent = false;
      this.otpCode = '';
      clearInterval(this.otpInterval);
      this.otpTimer = 0;
    }
  }

  // --- Email OTP ---
  sendOtp() {
    if (!this.isValidEmail(this.email)) {
      this.errors.email = 'Please enter a valid email address.';
      return;
    }
    this.errors.email = '';
    this.errors.otp = '';
    this.sendingOtp = true;
    this.authService.sendSellerEmailOtp(this.email.trim()).subscribe({
      next: () => {
        this.sendingOtp = false;
        this.otpSent = true;
        this.emailVerified = false;
        this.otpTimer = 300;
        this.otpCode = '';
        this.startTimer();
      },
      error: (err: any) => {
        this.sendingOtp = false;
        this.otpSent = false;
        clearInterval(this.otpInterval);
        this.otpTimer = 0;
        this.errors.email = err?.error?.message || 'The verification code could not be sent. Seller details were not saved.';
      }
    });
  }

  startTimer() {
    clearInterval(this.otpInterval);
    this.otpInterval = setInterval(() => {
      this.otpTimer--;
      if (this.otpTimer <= 0) {
        clearInterval(this.otpInterval);
        this.otpSent = false;
        this.emailVerified = false;
        this.verifiedEmail = '';
        this.errors.email = 'The verification code has expired. Seller details were not saved. Request a new code.';
        this.errors.otp = this.errors.email;
      }
    }, 1000);
  }

  get timerDisplay(): string {
    const min = Math.floor(this.otpTimer / 60);
    const sec = this.otpTimer % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  }

  verifyOtp() {
    if (this.otpTimer <= 0) {
      this.errors.otp = 'The verification code has expired. Seller details were not saved. Request a new code.';
      this.emailVerified = false;
      return;
    }
    if (!this.otpCode || this.otpCode.length < 6) {
      this.errors.otp = 'Please enter a valid 6-digit OTP.';
      return;
    }
    this.authService.verifySellerEmailOtp(this.email.trim(), this.otpCode).subscribe({
      next: () => {
        this.emailVerified = true;
        this.verifiedEmail = this.email.trim().toLowerCase();
        this.otpSent = false;
        this.errors.otp = '';
      },
      error: (err: any) => {
        this.emailVerified = false;
        this.otpAttempts++;
        const message = err?.error?.message || 'The verification code is not valid. Seller details were not saved.';
        this.errors.otp = message;
        if (message.includes('Request a new code') || message.includes('expired')) {
          this.otpSent = false;
          clearInterval(this.otpInterval);
          this.otpTimer = 0;
        }
      }
    });
  }

  resendOtp() {
    if (this.otpTimer > 0) return;
    this.otpAttempts = 0;
    this.errors.otp = '';
    this.sendOtp();
  }

  // --- Validation ---
  isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  isStrongPassword(password: string): boolean {
    return /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/.test(password);
  }

  get canContinue(): boolean {
    const base = !!this.selectedEntityType &&
           !!this.fullName &&
           !!this.email && this.isValidEmail(this.email) &&
           this.emailVerified &&
           !this.phoneFormatError() &&
           !!this.state && !!this.district && !!this.village && !!this.pincode &&
           !this.isSubmitting;

    // New seller also needs username and password
    if (!this.isExistingSeller) {
      return base && !!this.username &&
             this.isStrongPassword(this.password) && this.password === this.confirmPassword;
    }
    return base;
  }

  validate(): boolean {
    this.errors = {};
    if (!this.selectedEntityType) this.errors.entityType = 'Please select your seller type.';
    if (!this.fullName) this.errors.fullName = 'Full Name is required.';
    if (!this.email) this.errors.email = 'Email Address is required.';
    else if (!this.isValidEmail(this.email)) this.errors.email = 'Please enter a valid email address.';
    const phoneError = this.phoneFormatError();
    if (phoneError) this.errors.mobile = phoneError;
    if (!this.emailVerified) this.errors.email = this.errors.email || 'Verify the email code before saving the seller details.';
    if (!this.state) this.errors.state = 'Please select your State.';
    if (!this.district) this.errors.district = 'Please select your District.';
    if (!this.village) this.errors.village = 'Village is required.';
    if (!this.pincode) this.errors.pincode = 'Pincode is required.';
    else if (this.pincode.length !== 6) this.errors.pincode = 'Please enter a valid 6-digit pincode.';

    // Username & password validation for new sellers
    if (!this.isExistingSeller) {
      if (!this.username) this.errors.username = 'Username is required.';
      if (!this.password) this.errors.password = 'Password is required.';
      else if (!this.isStrongPassword(this.password)) this.errors.password = 'Min 8 chars with 1 uppercase, 1 number, 1 special character.';
      if (!this.confirmPassword) this.errors.confirmPassword = 'Please confirm your password.';
      else if (this.password !== this.confirmPassword) this.errors.confirmPassword = 'Passwords do not match.';
    }

    return Object.keys(this.errors).length === 0;
  }

  // --- Save ---
  saveAndContinue() {
    if (!this.validate()) return;
    this.isSubmitting = true;

    if (this.isExistingSeller) {
      // Existing seller → update identity via step-1 API
      this.updateIdentity();
    } else {
      // New seller → create account via seller sign-up API
      this.createSellerAccount();
    }
  }

  private createSellerAccount() {
    const signupData = {
      name: this.fullName.trim(),
      userName: this.username.trim(),
      email: this.email.trim(),
      phone: this.mobile.replace(/\D/g, ''),
      countryCode: this.countryCode,
      password: this.password,
      state: this.getStateName(),
      district: this.district,
      village: this.village,
      pin_code: this.pincode,
      sellerIdentity: this.selectedEntityType,
      mobileVerified: false
    };

    this.authService.registerSeller(signupData).subscribe({
      next: (res: any) => {
        // Store seller data + the token sign-up issued. Steps 2-4 call the protected
        // /api/onboarding/** endpoints, so without this every upload is a 403.
        if (res.sellerId) {
          this.authService.setSellerId(res.sellerId);
        }
        if (res.userId) {
          this.authService.setUserId(res.userId);
        }
        if (res.accessToken) {
          this.authService.setToken(res.accessToken);
        }
        this.authService.setSellerName(this.fullName.trim());
        this.authService.setSellerEmail(this.email);
        this.authService.setSellerPhone(this.countryCode + this.mobile.replace(/\D/g, ''));
        this.authService.setRole('SELLER');
        this.isExistingSeller = true;
        this.isSubmitting = false;

        // Navigate to step 2
        this.router.navigate(['/onboarding/verification']);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        const msg = err.error?.message || '';
        if (msg.toLowerCase().includes('mobile') || msg.toLowerCase().includes('phone')) {
          this.errors.mobile = 'This mobile number is already registered.';
        } else if (msg.toLowerCase().includes('email')) {
          this.errors.email = 'This email is already registered.';
        } else if (msg.toLowerCase().includes('username') || msg.toLowerCase().includes('user name')) {
          this.errors.username = 'This username is already taken.';
        } else {
          this.errors.general = msg || 'Registration failed. Please try again.';
        }
      }
    });
  }

  private updateIdentity() {
    const sellerId = this.authService.getSellerId() || '';
    const data = {
      entityType: this.selectedEntityType,
      fullName: this.fullName,
      email: this.email.trim(),
      mobile: this.mobile.replace(/\D/g, ''),
      countryCode: this.countryCode,
      mobileVerified: false,
      state: this.getStateName(),
      district: this.district,
      village: this.village,
      pincode: this.pincode
    };

    this.onboardingService.saveStep1(sellerId, data).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/onboarding/verification']);
      },
      error: () => {
        this.isSubmitting = false;
        this.errors.general = 'Failed to save. Please try again.';
      }
    });
  }
}
