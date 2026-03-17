import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface Pokemon {
  id: number;
  name: string;
  types: string[];
  sprite: string;
  stats: {
    hp: number;
    attack: number;
    defense: number;
    spAttack: number;
    spDefense: number;
    speed: number;
    total: number;
  };
}

export interface PokemonFullDetail {
  id: number;
  name: string;
  types: string[];
  sprite: string;
  spriteShiny: string;
  spriteBack: string;
  spriteBackShiny: string;
  officialArtwork: string;
  height: number;
  weight: number;
  abilities: { name: string; isHidden: boolean }[];
  stats: {
    hp: number;
    attack: number;
    defense: number;
    spAttack: number;
    spDefense: number;
    speed: number;
    total: number;
  };
  moves: { name: string; learnMethod: string; level: number }[];
  species: string;
  baseExperience: number;
  description: string;
  genus: string;
  generation: string;
  evolutionChain: EvolutionStage[];
}

export interface EvolutionStage {
  name: string;
  id: number;
  sprite: string;
  trigger: string;
  minLevel: number | null;
}

export interface PokemonListResponse {
  count: number;
  results: { name: string; url: string }[];
}

export interface PokemonDetail {
  id: number;
  name: string;
  types: { type: { name: string } }[];
  sprites: { 
    front_default: string;
    front_shiny: string;
    back_default: string;
    back_shiny: string;
    other: {
      'official-artwork': {
        front_default: string;
      }
    }
  };
  stats: { base_stat: number; stat: { name: string } }[];
  height: number;
  weight: number;
  abilities: { ability: { name: string }; is_hidden: boolean }[];
  moves: { move: { name: string }; version_group_details: { level_learned_at: number; move_learn_method: { name: string } }[] }[];
  species: { url: string };
  base_experience: number;
}

export interface PokemonSpecies {
  flavor_text_entries: { flavor_text: string; language: { name: string } }[];
  genera: { genus: string; language: { name: string } }[];
  generation: { name: string };
  evolution_chain: { url: string };
}

export interface EvolutionChain {
  chain: {
    species: { name: string; url: string };
    evolves_to: EvolutionNode[];
    evolution_details: { trigger: { name: string }; min_level: number | null }[];
  };
}

export interface EvolutionNode {
  species: { name: string; url: string };
  evolves_to: EvolutionNode[];
  evolution_details: { trigger: { name: string }; min_level: number | null }[];
}

@Injectable({
  providedIn: 'root'
})
export class PokemonService {
  private baseUrl = 'https://pokeapi.co/api/v2';

  constructor(private http: HttpClient) {}

  getAllPokemon(limit: number = 151): Observable<Pokemon[]> {
    return this.http.get<PokemonListResponse>(`${this.baseUrl}/pokemon?limit=${limit}`).pipe(
      switchMap(response => {
        const requests = response.results.map(pokemon =>
          this.http.get<PokemonDetail>(pokemon.url)
        );
        return forkJoin(requests);
      }),
      map(pokemons => pokemons.map(pokemon => this.mapPokemon(pokemon)))
    );
  }

  getPokemonByName(name: string): Observable<Pokemon> {
    return this.http.get<PokemonDetail>(`${this.baseUrl}/pokemon/${name.toLowerCase()}`).pipe(
      map(pokemon => this.mapPokemon(pokemon))
    );
  }

  getPokemonFullDetail(name: string): Observable<PokemonFullDetail> {
    return this.http.get<PokemonDetail>(`${this.baseUrl}/pokemon/${name.toLowerCase()}`).pipe(
      switchMap(pokemon => {
        return this.http.get<PokemonSpecies>(pokemon.species.url).pipe(
          switchMap(species => {
            return this.http.get<EvolutionChain>(species.evolution_chain.url).pipe(
              map(evolution => this.mapFullPokemon(pokemon, species, evolution))
            );
          })
        );
      })
    );
  }

  private mapPokemon(pokemon: PokemonDetail): Pokemon {
    const stats = {
      hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
      attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
      defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
      spAttack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
      spDefense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
      speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0,
      total: 0
    };
    stats.total = stats.hp + stats.attack + stats.defense + stats.spAttack + stats.spDefense + stats.speed;

    return {
      id: pokemon.id,
      name: pokemon.name,
      types: pokemon.types.map(t => t.type.name),
      sprite: pokemon.sprites.front_default,
      stats
    };
  }

  private mapFullPokemon(pokemon: PokemonDetail, species: PokemonSpecies, evolution: EvolutionChain): PokemonFullDetail {
    const stats = {
      hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
      attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
      defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
      spAttack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
      spDefense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
      speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0,
      total: 0
    };
    stats.total = stats.hp + stats.attack + stats.defense + stats.spAttack + stats.spDefense + stats.speed;

    const englishDescription = species.flavor_text_entries.find(e => e.language.name === 'en');
    const englishGenus = species.genera.find(g => g.language.name === 'en');

    const levelUpMoves = pokemon.moves
      .filter(m => m.version_group_details.some(v => v.move_learn_method.name === 'level-up'))
      .map(m => {
        const levelDetail = m.version_group_details.find(v => v.move_learn_method.name === 'level-up');
        return {
          name: m.move.name,
          learnMethod: 'level-up',
          level: levelDetail?.level_learned_at || 0
        };
      })
      .sort((a, b) => a.level - b.level)
      .slice(0, 20);

    return {
      id: pokemon.id,
      name: pokemon.name,
      types: pokemon.types.map(t => t.type.name),
      sprite: pokemon.sprites.front_default,
      spriteShiny: pokemon.sprites.front_shiny,
      spriteBack: pokemon.sprites.back_default,
      spriteBackShiny: pokemon.sprites.back_shiny,
      officialArtwork: pokemon.sprites.other['official-artwork'].front_default,
      height: pokemon.height / 10,
      weight: pokemon.weight / 10,
      abilities: pokemon.abilities.map(a => ({
        name: a.ability.name,
        isHidden: a.is_hidden
      })),
      stats,
      moves: levelUpMoves,
      species: pokemon.name,
      baseExperience: pokemon.base_experience,
      description: englishDescription?.flavor_text.replace(/\f/g, ' ').replace(/\n/g, ' ') || '',
      genus: englishGenus?.genus || '',
      generation: species.generation.name.replace('generation-', '').toUpperCase(),
      evolutionChain: this.parseEvolutionChain(evolution.chain)
    };
  }

  private parseEvolutionChain(chain: EvolutionChain['chain']): EvolutionStage[] {
    const stages: EvolutionStage[] = [];
    
    const extractId = (url: string): number => {
      const matches = url.match(/\/pokemon-species\/(\d+)\//);
      return matches ? parseInt(matches[1]) : 0;
    };

    const traverse = (node: EvolutionChain['chain'] | EvolutionNode) => {
      const id = extractId(node.species.url);
      const trigger = node.evolution_details?.[0]?.trigger?.name || 'base';
      const minLevel = node.evolution_details?.[0]?.min_level || null;
      
      stages.push({
        name: node.species.name,
        id,
        sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
        trigger,
        minLevel
      });

      if (node.evolves_to && node.evolves_to.length > 0) {
        node.evolves_to.forEach(evo => traverse(evo));
      }
    };

    traverse(chain);
    return stages;
  }
}
