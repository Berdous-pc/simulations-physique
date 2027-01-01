// Simulation pédagogique — Mathieu Berdous — CC BY-NC 4.0
// Anglais : textes de la page courant/ (méthode : i18n/METHODE.md)
I18n.ajouter({
  // ── HTML ──
  "Simulation — Courant électrique": "Electric Current Simulation — Electrons Moving in a Wire",
  "Simulation interactive (Seconde/Première) : modèle microscopique du courant électrique, électrons libres dans un réseau d'ions positifs, vitesse de dérive et sens conventionnel. Comparaison entre matériau conducteur, isolant et semi-conducteur.": "Free interactive simulation of electric current at the microscopic scale: free electrons drifting through a lattice of positive ions, drift velocity, conventional current, and conductors, insulators and semiconductors compared.",
  "Simulation du courant électrique — déplacement d'ensemble des électrons libres dans un fil conducteur": "Electric current simulation — free electrons drifting through a wire",
  "Courant électrique": "Electric current",
  "Contrôles": "Controls",
  "⏸ Pause": "⏸ Pause",
  "↺ RAZ": "↺ Reset",
  "Vitesse": "Speed",
  "Circuit": "Circuit",
  "Conducteur": "Conductor",
  "Isolant": "Insulator",
  "Semi-conducteur": "Semiconductor",
  "Fermer le circuit": "Close the circuit",
  "Tension imposée": "Applied voltage",
  "Température": "Temperature",
  "Résistance": "Resistance",
  "Très faible": "Very low",
  "Mesures": "Measurements",
  "Tension aux bornes du fil": "Voltage across the wire",
  "Intensité du courant": "Current",
  "Vitesse moyenne des électrons": "Average electron velocity",
  "Électrons libres": "Free electrons",
  "Options": "Options",
  "Suivre un électron": "Follow an electron",
  "Suivre une lacune": "Follow a hole",
  "Sens des électrons": "Electron direction",

  // ── Aide ──
  "Circuit et fil agrandi": "Circuit and magnified wire",
  "generateur borne interrupteur ion electron libre sens du courant tension echelle modele limites derive agitation": "supply battery terminal switch ion free electron direction of current voltage scale model limitations drift thermal motion",
  "pause reprendre raz vitesse ralenti raccourcis clavier touche espace": "pause resume reset speed slow motion keyboard shortcuts key space bar",
  "Matériau et circuit": "Material and circuit",
  "conducteur isolant semi-conducteur interrupteur ouvrir fermer tension resistance temperature lacune trou raccourcis clavier": "conductor insulator semiconductor switch open close voltage resistance temperature hole keyboard shortcuts",
  "tension intensite vitesse moyenne electrons libres": "voltage current average drift velocity free electrons",
  "suivre electron trajectoire trace lacune fleches sens raccourcis clavier": "follow electron path trail hole arrows direction keyboard shortcuts",
  "<strong>État du circuit</strong>": "<strong>State of the circuit</strong>",
  "<strong>Intérieur du fil</strong> : la partie étudiée est agrandie. Les ions sont fixes et les électrons se déplacent.": "<strong>Inside the wire</strong>: the section studied is magnified. The ions are fixed and the electrons move.",
  "<strong>Sens du courant</strong> : la flèche apparaît quand un courant circule.": "<strong>Direction of the current</strong>: the arrow appears when a current flows.",
  "<strong>Légende</strong> : elle s'adapte au matériau choisi.": "<strong>Key</strong>: it adapts to the chosen material.",
  "<strong>Limites du modèle</strong> : le déplacement d'ensemble des électrons est très exagéré. Dans un fil réel, l'agitation atteint 10⁵ m/s et le déplacement d'ensemble 0,1 mm/s.": "<strong>Limitations of the model</strong>: the drift of the electrons is greatly exaggerated. In a real wire, their thermal motion reaches 10⁵ m/s and their drift 0.1 mm/s.",
  "<strong>Pause</strong> : la barre d'espace fait de même.": "<strong>Pause</strong>: the space bar does the same.",
  "<strong>Remise à zéro</strong> : la touche R fait de même. Le circuit s'ouvre et les réglages de départ reviennent.": "<strong>Reset</strong>: the R key does the same. The circuit opens and the default settings return.",
  "<strong>Vitesse d'animation</strong>": "<strong>Animation speed</strong>",
  "<strong>Matériau</strong> : la touche M passe de l'un à l'autre.": "<strong>Material</strong>: the M key switches from one to the next.",
  "<strong>Fermer ou ouvrir le circuit</strong> : la touche G fait de même.": "<strong>Close or open the circuit</strong>: the G key does the same.",
  "<strong>Tension</strong> : une valeur négative inverse les bornes du générateur.": "<strong>Voltage</strong>: a negative value swaps the terminals of the supply.",
  "<strong>Résistance du conducteur</strong> : quand elle augmente, les ions deviennent plus gros et gênent davantage les électrons.": "<strong>Resistance of the conductor</strong>: as it increases, the ions get bigger and obstruct the electrons more.",
  "<strong>Température du semi-conducteur</strong> : ce curseur remplace celui de la résistance.": "<strong>Temperature of the semiconductor</strong>: this slider replaces the resistance slider.",
  "<strong>Tension</strong> : elle est nulle quand le circuit est ouvert.": "<strong>Voltage</strong>: it is zero when the circuit is open.",
  "<strong>Intensité</strong> : elle varie légèrement, car elle est calculée à partir du mouvement des électrons.": "<strong>Current</strong>: it varies slightly, because it is calculated from the motion of the electrons.",
  "<strong>Vitesse moyenne des électrons</strong> : elle correspond au déplacement d'ensemble, sans l'agitation.": "<strong>Average electron velocity</strong>: this is the drift, without the thermal motion.",
  "Avec le semi-conducteur, le nombre d'électrons libres s'affiche aussi.": "With the semiconductor, the number of free electrons is also shown.",
  "<strong>Suivre un électron</strong> : la touche E fait de même.": "<strong>Follow an electron</strong>: the E key does the same.",
  "<strong>Sens de déplacement de chaque électron</strong> : la touche F fait de même.": "<strong>Direction of motion of each electron</strong>: the F key does the same.",
  "<strong>Suivre une lacune</strong> : ce bouton existe avec le semi-conducteur. La touche L fait de même.": "<strong>Follow a hole</strong>: this button is available with the semiconductor. The L key does the same.",
  "Ces options ne sont pas proposées avec l'isolant.": "These options are not available with the insulator.",
  "<strong>Électron suivi</strong> : il change de couleur et laisse une trace derrière lui.": "<strong>Followed electron</strong>: it changes colour and leaves a trail behind it.",

  // ── fil.js ──
  "ion du réseau, fixe": "lattice ion, fixed",
  "électron libre": "free electron",
  "noyau, fixe": "nucleus, fixed",
  "électron lié à son atome": "electron bound to its atom",
  "noyau (atome neutre)": "nucleus (neutral atom)",
  "ion (atome sans électron)": "ion (atom missing an electron)",
  "portion d’isolant étudiée": "section of insulator studied",
  "portion de semi-conducteur étudiée": "section of semiconductor studied",
  "portion de conducteur étudiée": "section of conductor studied",
  "générateur": "supply",
  "aucun courant": "no current",
  "vers la borne {a}": "to the {a} terminal",

  // ── sim.js ──
  "Faible": "Low",
  "Moyenne": "Medium",
  "Forte": "High",
  "Très forte": "Very high",

  // ── ui.js ──
  "{a} sur {b} atomes": "{a} out of {b} atoms",
  "≈ 0 mm/s": "≈ 0 mm/s",
  "mm/s": "mm/s",
  "Ouvrir le circuit": "Open the circuit",
  "▶ Reprendre": "▶ Resume",
  "Ne plus suivre": "Stop following",

  // ── HTML ──

  // ── Aide ──

  // ── ui.js ──
  "Masquer le sens": "Hide the directions",
  "Réduire le panneau": "Collapse the panel",
  "Rouvrir le panneau": "Open the panel"
});
