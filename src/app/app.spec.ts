import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  const creer = () => TestBed.createComponent(App).componentInstance;

  beforeEach(() => TestBed.resetTestingModule());

  it('est invalide au départ', () => {
    expect(creer().promptForm().valid()).toBe(false);
  });

  it('accepte un exemple complet', () => {
    const app = creer();
    app.remplirExemple('doc', 'search_documentation', 'Validation email');
    expect(app.promptForm().valid()).toBe(true);
    expect(app.prompt()).toContain('search_documentation');
  });

  it('refuse un sujet fait d’espaces', () => {
    const app = creer();
    app.remplirExemple('doc', 'search_documentation', ' '.repeat(12));
    expect(app.promptForm().valid()).toBe(false);
  });
});
