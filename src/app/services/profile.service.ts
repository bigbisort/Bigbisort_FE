import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface ProfileField {
  label: string;
  value: string;
}

export interface UserProfile {
  accountType: string;
  role: string;
  fields: ProfileField[];
  privileges: string[];
}

export interface ProfileMessage {
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private url = `${environment.apiBaseUrl}/api/profile`;

  constructor(private http: HttpClient) {}

  current(): Observable<UserProfile> {
    return this.http.get<UserProfile>(this.url);
  }

  checkCurrentPassword(currentPassword: string): Observable<{ matches: boolean }> {
    return this.http.post<{ matches: boolean }>(`${this.url}/password/check`, { currentPassword });
  }

  sendPasswordCode(currentPassword: string, newPassword: string): Observable<ProfileMessage> {
    return this.http.post<ProfileMessage>(`${this.url}/password/otp`, { currentPassword, newPassword });
  }

  verifyPasswordCode(otp: string): Observable<ProfileMessage> {
    return this.http.post<ProfileMessage>(`${this.url}/password/otp/verify`, { otp });
  }

  confirmPassword(): Observable<ProfileMessage> {
    return this.http.post<ProfileMessage>(`${this.url}/password`, {});
  }
}
