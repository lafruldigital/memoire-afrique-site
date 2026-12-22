-- Aucune donnée personnelle : ni adresse e-mail, ni adresse IP, ni navigateur.
CREATE TABLE propositions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sujet TEXT NOT NULL CHECK (length(sujet) BETWEEN 3 AND 200),
  details TEXT NOT NULL DEFAULT '' CHECK (length(details) <= 1500),
  source TEXT NOT NULL DEFAULT '' CHECK (length(source) <= 500),
  etat TEXT NOT NULL DEFAULT 'nouvelle' CHECK (etat IN ('nouvelle', 'retenue', 'ecartee')),
  recue_le TEXT NOT NULL DEFAULT (datetime('now')),
  modifiee_le TEXT
);
CREATE INDEX propositions_par_etat ON propositions (etat, recue_le DESC);

-- « votant » est un numéro tiré au hasard par le navigateur, différent pour chaque vote.
CREATE TABLE votes (
  vote TEXT NOT NULL,
  votant TEXT NOT NULL,
  choix TEXT NOT NULL,
  recu_le TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (vote, votant)
) WITHOUT ROWID;
CREATE INDEX votes_par_choix ON votes (vote, choix);
