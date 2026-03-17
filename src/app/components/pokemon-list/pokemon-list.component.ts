import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Pokemon, PokemonService } from '../../services/pokemon.service';

@Component({
  selector: 'app-pokemon-list',
  templateUrl: './pokemon-list.component.html',
  styleUrls: ['./pokemon-list.component.css']
})
export class PokemonListComponent implements OnInit {
  pokemons: Pokemon[] = [];
  filteredPokemons: Pokemon[] = [];
  loading = true;
  searchTerm = '';
  selectedType = '';
  types: string[] = [];

  constructor(
    private pokemonService: PokemonService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.pokemonService.getAllPokemon(151).subscribe({
      next: (data) => {
        this.pokemons = data.sort((a, b) => a.id - b.id);
        this.filteredPokemons = this.pokemons;
        this.types = [...new Set(this.pokemons.flatMap(p => p.types))].sort();
        this.loading = false;
      },
      error: (err) => {
        console.error('Errore nel caricamento Pokemon:', err);
        this.loading = false;
      }
    });
  }

  filterPokemons(): void {
    this.filteredPokemons = this.pokemons.filter(pokemon => {
      const matchesSearch = pokemon.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                           pokemon.id.toString().includes(this.searchTerm);
      const matchesType = !this.selectedType || pokemon.types.includes(this.selectedType);
      return matchesSearch && matchesType;
    });
  }

  onSearchChange(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.filterPokemons();
  }

  onTypeChange(event: Event): void {
    this.selectedType = (event.target as HTMLSelectElement).value;
    this.filterPokemons();
  }

  goToDetail(name: string): void {
    this.router.navigate(['/pokemon', name]);
  }

  formatId(id: number): string {
    return '#' + id.toString().padStart(3, '0');
  }

  capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}
