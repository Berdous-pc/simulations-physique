// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  moteur.js — Moteur de calcul des circuits en continu
//  (circuits-continu/ARCHITECTURE.md §2). Copie allégée du moteur de la page RLC
//  (circuits/js/moteur.js) : sans bobine, sans GBF, sans régime sinusoïdal,
//  avec lampes, moteurs, fusibles, piles, diodes à seuil, DEL et appareils
//  de mesure.
//
//  Ne connaît ni le DOM ni le dessin : testable seul (tests/).
//  S'appuie sur le socle commun editeur-circuits/ (catalogue, netlist).
//
//  Mise en équations : analyse nodale modifiée (MNA), G·x + C·x' = b.
//  Inconnues : potentiels des nœuds (masse = 0), puis un courant par
//  générateur, pile, diode, DEL et moteur.
//
//  Moteur : résistance r en série avec une f.c.é.m. E' = k·ω ; la vitesse ω
//  suit l'équation mécanique J·dω/dt = k·i − f·ω − Cs (frottement sec Cs :
//  il faut un courant minimal pour qu'il démarre), mise à jour après chaque
//  pas (constante de temps ~0,35 s, bien plus longue que le pas). Paramètres
//  tirés de Un et In (à vide) : courant bloqué 5·In, 1,5 tour/s au nominal.
//  Fusible : 0,05 Ω ; il fond quand ∫((i/In)² − 1) dt dépasse 0,1 s (en un
//  instant à 3·In, en une demi-seconde à 1,1·In) ; fondu, il ouvre le circuit.
//
//  Conventions (convention récepteur pour tous les dipôles) :
//  - tension(id) = V(a) − V(b) ; courant(id) de a vers b dans le dipôle ;
//  - générateur, pile : b est la borne + (le courant débité est positif) ;
//  - diode, DEL : a = anode ; ampèremètre et voltmètre : a = A ou V, b = COM,
//    donc lecture(id) = courant(id) ou tension(id).
//
//  Temps réel sans ralenti (§2.4) : pas h fixe tiré de la plus petite
//  constante de temps, borné entre H_MIN et H_MAX. Un mode plus rapide que
//  H_MIN est amorti par TR-BDF2 (L-stable) : il apparaît instantané.
// ═══════════════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════════════
//  Constantes du moteur
// ═══════════════════════════════════════════════════════════════════════
const MOTEUR = {
  G_ON: 1e6,            // contact fermé, résistance nulle, ampèremètre (1 µΩ)
  GMIN: 1e-12,          // conductance de garde de chaque nœud vers la masse
  G_VOLTMETRE: 1e-7,    // voltmètre de 10 MΩ
  R_ON_DIODE: 1,        // diode passante : seuil + 1 Ω
  R_ON_DEL: 10,         // DEL passante : seuil + 10 Ω
  R_OFF: 1e10,          // diode bloquée
  GAMMA: 2 - Math.SQRT2,// paramètre de TR-BDF2 (valeur optimale, L-stable)
  PAS_PAR_TAU: 50,      // pas par constante de temps
  H_MIN: 1e-4,          // s : au plus ~170 pas par image à 60 images/s
  H_MAX: 1e-3,          // s : circuit lent ou sans condensateur
  H_INIT: 1e-9,         // s : pas d'Euler de mise en place (état à t = 0⁺)
  MICRO_PAS: 10,        // après une discontinuité : 10 pas d'Euler implicite de h/10
  ESSAIS_DIODES: 10,    // essais d'états des diodes par pas
  RETARD_MAX: 0.1,      // s : retard rattrapé au plus (onglet qui reprend la main)
  DEL_I_NOM: 0.02,      // A : DEL à pleine lumière
  DEL_I_MAX: 0.04,      // A : au-delà, la DEL grille
  LAMPE_P_MAX: 1.5,     // × P nominale : au-delà, la lampe grille
  PILE_COURT: 0.5,      // courant > 0,5·E/r : la pile est en court-circuit
  MOTEUR_BLOQUE: 5,     // courant bloqué / courant nominal
  MOTEUR_OMEGA: 3 * Math.PI, // rad/s : vitesse nominale affichée (1,5 tour/s)
  MOTEUR_SEC: 0.25,     // frottement sec : part du couple nominal
  MOTEUR_TAU: 0.35,     // s : constante de temps mécanique
  R_FUSIBLE: 0.05,      // Ω
  FUSIBLE_FONTE: 0.1,   // s : ∫((i/In)² − 1) dt au-delà duquel il fond
  POLE_MIN: 1e-3        // rad/s : en dessous, pôle sans effet visible (H_MAX)
};


// ═══════════════════════════════════════════════════════════════════════
//  Algèbre linéaire : LU réelle avec pivot partiel
//  Matrices denses en Float64Array, rangées ligne par ligne (n × n).
// ═══════════════════════════════════════════════════════════════════════

// Factorise A en place ; renvoie la permutation. Lève une erreur si un
// pivot est nul (circuit dont les équations ne déterminent pas l'état).
function factoriserLU(A, n) {
  const piv = new Int32Array(n);
  for (let k = 0; k < n; k++) {
    let p = k, max = Math.abs(A[k * n + k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(A[i * n + k]);
      if (v > max) { max = v; p = i; }
    }
    if (!(max > 1e-300)) throw new Error('pivot nul');
    piv[k] = p;
    if (p !== k) {
      for (let j = 0; j < n; j++) {
        const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t;
      }
    }
    const akk = A[k * n + k];
    for (let i = k + 1; i < n; i++) {
      const f = (A[i * n + k] /= akk);
      if (f !== 0) {
        for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j];
      }
    }
  }
  return piv;
}

// Résout LU·x = b (b n'est pas modifié ; x reçoit la solution).
function resoudreLU(LU, piv, n, b, x) {
  if (x !== b) x.set(b);
  for (let k = 0; k < n; k++) {
    const p = piv[k];
    if (p !== k) { const t = x[k]; x[k] = x[p]; x[p] = t; }
  }
  for (let i = 1; i < n; i++) {
    let s = x[i];
    for (let j = 0; j < i; j++) s -= LU[i * n + j] * x[j];
    x[i] = s;
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = i + 1; j < n; j++) s -= LU[i * n + j] * x[j];
    x[i] = s / LU[i * n + i];
  }
  return x;
}


// ═══════════════════════════════════════════════════════════════════════
//  Valeurs propres d'une matrice réelle quelconque
//  Réduction de Hessenberg (élimination) puis QR à double décalage de
//  Francis — algorithmes elmhes et hqr de Numerical Recipes, indices 1..n
//  conservés pour rester au plus près de la référence.
// ═══════════════════════════════════════════════════════════════════════
function valeursPropres(Aplat, n) {
  // Copie en tableau 1..n
  const a = [];
  for (let i = 0; i <= n; i++) a.push(new Float64Array(n + 1));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) a[i][j] = Aplat[(i - 1) * n + (j - 1)];

  // ── elmhes ──
  for (let m = 2; m < n; m++) {
    let x = 0, i = m;
    for (let j = m; j <= n; j++) {
      if (Math.abs(a[j][m - 1]) > Math.abs(x)) { x = a[j][m - 1]; i = j; }
    }
    if (i !== m) {
      for (let j = m - 1; j <= n; j++) { const t = a[i][j]; a[i][j] = a[m][j]; a[m][j] = t; }
      for (let j = 1; j <= n; j++) { const t = a[j][i]; a[j][i] = a[j][m]; a[j][m] = t; }
    }
    if (x !== 0) {
      for (i = m + 1; i <= n; i++) {
        let y = a[i][m - 1];
        if (y !== 0) {
          y /= x;
          a[i][m - 1] = y;
          for (let j = m; j <= n; j++) a[i][j] -= y * a[m][j];
          for (let j = 1; j <= n; j++) a[j][m] += y * a[j][i];
        }
      }
    }
  }
  // Sous la sous-diagonale : multiplicateurs sans objet pour hqr
  for (let i = 3; i <= n; i++) for (let j = 1; j < i - 1; j++) a[i][j] = 0;

  // ── hqr ──
  const wr = new Float64Array(n + 1), wi = new Float64Array(n + 1);
  const SIGN = (u, v) => (v >= 0 ? Math.abs(u) : -Math.abs(u));
  let anorm = 0;
  for (let i = 1; i <= n; i++) for (let j = Math.max(i - 1, 1); j <= n; j++) anorm += Math.abs(a[i][j]);
  let nn = n, t = 0;
  let p = 0, q = 0, r = 0, s = 0, w = 0, x = 0, y = 0, z = 0, l = 1, m = 0;
  while (nn >= 1) {
    let its = 0;
    do {
      for (l = nn; l >= 2; l--) {
        s = Math.abs(a[l - 1][l - 1]) + Math.abs(a[l][l]);
        if (s === 0) s = anorm;
        if (Math.abs(a[l][l - 1]) + s === s) { a[l][l - 1] = 0; break; }
      }
      x = a[nn][nn];
      if (l === nn) {
        wr[nn] = x + t; wi[nn--] = 0;
      } else {
        y = a[nn - 1][nn - 1];
        w = a[nn][nn - 1] * a[nn - 1][nn];
        if (l === nn - 1) {
          p = 0.5 * (y - x);
          q = p * p + w;
          z = Math.sqrt(Math.abs(q));
          x += t;
          if (q >= 0) {
            z = p + SIGN(z, p);
            wr[nn - 1] = wr[nn] = x + z;
            if (z) wr[nn] = x - w / z;
            wi[nn - 1] = wi[nn] = 0;
          } else {
            wr[nn - 1] = wr[nn] = x + p;
            wi[nn - 1] = -(wi[nn] = z);
          }
          nn -= 2;
        } else {
          if (its === 60) throw new Error('valeurs propres : pas de convergence');
          if (its === 10 || its === 20) {
            t += x;
            for (let i = 1; i <= nn; i++) a[i][i] -= x;
            s = Math.abs(a[nn][nn - 1]) + Math.abs(a[nn - 1][nn - 2]);
            y = x = 0.75 * s;
            w = -0.4375 * s * s;
          }
          ++its;
          for (m = nn - 2; m >= l; m--) {
            z = a[m][m];
            r = x - z;
            s = y - z;
            p = (r * s - w) / a[m + 1][m] + a[m][m + 1];
            q = a[m + 1][m + 1] - z - r - s;
            r = a[m + 2][m + 1];
            s = Math.abs(p) + Math.abs(q) + Math.abs(r);
            p /= s; q /= s; r /= s;
            if (m === l) break;
            const u = Math.abs(a[m][m - 1]) * (Math.abs(q) + Math.abs(r));
            const v = Math.abs(p) * (Math.abs(a[m - 1][m - 1]) + Math.abs(z) + Math.abs(a[m + 1][m + 1]));
            if (u + v === v) break;
          }
          for (let i = m + 2; i <= nn; i++) {
            a[i][i - 2] = 0;
            if (i !== m + 2) a[i][i - 3] = 0;
          }
          for (let k = m; k <= nn - 1; k++) {
            if (k !== m) {
              p = a[k][k - 1];
              q = a[k + 1][k - 1];
              r = 0;
              if (k !== nn - 1) r = a[k + 2][k - 1];
              if ((x = Math.abs(p) + Math.abs(q) + Math.abs(r)) !== 0) { p /= x; q /= x; r /= x; }
            }
            if ((s = SIGN(Math.sqrt(p * p + q * q + r * r), p)) !== 0) {
              if (k === m) {
                if (l !== m) a[k][k - 1] = -a[k][k - 1];
              } else {
                a[k][k - 1] = -s * x;
              }
              p += s;
              x = p / s; y = q / s; z = r / s;
              q /= p; r /= p;
              for (let j = k; j <= nn; j++) {
                p = a[k][j] + q * a[k + 1][j];
                if (k !== nn - 1) { p += r * a[k + 2][j]; a[k + 2][j] -= p * z; }
                a[k + 1][j] -= p * y;
                a[k][j] -= p * x;
              }
              const mmin = nn < k + 3 ? nn : k + 3;
              for (let i = l; i <= mmin; i++) {
                p = x * a[i][k] + y * a[i][k + 1];
                if (k !== nn - 1) { p += z * a[i][k + 2]; a[i][k + 2] -= p * r; }
                a[i][k + 1] -= p * q;
                a[i][k] -= p;
              }
            }
          }
        }
      }
    } while (l < nn - 1);
  }
  const res = [];
  for (let i = 1; i <= n; i++) res.push({ re: wr[i], im: wi[i] });
  return res;
}



// ═══════════════════════════════════════════════════════════════════════
//  Classe Moteur
//
//  const m = creerMoteur(circuit, { tensions: { C1: 4.2 } });
//  m.erreurs            → messages bloquants (court-circuit d'une source idéale)
//  m.valide             → false tant qu'il y a une erreur (rien n'est calculé)
//  m.avancer(duree)     → avance de `duree` secondes (pas fixes h)
//  m.tension(id), m.courant(id), m.lecture(id), m.puissance(id), m.eclat(id)
//  m.etat(id)           → { passante, grillee } (fusible fondu : grillee)
//  m.rotation(id)       → { angle (rad), vitesse (tours/s), bloque } d'un moteur
//  m.etatsMoteurs()     → { M1: { omega, angle }, … } (à passer au moteur suivant)
//  m.tensionsCondensateurs() → { C1: u, … } (à passer au moteur suivant)
//  m.avertissements()   → messages non bloquants (pile en court-circuit…)
//  m.basculer(id), m.regler(id, champ, valeur), m.remplacer(id), m.decharger(id),
//  m.bloquer(id, oui)
//
//  options.moteurs : vitesse et angle de chaque moteur (par identifiant,
//  cf. etatsMoteurs), pour qu'il ne s'arrête pas à chaque modification ;
//  options.bloques : identifiants des moteurs bloqués.
//  options.tensions : tension initiale de chaque condensateur (par
//  identifiant) ; c'est ainsi que la charge est gardée quand la page
//  reconstruit le moteur après une modification du circuit (§2.7).
//  À défaut, un condensateur part de sa charge au départ (el.u0, option
//  « u= » de la signature), nulle par défaut.
// ═══════════════════════════════════════════════════════════════════════
function creerMoteur(circuit, options) { return new Moteur(circuit, options); }

class Moteur {
  constructor(circuit, options) {
    this.circuit = circuit;
    this.netlist = construireNetlist(circuit);
    this.isoles = this.netlist.isoles;
    this._index = new Map();       // id → entrée de composant
    for (const c of this.netlist.composants) this._index.set(c.id, c);

    // ── Inconnues supplémentaires : courant des sources et des diodes ──
    let k = this.netlist.N;
    this._diodes = [];
    this._moteurs = [];
    this._fusibles = [];
    const mot = (options && options.moteurs) || {}, bloques = new Set((options && options.bloques) || []);
    for (const c of this.netlist.composants) {
      if (c.type === 'G' || c.type === 'PILE' || c.type === 'D' || c.type === 'DEL' || c.type === 'MOTEUR') c.k = k++;
      if (c.type === 'D' || c.type === 'DEL') { c.passante = false; this._diodes.push(c); }
      if (c.type === 'MOTEUR') {
        const m0 = mot[c.id] || {};
        c.omega = isFinite(m0.omega) ? m0.omega : 0; c.angle = isFinite(m0.angle) ? m0.angle : 0;
        c.bloque = bloques.has(c.id);
        if (c.bloque) c.omega = 0;
        this._moteurs.push(c);
      }
      if (c.type === 'FUSIBLE') { c.chauffe = 0; this._fusibles.push(c); }
    }
    this.n = k;

    const n = this.n;
    this.G = new Float64Array(n * n);
    this.Cm = new Float64Array(n * n);
    this.b = new Float64Array(n);
    this.x = new Float64Array(n);
    this.xp = new Float64Array(n);       // dérivée de x à l'instant courant
    // Tampons de travail (aucune allocation dans la boucle de calcul)
    this._rhs = new Float64Array(n); this._xg = new Float64Array(n);
    this._x1 = new Float64Array(n); this._tmp = new Float64Array(n);
    this._sx = new Float64Array(n); this._sxp = new Float64Array(n);
    this._cache = new Map();

    this.t = 0;
    this._tCible = 0;
    this.nbPas = 0;
    this.erreurNumerique = false;
    this.nonConvergence = false;
    this._discontinuite = true;
    this._qInit = null;

    this._verifier();
    this._etatInitial((options && options.tensions) || {});
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Court-circuits (PLAN §2.6) : une boucle faite seulement de sources
  //  idéales (générateur, pile sans résistance interne) et de chemins sans
  //  résistance (fil, contact fermé, ampèremètre, résistance nulle) ne se
  //  calcule pas. Refaite à chaque bascule ou réglage.
  // ─────────────────────────────────────────────────────────────────────
  _verifier() {
    const erreurs = [], sources = [];
    const uf = new UnionFind();
    for (const c of this.netlist.composants) {
      if (c.type === 'K') for (const [i, j] of this._contactsFermes(c)) uf.unir(c.n[i], c.n[j]);
      else if (c.type === 'A' || (c.type === 'R' && c.el.val === 0)) uf.unir(c.n[0], c.n[1]);
    }
    for (const c of this.netlist.composants) {
      const ideale = c.type === 'G' || (c.type === 'PILE' && !(c.el.r > 0));
      if (!ideale) continue;
      if (!uf.unir(c.n[0], c.n[1])) {
        sources.push(c.id);
        erreurs.push(c.type === 'G' ? trad('Court-circuit du générateur {id} (ou boucle de générateurs).', { id: c.id })
          : trad('Court-circuit de la pile {id} (ou boucle de générateurs).', { id: c.id }));
      }
    }
    this.erreurs = erreurs;
    this.sourcesEnCourtCircuit = sources;
    this.valide = erreurs.length === 0 && this.n > 0;
  }

  // Paires de bornes (indices dans c.n) reliées par un contact fermé
  _contactsFermes(c) {
    if (c.inverseur) return [[0, c.el.position === 2 ? 2 : 1]];
    return c.el.ferme ? [[0, 1]] : [];
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Remplissage de G, C et b (« timbres » de la MNA). Dépend de l'état des
  //  diodes, des contacts et des composants grillés : la clé _cleEtat
  //  résume cet état pour le cache des factorisations.
  // ─────────────────────────────────────────────────────────────────────
  _remplirMatrices() {
    const n = this.n, G = this.G, C = this.Cm, b = this.b;
    G.fill(0); C.fill(0); b.fill(0);
    const ajG = (i, j, v) => { if (i > 0 && j >= 0) G[(i - 1) * n + j] += v; };
    const conductance = (M, a, bb, g) => {
      if (a > 0) M[(a - 1) * n + (a - 1)] += g;
      if (bb > 0) M[(bb - 1) * n + (bb - 1)] += g;
      if (a > 0 && bb > 0) { M[(a - 1) * n + (bb - 1)] -= g; M[(bb - 1) * n + (a - 1)] -= g; }
    };
    // Branche à courant inconnu k, de a vers b : V(a) − V(b) − R·i = U
    const branche = (a, bb, k, R, U) => {
      ajG(a, k, 1); ajG(bb, k, -1);
      if (a > 0) G[k * n + (a - 1)] += 1;
      if (bb > 0) G[k * n + (bb - 1)] -= 1;
      G[k * n + k] -= R;
      b[k] = U;
    };
    let cle = '';

    for (let i = 0; i < this.netlist.N; i++) G[i * n + i] += MOTEUR.GMIN;

    for (const c of this.netlist.composants) {
      const [a, bb] = c.n, el = c.el;
      switch (c.type) {
        case 'R':
          conductance(G, a, bb, el.val > 0 ? 1 / el.val : MOTEUR.G_ON);
          break;
        case 'LAMPE':
          cle += el.grillee ? 'x' : 'l';
          if (!el.grillee) conductance(G, a, bb, el.In / el.Un);
          break;
        case 'FUSIBLE':
          cle += el.grillee ? 'x' : 'f';
          if (!el.grillee) conductance(G, a, bb, 1 / MOTEUR.R_FUSIBLE);
          break;
        case 'MOTEUR': {
          // V(a) − V(b) − r·i = E' (f.c.é.m., mise à jour à chaque pas : b seulement)
          const p = this._parametresMoteur(c);
          branche(a, bb, c.k, p.r, p.ke * c.omega);
          break;
        }
        case 'C':
          conductance(C, a, bb, el.val);
          break;
        case 'A':
          conductance(G, a, bb, MOTEUR.G_ON);
          break;
        case 'V':
          conductance(G, a, bb, MOTEUR.G_VOLTMETRE);
          break;
        case 'G':
        case 'PILE':
          // V(b) − V(a) = E − r·j : branche de a vers b avec U = −E, R = r
          branche(a, bb, c.k, c.type === 'PILE' ? el.r : 0, -el.E);
          break;
        case 'D':
        case 'DEL': {
          const passante = c.passante && !el.grillee;
          cle += el.grillee ? 'x' : (passante ? '1' : '0');
          const Us = c.type === 'D' ? el.Us : COULEURS_DEL[el.couleur].seuil;
          const Ron = c.type === 'D' ? MOTEUR.R_ON_DIODE : MOTEUR.R_ON_DEL;
          branche(a, bb, c.k, passante ? Ron : MOTEUR.R_OFF, passante ? Us : 0);
          break;
        }
        case 'K':
          cle += c.inverseur ? c.el.position : (c.el.ferme ? 'f' : 'o');
          for (const [i, j] of this._contactsFermes(c)) conductance(G, c.n[i], c.n[j], MOTEUR.G_ON);
          break;
      }
    }
    this._cleEtat = cle;
  }

  // Paramètres d'un moteur, tirés de sa tension et de son intensité nominales
  _parametresMoteur(c) {
    const { Un, In } = c.el;
    if (c._p && c._p.Un === Un && c._p.In === In) return c._p;
    const r = Un / (MOTEUR.MOTEUR_BLOQUE * In), wn = MOTEUR.MOTEUR_OMEGA;
    const ke = (Un - r * In) / wn, Cs = MOTEUR.MOTEUR_SEC * ke * In, f = (ke * In - Cs) / wn;
    c._p = { Un, In, r, ke, Cs, f, J: MOTEUR.MOTEUR_TAU * f };
    return c._p;
  }

  // Après chaque pas de durée h : vitesse des moteurs (équation mécanique,
  // frottement visqueux implicite), f.c.é.m. remise dans b ; échauffement
  // des fusibles (fondu : le circuit s'ouvre)
  _apresPas(h) {
    for (const c of this._moteurs) {
      const p = this._parametresMoteur(c);
      if (c.bloque) { c.omega = 0; } else {
        const T = p.ke * this.x[c.k], w0 = c.omega;
        if (w0 === 0 && Math.abs(T) <= p.Cs) c.omega = 0;
        else {
          const sec = p.Cs * Math.sign(w0 !== 0 ? w0 : T);
          let w = (w0 + h * (T - sec) / p.J) / (1 + h * p.f / p.J);
          if (w0 !== 0 && Math.sign(w) !== Math.sign(w0) && Math.abs(T) <= p.Cs) w = 0;   // s'arrête
          c.omega = w;
        }
      }
      c.angle = (c.angle + c.omega * h) % (2 * Math.PI);
      this.b[c.k] = p.ke * c.omega;
    }
    let fondu = false;
    for (const c of this._fusibles) {
      if (c.el.grillee) continue;
      const i = this.courant(c.id) / c.el.In;
      c.chauffe = Math.max(0, c.chauffe + h * (i * i - 1));
      if (c.chauffe > MOTEUR.FUSIBLE_FONTE) { c.el.grillee = true; fondu = true; }
    }
    if (fondu) { this._remplirMatrices(); this.h = this._calculerPas(); this._discontinuite = true; }
  }

  // Matrice d'itération (G + C/α) factorisée, en cache par (état, α)
  _matrice(alpha) {
    const cle = this._cleEtat + '|' + alpha;
    let f = this._cache.get(cle);
    if (f) return f;
    const n = this.n, A = new Float64Array(n * n), inv = 1 / alpha;
    for (let i = 0; i < n * n; i++) A[i] = this.G[i] + this.Cm[i] * inv;
    const piv = factoriserLU(A, n);
    f = { LU: A, piv };
    if (this._cache.size > 32) this._cache.clear();
    this._cache.set(cle, f);
    return f;
  }

  _mul(M, v, y) {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += M[i * n + j] * v[j];
      y[i] = s;
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Pas de temps (PLAN §2.4) : h = τ_min / PAS_PAR_TAU, borné. τ_min est
  //  tiré des fréquences propres du circuit dans son état actuel :
  //  valeurs propres μ de (G + σC)⁻¹·C, pôles s = σ − 1/μ (μ ≠ 0).
  // ─────────────────────────────────────────────────────────────────────
  _calculerPas() {
    const n = this.n, sigma = 1;
    let h = MOTEUR.H_MAX;
    try {
      const A = new Float64Array(n * n);
      for (let i = 0; i < n * n; i++) A[i] = this.G[i] + sigma * this.Cm[i];
      const piv = factoriserLU(A, n);
      const M = new Float64Array(n * n), col = new Float64Array(n), sol = new Float64Array(n);
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) col[i] = this.Cm[i * n + j];
        resoudreLU(A, piv, n, col, sol);
        for (let i = 0; i < n; i++) M[i * n + j] = sol[i];
      }
      const mus = valeursPropres(M, n);
      let muMax = 0;
      for (const mu of mus) muMax = Math.max(muMax, Math.hypot(mu.re, mu.im));
      for (const mu of mus) {
        const m2 = mu.re * mu.re + mu.im * mu.im;
        if (m2 === 0 || Math.sqrt(m2) <= 1e-12 * muMax) continue;
        const mod = Math.hypot(sigma - mu.re / m2, mu.im / m2);
        if (mod >= MOTEUR.POLE_MIN) h = Math.min(h, 1 / (MOTEUR.PAS_PAR_TAU * mod));
      }
    } catch (e) { /* pivot nul : on garde H_MAX, l'erreur sortira au pas */ }
    return Math.max(MOTEUR.H_MIN, h);
  }

  // Après tout changement de structure, de valeur ou de contact
  _preparer() {
    this._remplirMatrices();
    this._cache.clear();
    this.h = this._calculerPas();
    this._discontinuite = true;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  État initial (t = 0⁺) : condensateurs à la tension donnée (0 par
  //  défaut), le reste du circuit à l'équilibre instantané. Un pas d'Euler
  //  de H_INIT met tout en place, avec le choix des états des diodes.
  //
  //  Ce qui compte pour l'intégration est C·x, c'est-à-dire la CHARGE
  //  portée par chaque nœud : on la construit exactement (_qInit) à partir
  //  des charges q = C·u, ce qui conserve la charge même si l'on a relié
  //  entre eux des condensateurs de tensions différentes (elle se répartit).
  //  Les potentiels de départ (pour la dérivée x') sont posés le long d'un
  //  arbre des condensateurs.
  // ─────────────────────────────────────────────────────────────────────
  _etatInitial(tensions) {
    const n = this.n;
    this.x.fill(0); this.xp.fill(0);
    if (n === 0) { this.h = MOTEUR.H_MAX; return; }
    const q = new Float64Array(n);
    const voisins = new Map();
    const lien = (u, v, w) => { if (!voisins.has(u)) voisins.set(u, []); voisins.get(u).push([v, w]); };
    for (const c of this.netlist.composants) {
      if (c.type !== 'C') continue;
      const u = tensions[c.id] != null ? tensions[c.id] : (c.el.u0 || 0), [a, b] = c.n;
      if (a > 0) q[a - 1] += c.el.val * u;
      if (b > 0) q[b - 1] -= c.el.val * u;
      lien(a, b, -u); lien(b, a, u);           // V(b) = V(a) − u
    }
    const pot = new Map([[0, 0]]);
    const parcourir = depart => {
      const file = [depart];
      while (file.length) {
        const u = file.shift();
        for (const [v, w] of voisins.get(u) || []) {
          if (!pot.has(v)) { pot.set(v, pot.get(u) + w); file.push(v); }
        }
      }
    };
    parcourir(0);
    for (const u of voisins.keys()) if (!pot.has(u)) { pot.set(u, 0); parcourir(u); }
    for (const [nd, v] of pot) if (nd > 0) this.x[nd - 1] = v;
    this._qInit = q;

    this._remplirMatrices();
    this.h = this._calculerPas();
    if (!this.valide) return;
    try {
      this._intervalle(MOTEUR.H_INIT, 'init');
    } catch (e) { this.erreurNumerique = true; }
    this.t = 0;
    this._tCible = 0;
    this._discontinuite = true;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Intégration
  //
  //  TR-BDF2 (γ = 2 − √2) : un demi-pas trapézoïdal puis un pas BDF2.
  //  L-stable, du second ordre, sans oscillation numérique ; les lois des
  //  nœuds sont vérifiées exactement à chaque fin de pas.
  //  Après une discontinuité (démarrage, bascule, modification, changement
  //  d'état d'une diode) : MICRO_PAS pas d'Euler implicite de h/MICRO_PAS.
  // ─────────────────────────────────────────────────────────────────────
  _pasEuler(h) {
    const n = this.n, f = this._matrice(h);
    if (this._qInit) this._tmp.set(this._qInit); else this._mul(this.Cm, this.x, this._tmp);
    for (let i = 0; i < n; i++) this._rhs[i] = this._tmp[i] / h + this.b[i];
    resoudreLU(f.LU, f.piv, n, this._rhs, this._x1);
    for (let i = 0; i < n; i++) { this.xp[i] = (this._x1[i] - this.x[i]) / h; this.x[i] = this._x1[i]; }
    this._qInit = null;
    this.t += h;
    this.nbPas++;
  }

  _pasTRBDF2(h) {
    const n = this.n, g = MOTEUR.GAMMA;
    const d = (1 - g) / (2 - g), a = 1 / (g * (2 - g)), c = (1 - g) * (1 - g) / (g * (2 - g));
    // Étage 1 (trapèzes sur γh) : (G + 2C/(γh))·xg = 2C·x/(γh) − G·x + 2b
    const f1 = this._matrice(g * h / 2);
    this._mul(this.Cm, this.x, this._tmp);
    this._mul(this.G, this.x, this._rhs);
    const k1 = 2 / (g * h);
    for (let i = 0; i < n; i++) this._rhs[i] = k1 * this._tmp[i] - this._rhs[i] + 2 * this.b[i];
    resoudreLU(f1.LU, f1.piv, n, this._rhs, this._xg);
    // Étage 2 (BDF2) : (G + C/(d·h))·x1 = C·(a·xg − c·x)/(d·h) + b
    const f2 = this._matrice(d * h);
    for (let i = 0; i < n; i++) this._x1[i] = a * this._xg[i] - c * this.x[i];
    this._mul(this.Cm, this._x1, this._tmp);
    const k2 = 1 / (d * h);
    for (let i = 0; i < n; i++) this._rhs[i] = k2 * this._tmp[i] + this.b[i];
    resoudreLU(f2.LU, f2.piv, n, this._rhs, this._x1);
    for (let i = 0; i < n; i++) {
      this.xp[i] = (this._x1[i] - a * this._xg[i] + c * this.x[i]) * k2;
      this.x[i] = this._x1[i];
    }
    this.t += h;
    this.nbPas++;
  }

  // Un intervalle de durée h, avec le choix des états des diodes (§2.5) :
  // on calcule, on vérifie la cohérence de chaque diode, et si l'une change
  // d'état on refait l'intervalle (en pas d'Euler) avec les nouveaux états.
  _intervalle(h, mode) {
    this._sx.set(this.x); this._sxp.set(this.xp);
    const t0 = this.t, q0 = this._qInit;
    let discontinu = mode !== false, change = false;
    for (let essai = 0; essai < MOTEUR.ESSAIS_DIODES; essai++) {
      if (mode === 'init') this._pasEuler(h);
      else if (discontinu) for (let i = 0; i < MOTEUR.MICRO_PAS; i++) this._pasEuler(h / MOTEUR.MICRO_PAS);
      else this._pasTRBDF2(h);
      if (!this._basculerDiodes()) {
        if (change) this.h = this._calculerPas();
        this._verifierNumerique();
        if (mode !== 'init') this._apresPas(h);
        this._verifierGrillage();
        return;
      }
      change = true;
      this.x.set(this._sx); this.xp.set(this._sxp);
      this.t = t0; this._qInit = q0;
      this._remplirMatrices();
      discontinu = true;
    }
    this.nonConvergence = true;
    this.h = this._calculerPas();
    this._verifierNumerique();
  }

  // Bascule les diodes dont l'état est incohérent ; renvoie true si l'une a changé
  _basculerDiodes() {
    let change = false;
    for (const c of this._diodes) {
      if (c.el.grillee) continue;
      if (c.passante) {
        if (this.x[c.k] < -1e-12) { c.passante = false; change = true; }
      } else {
        const Us = c.type === 'D' ? c.el.Us : COULEURS_DEL[c.el.couleur].seuil;
        if (this._v(c.n[0]) - this._v(c.n[1]) > Us + 1e-9) { c.passante = true; change = true; }
      }
    }
    return change;
  }

  // Lampe au-delà de LAMPE_P_MAX × P nominale, DEL au-delà de DEL_I_MAX : grillée
  _verifierGrillage() {
    let change = false;
    for (const c of this.netlist.composants) {
      if (c.el.grillee) continue;
      if ((c.type === 'LAMPE' && this.puissance(c.id) > MOTEUR.LAMPE_P_MAX * c.el.Un * c.el.In) ||
          (c.type === 'DEL' && this.courant(c.id) > MOTEUR.DEL_I_MAX)) {
        c.el.grillee = true; change = true;
      }
    }
    if (change) { this._remplirMatrices(); this.h = this._calculerPas(); this._discontinuite = true; }
  }

  _verifierNumerique() {
    for (let i = 0; i < this.n; i++) if (!isFinite(this.x[i])) { this.erreurNumerique = true; return; }
  }

  // Avance jusqu'à t + duree, en pas de taille h : le résultat ne dépend
  // pas de la façon dont on découpe la durée (images par seconde).
  // Un retard de plus de RETARD_MAX (onglet caché, machine lente) est
  // abandonné plutôt que rattrapé d'un bloc.
  avancer(duree, rappel) {
    this._tCible += duree;
    if (!this.valide || this.erreurNumerique) { this.t = this._tCible; return; }
    if (this._tCible - this.t > MOTEUR.RETARD_MAX) this.t = this._tCible - MOTEUR.RETARD_MAX;
    const eps = 1e-9;
    try {
      while (this.t + this.h <= this._tCible + eps * this.h) {
        const d = this._discontinuite;
        this._discontinuite = false;
        this._intervalle(this.h, d);
        if (rappel) rappel(this);
        if (this.erreurNumerique) return;
      }
    } catch (e) { this.erreurNumerique = true; }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Actions sur le circuit (la topologie ne change pas : mêmes nœuds,
  //  même état des condensateurs). Un court-circuit ne refuse rien : le
  //  moteur passe non valide et la page le montre (§2.6).
  // ─────────────────────────────────────────────────────────────────────
  _apresAction() {
    const etaitValide = this.valide;
    this._verifier();
    if (!this.valide) return;
    this._preparer();
    // Revenu d'un court-circuit : x n'a pas bougé pendant ce temps, la
    // charge des condensateurs est intacte.
    if (!etaitValide) this._discontinuite = true;
  }

  basculer(id) {
    const c = this._index.get(id);
    if (!c || c.type !== 'K') return { ok: false, erreur: 'pas d\'interrupteur ' + id };
    if (c.inverseur) c.el.position = c.el.position === 2 ? 1 : 2; else c.el.ferme = !c.el.ferme;
    this._apresAction();
    return { ok: true };
  }

  // Change une valeur (champ : 'val', 'E', 'r', 'Un', 'In', 'Us', 'couleur')
  regler(id, champ, valeur) {
    const c = this._index.get(id);
    if (!c) return { ok: false, erreur: 'composant inconnu ' + id };
    c.el[champ] = valeur;
    this._apresAction();
    return { ok: true };
  }

  // Bloque (ou libère) l'axe d'un moteur
  bloquer(id, oui) {
    const c = this._index.get(id);
    if (!c || c.type !== 'MOTEUR') return { ok: false };
    c.bloque = !!oui;
    if (c.bloque) { c.omega = 0; this.b[c.k] = 0; }
    this._discontinuite = true;
    return { ok: true };
  }

  // Remplace une lampe ou une DEL grillée, ou un fusible fondu, par un neuf
  remplacer(id) {
    const c = this._index.get(id);
    if (!c || !c.el.grillee) return { ok: false };
    c.el.grillee = false;
    if (c.passante !== undefined) c.passante = false;
    if (c.chauffe !== undefined) c.chauffe = 0;
    this._apresAction();
    return { ok: true };
  }

  // Décharge un condensateur (ou tous, sans identifiant) : le moteur est
  // remis à l'état initial avec les autres tensions conservées.
  decharger(id) {
    const tensions = this.tensionsCondensateurs();
    for (const k of Object.keys(tensions)) if (!id || k === id) tensions[k] = 0;
    for (const c of this._diodes) c.passante = false;
    this.erreurNumerique = false;
    const t = this.t;
    this._etatInitial(tensions);
    this.t = this._tCible = t;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Lecture des grandeurs
  // ─────────────────────────────────────────────────────────────────────
  _v(nd) { return nd > 0 ? this.x[nd - 1] : 0; }
  _vp(nd) { return nd > 0 ? this.xp[nd - 1] : 0; }

  _bornesActives(c) {
    if (c.inverseur) return [c.n[0], c.n[c.el.position === 2 ? 2 : 1]];
    return c.n;
  }

  tension(id) {
    const c = this._index.get(id);
    if (!c || !this.valide) return NaN;
    const [a, b] = this._bornesActives(c);
    return this._v(a) - this._v(b);
  }

  courant(id) {
    const c = this._index.get(id);
    if (!c || !this.valide) return NaN;
    const [a, b] = this._bornesActives(c);
    const u = this._v(a) - this._v(b);
    switch (c.type) {
      case 'R':     return u * (c.el.val > 0 ? 1 / c.el.val : MOTEUR.G_ON);
      case 'LAMPE': return c.el.grillee ? 0 : u * c.el.In / c.el.Un;
      case 'FUSIBLE': return c.el.grillee ? 0 : u / MOTEUR.R_FUSIBLE;
      case 'MOTEUR': return this.x[c.k];
      case 'C':     return c.el.val * (this._vp(a) - this._vp(b));
      case 'A':     return u * MOTEUR.G_ON;
      case 'V':     return u * MOTEUR.G_VOLTMETRE;
      case 'G': case 'PILE': case 'D': case 'DEL': return this.x[c.k];
      case 'K':     return (c.inverseur || c.el.ferme) ? u * MOTEUR.G_ON : 0;
    }
    return NaN;
  }

  // Valeur affichée par un appareil de mesure (a = A ou V, b = COM)
  lecture(id) {
    const c = this._index.get(id);
    if (!c) return NaN;
    return c.type === 'A' ? this.courant(id) : (c.type === 'V' ? this.tension(id) : NaN);
  }

  puissance(id) { return this.tension(id) * this.courant(id); }

  // Éclat d'une lampe (P / P nominale) ou d'une DEL (i / i nominal), ≥ 0
  eclat(id) {
    const c = this._index.get(id);
    if (!c || !this.valide || c.el.grillee) return 0;
    if (c.type === 'LAMPE') return Math.max(0, this.puissance(id) / (c.el.Un * c.el.In));
    if (c.type === 'DEL') return c.passante ? Math.max(0, this.courant(id) / MOTEUR.DEL_I_NOM) : 0;
    return 0;
  }

  etat(id) {
    const c = this._index.get(id);
    if (!c) return null;
    return { passante: !!c.passante && !c.el.grillee, grillee: !!c.el.grillee };
  }

  rotation(id) {
    const c = this._index.get(id);
    if (!c || c.type !== 'MOTEUR') return null;
    return { angle: c.angle, vitesse: this.valide ? c.omega / (2 * Math.PI) : 0, bloque: c.bloque };
  }

  etatsMoteurs() {
    const r = {};
    for (const c of this._moteurs) r[c.id] = { omega: c.omega, angle: c.angle };
    return r;
  }

  tensionsCondensateurs() {
    const r = {};
    for (const c of this.netlist.composants) {
      if (c.type === 'C') { const [a, b] = c.n; r[c.id] = this._v(a) - this._v(b); }
    }
    return r;
  }

  avertissements() {
    const av = [];
    if (!this.valide) return av;
    for (const c of this.netlist.composants) {
      if (c.type === 'PILE' && c.el.r > 0 && this.courant(c.id) > MOTEUR.PILE_COURT * Math.abs(c.el.E) / c.el.r) {
        av.push(trad('La pile {a} est en court-circuit : elle s\'use très vite.', { a: c.id }));
      }
    }
    for (const c of this._moteurs) {
      const i = Math.abs(this.courant(c.id));
      if (c.bloque && i > 1e-4) av.push(trad('Le moteur {a} est bloqué : le courant est bien plus fort, il chauffe.', { a: c.id }));
      else if (!c.bloque && c.omega === 0 && i > 1e-4) av.push(trad('Le moteur {a} est parcouru par un courant trop faible pour démarrer.', { a: c.id }));
    }
    if (this.nonConvergence) av.push(trad('Le calcul des diodes n\'a pas convergé : valeurs approchées.'));
    if (this.erreurNumerique) av.push(trad('Calcul impossible sur ce circuit.'));
    return av;
  }
}
