import { JsonPipe } from '@angular/common';
import { Component, computed, effect, signal } from '@angular/core';
import { FormField, form, minLength, required, validate } from '@angular/forms/signals';

// Forme des données du formulaire
interface PromptModel {
  tache: string;
  outil: string;
  sujet: string;
}

const VALEURS_INITIALES: PromptModel = { tache: '', outil: '', sujet: '' };

const CLE = 'historique-prompts';

// Lit l'historique enregistré dans le navigateur
function lireHistorique(): PromptModel[] {
  try {
    const donnees: unknown = JSON.parse(localStorage.getItem(CLE) ?? '[]');
    return Array.isArray(donnees) ? donnees : [];
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-root',
  imports: [FormField, JsonPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Les 4 tâches, chacune avec son outil MCP par défaut
  readonly taches = [
    { id: 'doc', libelle: 'Chercher dans la doc officielle', outil: 'search_documentation' },
    { id: 'practices', libelle: 'Vérifier les bonnes pratiques Angular', outil: 'get_best_practices' },
    { id: 'structure', libelle: 'Analyser la structure du projet', outil: 'list_projects' },
    { id: 'build', libelle: 'Compiler ou tester le projet', outil: 'run_target' },
  ];

  // Le signal contient les données : c'est la source de vérité
  readonly promptModel = signal<PromptModel>({ ...VALEURS_INITIALES });

  // form() crée le formulaire à partir du signal et déclare les règles de validation
  readonly promptForm = form(this.promptModel, (schemaPath) => {
    required(schemaPath.tache, { message: 'Choisissez une tâche.' });
    required(schemaPath.outil, { message: 'Choisissez un outil MCP.' });
    required(schemaPath.sujet, { message: 'Décrivez le sujet.' });
    minLength(schemaPath.sujet, 10, { message: 'Le sujet doit contenir au moins 10 caractères.' });
    // Règle personnalisée : refuse un sujet composé uniquement d'espaces
    validate(schemaPath.sujet, ({ value }) =>
      value() && !value().trim() ? { kind: 'vide', message: 'Le sujet ne peut pas être vide.' } : undefined,
    );
  });

  // computed() : recalculé automatiquement quand le modèle change
  readonly prompt = computed(() => {
    const { tache, outil, sujet } = this.promptModel();
    const libelle = this.taches.find((t) => t.id === tache)?.libelle ?? '(tâche à choisir)';
    return [
      `Utilise l'outil « ${outil || '(outil à choisir)'} » du serveur MCP angular-cli.`,
      `Tâche : ${libelle}`,
      `Sujet : ${sujet.trim() || '(à préciser)'}`,
      `Contraintes : Angular 22, Signals, composants standalone et Signal Forms.`,
    ].join('\n');
  });

  // Vrai pendant 2,5 s après une copie réussie
  readonly copie = signal(false);
  private minuteur?: ReturnType<typeof setTimeout>;

  // Les 5 derniers formulaires dont le prompt a été copié
  readonly historique = signal<PromptModel[]>(lireHistorique());

  constructor() {
    // effect() : enregistre l'historique à chaque changement
    effect(() => {
      const contenu = JSON.stringify(this.historique());
      try {
        localStorage.setItem(CLE, contenu);
      } catch {
        // stockage indisponible : l'historique reste en mémoire
      }
    });
  }

  private ajouterHistorique(entree: PromptModel): void {
    const cle = JSON.stringify(entree);
    this.historique.update((liste) => [entree, ...liste.filter((e) => JSON.stringify(e) !== cle)].slice(0, 5));
  }

  reutiliser(entree: PromptModel): void {
    this.promptModel.set({ ...entree });
  }

  viderHistorique(): void {
    this.historique.set([]);
  }

  // Quand la tâche change, on sélectionne son outil par défaut
  changerTache(event: Event): void {
    const tache = (event.target as HTMLSelectElement).value;
    const outil = this.taches.find((t) => t.id === tache)?.outil ?? '';
    this.promptModel.update((modele) => ({ ...modele, tache, outil }));
  }

  // Remplit tout le formulaire : l'interface suit le signal
  remplirExemple(tache: string, outil: string, sujet: string): void {
    this.promptModel.set({ tache, outil, sujet });
  }

  // reset() vide les valeurs et remet touched / dirty à false
  reinitialiser(): void {
    this.promptForm().reset({ ...VALEURS_INITIALES });
    this.copie.set(false);
  }

  // Copie le prompt dans le presse-papiers
  async copierPrompt(event: Event): Promise<void> {
    event.preventDefault(); // évite le rechargement de la page
    if (this.promptForm().invalid()) return;
    try {
      await navigator.clipboard.writeText(this.prompt());
      this.ajouterHistorique({ ...this.promptModel() });
      this.copie.set(true);
      clearTimeout(this.minuteur);
      this.minuteur = setTimeout(() => this.copie.set(false), 2500);
    } catch {
      alert('Copie impossible : sélectionnez le texte et copiez-le à la main.');
    }
  }
}
