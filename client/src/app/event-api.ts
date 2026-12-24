import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CampusEvent, NewCampusEvent } from './campus-event';
import { EventStats } from './event-stats';

const API_URL = 'http://localhost:3000/api';

@Injectable({
  providedIn: 'root',
})
export class EventApi {
  private http = inject(HttpClient);

  // With search text, sends GET /api/events?q=<text>; the server does the filtering.
  getAll(search = ''): Observable<CampusEvent[]> {
    let params = new HttpParams();
    if (search.trim()) {
      params = params.set('q', search.trim());
    }
    return this.http.get<CampusEvent[]>(`${API_URL}/events`, { params });
  }

  getOne(id: number): Observable<CampusEvent> {
    return this.http.get<CampusEvent>(`${API_URL}/events/${id}`);
  }

  create(event: NewCampusEvent): Observable<CampusEvent> {
    return this.http.post<CampusEvent>(`${API_URL}/events`, event);
  }

  update(id: number, event: NewCampusEvent): Observable<CampusEvent> {
    return this.http.put<CampusEvent>(`${API_URL}/events/${id}`, event);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/events/${id}`);
  }

  getStats(): Observable<EventStats> {
    return this.http.get<EventStats>(`${API_URL}/stats`);
  }
}
