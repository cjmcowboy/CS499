
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TripDataService } from '../services/trip-data.service';
import { Trip } from '../../../models/trip';
import { AuthenticationService } from '../services/authentication.service';

@Component({
  selector: 'app-trip-listing',
  templateUrl: './trip-listing.component.html',
  styleUrls: ['./trip-listing.component.css'],
  providers: [TripDataService]
})
export class TripListingComponent implements OnInit {

  trips: Trip[] = [];
  filteredTrips: Trip[] = [];
  message: string = '';

  searchTerm = '';
  selectedResort = '';
  sortBy = 'name';

  constructor(
    private tripDataService: TripDataService,
    private authService: AuthenticationService,
    private router: Router
  ) { }

  private addTrip(): void {
    this.router.navigate(['add-trip']);
  }

  private getTrips(): void {
    this.message = 'Searching for trips';

    this.tripDataService.getTrips()
      .then(foundTrips => {
        this.trips = foundTrips || [];
        this.applyFilters();
      })
      .catch(() => {
        this.message = 'Unable to load trips.';
        this.trips = [];
        this.filteredTrips = [];
      });
  }

  public applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();

    let results = this.trips.filter(trip => {
      const matchesSearch =
        !term ||
        trip.name.toLowerCase().includes(term) ||
        trip.code.toLowerCase().includes(term) ||
        trip.resort.toLowerCase().includes(term);

      const matchesResort =
        !this.selectedResort ||
        trip.resort.toLowerCase().includes(
          this.selectedResort.toLowerCase()
        );

      return matchesSearch && matchesResort;
    });

    results = results.slice().sort((a, b) => {
      if (this.sortBy === 'price') {
        return Number(a.perPerson) - Number(b.perPerson);
      }

      return a.name.localeCompare(b.name);
    });

    this.filteredTrips = results;
    this.message = results.length === 0 ? 'No matching trips found.' : '';
  }

  public getResorts(): string[] {
    return Array.from(new Set(
      this.trips.map(trip => trip.resort)
    )).sort();
  }

  public isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  ngOnInit(): void {
    this.getTrips();
  }
}
