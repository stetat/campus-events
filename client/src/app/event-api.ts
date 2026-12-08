import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampusEvent } from './campus-event';

const API_URL = 'http://localhost:3000/api';

@Injectable({
  providedIn: 'root',
})
export class EventApi {
  private http = inject(HttpClient);

  getAll(): Observable<CampusEvent[]> {
    return this.http.get<CampusEvent[]>(`${API_URL}/events`);
  }

  getOne(id: number): Observable<CampusEvent> {
    return this.http.get<CampusEvent>(`${API_URL}/events/${id}`);
  }
}
