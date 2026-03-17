import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PokemonFullDetail, PokemonService } from '../../services/pokemon.service';

@Component({
  selector: 'app-pokemon-detail',
  templateUrl: './pokemon-detail.component.html',
  styleUrls: ['./pokemon-detail.component.css']
})
export class PokemonDetailComponent implements OnInit {
  pokemon: PokemonFullDetail | null = null;
  loading = true;
  error = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private pokemonService: PokemonService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const name = params['name'];
      if (name) {
        this.loadPokemon(name);
      }
    });
  }

  loadPokemon(name: string): void {
    this.loading = true;
    this.error = false;
    this.pokemonService.getPokemonFullDetail(name).subscribe({
      next: (data) => {
        this.pokemon = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Errore nel caricamento Pokemon:', err);
        this.error = true;
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  goToPokemon(name: string): void {
    this.router.navigate(['/pokemon', name]);
  }

  formatId(id: number): string {
    return '#' + id.toString().padStart(4, '0');
  }

  capitalize(str: string): string {
    return str.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  getStatBarWidth(value: number): number {
    return Math.min((value / 255) * 100, 100);
  }

  getStatColor(value: number): string {
    if (value < 50) return '#f34444';
    if (value < 80) return '#ff7f0f';
    if (value < 100) return '#ffdd57';
    if (value < 130) return '#a0e515';
    return '#23cd5e';
  }

  getEvolutionTriggerText(trigger: string, level: number | null): string {
    if (trigger === 'base') return '';
    if (trigger === 'level-up' && level) return `Lv. ${level}`;
    if (trigger === 'trade') return 'Trade';
    if (trigger === 'use-item') return 'Item';
    return this.capitalize(trigger);
  }
}
