import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ProfileService, UserProfile } from 'src/app/services/profile.service';

const PASSWORD_STRENGTH = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=]).{8,}$/;

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-profile.component.html',
  styleUrl: './user-profile.component.scss',
})
export class UserProfileComponent implements OnInit, OnDestroy {
  profile: UserProfile | null = null;
  loading = true;
  loadError = '';

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  showCurrent = false;
  showNew = false;
  showConfirm = false;
  currentPasswordError = '';
  currentPasswordMatches = false;
  checkingCurrent = false;
  otp = '';
  codeSent = false;
  codeVerified = false;
  sending = false;
  verifying = false;
  saving = false;
  formError = '';
  notice = '';
  secondsLeft = 0;

  private timer: ReturnType<typeof setInterval> | null = null;
  private currentCheck = 0;

  constructor(private profiles: ProfileService) {}

  ngOnInit(): void {
    this.profiles.current().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.loadError = this.readMessage(err, 'Your profile could not be loaded.');
      },
    });
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  get newPasswordError(): string {
    if (!this.newPassword) {
      return '';
    }
    if (this.currentPassword && this.newPassword === this.currentPassword) {
      return 'The new password must be different from the current password.';
    }
    if (!PASSWORD_STRENGTH.test(this.newPassword)) {
      return 'Use at least 8 characters with one uppercase letter, one lowercase letter, one number, and one special character (@ # $ % ^ & + =).';
    }
    return '';
  }

  get confirmPasswordError(): string {
    if (!this.confirmPassword || this.confirmPassword === this.newPassword) {
      return '';
    }
    return "Confirm password didn't match with new password.";
  }

  get canSendCode(): boolean {
    return !this.sending
      && !this.codeSent
      && !this.checkingCurrent
      && this.currentPassword.length > 0
      && this.newPassword.length > 0
      && this.confirmPassword.length > 0
      && this.currentPasswordMatches
      && !this.newPasswordError
      && !this.confirmPasswordError;
  }

  get otpClock(): string {
    const minutes = Math.floor(this.secondsLeft / 60);
    const seconds = this.secondsLeft % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  onCurrentEdited(): void {
    this.currentCheck += 1;
    this.currentPasswordMatches = false;
    this.currentPasswordError = '';
    this.checkingCurrent = false;
  }

  checkCurrentPassword(): void {
    const value = this.currentPassword;
    if (!value || this.codeSent) {
      return;
    }
    const ticket = ++this.currentCheck;
    this.checkingCurrent = true;
    this.currentPasswordMatches = false;
    this.profiles.checkCurrentPassword(value).subscribe({
      next: () => {
        if (ticket !== this.currentCheck || this.currentPassword !== value) {
          return;
        }
        this.checkingCurrent = false;
        this.currentPasswordMatches = true;
        this.currentPasswordError = '';
      },
      error: (err: HttpErrorResponse) => {
        if (ticket !== this.currentCheck || this.currentPassword !== value) {
          return;
        }
        this.checkingCurrent = false;
        this.currentPasswordMatches = false;
        this.currentPasswordError = this.readMessage(err, 'The current password is not correct.');
      },
    });
  }

  sendCode(): void {
    this.notice = '';
    if (!this.canSendCode) {
      return;
    }
    this.sending = true;
    this.profiles.sendPasswordCode(this.currentPassword, this.newPassword).subscribe({
      next: (result) => {
        this.sending = false;
        this.codeSent = true;
        this.codeVerified = false;
        this.otp = '';
        this.notice = result.message;
        this.startTimer();
      },
      error: (err: HttpErrorResponse) => {
        this.sending = false;
        this.codeSent = false;
        this.clearTimer();
        this.formError = this.readMessage(err, 'The verification code could not be sent. The password was not changed.');
        if (this.formError.toLowerCase().includes('current password')) {
          this.currentPasswordMatches = false;
          this.currentPasswordError = this.formError;
        }
      },
    });
  }

  editPasswords(): void {
    this.codeSent = false;
    this.codeVerified = false;
    this.otp = '';
    this.notice = '';
    this.formError = 'Edit the password, then send a new code. The password is not changed until the new code is verified.';
    this.clearTimer();
    this.secondsLeft = 0;
  }

  onOtpChange(): void {
    if (!this.codeVerified) {
      return;
    }
    this.codeVerified = false;
    this.notice = '';
    this.formError = 'The code changed. Verify it again before saving the password.';
  }

  verifyCode(): void {
    this.formError = '';
    this.notice = '';
    if (!this.codeSent || this.secondsLeft <= 0) {
      this.codeVerified = false;
      this.formError = 'The verification code has expired. The password was not changed. Request a new code.';
      return;
    }
    if (!this.otp.trim()) {
      this.formError = 'Enter the verification code from your email. The password was not changed.';
      return;
    }
    this.verifying = true;
    this.profiles.verifyPasswordCode(this.otp.trim()).subscribe({
      next: (result) => {
        this.verifying = false;
        this.codeVerified = true;
        this.notice = result.message;
      },
      error: (err: HttpErrorResponse) => {
        this.verifying = false;
        this.codeVerified = false;
        this.formError = this.readMessage(err, 'The verification code is not valid. The password was not changed.');
        if (this.formError.includes('Request a new code') || this.formError.includes('expired')) {
          this.codeSent = false;
          this.clearTimer();
          this.secondsLeft = 0;
        }
      },
    });
  }

  savePassword(): void {
    this.formError = '';
    this.notice = '';
    if (!this.codeVerified || this.secondsLeft <= 0) {
      this.codeVerified = false;
      this.formError = 'Verify the code before saving the password. The password was not changed.';
      return;
    }
    this.saving = true;
    this.profiles.confirmPassword().subscribe({
      next: (result) => {
        this.saving = false;
        this.notice = result.message;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.otp = '';
        this.codeSent = false;
        this.codeVerified = false;
        this.currentPasswordMatches = false;
        this.currentPasswordError = '';
        this.showCurrent = false;
        this.showNew = false;
        this.showConfirm = false;
        this.clearTimer();
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        this.codeVerified = false;
        this.formError = this.readMessage(err, 'The password was not changed.');
      },
    });
  }

  private startTimer(): void {
    this.clearTimer();
    this.secondsLeft = 5 * 60;
    this.timer = setInterval(() => {
      this.secondsLeft -= 1;
      if (this.secondsLeft <= 0) {
        this.clearTimer();
        this.codeSent = false;
        this.codeVerified = false;
        this.notice = '';
        this.formError = 'The verification code has expired. The password was not changed. Request a new code.';
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.secondsLeft < 0) {
      this.secondsLeft = 0;
    }
  }

  private readMessage(err: HttpErrorResponse, fallback: string): string {
    const body = err?.error;
    if (body && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    return fallback;
  }
}
